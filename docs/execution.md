# CodeFledge local execution

Use Docker Desktop with Linux containers. From Windows CMD in the repository after updating main, run the following once to build the new service.

```bat
powershell -ExecutionPolicy Bypass -File infra\start-demo.ps1
```

The first build downloads compilers. Keep the images and database volume for faster restarts. The usual desktop shortcut can start the cached stack after the build. No compiler installation on Windows, paid API or Judge0 key is needed.

## Try a problem

Open http://localhost:3001 and sign in as an approved student. Open Coding and select **Sum two integers**. Choose Java and use this program.

```java
public class Main {
    public static void main(String[] args) {
        var sc = new java.util.Scanner(System.in);
        System.out.println(sc.nextInt() + sc.nextInt());
    }
}
```

1. Select **Custom input**, enter `12 7` and click **Run code**. Expect `19`. Custom runs check that your program finished. They cannot verify correctness.
2. Choose **Test cases** and **Run code** to compare your answer with the public examples.
3. Click **Submit** to include hidden cases. Review the verdict under Submissions. Each language has its own draft.

Use standard input and output without prompts. Python 3 uses `input()` and `print()`. C++17 uses `std::cin` and `std::cout`. JavaScript uses QuickJS with `stdin`, `readline()`, `print()` and `console.log()`. Node.js modules are unavailable.

## How it works

Spring checks student access and the published problem. It sends only source and inputs to the worker. The judge container compiles Java and C++ or checks Python syntax once per batch. Each case gets a new process. JavaScript uses the separate QuickJS runner. Spring compares output after normalizing Windows newlines and removing trailing whitespace. Only Submit writes a verdict to PostgreSQL. The score counts passes up to the first failure. Hidden output and runtime diagnostics stay off the submission response.

One evaluation runs at a time. The limit is 12 requests per student per minute. Java, Python and C++ have a 12 second compile deadline and a 3 second wall deadline per case with a 2 second CPU limit. Keep each output stream below 16 KiB. Displayed time sums measured case durations through the reported result, excluding successful compilation. Timing includes process startup and can vary by machine.

## Troubleshooting

Run these from the project folder with Docker Desktop running.

```bat
docker compose --env-file .env.demo -p ratvion-demo -f compose.demo.yaml ps -a
docker compose --env-file .env.demo -p ratvion-demo -f compose.demo.yaml logs --tail 50 judge runner
```

The judge checks all three toolchains before serving requests. Look for `CodeFledge compilers ready`. If a build was interrupted, rerun the startup script. If the runner was busy, wait until it finishes and retry. Keep the database volume intact.

This setup is for trusted local practice. The worker uses a restricted filesystem, unprivileged child processes, syscall filters and resource limits. It shares the Docker host kernel. Keep it off public networks. Public submissions require separate hardened infrastructure and security review.
