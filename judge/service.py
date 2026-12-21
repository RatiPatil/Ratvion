"""Local CodeFledge worker. No database credentials, expected answers or Docker socket."""
import errno
import json
import os
from pathlib import Path
import resource
import signal
import subprocess
import tempfile
import time
from http.server import BaseHTTPRequestHandler, HTTPServer

import seccomp

ROOT = "/box"
WORK = Path(ROOT, "work")
LIMIT = 16384
JVM = ["-Xshare:off", "-XX:CompressedClassSpaceSize=32m", "-Xss512k", "-Xms16m", "-Xmx128m", "-XX:ActiveProcessorCount=1", "-XX:+UseSerialGC",
       "-XX:-UsePerfData", "-XX:-UseContainerSupport", "-Dfile.encoding=UTF-8",
       "-Djava.io.tmpdir=.", "-XX:MaxMetaspaceSize=96m", "-XX:ReservedCodeCacheSize=48m"]
TOOLS = {
    "java": ("Main.java", ["/jdk/bin/javac", *["-J"+x for x in JVM], "-proc:none",
                            "--release", "17", "Main.java"], ["/jdk/bin/java", *JVM, "-cp", ".", "Main"]),
    "cpp": ("main.cpp", ["/usr/bin/g++", "-std=c++17", "-O1", "-pipe", "-o", "answer", "main.cpp"], ["./answer"]),
    "python": ("main.py", ["/usr/bin/python3", "-I", "-B", "-m", "py_compile", "main.py"],
               ["/usr/bin/python3", "-I", "-B", "main.py"])
}


def restrict(directory, compiling, java):
    # Called only by the single-threaded worker, before exec. Fail closed on any error.
    uid = 10001 if compiling else 10002
    os.chroot(ROOT)
    os.chdir("/work/"+directory)
    os.setgroups([])
    os.setgid(uid)
    os.setuid(uid)
    os.umask(0o022)
    # Compose caps processes per container. RLIMIT_NPROC would count unrelated containers sharing a UID.
    for key, value in [(resource.RLIMIT_CPU, 9 if compiling else 2),
                       (resource.RLIMIT_AS, (3072 if java else 512 if compiling else 256)*1024**2),
                       (resource.RLIMIT_NOFILE, 96), (resource.RLIMIT_CORE, 0),
                       (resource.RLIMIT_FSIZE, 8*1024**2 if compiling else LIMIT)]:
        resource.setrlimit(key, (value, value))
    policy = seccomp.SyscallFilter(defaction=seccomp.ALLOW)
    denied = ["socket", "connect", "bind", "listen", "accept", "accept4",
              "setsid", "setpgid", "ptrace", "process_vm_readv", "process_vm_writev",
              "mount", "umount2", "unshare", "setns", "bpf", "io_uring_setup",
              "keyctl", "add_key", "request_key", "perf_event_open", "userfaultfd"]
    if not compiling:
        denied += ["fork", "vfork"]
        policy.add_rule(seccomp.ERRNO(errno.EPERM), "clone",
                        seccomp.Arg(0, seccomp.MASKED_EQ, 0x10000, 0))
    for name in denied:
        policy.add_rule(seccomp.ERRNO(errno.EPERM), name)
    policy.add_rule(seccomp.ERRNO(errno.ENOSYS), "clone3")
    policy.load()


