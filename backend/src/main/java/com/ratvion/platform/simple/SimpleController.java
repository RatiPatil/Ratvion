package com.ratvion.platform.simple;
import com.fasterxml.jackson.databind.*;
import jakarta.servlet.http.*;
import java.net.*;
import java.net.http.*;
import java.security.*;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
@RestController @Profile("simple") @RequestMapping("/api/simple")
class SimpleController {
 final JdbcTemplate db;final TransactionTemplate tx;final ObjectMapper json;final String runner;final boolean secureCookie;
 final BCryptPasswordEncoder bcrypt=new BCryptPasswordEncoder(12);
 final SecureRandom random=new SecureRandom();final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
 final Semaphore judging=new Semaphore(1);final Map<String,long[]> attempts=new HashMap<>();
 SimpleController(JdbcTemplate db,TransactionTemplate tx,ObjectMapper json,@Value("${ratvion.simple.runner:}")String runner,@Value("${ratvion.simple.secure-cookie:false}")boolean secureCookie){this.db=db;this.tx=tx;this.json=json;this.runner=runner;this.secureCookie=secureCookie;}
 @Bean ApplicationRunner bootstrap(@Value("${ratvion.simple.admin-email:admin@ratvion.local}")String email,@Value("${ratvion.simple.admin-password:}")String password){
  return args->{if(db.queryForObject("select count(*) from app_v2.accounts where role='SUPER_ADMIN'",Integer.class)==0){
   if(password.length()<12||password.getBytes(StandardCharsets.UTF_8).length>72)throw new IllegalStateException("Set a 12-72 byte admin password");
   tx.executeWithoutResult(s->{UUID id=db.queryForObject("insert into app_v2.accounts(email,password_hash,role) values (?,?,'SUPER_ADMIN') returning id",UUID.class,email.toLowerCase(Locale.ROOT),bcrypt.encode(password));db.update("insert into app_v2.profiles(account_id,name,onboarding_complete) values (?,'Super Admin',true)",id);});
  }};
 }
 record User(UUID id,String role){}
 record Sign(String email,String password,String name,UUID collegeId){}
 record CollegeInput(String name,String city,String code,String contact,String email){}
 record Join(UUID collegeId){}
 record Decision(String status,String reason){}
 @GetMapping("/colleges")
 List<Map<String,Object>> directory(){
  return db.queryForList("select id,name,city,code from app_v2.colleges order by lower(name),code");
 }
 @Value("${spring.mail.host:}") String mailHost;
 private boolean localMailPlaceholder(){
  return mailHost.isBlank() || "localhost".equalsIgnoreCase(mailHost) || "127.0.0.1".equals(mailHost);
 }
 private record Invitation(UUID college,String address,String key){}
 private Invitation invite(UUID college,UUID id,String address){
  byte[] bytes=new byte[32];random.nextBytes(bytes);
  String key=HexFormat.of().formatHex(bytes);
  db.update("""
   insert into app_v2.recovery(account_id,digest,expires_at) values (?,?,now()+interval '24 hours')
   on conflict(account_id) do update set digest=excluded.digest,expires_at=excluded.expires_at,requested_at=now()
   """,id,hash(key));
  return new Invitation(college,address,key);
 }
 // Only called after commit, from the two Super Admin endpoints.
 private Map<String,Object> deliver(Invitation invitation,HttpServletResponse response){
  response.setHeader("Cache-Control","no-store");
  String address=invitation.address,key=invitation.key;
  var msg=new org.springframework.mail.SimpleMailMessage();
  msg.setFrom(sender);msg.setTo(address);msg.setSubject("Activate your CodeFledge college admin account");
  msg.setText("Your college admin login is "+address+". Choose a password within 24 hours using this one-time link.\n"+origin+"/#reset="+key+"\nThen sign in at "+origin+"/#login");
  if(!localMailPlaceholder()){
   try{
    mail.send(msg);
    return Map.of("ok",true,"id",invitation.college,"delivery","email");
   }catch(org.springframework.mail.MailException failure){
    org.slf4j.LoggerFactory.getLogger(SimpleController.class).warn("College invitation needs manual delivery ({})",failure.getClass().getSimpleName());
   }
  }
  return Map.of("ok",true,"id",invitation.college,"delivery","manual","activationPath","/#reset="+key);

 }
 @PostMapping("/admin/colleges")
 Map<String,Object> createCollege(@RequestBody CollegeInput c,HttpServletRequest req,HttpServletResponse response){
  mutation(req);User owner=admin(req);
  String address=email(c.email),name=str(c.name,160),city=str(c.city,100),code=str(c.code,24).toUpperCase(Locale.ROOT),contact=str(c.contact,100);
  if(!code.matches("[A-Z0-9][A-Z0-9-]{1,23}"))throw StudentSetup.invalid("Enter a college code with 2–24 letters, digits or hyphens.");
  Invitation invitation=tx.execute(s->{
   var ids=db.queryForList("insert into app_v2.accounts(email,password_hash,role) values (?,?,'COLLEGE_ADMIN') on conflict(email) do nothing returning id",UUID.class,address,bcrypt.encode(UUID.randomUUID().toString()));
   if(ids.isEmpty())throw fail(HttpStatus.CONFLICT,"This email is already registered.");
   UUID id=ids.getFirst();
   db.update("insert into app_v2.profiles(account_id,name,college,onboarding_complete) values (?,?,?,true)",id,contact,name);
   var created=db.queryForList("insert into app_v2.colleges(name,city,code,admin_id,created_by) values (?,?,?,?,?) on conflict(code) do nothing returning id",UUID.class,name,city,code,id,owner.id);
   if(created.isEmpty())throw fail(HttpStatus.CONFLICT,"This college code is already registered.");
   return invite(created.getFirst(),id,address);
  });
  return deliver(invitation,response);
 }
 @PostMapping("/admin/colleges/{id}/invite")
 Map<String,Object> resend(@PathVariable UUID id,HttpServletRequest req,HttpServletResponse response){
  mutation(req);admin(req);limit("invite:"+id);
  Invitation invitation=tx.execute(s->{
   var rows=db.queryForList("select a.id,a.email from app_v2.colleges c join app_v2.accounts a on c.admin_id=a.id where c.id=? and a.password_changed_at is null for update of a",id);
   if(rows.isEmpty())throw fail(HttpStatus.CONFLICT,"Invitation unavailable or already accepted.");
   return invite(id,(UUID)rows.getFirst().get("id"),(String)rows.getFirst().get("email"));
  });
  return deliver(invitation,response);
 }
 private void registerRequest(UUID studentId,UUID collegeId){
  if(collegeId==null)throw StudentSetup.invalid("Select a college.");
  int count=db.update("""
   insert into app_v2.college_requests(student_id,college_id)
   select ?,id from app_v2.colleges where id=? on conflict do nothing
   """,studentId,collegeId);
  if(count!=1)throw fail(HttpStatus.CONFLICT,"College unavailable or you already have a current request.");
 }
 @PostMapping("/membership")
 Map<String,Object> requestCollege(@RequestBody Join choice,HttpServletRequest req){
  mutation(req);User u=user(req);
  if(!u.role.equals("STUDENT"))throw fail(HttpStatus.FORBIDDEN,"Students only");
  limit("join:"+u.id);registerRequest(u.id,choice.collegeId);return me(req);
 }
 private Map<String,Object> membership(UUID id){
  var rows=db.queryForList("""
   select r.id,r.status,r.reason,r.requested_at,c.id college_id,c.name,c.city,c.code
   from app_v2.college_requests r join app_v2.colleges c on c.id=r.college_id
   where r.student_id=? order by (r.status<>'Rejected') desc,r.requested_at desc limit 1
   """,id);
  return rows.isEmpty()?Map.of():rows.getFirst();
 }
 private void checkAccess(User u){
  var status=membership(u.id).get("status");
  if(status!=null&&!"Approved".equals(status))throw fail(HttpStatus.FORBIDDEN,"College approval required.");
 }
 private User reviewer(HttpServletRequest req){
  User u=user(req);
  if(!Set.of("SUPER_ADMIN","COLLEGE_ADMIN").contains(u.role))throw fail(HttpStatus.FORBIDDEN,"Admin access required.");
  return u;
 }
 @GetMapping("/admissions")
 Map<String,Object> admissions(HttpServletRequest req){
  User u=reviewer(req);boolean all=u.role.equals("SUPER_ADMIN");
  var colleges=db.queryForList("""
   select c.id,c.code,c.name,c.city,a.email,p.name contact,a.password_changed_at is not null activated
   from app_v2.colleges c join app_v2.accounts a on a.id=c.admin_id
   join app_v2.profiles p on p.account_id=a.id where (? or c.admin_id=?) order by c.name
   """,all,u.id);
  var requests=db.queryForList("""
   select r.id,r.status,r.reason,r.requested_at,r.reviewed_at,c.name college,c.code,c.id college_id,
   a.email,p.name,case when r.status='Approved' then p.course end course,
   case when r.status='Approved' then p.graduation_year end graduation_year
   from app_v2.college_requests r join app_v2.colleges c on c.id=r.college_id
   join app_v2.accounts a on r.student_id=a.id join app_v2.profiles p on p.account_id=a.id
   where (? or c.admin_id=?) order by r.requested_at desc
   """,all,u.id);
  return Map.of("colleges",colleges,"requests",requests);
 }
 @PostMapping("/admissions/{id}")
 Map<String,Object> decide(@PathVariable UUID id,@RequestBody Decision d,HttpServletRequest req){
  mutation(req);User u=reviewer(req);
  if(!"Approved".equals(d.status)&&!"Rejected".equals(d.status))throw StudentSetup.invalid("Choose approve or reject.");
  String reason="Rejected".equals(d.status)?str(d.reason,300):null;
  tx.executeWithoutResult(s->{
   var students=db.queryForList("""
    update app_v2.college_requests r set status=?,reason=?,reviewed_by=?,reviewed_at=clock_timestamp()
    from app_v2.colleges c where c.id=r.college_id and r.id=? and r.status='Pending' and (? or c.admin_id=?)
    returning r.student_id
    """,UUID.class,d.status,reason,u.id,id,u.role.equals("SUPER_ADMIN"),u.id);
   if(students.isEmpty())throw fail(HttpStatus.NOT_FOUND,"No matching pending request. Refresh the list.");
   if("Approved".equals(d.status))db.update("""
    update app_v2.profiles p set college=c.name,updated_at=now() from app_v2.colleges c
    join app_v2.college_requests r on c.id=r.college_id where r.id=? and p.account_id=r.student_id
    """,id);
  });
  return Map.of("ok",true);
 }

