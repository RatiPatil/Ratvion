import json, urllib.request, urllib.error, http.cookiejar, os, uuid, datetime
BASE="http://localhost:3001/api/simple"
def client():
    return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def req(c,path,body=None,expected=200):
    r=urllib.request.Request(BASE+path,data=None if body is None else json.dumps(body).encode(),headers={"Content-Type":"application/json","X-Ratvion-Request":"ratvion"})
    try:
        with c.open(r,timeout=60) as response:
            assert response.status==expected,(path,response.status,expected)
            return json.load(response)
    except urllib.error.HTTPError as e:
        assert e.code==expected,(path,e.code,e.read().decode())
        return None
s=client(); a=client(); other=client()
req(s,"/me",expected=401)
email="test-"+uuid.uuid4().hex+"@example.test"
req(s,"/signup",{"name":"Test Student","email":email,"password":"test-password-123"})
assert not req(s,"/me")["onboarding_complete"]
req(s,"/problems",expected=403)
profile={"name":"Test Student","college":"Test College","course":"BCA","graduationYear":2028,"skills":"Java","bio":""}
req(s,"/profile",profile,expected=400)
req(s,"/setup/postal/000000",expected=400)
office=req(s,"/setup/postal/682028")[0]
year=req(s,"/setup/options")["year"]
profile.update(office,city="Vennala",localityType="City",mobile="9876543210",university="Test University",
    enrollmentYear=year-1,graduationYear=year+2,semester=3,specialty="Computer Applications",
    experience="Beginner",skills=["Java"],interests=["Web development"],goal="Learn arrays",weekly=4)
def finish(c,values,expected=200):
    return req(c,"/setup/finish",{"values":values,"confirmed":True},expected)
for bad in ({"pin":"000000"},{"district":"wrong district"},{"weekly":0},{"skills":[]},{"semester":12},{"mobile":"1234"},{"course":"Unknown"}):
    finish(s,{**profile,**bad},400)
req(s,"/setup/finish",{"values":profile,"confirmed":False},400)
req(s,"/dashboard",expected=403)
assert not req(s,"/me")["onboarding_complete"]
assert finish(s,profile)["onboarding_complete"]
assert req(s,"/me")["district"]==office["district"]
req(s,"/admin",expected=403)
req(a,"/login",{"email":"admin@ratvion.local","password":os.environ["SIMPLE_ADMIN_PASSWORD"]})
assert req(a,"/me")["role"]=="SUPER_ADMIN"
p=next(x for x in req(s,"/problems") if x["title"]=="Sum two integers")
assert len(req(s,"/problems/"+p["id"])["examples"])==1
code="const [a,b]=stdin.trim().split(/\\s+/).map(Number); print(a+b);"
assert req(s,"/run",{"problemId":p["id"],"source":code,"input":"12 7"})["output"].strip()=="19"
sample=req(s,"/run-samples",{"problemId":p["id"],"source":code})
assert sample["verdict"]=="Accepted" and sample["total"]==1 and sample["passed"]==1
assert sample["cases"][0]["expected"]=="8" and sample["cases"][0]["output"].strip()=="8"
assert req(s,"/run-samples",{"problemId":p["id"],"source":"print(999)"})["verdict"]=="Wrong answer"
assert req(s,"/dashboard")["attempted"]==0

assert req(s,"/submit",{"problemId":p["id"],"source":code})["verdict"]=="Accepted"
assert req(s,"/submit",{"problemId":p["id"],"source":"print(999)"})["verdict"]=="Wrong answer"
assert req(s,"/dashboard")["solved"]==1
assert req(s,"/problems/"+p["id"])["draft"]=="print(999)"
assert set(req(s,"/languages")["execution"])=={"javascript","java","python","cpp"}
req(s,"/draft",{"problemId":p["id"],"source":"public class Main {}","language":"java"})
assert {x["language"]:x["source"] for x in req(s,"/problems/"+p["id"])["drafts"]}=={"javascript":"print(999)","java":"public class Main {}"}
req(s,"/run",{"problemId":p["id"],"source":"x","language":"unsupported"},expected=400)
payload={"title":"Test lifecycle","difficulty":"Easy","topic":"Math","statement":"Print number","inputFormat":"One integer","outputFormat":"One integer","constraints":"1-10","hints":"Use input","editorial":"Read and print","tests":[{"input":"1","expected":"1","hidden":False},{"input":"9","expected":"9","hidden":True}]}
req(s,"/admin/problems",payload,expected=403)
pid=req(a,"/admin/problems",payload)["id"]
assert not any(x["id"]==pid for x in req(s,"/problems"))
req(s,"/problems/"+pid,expected=404)
req(a,"/admin/problems/"+pid+"/edit",{**payload,"title":"Updated lifecycle"})
assert len(req(a,"/admin/problems/"+pid)["tests"])==2
req(a,"/admin/problems/"+pid+"/status",{"status":"Published"})
assert next(x for x in req(s,"/problems") if x["id"]==pid)["title"]=="Updated lifecycle"
assert len(req(s,"/problems/"+pid)["examples"])==1
assert req(s,"/problems/"+pid)["editorial"]==""
req(a,"/admin/problems/"+pid+"/edit",payload,expected=409)
req(s,"/admin/problems/"+pid,expected=403)
req(a,"/admin/problems/"+pid+"/status",{"status":"Archived"})
req(s,"/problems/"+pid,expected=404)
req(s,"/run",{"problemId":pid,"source":"print(1)"},expected=404)

