"""Real HTTP smoke and CRUD tests against disposable synthetic Docker environment."""
import json, urllib.request, urllib.error, uuid, datetime, time
BASE="http://localhost:8082/api"
def req(role, path, body=None, method=None, expected=None):
    h={"X-Ratvion-Demo-Role":role,"Content-Type":"application/json"} if role else {}
    r=urllib.request.Request(BASE+path, data=None if body is None else json.dumps(body).encode(), headers=h, method=method or ("POST" if body is not None else "GET"))
    try:
        with urllib.request.urlopen(r,timeout=15) as res:
            raw=res.read()
            if expected and res.status not in expected: raise AssertionError((path,res.status,expected))
            return json.loads(raw) if raw else None
    except urllib.error.HTTPError as e:
        if expected and e.code in expected:return None
        raise AssertionError(f"{role} {path}: HTTP {e.code} {e.read().decode()[:250]}") from e
preflight=urllib.request.Request(BASE+"/me",method="OPTIONS",headers={"Origin":"http://localhost:3001","Access-Control-Request-Method":"GET","Access-Control-Request-Headers":"x-ratvion-demo-role"})
with urllib.request.urlopen(preflight,timeout=15) as response:
    assert response.headers.get("Access-Control-Allow-Origin")=="http://localhost:3001"
print("PASS browser CORS preflight")
proxy=urllib.request.Request("http://localhost:3001/api/me",headers={"X-Ratvion-Demo-Role":"STUDENT"})
with urllib.request.urlopen(proxy,timeout=15) as response:
    assert json.loads(response.read())["roles"]==["STUDENT"]
print("PASS same-origin application API proxy")
C="a0000000-0000-0000-0000-000000000001"
B="a0000000-0000-0000-0000-000000000002"
P="/colleges/"+C
roles=["SUPER_ADMIN","COLLEGE_ADMIN","TPO","DEPARTMENT_ADMIN","FACULTY","PROBLEM_SETTER","COMPANY_ADMIN","RECRUITER","STUDENT","SUPPORT_ADMIN"]
for role in roles:
    assert req(role,"/me")["roles"]==[role]
    assert isinstance(req(role,"/dashboard?role="+role+"&college="+C),dict)
    print("PASS dashboard",role)