 record Profile(String name,String college,String course,Integer graduationYear,String skills,String bio,String city,String specialty,String experience,String goal,Integer weekly,String portfolio,String github){}
 record Code(UUID problemId,String source,String input,String language){}
 record Drive(String company,String title,String location,String type,String description,LocalDate deadline,UUID collegeId){}
 record Status(String status){}
 record Problem(String title,String difficulty,String topic,String statement,String inputFormat,String outputFormat,String constraints,List<Test> tests,String hints,String editorial){}
 record Test(String input,String expected,boolean hidden){}
 @ExceptionHandler(ResponseStatusException.class)
 org.springframework.http.ResponseEntity<Map<String,String>> safeError(ResponseStatusException e){
  return org.springframework.http.ResponseEntity.status(e.getStatusCode())
    .body(Map.of("userMessage",Objects.requireNonNullElse(e.getReason(),"Please try again.")));
 }
 private ResponseStatusException fail(HttpStatus s,String message){return new ResponseStatusException(s,message);}
 private String str(String value,int max){if(value==null||value.isBlank()||value.length()>max)throw fail(HttpStatus.BAD_REQUEST,"Invalid field");return value.trim();}
 private String opt(String value,int max){if(value==null)return "";if(value.length()>max)throw fail(HttpStatus.BAD_REQUEST,"Field too long");return value.trim();}
 private String hash(String token){try{return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8)));}catch(Exception e){throw new IllegalStateException(e);}}
 private String token(HttpServletRequest req){if(req.getCookies()!=null)for(var c:req.getCookies())if(c.getName().equals("ratvion_session"))return c.getValue();return "";}
 private User user(HttpServletRequest req){String t=token(req);if(t.length()!=64)throw fail(HttpStatus.UNAUTHORIZED,"Sign in required");var rows=db.query("select a.id,a.role from app_v2.sessions s join app_v2.accounts a on a.id=s.account_id where s.token_hash=? and s.expires_at>now()",(r,n)->new User(r.getObject(1,UUID.class),r.getString(2)),hash(t));if(rows.isEmpty())throw fail(HttpStatus.UNAUTHORIZED,"Sign in required");return rows.getFirst();}
 private User admin(HttpServletRequest req){User u=user(req);if(!u.role.equals("SUPER_ADMIN"))throw fail(HttpStatus.FORBIDDEN,"Super Admin only");return u;}
 private User student(HttpServletRequest req){User u=user(req);if(!u.role.equals("STUDENT"))throw fail(HttpStatus.FORBIDDEN,"Student only");checkAccess(u);if(!Boolean.TRUE.equals(db.queryForObject("select onboarding_complete from app_v2.profiles where account_id=?",Boolean.class,u.id)))throw fail(HttpStatus.FORBIDDEN,"Complete your profile first");return u;}
 private void mutation(HttpServletRequest req){if(!"ratvion".equals(req.getHeader("X-Ratvion-Request")))throw fail(HttpStatus.FORBIDDEN,"Invalid request");}
 private void cookie(HttpServletResponse res,String token,long age){res.addHeader("Set-Cookie",ResponseCookie.from("ratvion_session",token).httpOnly(true).secure(secureCookie).sameSite("Lax").path("/").maxAge(age).build().toString());}
 private void limit(String key){limit(key,12);}
 private synchronized void limit(String key,int budget){long now=System.currentTimeMillis();attempts.entrySet().removeIf(x->now-x.getValue()[0]>60000);if(attempts.size()>10000)throw fail(HttpStatus.TOO_MANY_REQUESTS,"Try again later");long[] a=attempts.computeIfAbsent(key,k->new long[]{now,0});if(++a[1]>budget)throw fail(HttpStatus.TOO_MANY_REQUESTS,"Try again in one minute");}
 @org.springframework.beans.factory.annotation.Autowired
 org.springframework.mail.javamail.JavaMailSender mail;
 @Value("${codevia.origin:http://localhost:3001}") String origin;
 @Value("${codevia.sender:accounts@codefledge.local}") String sender;
 record Reset(String token,String password){}
 @GetMapping("/features")
 Map<String,Object> features(){return Map.of("emailRecovery",!localMailPlaceholder(),"placements",true);}
 @PostMapping("/forgot") Map<String,Object> forgot(@RequestBody Sign data,HttpServletRequest req){
  mutation(req);limit("forgot:"+req.getRemoteAddr());
  String email=email(data.email);
  limit("reset-email:"+hash(email));
  if(localMailPlaceholder())throw fail(HttpStatus.SERVICE_UNAVAILABLE,"Password reset email is unavailable. Please contact support.");
  tx.executeWithoutResult(status->{
  db.update("delete from app_v2.recovery where expires_at<=now()");
  var ids=db.queryForList("select id from app_v2.accounts where email=? and role in ('STUDENT','COLLEGE_ADMIN')",UUID.class,email);
  if(!ids.isEmpty()){
   byte[] bytes=new byte[32];random.nextBytes(bytes);
   String key=HexFormat.of().formatHex(bytes);
   db.update("insert into app_v2.recovery(account_id,digest,expires_at) values (?,?,now()+interval '15 minutes') on conflict(account_id) do update set digest=excluded.digest,expires_at=excluded.expires_at,requested_at=clock_timestamp()",ids.getFirst(),hash(key));
   var msg=new org.springframework.mail.SimpleMailMessage();
   msg.setFrom(sender);msg.setTo(email);msg.setSubject("Reset your CodeFledge password");
   msg.setText("Open this link within 15 minutes to reset your password.\n"+origin+"/#reset="+key+"\nIgnore this email if you did not request it.");
   event(ids.getFirst(),"RESET_REQUEST");
   mail.send(msg);
  }
  });
  return Map.of("ok",true);
 }
 @PostMapping("/reset") Map<String,Object> reset(@RequestBody Reset data,HttpServletRequest req){
  mutation(req);limit("reset:"+req.getRemoteAddr());
  validatePassword(data.password);
  tx.executeWithoutResult(s->{
   var ids=db.queryForList("delete from app_v2.recovery where digest=? and expires_at>now() returning account_id",UUID.class,hash(str(data.token,64)));
   if(ids.isEmpty())throw fail(HttpStatus.BAD_REQUEST,"Expired or invalid link. Request a new one.");
   db.update("update app_v2.accounts set password_hash=?,password_changed_at=clock_timestamp() where id=?",bcrypt.encode(data.password),ids.getFirst());
   db.update("delete from app_v2.sessions where account_id=?",ids.getFirst());
   event(ids.getFirst(),"PASSWORD_RESET");
  });
  return Map.of("ok",true);
 }
 private User learner(HttpServletRequest req){
  User u=user(req);
  if(!u.role.equals("STUDENT"))throw fail(HttpStatus.FORBIDDEN,"Student only");
  checkAccess(u);return u;
 }
 @GetMapping("/setup/options") Map<String,Object> setupOptions(HttpServletRequest req){
  learner(req);return Map.of("lists",StudentSetup.options,"year",StudentSetup.year());
 }
 @GetMapping("/setup/postal/{pin}") List<StudentSetup.Office> postal(@PathVariable String pin,HttpServletRequest req){
  learner(req);return StudentSetup.offices(pin);
 }
 @PostMapping("/setup") Map<String,Object> setup(@RequestBody JsonNode data,HttpServletRequest req){
  mutation(req);User u=learner(req);
  int step=data.path("step").asInt(-1);
  if(step<1||step>5)throw StudentSetup.invalid("Invalid step.");
  var form=new StudentSetup(data.path("values"));
  form.validate(step);
  if(step>=5)validateLinks(form);
  if(db.update("update app_v2.profiles set setup_draft=?,updated_at=now() where account_id=? and not onboarding_complete",str(data.toString(),12000),u.id)!=1)
   throw fail(HttpStatus.CONFLICT,"Profile already completed. Refresh this page.");
  return Map.of("ok",true);
 }
 private void validateLinks(StudentSetup f){
  String github=link(f.get("github"));
  if(!github.isEmpty()&&!github.matches("https://(www[.])?github[.]com/[a-zA-Z0-9-]{1,39}/?"))throw StudentSetup.invalid("Use a GitHub profile URL.");
  link(f.get("portfolio"));opt(f.get("bio"),1000);
 }
 @PostMapping("/setup/finish") Map<String,Object> finish(@RequestBody JsonNode data,HttpServletRequest req){
  mutation(req);User u=learner(req);
  if(!data.path("confirmed").isBoolean()||!data.path("confirmed").booleanValue())throw StudentSetup.invalid("Confirm your details before saving.");
  var f=new StudentSetup(data.path("values"));f.validate(5);validateLinks(f);
  var o=f.address();
  String college=(String)membership(u.id).getOrDefault("name",f.get("college"));
  tx.executeWithoutResult(s->{
   db.update("""
    update app_v2.profiles set name=?,college=?,course=?,graduation_year=?,skills=?,bio=?,city=?,specialty=?,experience=?,goal=?,weekly=?,portfolio=?,github=?,setup_draft=null,onboarding_complete=true,updated_at=now() where account_id=?
    """,f.get("name"),college,f.choice("course"),Integer.valueOf(f.get("graduationYear")),f.multi("skills"),f.get("bio"),f.get("city"),f.choice("specialty"),f.get("experience"),f.get("goal"),Integer.valueOf(f.get("weekly")),f.get("portfolio"),f.get("github"),u.id);
   db.update("""
    insert into app_v2.student_details(account_id,mobile,pin,office,taluk,district,state,locality_type,university,enrollment_year,semester,interests)
    values(?,?,?,?,?,?,?,?,?,?,?,string_to_array(?,', '))
    on conflict(account_id) do update set mobile=excluded.mobile,pin=excluded.pin,office=excluded.office,taluk=excluded.taluk,
    district=excluded.district,state=excluded.state,locality_type=excluded.locality_type,university=excluded.university,
    enrollment_year=excluded.enrollment_year,semester=excluded.semester,interests=excluded.interests,confirmed_at=now()
    """,u.id,f.get("mobile"),o.pin(),o.office(),o.taluk(),o.district(),o.state(),f.choice("localityType"),f.get("university"),Integer.valueOf(f.get("enrollmentYear")),Integer.valueOf(f.get("semester")),f.multi("interests"));
  });
  return me(req);
 }
 private String link(String value){
  String v=opt(value,300);
  if(!v.isEmpty()){
   try{URI uri=URI.create(v);if(!"https".equals(uri.getScheme())||uri.getHost()==null)throw new IllegalArgumentException();}
   catch(IllegalArgumentException ex){throw fail(HttpStatus.BAD_REQUEST,"Use a valid https link");}
  }
  return v;
 }
 private final String dummyHash=bcrypt.encode(UUID.randomUUID().toString());
 private String email(String raw){
  String value=str(raw,254).toLowerCase(Locale.ROOT);
  if(value.length()>254||!value.matches("^[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@[a-z0-9-]+(?:[.][a-z0-9-]+)+$"))
   throw fail(HttpStatus.BAD_REQUEST,"Enter a valid email address.");
  return value;
 }
 private void validatePassword(String password){
  if(password==null||password.isBlank()||password.codePointCount(0,password.length())<8||password.getBytes(StandardCharsets.UTF_8).length>72)
   throw fail(HttpStatus.BAD_REQUEST,"Use at least 8 characters and no more than 72 UTF-8 bytes.");
 }
 private void event(UUID id,String type){
  db.update("insert into app_v2.auth_events(account_id,event_type) values (?,?)",id,type);
 }
 private String newSession(UUID id,String type){
  byte[] bytes=new byte[32];random.nextBytes(bytes);
  String value=HexFormat.of().formatHex(bytes);
  db.update("delete from app_v2.sessions where expires_at<=now()");
  db.update("insert into app_v2.sessions(token_hash,account_id) values (?,?)",hash(value),id);
  db.update("update app_v2.accounts set last_login_at=clock_timestamp() where id=?",id);
  event(id,type);
  return value;
 }
 @PostMapping("/signup")
 Map<String,Object> signup(@RequestBody Sign data,HttpServletRequest req,HttpServletResponse res){
  mutation(req);limit("signup:"+req.getRemoteAddr(),120);
  String address=email(data.email),name=str(data.name,100);
  limit("signup-email:"+hash(address));
  validatePassword(data.password);
  String encoded=bcrypt.encode(data.password);
  String value=tx.execute(s->{
   var ids=db.queryForList("insert into app_v2.accounts(email,password_hash) values (?,?) on conflict(email) do nothing returning id",UUID.class,address,encoded);
   if(ids.isEmpty())throw fail(HttpStatus.CONFLICT,"Unable to create account. Try signing in or resetting your password.");
   UUID id=ids.getFirst();
   db.update("insert into app_v2.profiles(account_id,name) values (?,?)",id,name);
   if(data.collegeId!=null)registerRequest(id,data.collegeId);
   return newSession(id,"SIGNUP");
  });
  cookie(res,value,604800);
  return Map.of("ok",true);
 }
 @PostMapping("/login")
 Map<String,Object> login(@RequestBody Sign data,HttpServletRequest req,HttpServletResponse res){
  mutation(req);String address=email(data.email);
  limit("login:"+hash(address));limit("login-ip:"+req.getRemoteAddr(),180);
  var invalid=fail(HttpStatus.UNAUTHORIZED,"Incorrect email or password.");
  if(data.password==null||data.password.getBytes(StandardCharsets.UTF_8).length>72)throw invalid;
  var hashes=db.queryForList("select password_hash from app_v2.accounts where email=?",String.class,address);
  String candidate=hashes.isEmpty()?dummyHash:hashes.getFirst();
  if(!bcrypt.matches(data.password,candidate)||hashes.isEmpty())throw invalid;
  String value=tx.execute(s->{
   // A concurrent password change must invalidate an earlier password check.
   var ids=db.queryForList("select id from app_v2.accounts where email=? and password_hash=? for update",UUID.class,address,candidate);
   if(ids.isEmpty())throw invalid;
   return newSession(ids.getFirst(),"LOGIN");
  });
  cookie(res,value,604800);
  return Map.of("ok",true);
 }
 record PasswordChange(String currentPassword,String newPassword){}
 @PostMapping("/account/password")
 Map<String,Object> changePassword(@RequestBody PasswordChange change,HttpServletRequest req,HttpServletResponse res){
  mutation(req);User u=user(req);limit("change:"+u.id);
  validatePassword(change.newPassword);
  String old=db.queryForObject("select password_hash from app_v2.accounts where id=?",String.class,u.id);
  if(change.currentPassword==null||change.currentPassword.getBytes(StandardCharsets.UTF_8).length>72||!bcrypt.matches(change.currentPassword,old))
   throw fail(HttpStatus.BAD_REQUEST,"Check your current password.");
  if(change.currentPassword.equals(change.newPassword))throw fail(HttpStatus.BAD_REQUEST,"Choose a different password.");
  String encoded=bcrypt.encode(change.newPassword);
  tx.executeWithoutResult(s->{
   if(db.update("update app_v2.accounts set password_hash=?,password_changed_at=clock_timestamp() where id=? and password_hash=?",encoded,u.id,old)!=1)
    throw fail(HttpStatus.CONFLICT,"Your password has changed. Please sign in again.");
   db.update("delete from app_v2.recovery where account_id=?",u.id);
   db.update("delete from app_v2.sessions where account_id=?",u.id);
   event(u.id,"PASSWORD_RESET");
  });
  cookie(res,"",0);
  return Map.of("ok",true);
 }
 @PostMapping("/logout")
 Map<String,Object> logout(HttpServletRequest req,HttpServletResponse res){
  mutation(req);
  tx.executeWithoutResult(s->{
   var ids=db.queryForList("delete from app_v2.sessions where token_hash=? returning account_id",UUID.class,hash(token(req)));
   if(!ids.isEmpty())event(ids.getFirst(),"LOGOUT");
  });
  cookie(res,"",0);
  return Map.of("ok",true);
 }
 @GetMapping("/me") Map<String,Object> me(HttpServletRequest req){User u=user(req);var result=db.queryForMap("select a.id,a.email,a.role,p.name,p.college,p.course,p.graduation_year,p.skills,p.bio,p.city,p.specialty,p.experience,p.goal,p.weekly,p.portfolio,p.github,p.setup_draft,p.onboarding_complete,d.mobile,d.pin,d.office,d.taluk,d.district,d.state,d.locality_type,d.university,d.enrollment_year,d.semester,array_to_string(d.interests,', ') interests from app_v2.accounts a join app_v2.profiles p on p.account_id=a.id left join app_v2.student_details d on d.account_id=a.id where a.id=?",u.id);if(u.role.equals("STUDENT"))result.put("membership",membership(u.id));return result;}
 @PostMapping("/profile") Map<String,Object> profile(HttpServletRequest req){
  mutation(req);learner(req);throw StudentSetup.invalid("Use the full student profile form.");
 }
 @GetMapping("/catalog") List<Map<String,Object>> catalog(){return db.queryForList("select title,topic,difficulty from app_v2.problems where status='Published' order by title");}
 @GetMapping("/dashboard") Map<String,Object> dashboard(HttpServletRequest req){
  User u=student(req);
  var result=new LinkedHashMap<>(db.queryForMap("""
   with solved_dates as (
    select problem_id,min(created_at) filter(where verdict='Accepted') as solved_at
    from app_v2.submissions where account_id=? group by problem_id
   )
   select count(solved_at) solved,count(*) attempted,
    count(*) filter(where solved_at >= (date_trunc('week',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')) as this_week,
    (select count(*) from app_v2.problems where status='Published') problems,
    (select count(*) from app_v2.applications where account_id=?) applications
   from solved_dates
   """,u.id,u.id));
  result.put("activity",db.queryForList("""
   with days as (select (now() at time zone 'Asia/Kolkata')::date - generate_series(0,6) as day)
   select days.day::text as day,count(p.problem_id) as problems from days
   left join app_v2.practice_days p on p.account_id=? and p.practice_date=days.day
   group by days.day order by days.day
   """,u.id));
  result.put("recent",db.queryForList("""
   select p.id,p.title,d.language from app_v2.drafts d join app_v2.problems p on p.id=d.problem_id
   where d.account_id=? and p.status='Published'
   order by d.updated_at desc limit 1
   """,u.id));
  return result;
 }
 @GetMapping("/problems") List<Map<String,Object>> problems(HttpServletRequest req){User u=student(req);return db.queryForList("select p.id,p.title,p.difficulty,p.topic,exists(select 1 from app_v2.submissions s where s.problem_id=p.id and s.account_id=? and verdict='Accepted') solved from app_v2.problems p where p.status='Published' order by p.created_at,p.title",u.id);}
 @GetMapping("/problems/{id}") Map<String,Object> problem(@PathVariable UUID id,HttpServletRequest req){User u=student(req);var rows=db.queryForList("select id,title,difficulty,topic,statement,input_format,output_format,constraints_text,hints from app_v2.problems where id=? and status='Published'",id);if(rows.isEmpty())throw fail(HttpStatus.NOT_FOUND,"Problem not found");var p=new LinkedHashMap<>(rows.getFirst());p.put("examples",db.queryForList("select stdin,expected from app_v2.test_cases where problem_id=? and not hidden order by id",id));var draft=db.queryForList("select source from app_v2.drafts where account_id=? and problem_id=? and language='javascript'",u.id,id);p.put("draft",draft.isEmpty()?"":draft.getFirst().get("source"));p.put("drafts",db.queryForList("select language,source from app_v2.drafts where account_id=? and problem_id=?",u.id,id));p.put("editorial",Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from app_v2.submissions where account_id=? and problem_id=? and verdict='Accepted')",Boolean.class,u.id,id))?db.queryForObject("select editorial from app_v2.problems where id=?",String.class,id):"");p.put("submissions",db.queryForList("select id,verdict,passed,total,created_at,language from app_v2.submissions where account_id=? and problem_id=? order by created_at desc limit 30",u.id,id));return p;}
 @PostMapping("/draft")
 Map<String,Object> draft(@RequestBody Code c,HttpServletRequest req){
  mutation(req);User u=student(req);published(c.problemId);String lang=language(c.language);
  if(c.source==null||c.source.length()>50000||c.source.indexOf(0)>=0)throw fail(HttpStatus.BAD_REQUEST,"Invalid code");
  tx.executeWithoutResult(s->saveDraft(u.id,c,lang));
  return Map.of("ok",true);
 }
 private void saveDraft(UUID student,Code c,String lang){
  int changed=db.update("""
   insert into app_v2.drafts as d(account_id,problem_id,source,language) values (?,?,?,?)
   on conflict(account_id,problem_id,language) do update set source=excluded.source,updated_at=now()
   where d.source is distinct from excluded.source
   """,student,c.problemId,c.source,lang);
  if(changed>0&&!c.source.isBlank())db.update("""
    insert into app_v2.practice_days(account_id,practice_date,problem_id)
    values (?,(now() at time zone 'Asia/Kolkata')::date,?) on conflict do nothing
    """,student,c.problemId);
 }
 private String language(String lang){String l=lang==null?"javascript":lang;if(!Set.of("javascript","java","python","cpp").contains(l))throw fail(HttpStatus.BAD_REQUEST,"Unsupported language");return l;}
 private void published(UUID id){if(id==null||!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from app_v2.problems where id=? and status='Published')",Boolean.class,id)))throw fail(HttpStatus.NOT_FOUND,"Problem unavailable");}
 private JsonNode execute(String code,String input,String expected){try{var payload=new HashMap<String,Object>();payload.put("language_id",63);payload.put("source_code",code);payload.put("stdin",input);payload.put("enable_network",false);payload.put("cpu_time_limit",2);if(expected!=null)payload.put("expected_output",expected);var r=http.send(HttpRequest.newBuilder(URI.create(runner+"/submissions?wait=true")).timeout(Duration.ofSeconds(7)).header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload))).build(),HttpResponse.BodyHandlers.ofString());if(r.statusCode()!=200)throw new IllegalStateException();return json.readTree(r.body());}catch(Exception e){throw fail(HttpStatus.SERVICE_UNAVAILABLE,"Code runner unavailable");}}
 private String verdict(int id){return switch(id){case 3->"Accepted";case 4->"Wrong answer";case 5->"Time limit";case 6->"Compilation error";case 7->"Output limit";case 11->"Runtime error";default->"Execution error";};}
 @Value("${ratvion.simple.native:}") String nativeUrl;
 @GetMapping("/languages") Map<String,Object> languages(HttpServletRequest req){
  student(req);
  List<String> enabled=new ArrayList<>();
  if(!runner.isBlank())try{
   var check=http.send(HttpRequest.newBuilder(URI.create(runner+"/health")).timeout(Duration.ofSeconds(3)).GET().build(),HttpResponse.BodyHandlers.discarding());
   if(check.statusCode()==200)enabled.add("javascript");
  }catch(InterruptedException e){Thread.currentThread().interrupt();}catch(Exception ignored){}
  if(!nativeUrl.isBlank())try{
   var response=http.send(HttpRequest.newBuilder(URI.create(nativeUrl+"/health")).timeout(Duration.ofSeconds(3)).GET().build(),HttpResponse.BodyHandlers.ofString());
   if(response.statusCode()==200)json.readTree(response.body()).path("languages").forEach(node->enabled.add(node.asText()));
  }catch(InterruptedException e){Thread.currentThread().interrupt();}catch(Exception ignored){}
  return Map.of("editor",List.of("javascript","java","python","cpp"),"execution",enabled);
 }
 private record Output(int status,String stdout,String stderr,long ms){}
 private List<Output> evaluate(Code c,String lang,List<String> inputs){
  var outputs=new ArrayList<Output>();
  if(lang.equals("javascript")){
   for(String input:inputs){
    long start=System.nanoTime();
    var r=execute(c.source,input,null);
    int status=r.path("status").path("id").asInt();
    outputs.add(new Output(status,r.path("stdout").asText(""),r.path("stderr").asText(""),(System.nanoTime()-start)/1000000));
    if(status!=3)break;
   }
   return outputs;
  }
  try{
   var payload=Map.of("language",lang,"source",c.source,"inputs",inputs);
   var request=HttpRequest.newBuilder(URI.create(nativeUrl+"/evaluate")).timeout(Duration.ofSeconds(50))
     .header("Content-Type","application/json").POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload))).build();
   var response=http.send(request,HttpResponse.BodyHandlers.ofString());
   if(response.statusCode()==200){
    for(var r:json.readTree(response.body()).path("results")){
     outputs.add(new Output(r.path("status").asInt(),r.path("stdout").asText(""),r.path("stderr").asText(""),r.path("ms").asLong()));
    }
    if(!outputs.isEmpty() && (outputs.size()==inputs.size() || outputs.size()<inputs.size() && outputs.getLast().status!=3))return outputs;
   }
  }catch(InterruptedException e){Thread.currentThread().interrupt();}catch(Exception ignored){}
  throw fail(HttpStatus.SERVICE_UNAVAILABLE,"Compiler service unavailable. Check the judge container.");
 }
 private String normalized(String value){return value.replace("\r\n","\n").stripTrailing();}
 @PostMapping("/run") Map<String,Object> run(@RequestBody Code c,HttpServletRequest req){return judge(c,req,"custom");}
 @PostMapping("/run-samples") Map<String,Object> samples(@RequestBody Code c,HttpServletRequest req){return judge(c,req,"sample");}
 @PostMapping("/submit") Map<String,Object> submit(@RequestBody Code c,HttpServletRequest req){return judge(c,req,"submit");}
 private Map<String,Object> judge(Code c,HttpServletRequest req,String mode){
  mutation(req);User u=student(req);published(c.problemId);
  String lang=language(c.language);
  if(c.source==null||c.source.isBlank()||c.source.length()>50000||c.source.indexOf(0)>=0)throw fail(HttpStatus.BAD_REQUEST,"Invalid source");
  if(c.input!=null&&c.input.length()>20000)throw fail(HttpStatus.BAD_REQUEST,"Input too large");
  if(lang.equals("javascript")?runner.isBlank():nativeUrl.isBlank())
   throw fail(HttpStatus.SERVICE_UNAVAILABLE,"Server judging is unavailable. You can still save your work.");
  limit("run:"+u.id);
  if(!judging.tryAcquire())throw fail(HttpStatus.TOO_MANY_REQUESTS,"Runner busy");
  try{
   if(mode.equals("custom")){
    var r=evaluate(c,lang,List.of(c.input==null?"":c.input)).getFirst();
    return Map.of("verdict",verdict(r.status),"output",r.stdout,"error",r.stderr,"ms",r.ms);
   }
   boolean submit=mode.equals("submit");
   var cases=db.queryForList("select stdin,expected from app_v2.test_cases where problem_id=? and (? or not hidden) order by id",c.problemId,submit);
   if(cases.isEmpty())throw fail(HttpStatus.NOT_FOUND,"No test cases");
   var outputs=evaluate(c,lang,cases.stream().map(t->(String)t.get("stdin")).toList());
   List<Map<String,Object>> results=new ArrayList<>();
   int passed=0,status=3;long ms=0;
   for(int i=0;i<outputs.size();i++){
    var r=outputs.get(i);ms+=r.ms;
    String expected=(String)cases.get(i).get("expected");
    int outcome=r.status==3&&!normalized(r.stdout).equals(normalized(expected))?4:r.status;
    if(outcome==3)passed++;else if(status==3)status=outcome;
    if(!submit)results.add(Map.of("verdict",verdict(outcome),"expected",expected,"output",r.stdout,"error",r.stderr,"ms",r.ms));
    if(submit&&outcome!=3)break;
   }
   String v=verdict(status);
   if(!submit)return Map.of("verdict",v,"passed",passed,"total",cases.size(),"cases",results,"ms",ms);
   int score=passed;
   tx.executeWithoutResult(transaction->{
    db.update("insert into app_v2.submissions(account_id,problem_id,source,verdict,passed,total,language) values (?,?,?,?,?,?,?)",u.id,c.problemId,c.source,v,score,cases.size(),lang);
    saveDraft(u.id,c,lang);
   });
   return Map.of("verdict",v,"passed",score,"total",cases.size(),"ms",ms,"error",status==6&&!lang.equals("javascript")?outputs.getFirst().stderr:"");
  }finally{judging.release();}
 }
 private static final String OPEN_DRIVE="d.closed_at is null and d.deadline >= (now() at time zone 'Asia/Kolkata')::date";
 private static final String STUDENT_SCOPE="""
  (d.college_id is null or exists(select 1 from app_v2.college_requests r
    where r.college_id=d.college_id and r.student_id=? and r.status='Approved'))
  """;
 @GetMapping("/drives")
 List<Map<String,Object>> drives(HttpServletRequest req){
  User u=student(req);
  return db.queryForList("""
    select d.id,d.company,d.title,d.location,d.type,d.description,d.deadline,c.name campus,
           a.status,a.created_at applied_at,a.next_step,a.reviewed_at
    from app_v2.drives d left join app_v2.colleges c on c.id=d.college_id
    left join app_v2.applications a on a.drive_id=d.id and a.account_id=?
    where a.id is not null or (
    """+OPEN_DRIVE+" and "+STUDENT_SCOPE+") order by d.deadline,d.id",u.id,u.id);
 }
 @PostMapping("/drives/{id}/apply")
 Map<String,Object> apply(@PathVariable UUID id,HttpServletRequest req){
  mutation(req);User u=student(req);
  int n=db.update("with eligible as (select d.id from app_v2.drives d where d.id=? and "+OPEN_DRIVE+" and "+STUDENT_SCOPE+"""
    for share)
    insert into app_v2.applications(account_id,drive_id) select ?,id from eligible
    on conflict(account_id,drive_id) do nothing
    """,id,u.id,u.id);
  if(n==0)throw fail(HttpStatus.CONFLICT,"Already applied or drive unavailable.");
  return Map.of("ok",true);
 }
 @GetMapping("/admin/placements")
 Map<String,Object> placements(HttpServletRequest req){
  User u=reviewer(req);boolean all=u.role.equals("SUPER_ADMIN");
  return Map.of("colleges",db.queryForList("select id,name,code from app_v2.colleges where ? or admin_id=? order by name",all,u.id),
   "drives",db.queryForList("select d.*,c.name campus,("+OPEN_DRIVE+") as accepting from app_v2.drives d left join app_v2.colleges c on c.id=d.college_id where ? or c.admin_id=? order by d.created_at desc",all,u.id),
   "applications",db.queryForList("""
    select a.id,a.drive_id,a.status,a.created_at,a.next_step,a.revision,p.name,p.course,p.graduation_year,p.college,b.email
    from app_v2.applications a join app_v2.drives d on d.id=a.drive_id
    left join app_v2.colleges c on c.id=d.college_id join app_v2.accounts b on b.id=a.account_id
    join app_v2.profiles p on p.account_id=a.account_id
    where ? or c.admin_id=? order by a.created_at desc
    """,all,u.id));
 }
 @PostMapping("/admin/drives")
 Map<String,Object> createDrive(@RequestBody Drive d,HttpServletRequest req){
  mutation(req);User u=reviewer(req);
  if(d.deadline==null||d.deadline.isBefore(LocalDate.now(ZoneId.of("Asia/Kolkata")))||d.type==null||!Set.of("Internship","Full-time").contains(d.type))
   throw fail(HttpStatus.BAD_REQUEST,"Check the deadline and job type.");
  UUID campus=d.collegeId;
  if(!u.role.equals("SUPER_ADMIN")){
   var ids=db.queryForList("select id from app_v2.colleges where admin_id=?",UUID.class,u.id);
   if(ids.size()!=1||(campus!=null&&!campus.equals(ids.getFirst())))throw fail(HttpStatus.FORBIDDEN,"Choose your own college.");
   campus=ids.getFirst();
  }
  if(campus!=null&&db.queryForList("select id from app_v2.colleges where id=?",campus).isEmpty())throw fail(HttpStatus.BAD_REQUEST,"Select a valid college.");
  UUID id=db.queryForObject("insert into app_v2.drives(company,title,location,type,description,deadline,college_id,published_by) values (?,?,?,?,?,?,?,?) returning id",UUID.class,
    str(d.company,100),str(d.title,120),str(d.location,100),d.type,str(d.description,4000),d.deadline,campus,u.id);
  return Map.of("ok",true,"id",id);
 }
 @PostMapping("/admin/drives/{id}/close")
 Map<String,Object> closeDrive(@PathVariable UUID id,HttpServletRequest req){
  mutation(req);User u=reviewer(req);
  if(db.update("update app_v2.drives set closed_at=now() where id=? and closed_at is null and (? or college_id in (select id from app_v2.colleges where admin_id=?))",id,u.role.equals("SUPER_ADMIN"),u.id)==0)
   throw fail(HttpStatus.NOT_FOUND,"Drive unavailable.");
  return Map.of("ok",true);
 }
 record Review(String status,String nextStep,Integer revision){}
 @PostMapping("/admin/applications/{id}")
 Map<String,Object> update(@PathVariable UUID id,@RequestBody Review s,HttpServletRequest req){
  mutation(req);User u=reviewer(req);
  if(s.status==null||!Set.of("Applied","Shortlisted","Interview","Selected","Rejected").contains(s.status))
   throw fail(HttpStatus.BAD_REQUEST,"Invalid status");
  int n=db.update("""
   update app_v2.applications a set status=?,next_step=?,reviewed_at=now(),reviewed_by=?,revision=revision+1
   from app_v2.drives d left join app_v2.colleges c on c.id=d.college_id
   where a.drive_id=d.id and a.id=? and (? or c.admin_id=?) and a.revision=?
   """,s.status,s.nextStep==null||s.nextStep.isBlank()?null:str(s.nextStep,500),u.id,id,u.role.equals("SUPER_ADMIN"),u.id,s.revision==null?0:s.revision);
  if(n==0)throw fail(HttpStatus.CONFLICT,"Application unavailable or changed. Refresh before reviewing.");
  return Map.of("ok",true);
 }
 @GetMapping("/admin") Map<String,Object> overview(HttpServletRequest req){admin(req);return Map.of("students",db.queryForList("select a.id,a.email,p.name,p.college,p.course,p.onboarding_complete from app_v2.accounts a join app_v2.profiles p on p.account_id=a.id where a.role='STUDENT' order by a.created_at desc"),"drives",db.queryForList("select * from app_v2.drives order by created_at desc"),"applications",db.queryForList("select a.id,a.status,p.name,d.title,d.company from app_v2.applications a join app_v2.profiles p on p.account_id=a.account_id join app_v2.drives d on d.id=a.drive_id order by a.created_at desc"),"problems",db.queryForList("select id,title,difficulty,status from app_v2.problems order by created_at desc"));}
 private void validateProblem(Problem p){
  if(p.difficulty==null||!Set.of("Easy","Medium","Hard").contains(p.difficulty)||p.tests==null||p.tests.size()<2||p.tests.size()>10||p.tests.stream().anyMatch(Objects::isNull)||p.tests.stream().noneMatch(Test::hidden)||p.tests.stream().allMatch(Test::hidden))throw fail(HttpStatus.BAD_REQUEST,"Add public and hidden tests (2-10 total)");
  for(var t:p.tests)if(t.input==null||t.expected==null||t.input.length()>20000||t.expected.length()>16000)throw fail(HttpStatus.BAD_REQUEST,"Invalid test case");
 }
 private void storeTests(UUID id,List<Test> tests){for(var t:tests)db.update("insert into app_v2.test_cases(problem_id,stdin,expected,hidden) values (?,?,?,?)",id,t.input,t.expected,t.hidden);}
 @PostMapping("/admin/problems") Map<String,Object> createProblem(@RequestBody Problem p,HttpServletRequest req){
  mutation(req);admin(req);validateProblem(p);
  UUID id=tx.execute(s->{UUID key=db.queryForObject("insert into app_v2.problems(title,difficulty,topic,statement,input_format,output_format,constraints_text,hints,editorial,status) values (?,?,?,?,?,?,?,?,?,'Draft') returning id",UUID.class,str(p.title,100),p.difficulty,str(p.topic,60),str(p.statement,4000),str(p.inputFormat,1000),str(p.outputFormat,1000),str(p.constraints,1000),opt(p.hints,4000),opt(p.editorial,10000));storeTests(key,p.tests);return key;});
  return Map.of("id",Objects.requireNonNull(id));
 }
 @GetMapping("/admin/problems/{id}") Map<String,Object> adminProblem(@PathVariable UUID id,HttpServletRequest req){admin(req);var rows=db.queryForList("select * from app_v2.problems where id=?",id);if(rows.isEmpty())throw fail(HttpStatus.NOT_FOUND,"Problem not found");var p=new LinkedHashMap<>(rows.getFirst());p.put("tests",db.queryForList("select stdin as input,expected,hidden from app_v2.test_cases where problem_id=? order by id",id));return p;}
 @PostMapping("/admin/problems/{id}/edit") Map<String,Object> editProblem(@PathVariable UUID id,@RequestBody Problem p,HttpServletRequest req){
  mutation(req);admin(req);validateProblem(p);tx.executeWithoutResult(s->{if(db.update("update app_v2.problems set title=?,difficulty=?,topic=?,statement=?,input_format=?,output_format=?,constraints_text=?,hints=?,editorial=? where id=? and status='Draft'",str(p.title,100),p.difficulty,str(p.topic,60),str(p.statement,4000),str(p.inputFormat,1000),str(p.outputFormat,1000),str(p.constraints,1000),opt(p.hints,4000),opt(p.editorial,10000),id)==0)throw fail(HttpStatus.CONFLICT,"Only drafts can be edited");db.update("delete from app_v2.test_cases where problem_id=?",id);storeTests(id,p.tests);});return Map.of("ok",true);
 }
 @PostMapping("/admin/problems/{id}/status") Map<String,Object> problemStatus(@PathVariable UUID id,@RequestBody Status status,HttpServletRequest req){
  mutation(req);admin(req);if(status.status==null||!Set.of("Published","Archived").contains(status.status))throw fail(HttpStatus.BAD_REQUEST,"Invalid status");tx.executeWithoutResult(s->{var rows=db.queryForList("select status from app_v2.problems where id=? for update",id);if(rows.isEmpty())throw fail(HttpStatus.NOT_FOUND,"Problem not found");String current=(String)rows.getFirst().get("status");if(current.equals("Draft")&&status.status.equals("Published")&&db.queryForObject("select count(*) from app_v2.test_cases where problem_id=? and not hidden",Integer.class,id)>0&&db.queryForObject("select count(*) from app_v2.test_cases where problem_id=? and hidden",Integer.class,id)>0||current.equals("Published")&&status.status.equals("Archived")||current.equals("Archived")&&status.status.equals("Published")){db.update("update app_v2.problems set status=? where id=?",status.status,id);}else throw fail(HttpStatus.CONFLICT,"Invalid status transition");});return Map.of("ok",true);
 }
}