req(other,"/signup",{"name":"Other","email":"other-"+uuid.uuid4().hex+"@example.test","password":"test-password-123"})
finish(other,profile)
assert req(other,"/problems/"+p["id"])["draft"]==""
assert req(other,"/dashboard")["solved"]==0
req(a,"/admin/drives",{"company":"Test Company","title":"Java Intern","location":"Pune","type":"Internship","description":"Java development","deadline":str(datetime.date.today()+datetime.timedelta(days=30))})
d=req(s,"/drives")[0];req(s,"/drives/"+d["id"]+"/apply",{})
req(s,"/drives/"+d["id"]+"/apply",{},expected=409)
app=req(a,"/admin")["applications"][0];req(a,"/admin/applications/"+app["id"],{"status":"Shortlisted"})
assert req(s,"/drives")[0]["status"]=="Shortlisted"
assert req(other,"/drives")[0]["status"] is None
req(s,"/logout",{});req(s,"/me",expected=401)
req(s,"/login",{"email":email,"password":"test-password-123"})
assert req(s,"/dashboard")["solved"]==1
print("PASS signup, onboarding, role restrictions, real judging, private drafts, database progress, placement and login")
import re
req(s,"/forgot",{"email":email})
inbox="http://localhost:8025/api/v1/"
messages=json.load(urllib.request.urlopen(inbox+"messages"))["messages"]
message=json.load(urllib.request.urlopen(inbox+"message/"+messages[0]["ID"]))
assert message["To"][0]["Address"]==email
key=re.search(r"#reset=([a-f0-9]{64})",message["Text"])[1]
change={"token":key,"password":"replacement-password"}
req(other,"/reset",change)
req(s,"/me",expected=401)
req(other,"/reset",change,expected=400)
req(s,"/login",{"email":email,"password":change["password"]})
print("PASS password recovery, session revocation and replay rejection")
progress=req(s,"/dashboard")
assert progress["this_week"]==1 and progress["recent"]
assert req(other,"/dashboard")["this_week"]==0
assert len(progress["activity"])==7
assert sum(d["problems"] for d in progress["activity"])==1
assert sum(d["problems"] for d in req(other,"/dashboard")["activity"])==0
print("PASS isolated practice activity and same-day deduplication")

# Authentication regression checks use a separate, incomplete student.
fresh=client()
address="auth-check@example.test"
registration={"name":"  Auth Check  ","email":" AUTH-CHECK@EXAMPLE.TEST ","password":"original-password"}
req(fresh,"/signup",{**registration,"password":"   "*3},expected=400)
req(fresh,"/signup",registration)
identity=req(fresh,"/me")
assert identity["name"]=="Auth Check" and identity["email"]==address
assert "password_hash" not in identity and not identity["onboarding_complete"]
req(client(),"/signup",{**registration,"email":address},expected=409)
req(fresh,"/logout",{})
req(fresh,"/login",{"email":address,"password":"wrong-password"},expected=401)
req(fresh,"/me",expected=401)
req(fresh,"/login",registration)
assert req(fresh,"/me")["id"]==identity["id"]
def request_link():
    req(fresh,"/forgot",{"email":address})
    message_id=json.load(urllib.request.urlopen(inbox+"messages"))["messages"][0]["ID"]
    contents=json.load(urllib.request.urlopen(inbox+"message/"+message_id))
    assert contents["To"][0]["Address"]==address
    return re.search(r"#reset=([a-f0-9]{64})",contents["Text"])[1]
first=request_link()
second=request_link()
assert first!=second
req(fresh,"/reset",{"token":first,"password":"reset-password"},expected=400)
req(fresh,"/reset",{"token":second,"password":"reset-password"})
req(fresh,"/me",expected=401)
req(fresh,"/login",registration,expected=401)
req(fresh,"/login",{"email":address,"password":"reset-password"})
print("PASS authentication consistency and reset replacement")

# Two independently activated college administrators and an untrusted signup.
def college(code):
    c=client()
    address=code.lower()+"@example.test"
    row=req(a,"/admin/colleges",{"name":"Campus "+code,"city":"Pune","code":code,"contact":"Academic Officer","email":address})
    messages=json.load(urllib.request.urlopen(inbox+"messages"))["messages"]
    mail=next(x for x in messages if x["To"][0]["Address"]==address)
    contents=json.load(urllib.request.urlopen(inbox+"message/"+mail["ID"]))
    key=re.search(r"#reset=([a-f0-9]{64})",contents["Text"])[1]
    change={"token":key,"password":"test-campus-password"}
    req(c,"/reset",change)
    req(c,"/reset",change,400)
    req(c,"/login",{"email":address,"password":change["password"]})
    assert req(c,"/me")["role"]=="COLLEGE_ADMIN"
    req(c,"/admin",expected=403)
    req(c,"/admin/colleges",{},403)
    assert len(req(c,"/admissions")["colleges"])==1
    return c,row["id"]