def run(directory, command, stdin, compiling, java):
    start = time.monotonic()
    with tempfile.TemporaryFile(dir="/tmp") as out, tempfile.TemporaryFile(dir="/tmp") as err:
        proc = subprocess.Popen(command, stdin=subprocess.PIPE, stdout=out, stderr=err,
            env={"MALLOC_ARENA_MAX": "2", "LD_LIBRARY_PATH": "/jdk/lib:/jdk/lib/server", "JAVA_HOME": "/jdk", "PATH": "/usr/bin:/bin", "LANG": "C.UTF-8", "HOME": ".", "TMPDIR": "."},
            start_new_session=True, close_fds=True,
            preexec_fn=lambda: restrict(directory.name, compiling, java))
        timeout = False
        try:
            proc.communicate(stdin.encode(), timeout=12 if compiling else 3)
        except subprocess.TimeoutExpired:
            timeout = True
        finally:
            try:
                os.killpg(proc.pid, signal.SIGKILL)
            except ProcessLookupError:
                pass
            proc.wait()
        elapsed = round((time.monotonic()-start)*1000)
        out.seek(0)
        err.seek(0)
        stdout, stderr = out.read(LIMIT+1), err.read(LIMIT+1)
        code = 3
        if timeout or proc.returncode in (-signal.SIGKILL, -signal.SIGXCPU):
            code, stderr = 5, b"Time limit exceeded"
        elif not compiling and (max(len(stdout),len(stderr)) >= LIMIT or proc.returncode == -signal.SIGXFSZ):
            code, stderr = 7, b"Output limit exceeded"
        elif proc.returncode:
            code = 6 if compiling else 11
            if not stderr:
                stderr = (stdout if compiling else b"") or f"Process exited with code {proc.returncode}".encode()
        return dict(status=code, stdout=stdout[:LIMIT].decode("utf8","replace"),
                    stderr=stderr[:3000].decode("utf8","replace"), ms=elapsed)


def evaluate(language, source, inputs):
    name, compiler, command = TOOLS[language]
    with tempfile.TemporaryDirectory(dir=WORK) as folder:
        directory=Path(folder)
        (directory/name).write_text(source, encoding="utf8")
        directory.chmod(0o777)
        compiled=run(directory, compiler, "", True, language=="java")
        directory.chmod(0o755)
        if compiled["status"] != 3:
            return {"compileMs": compiled["ms"], "results":[compiled]}
        results=[]
        for value in inputs:
            result=run(directory, command, value, False, language=="java")
            results.append(result)
            if result["status"] != 3:
                break
        return {"compileMs":compiled["ms"], "results":results}


class Handler(BaseHTTPRequestHandler):
    def reply(self, code, data):
        raw=json.dumps(data).encode()
        self.send_response(code)
        self.send_header("Content-Type","application/json")
        self.send_header("Content-Length",str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self):
        self.reply(200 if self.path=="/health" else 404, {"languages":list(TOOLS)})

    def do_POST(self):
        try:
            length=int(self.headers.get("Content-Length","0"))
            if self.path!="/evaluate" or not 0<length<=1600000:
                raise ValueError()
            p=json.loads(self.rfile.read(length))
            language,source,inputs=p["language"],p["source"],p["inputs"]
            if language not in TOOLS or not isinstance(source,str) or not 0<len(source)<=50000:
                raise ValueError()
            if not isinstance(inputs,list) or not 1<=len(inputs)<=10 or not all(isinstance(x,str) and len(x)<=20000 for x in inputs):
                raise ValueError()
        except (ValueError,TypeError,KeyError):
            return self.reply(400,{"error":"Invalid submission"})
        try:
            result=evaluate(language,source,inputs)
        except Exception as exc:
            print("Worker failure:",type(exc).__name__,str(exc)[:180],flush=True)
            return self.reply(503,{"error":"Worker failed"})
        self.reply(200,result)


if __name__=="__main__":
    for language,source in {"python":"print(42)", "cpp":"#include <iostream>\nint main(){std::cout<<42;}",
                            "java":'public class Main {public static void main(String[] a){var sc=new java.util.Scanner(System.in);System.out.println(sc.nextInt()+sc.nextInt());}}'}.items():
        check=evaluate(language,source,["20 22\n"])["results"][0]
        if check["status"]!=3 or check["stdout"].strip()!="42":
            raise RuntimeError(f"{language} startup test failed: {check}")
    print("CodeFledge compilers ready",flush=True)
    HTTPServer(("0.0.0.0",2359),Handler).serve_forever()
