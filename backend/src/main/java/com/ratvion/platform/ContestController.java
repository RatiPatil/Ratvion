package com.ratvion.platform;
import java.time.OffsetDateTime;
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
@RequestMapping("/api/contests")
class ContestController {
 final JdbcTemplate db;final Access access;
 ContestController(JdbcTemplate db,Access access){this.db=db;this.access=access;}
 record Contest(@NotBlank @Size(max=150) String title,@NotNull OffsetDateTime opensAt,@NotNull OffsetDateTime closesAt){}
 record Problem(@NotNull UUID problemId){}
 record Registration(@NotBlank @Size(max=40) @Pattern(regexp="[A-Za-z0-9 _-]+") String displayName){}
 void setter(Authentication a){if(!access.role(a,"SUPER_ADMIN")&&!access.role(a,"PROBLEM_SETTER"))access.deny();}
 void editable(Authentication a,UUID id){setter(a);var rows=db.queryForList("select published from coding.contests where id=? and (author=? or ?) for update",id,a.getName(),access.role(a,"SUPER_ADMIN"));if(rows.isEmpty())access.deny();if(Boolean.TRUE.equals(rows.getFirst().get("published")))throw new ResponseStatusException(HttpStatus.CONFLICT);}
 @GetMapping List<Map<String,Object>> list(Authentication a){return db.queryForList("select id,title,opens_at,closes_at,published from coding.contests where published or author=? or ? order by opens_at desc",a.getName(),access.role(a,"SUPER_ADMIN"));}
 @PostMapping Map<String,Object> create(Authentication a,@Valid @RequestBody Contest c){setter(a);if(!c.closesAt().isAfter(c.opensAt()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST);return Map.of("id",Objects.requireNonNull(db.queryForObject("insert into coding.contests(title,author,opens_at,closes_at) values (?,?,?,?) returning id",UUID.class,c.title(),a.getName(),c.opensAt(),c.closesAt())));}
 @PostMapping("/{id}/problems") @Transactional void problem(Authentication a,@PathVariable UUID id,@Valid @RequestBody Problem p){editable(a,id);if(!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from coding.problems where id=? and published)",Boolean.class,p.problemId())))throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Publish problem first");db.update("insert into coding.contest_problems values (?,?) on conflict do nothing",id,p.problemId());}
 @PostMapping("/{id}/publish") @Transactional void publish(Authentication a,@PathVariable UUID id){editable(a,id);if(db.queryForObject("select count(*) from coding.contest_problems where contest_id=?",Integer.class,id)==0)throw new ResponseStatusException(HttpStatus.CONFLICT);db.update("update coding.contests set published=true where id=?",id);}
 @PostMapping("/{id}/register") void register(Authentication a,@PathVariable UUID id,@Valid @RequestBody Registration r){access.require(a,"STUDENT");if(db.update("insert into coding.contest_registrations(contest_id,subject,display_name) select id,?,? from coding.contests where id=? and published and closes_at>now() on conflict(contest_id,subject) do nothing",a.getName(),r.displayName(),id)==0)throw new ResponseStatusException(HttpStatus.CONFLICT,"Registration unavailable or already registered");}
 @GetMapping("/{id}/problems") List<Map<String,Object>> problems(Authentication a,@PathVariable UUID id){return db.queryForList("select p.id,p.title,p.statement,p.difficulty from coding.contest_problems cp join coding.problems p on p.id=cp.problem_id join coding.contests c on c.id=cp.contest_id where c.id=? and c.published and c.opens_at<=now() and exists(select 1 from coding.contest_registrations r where r.contest_id=c.id and r.subject=?)",id,a.getName());}
 @GetMapping("/{id}/leaderboard") List<Map<String,Object>> leaderboard(@PathVariable UUID id){return db.queryForList("with first_accepted as (select contest_id,subject,problem_id,min(created_at) as created_at from coding.submissions where status='ACCEPTED' group by contest_id,subject,problem_id), scores as (select r.display_name,count(s.problem_id) as solved,max(s.created_at) as last_accepted from coding.contest_registrations r join coding.contests c on c.id=r.contest_id left join first_accepted s on s.contest_id=r.contest_id and s.subject=r.subject where c.id=? and c.published group by r.display_name) select rank() over(order by solved desc,last_accepted asc nulls last) as rank,display_name,solved from scores order by rank,display_name",id);}
}
