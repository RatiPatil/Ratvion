package com.ratvion.platform;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
@RestController
@RequestMapping("/api/coding")
class CodingController {
 final JdbcTemplate db; final Access access; final JudgeWorker worker;
 CodingController(JdbcTemplate db,Access access,JudgeWorker worker){this.db=db;this.access=access;this.worker=worker;}
 record Problem(@NotBlank @Size(max=150) String title,@NotBlank @Size(max=12000) String statement,@NotBlank @Pattern(regexp="EASY|MEDIUM|HARD") String difficulty,@Size(max=2000) String inputFormat,@Size(max=2000) String outputFormat,@Size(max=2000) String constraintsText,@Size(max=12000) String editorial,@Size(max=10) List<@NotBlank @Size(max=60) String> topics){Problem(String title,String statement,String difficulty){this(title,statement,difficulty,null,null,null,null,null);}}
 record Test(@NotNull @Size(max=20000) String stdin,@NotNull @Size(max=20000) String expectedOutput,boolean hidden){}
 record Submission(@NotNull UUID problemId,@NotNull Integer languageId,@NotBlank @Size(max=50000) String source,UUID contestId){}
 void setter(Authentication a){if(!access.role(a,"PROBLEM_SETTER")&&!access.role(a,"SUPER_ADMIN"))access.deny();}
 void owned(Authentication a,UUID id){setter(a);if(!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from coding.problems where id=? and (author=? or ?))",Boolean.class,id,a.getName(),access.role(a,"SUPER_ADMIN"))))access.deny();}
 @GetMapping("/problems") List<Map<String,Object>> problems(Authentication a){return db.queryForList("select id,title,statement,difficulty,published from coding.problems where published or author=? or ? order by created_at desc",a.getName(),access.role(a,"SUPER_ADMIN"));}
 @PostMapping("/problems") @Transactional Map<String,Object> create(Authentication a,@Valid @RequestBody Problem p){setter(a);UUID id=db.queryForObject("insert into coding.problems(author,title,statement,difficulty,input_format,output_format,constraints_text,editorial) values (?,?,?,?,?,?,?,?) returning id",UUID.class,a.getName(),p.title(),p.statement(),p.difficulty(),Objects.toString(p.inputFormat(),""),Objects.toString(p.outputFormat(),""),Objects.toString(p.constraintsText(),""),Objects.toString(p.editorial(),""));if(p.topics()!=null)for(String topic:p.topics())db.update("insert into coding.problem_topics values (?,?) on conflict do nothing",id,topic.strip().toLowerCase(Locale.ROOT));return Map.of("id",Objects.requireNonNull(id));}
 @PostMapping("/problems/{id}/tests") @Transactional void test(Authentication a,@PathVariable UUID id,@Valid @RequestBody Test t){owned(a,id);db.queryForObject("select id from coding.problems where id=? for update",UUID.class,id);if(Boolean.TRUE.equals(db.queryForObject("select published from coding.problems where id=?",Boolean.class,id)))throw new ResponseStatusException(HttpStatus.CONFLICT,"Published problems are immutable");int n=db.queryForObject("select count(*) from coding.test_cases where problem_id=?",Integer.class,id);if(n>=20)throw new ResponseStatusException(HttpStatus.CONFLICT,"Maximum 20 tests");db.update("insert into coding.test_cases(problem_id,stdin,expected_output,hidden) values (?,?,?,?)",id,t.stdin(),t.expectedOutput(),t.hidden());}
 @PostMapping("/problems/{id}/publish") @Transactional void publish(Authentication a,@PathVariable UUID id){owned(a,id);db.queryForObject("select id from coding.problems where id=? for update",UUID.class,id);if(!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from coding.test_cases where problem_id=?)",Boolean.class,id)))throw new ResponseStatusException(HttpStatus.CONFLICT,"At least one test required");db.update("update coding.problems set published=true where id=?",id);}
 @GetMapping("/problems/{id}/examples") List<Map<String,Object>> examples(@PathVariable UUID id){return db.queryForList("select t.stdin,t.expected_output from coding.test_cases t join coding.problems p on p.id=t.problem_id where p.id=? and p.published and not t.hidden",id);}
 @PostMapping("/submissions") @Transactional Map<String,Object> submit(Authentication a,@Valid @RequestBody Submission s){
  access.require(a,"STUDENT");if(!worker.supports(s.languageId()))throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Execution provider does not support this language");
  if(!Set.of(50,54,62,71,63).contains(s.languageId()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported language");
  if(!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from coding.problems where id=? and published)",Boolean.class,s.problemId())))throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  db.queryForObject("select pg_advisory_xact_lock(hashtext(?))::text",String.class,a.getName());
  if(db.queryForObject("select count(*) from coding.submissions where subject=? and status in ('QUEUED','RUNNING')",Integer.class,a.getName())>=3)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
  if(db.queryForObject("select count(*) from coding.submissions where subject=? and created_at>now()-interval '1 minute'",Integer.class,a.getName())>=5)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Submission limit reached");
  if(s.contestId()!=null&&!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from coding.contests c join coding.contest_problems p on p.contest_id=c.id join coding.contest_registrations r on r.contest_id=c.id where c.id=? and p.problem_id=? and r.subject=? and c.published and now() between c.opens_at and c.closes_at)",Boolean.class,s.contestId(),s.problemId(),a.getName())))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Contest submission unavailable");
  UUID id=db.queryForObject("insert into coding.submissions(problem_id,subject,language_id,source,contest_id) values (?,?,?,?,?) returning id",UUID.class,s.problemId(),a.getName(),s.languageId(),s.source(),s.contestId());
  return Map.of("id",Objects.requireNonNull(id),"status","QUEUED");
 }
 @GetMapping("/submissions") List<Map<String,Object>> submissions(Authentication a){access.require(a,"STUDENT");return db.queryForList("select s.id,p.title,s.language_id,s.status,s.passed,s.total,s.created_at from coding.submissions s join coding.problems p on p.id=s.problem_id where s.subject=? order by s.created_at desc limit 100",a.getName());}
}
