package com.ratvion.platform;

import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/arena")
class ArenaController {
 final JdbcTemplate db;final Access access;final JudgeWorker worker;
 ArenaController(JdbcTemplate db,Access access,JudgeWorker worker){this.db=db;this.access=access;this.worker=worker;}
 record Draft(@NotNull Integer languageId,@NotNull @Size(max=50000) String source){}
 record Bookmark(boolean saved){}
 record Run(@NotNull UUID problemId,@NotNull Integer languageId,@NotBlank @Size(max=50000) String source,@NotNull @Size(max=20000) String stdin){}
 void student(Authentication a){access.require(a,"STUDENT");}
 void published(UUID id){if(!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from coding.problems where id=? and published)",Boolean.class,id)))throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Problem unavailable");}
 void language(int id){if(!Set.of(50,54,62,71,63).contains(id))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Unsupported language");}
 @GetMapping("/problems") Map<String,Object> problems(Authentication a,@RequestParam(defaultValue="") String q,@RequestParam(defaultValue="ALL") String difficulty,@RequestParam(defaultValue="ALL") String progress,@RequestParam(defaultValue="") String topic,@RequestParam(defaultValue="false") boolean bookmarked,@RequestParam(defaultValue="0") int page){
  student(a);if(q.length()>150||topic.length()>60||!Set.of("ALL","EASY","MEDIUM","HARD").contains(difficulty)||!Set.of("ALL","SOLVED","ATTEMPTED","TODO").contains(progress)||page<0||page>10000)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
  String base="""
   with items as (
    select p.id,p.title,p.difficulty,coalesce((select string_agg(t.topic,', ' order by t.topic) from coding.problem_topics t where t.problem_id=p.id),'') as topics,
    exists(select 1 from coding.bookmarks b where b.problem_id=p.id and b.subject=?) as bookmarked,
    case when exists(select 1 from coding.submissions s where s.problem_id=p.id and s.subject=? and s.status='ACCEPTED') then 'SOLVED'
    when exists(select 1 from coding.submissions s where s.problem_id=p.id and s.subject=?) then 'ATTEMPTED' else 'TODO' end as progress
    from coding.problems p where p.published and (lower(p.title) like '%'||lower(?)||'%' or exists(select 1 from coding.problem_topics t where t.problem_id=p.id and lower(t.topic) like '%'||lower(?)||'%'))
      and (?='ALL' or p.difficulty=?) and (?='' or exists(select 1 from coding.problem_topics t where t.problem_id=p.id and t.topic=?))
   )
   """;
  String filter=" from items where (?='ALL' or progress=?) and (not ? or bookmarked)";
  Object[] args={a.getName(),a.getName(),a.getName(),q,q,difficulty,difficulty,topic,topic,progress,progress,bookmarked};
  Long total=db.queryForObject(base+"select count(*)"+filter,Long.class,args);
  var paging=new ArrayList<>(Arrays.asList(args));paging.add(page*15);
  var rows=db.queryForList(base+"select *"+filter+" order by case difficulty when 'EASY' then 1 when 'MEDIUM' then 2 else 3 end,title,id limit 15 offset ?",paging.toArray());
  return Map.of("items",rows,"total",Objects.requireNonNull(total),"page",page,"pageSize",15);
 }
 @GetMapping("/topics") List<String> topics(Authentication a){student(a);return db.queryForList("select distinct t.topic from coding.problem_topics t join coding.problems p on p.id=t.problem_id where p.published order by t.topic",String.class);}
 @GetMapping("/stats") Map<String,Object> stats(Authentication a){student(a);return db.queryForMap("""
 select (select count(*) from coding.problems where published) as total,
 (select count(distinct p.id) from coding.problems p join coding.submissions s on s.problem_id=p.id where p.published and s.subject=? and s.status='ACCEPTED') as solved,
 (select count(distinct problem_id) from coding.submissions where subject=?) as attempted,
 (select count(*) from coding.submissions where subject=?) as submissions,
 (select count(*) from coding.submissions where subject=? and status='ACCEPTED') as accepted,
 (select count(*) from coding.bookmarks where subject=?) as saved
 """,a.getName(),a.getName(),a.getName(),a.getName(),a.getName());}
 @GetMapping("/problems/{id}") Map<String,Object> detail(Authentication a,@PathVariable UUID id){student(a);published(id);
 var data=new LinkedHashMap<>(db.queryForMap("select id,title,statement,difficulty,input_format,output_format,constraints_text,exists(select 1 from coding.bookmarks where subject=? and problem_id=p.id) as bookmarked,exists(select 1 from coding.submissions where subject=? and problem_id=p.id and status='ACCEPTED') as solved from coding.problems p where id=?",a.getName(),a.getName(),id));
 data.put("topics",db.queryForList("select topic from coding.problem_topics where problem_id=? order by topic",String.class,id));
 data.put("examples",db.queryForList("select stdin,expected_output from coding.test_cases where problem_id=? and not hidden order by id",id));
 return data;}
 @GetMapping("/problems/{id}/editorial") Map<String,String> editorial(Authentication a,@PathVariable UUID id){student(a);published(id);
 if(!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from coding.submissions where subject=? and problem_id=? and status='ACCEPTED')",Boolean.class,a.getName(),id)))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"Solve the problem before reading the editorial");
 return Map.of("editorial",Objects.requireNonNull(db.queryForObject("select editorial from coding.problems where id=?",String.class,id)));}
 @PostMapping("/problems/{id}/bookmark") void bookmark(Authentication a,@PathVariable UUID id,@RequestBody Bookmark r){student(a);published(id);if(r.saved())db.update("insert into coding.bookmarks(subject,problem_id) values (?,?) on conflict do nothing",a.getName(),id);else db.update("delete from coding.bookmarks where subject=? and problem_id=?",a.getName(),id);}
 @GetMapping("/problems/{id}/drafts") List<Map<String,Object>> drafts(Authentication a,@PathVariable UUID id){student(a);published(id);return db.queryForList("select language_id,source,updated_at from coding.drafts where subject=? and problem_id=?",a.getName(),id);}
 @PostMapping("/problems/{id}/drafts") void draft(Authentication a,@PathVariable UUID id,@Valid @RequestBody Draft d){student(a);published(id);language(d.languageId());db.update("insert into coding.drafts(subject,problem_id,language_id,source) values (?,?,?,?) on conflict(subject,problem_id,language_id) do update set source=excluded.source,updated_at=now()",a.getName(),id,d.languageId(),d.source());}
 @GetMapping("/problems/{id}/submissions") List<Map<String,Object>> submissions(Authentication a,@PathVariable UUID id){student(a);published(id);return db.queryForList("select id,language_id,status,passed,total,created_at from coding.submissions where subject=? and problem_id=? order by created_at desc limit 100",a.getName(),id);}
 @GetMapping("/submissions/{id}") Map<String,Object> submission(Authentication a,@PathVariable UUID id){student(a);var rows=db.queryForList("select id,problem_id,language_id,status,passed,total,source,created_at from coding.submissions where id=? and subject=?",id,a.getName());if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);var data=new LinkedHashMap<>(rows.getFirst());data.put("cases",db.queryForList("select case_number,verdict from coding.submission_cases where submission_id=? order by case_number",id));return data;}
 @PostMapping("/runs") @Transactional Map<String,Object> run(Authentication a,@Valid @RequestBody Run r){student(a);published(r.problemId());language(r.languageId());if(!worker.supports(r.languageId()))throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Execution provider does not support this language");
 db.queryForObject("select pg_advisory_xact_lock(hashtext(?))::text",String.class,a.getName());
 if(db.queryForObject("select count(*) from coding.runs where subject=? and status in ('QUEUED','RUNNING')",Integer.class,a.getName())>=2)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Wait for existing runs");
 if(db.queryForObject("select count(*) from coding.runs where subject=? and created_at>now()-interval '1 minute'",Integer.class,a.getName())>=8)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,"Run limit reached");
 UUID id=db.queryForObject("insert into coding.runs(subject,problem_id,language_id,source,stdin) values (?,?,?,?,?) returning id",UUID.class,a.getName(),r.problemId(),r.languageId(),r.source(),r.stdin());return Map.of("id",Objects.requireNonNull(id),"status","QUEUED");}
 @GetMapping("/runs/{id}") Map<String,Object> runResult(Authentication a,@PathVariable UUID id){student(a);var rows=db.queryForList("select id,status,stdout,diagnostic,created_at from coding.runs where id=? and subject=?",id,a.getName());if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);return rows.getFirst();}
}