req(None,"/me",expected={401,403})
req("STUDENT","/companies",expected={403})
req("COLLEGE_ADMIN","/colleges/"+B+"/students",expected={403})
assert len(req("SUPER_ADMIN","/colleges"))>=2
suffix=uuid.uuid4().hex[:8]
college=req("SUPER_ADMIN","/colleges",{"name":"CI college "+suffix,"code":"CI-"+suffix,"city":"Pune"})["id"]
assert any(x["id"]==college for x in req("SUPER_ADMIN","/colleges"))
student=req("COLLEGE_ADMIN",P+"/students",{"enrollmentNo":"CI-"+suffix,"fullName":"Synthetic CI Student","email":suffix+"@example.invalid","program":"BCA","graduationYear":2028,"subject":None})["id"]
req("COLLEGE_ADMIN",P+"/students/"+student,{"enrollmentNo":"CI-"+suffix,"fullName":"Updated CI Student","email":suffix+"@example.invalid","program":"BCA","graduationYear":2028,"subject":None},method="PATCH")
assert any(x["id"]==student and x["full_name"]=="Updated CI Student" for x in req("COLLEGE_ADMIN",P+"/students"))
company_new=req("SUPER_ADMIN","/companies",{"name":"CI company "+suffix,"website":"https://example.invalid","contactEmail":"ci@example.invalid","industry":"Software"})["id"]
new_deadline=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(days=7)).isoformat()
new_drive=req("SUPER_ADMIN","/drives",{"companyId":company_new,"title":"CI developer "+suffix,"description":"Synthetic role","deadline":new_deadline,"minGraduationYear":2027,"collegeIds":[C],"requiredSkills":["java","git"],"jobType":"Internship","vacancies":2,"salaryMin":5000,"salaryMax":10000})["id"]
assert any(x["id"]==new_drive and x["required_skills"]=="java, git" for x in req("STUDENT",P+"/drives"))
print("PASS registration and editing; structured company and recruitment creation")
edu=req("STUDENT",P+"/academic/me/education",{"qualification":"Diploma","institution":"Synthetic CI Institute","score":80,"scale":100})["id"]
req("COLLEGE_ADMIN",P+"/academic/records/"+edu+"/verify",{})
assert any(x["id"]==edu and x["verified"] for x in req("STUDENT",P+"/academic/me/education"))
semester=req("STUDENT",P+"/semesters",{"semester":1,"name":"Semester 1","credits":20,"score":8.2,"scale":10,"backlogs":0})["id"]
req("COLLEGE_ADMIN",P+"/semesters/"+semester+"/verify",{})
assert any(x["id"]==semester and x["verified"] for x in req("STUDENT",P+"/semesters"))
print("PASS academic and semester verification")
drive="f0000000-0000-0000-0000-000000000001"
application=req("STUDENT",P+"/drives/"+drive+"/apply",{})["id"]
for status in ["SHORTLISTED","INTERVIEW"]:req("TPO",P+"/applications/"+application+"/transition",{"status":status})
detail="/recruitment/applications/"+application
scheduled=(datetime.datetime.now(datetime.timezone.utc)+datetime.timedelta(days=1)).isoformat()
interview=req("RECRUITER",detail+"/interviews",{"roundName":"Technical","scheduledAt":scheduled,"venue":"Demo campus"})["id"]
req("RECRUITER",detail+"/interviews/"+interview+"/result",{"status":"COMPLETED","feedback":"Synthetic feedback"})
assert req("STUDENT",detail+"/interviews")[0]["feedback"] is None
joining=(datetime.date.today()+datetime.timedelta(days=30)).isoformat()
req("TPO",detail+"/offer",{"position":"Java Intern","annualCtc":120000,"joiningDate":joining,"terms":"Synthetic offer"})
assert req("STUDENT",detail+"/offer")[0]["position"]=="Java Intern"
req("TPO",P+"/applications/"+application+"/transition",{"status":"OFFERED"})
req("STUDENT",P+"/applications/"+application+"/accept",{})
assert any(x["id"]==application and x["status"]=="ACCEPTED" for x in req("STUDENT",P+"/applications"))
assert req("STUDENT","/notifications")
company="e0000000-0000-0000-0000-000000000001"
assert req("RECRUITER","/company-workspace/companies/"+company+"/drives/"+drive+"/candidates")
print("PASS placement and notification lifecycle")
req("STUDENT",P+"/career/skills",{"name":"spring boot","level":"BEGINNER"})
assert any(x["name"]=="spring boot" for x in req("STUDENT",P+"/career/skills"))
req("STUDENT",P+"/career/projects",{"title":"CI project","description":"Synthetic integration test"})
assert req("STUDENT",P+"/career/passport")["projects"]
req("STUDENT",P+"/talent/profile",{"headline":"CI developer","targetRole":"Java developer","city":"Pune"})
assert req("STUDENT",P+"/talent/profile")["headline"]=="CI developer"
req("STUDENT",P+"/talent/certifications",{"name":"CI certificate","issuer":"Synthetic","issuedOn":datetime.date.today().isoformat()})
assert req("STUDENT",P+"/talent/certifications")
assert req("STUDENT",P+"/talent/matches")
assert req("STUDENT","/providers")["supportedLanguages"] == [63]
print("PASS talent passport, profile, certificates and matching")
exam="12000000-0000-0000-0000-000000000001"
attempt=req("STUDENT",P+"/exams/"+exam+"/start",{})
answers={q["id"]:("A" if "subclass" in q["prompt"] else "B") for q in attempt["questions"]}
assert all("correct_option" not in q for q in attempt["questions"])
assert req("STUDENT",P+"/exams/"+exam+"/submit",{"answers":answers})=={"score":2,"total":2}
print("PASS real assessment scoring")
problem=req("PROBLEM_SETTER","/coding/problems",{"title":"CI problem "+suffix,"statement":"Print 1","difficulty":"EASY"})["id"]
req("PROBLEM_SETTER","/coding/problems/"+problem+"/tests",{"stdin":"","expectedOutput":"1","hidden":True})
req("PROBLEM_SETTER","/coding/problems/"+problem+"/publish",{})
assert any(x["id"]==problem for x in req("STUDENT","/coding/problems"))
assert req("STUDENT","/coding/problems/"+problem+"/examples")==[]
contest="13000000-0000-0000-0000-000000000001"
req("STUDENT","/contests/"+contest+"/register",{"displayName":"CI Student"})
assert req("STUDENT","/contests/"+contest+"/problems")
assert req("STUDENT","/contests/"+contest+"/leaderboard")
print("PASS coding problem publication and contest registration")
pid="11000000-0000-0000-0000-000000000001"
base="/arena/problems/"+pid
assert req("STUDENT","/arena/problems?q=Sum")["total"]>=1
assert len(req("STUDENT",base)["examples"])==1
req("STUDENT",base+"/editorial",expected={403})
req("STUDENT",base+"/bookmark",{"saved":True})
assert req("STUDENT","/arena/problems?bookmarked=true")["total"]==1
source="const [a,b]=stdin.trim().split(/\\s+/).map(Number); print(a+b);"
req("STUDENT",base+"/drafts",{"languageId":63,"source":source})
assert req("STUDENT",base+"/drafts")[0]["source"]==source
def poll(path):
    for _ in range(60):
        r=req("STUDENT",path)
        if r["status"] not in ("QUEUED","RUNNING"):return r
        time.sleep(1)
    raise AssertionError("Execution timed out: "+path)
run=req("STUDENT","/arena/runs",{"problemId":pid,"languageId":63,"source":source,"stdin":"12 7"})["id"]
assert poll("/arena/runs/"+run)["stdout"].strip()=="19"
req("PROBLEM_SETTER","/arena/runs/"+run,expected={403})
sub=req("STUDENT","/coding/submissions",{"problemId":pid,"languageId":63,"source":source})["id"]
r=poll("/arena/submissions/"+sub)
assert r["status"]=="ACCEPTED" and r["passed"]==r["total"]==2 and len(r["cases"])==2,r
assert all("stdin" not in c for c in r["cases"])
wrong=req("STUDENT","/coding/submissions",{"problemId":pid,"languageId":63,"source":"print(0)"})["id"]
assert poll("/arena/submissions/"+wrong)["status"]=="WRONG_ANSWER"
assert req("STUDENT","/arena/stats")["solved"]>=1
assert req("STUDENT",base+"/editorial")["editorial"]
print("PASS real sandbox execution, hidden tests, verdicts, draft, bookmarks, progress and editorial")

ticket=req("STUDENT","/support/tickets",{"title":"CI request","description":"Synthetic ticket"})["id"]
req("SUPPORT_ADMIN","/support/tickets/"+ticket+"/messages",{"body":"CI reply"})
req("SUPPORT_ADMIN","/support/tickets/"+ticket+"/resolve",{})
assert req("STUDENT","/support/tickets/"+ticket+"/messages")[0]["body"]=="CI reply"
print("PASS ticket lifecycle")