alpha,aid=college("ALPHA")
beta,bid=college("BETA")
student=client()
req(student,"/signup",{"email":"candidate@example.test","password":"student-test-password","name":"College Candidate","collegeId":aid,"role":"SUPER_ADMIN"},400)
req(student,"/me",expected=401)
req(student,"/signup",{"email":"candidate@example.test","password":"student-test-password","name":"College Candidate","collegeId":aid})
identity=req(student,"/me")
assert identity["role"]=="STUDENT" and identity["membership"]["status"]=="Pending"
rid=identity["membership"]["id"]
req(student,"/setup/options",expected=403)
req(student,"/admissions",expected=403)
req(student,"/membership",{"collegeId":bid},409)
assert req(beta,"/admissions")["requests"]==[]
assert req(alpha,"/admissions")["requests"][0]["id"]==rid
req(beta,"/admissions/"+rid,{"status":"Approved"},404)
req(alpha,"/admissions/"+rid,{"status":"Rejected","reason":"Check college code"})
req(alpha,"/admissions/"+rid,{"status":"Approved"},404)
assert req(student,"/me")["membership"]["reason"]=="Check college code"
rid=req(student,"/membership",{"collegeId":bid})["membership"]["id"]
req(alpha,"/admissions/"+rid,{"status":"Approved"},404)
req(a,"/admissions/"+rid,{"status":"Approved"})
assert finish(student,profile)["college"]=="Campus BETA"
assert req(beta,"/admissions")["requests"][0]["status"]=="Approved"
assert len(req(a,"/admissions")["requests"])==2
print("PASS college provisioning, tenant isolation, rejection, reapplication and super admin approval")
job={"company":"Campus Labs","title":"Engineering trainee","location":"Mumbai","type":"Full-time","description":"Graduate role","deadline":str(datetime.date.today()+datetime.timedelta(days=10))}
req(alpha,"/admin/drives",{**job,"collegeId":bid},403)
req(student,"/admin/placements",expected=403)
drive=req(beta,"/admin/drives",job)["id"]
assert drive in [row["id"] for row in req(student,"/drives")]
assert drive not in [row["id"] for row in req(s,"/drives")]
req(s,"/drives/"+drive+"/apply",{},409)
req(student,"/drives/"+drive+"/apply",{"accountId":aid})
assert not req(alpha,"/admin/placements")["applications"]
application=req(beta,"/admin/placements")["applications"][0]
assert application["email"]=="candidate@example.test"
path="/admin/applications/"+application["id"]
changeStage={"status":"Interview","nextStep":"Room 14","revision":0}
req(alpha,path,changeStage,409)
req(beta,path,changeStage)
req(a,path,changeStage,409)
req(alpha,"/admin/drives/"+drive+"/close",{},404)
req(a,"/admin/drives/"+drive+"/close",{})
saved=next(x for x in req(student,"/drives") if x["id"]==drive)
assert saved["status"]=="Interview" and saved["next_step"]=="Room 14"
assert not any(x.get("next_step") for x in req(s,"/drives"))
print("PASS campus placements, cross-college denial, applicant privacy and stale review protection")

def judge(lang,source,endpoint="/submit"):
    return req(student,endpoint,{"language":lang,"source":source,"problemId":p["id"],"input":"3 5\n"})

solutions={
    "java":"public class Main { public static void main(String[] args){ var s = new java.util.Scanner(System.in); System.out.println(s.nextInt()+s.nextInt()); }}",
    "cpp":"#include <iostream>\nint main(){int a,b;std::cin>>a>>b; std::cout<<a+b;}",
    "python":"print(sum(map(int,input().split())))"
}
for lang,source in solutions.items():
    result=judge(lang,source)
    assert result["verdict"]=="Accepted" and result["passed"]==result["total"],(lang,result)
    assert not {"cases","output","expected"}.intersection(result)
history=req(student,"/problems/"+p["id"])
assert {x["language"] for x in history["submissions"]}==set(solutions)
assert {x["language"]:x["source"] for x in history["drafts"]}==solutions
assert judge("python","print(8)")["verdict"]=="Wrong answer"
assert judge("java","public class Main {")["verdict"]=="Compilation error"
assert judge("python","raise ValueError()","/run")["verdict"]=="Runtime error"
assert judge("python","while True: pass","/run")["verdict"]=="Time limit"
assert judge("python","print('a'*20000)","/run")["verdict"]=="Output limit"
assert judge("python","import socket; socket.socket()","/run")["verdict"]=="Runtime error"
assert judge("python",solutions["python"],"/run")["output"].strip()=="8"
print("PASS compilers, isolation, limits, language history and hidden tests")

req(s,"/account/password",{"currentPassword":"wrong","newPassword":"stronger-account-password"},400)
req(s,"/account/password",{"currentPassword":"replacement-password","newPassword":"stronger-account-password"})
req(s,"/me",expected=401)
print("PASS signed-in password change and session invalidation")
