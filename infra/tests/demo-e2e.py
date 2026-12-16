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
assert req(s,"/profile",profile)["onboarding_complete"]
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
req(other,"/signup",{"name":"Other","email":"other-"+uuid.uuid4().hex+"@example.test","password":"test-password-123"})
req(other,"/profile",profile)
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
