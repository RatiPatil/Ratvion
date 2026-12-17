package com.ratvion.platform;
import java.math.BigDecimal;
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
@RequestMapping("/api/colleges/{college}/semesters")
class AcademicDetailController {
 final JdbcTemplate db;final Access access;final AcademicController academics;
 AcademicDetailController(JdbcTemplate db,Access access,AcademicController academics){this.db=db;this.access=access;this.academics=academics;}
 record Semester(@Min(1) @Max(20) int semester,@NotBlank @Size(max=100) String name,@NotNull @DecimalMin("0") BigDecimal credits,@NotNull @DecimalMin("0") BigDecimal score,@NotNull @DecimalMin("0.01") BigDecimal scale,@Min(0) int backlogs){}
 @GetMapping List<Map<String,Object>> list(Authentication a,@PathVariable UUID college){
  if(access.role(a,"STUDENT")&&!access.role(a,"SUPER_ADMIN"))return db.queryForList("select id,semester,name,credits,score,scale,backlogs,verified from academic.semester_records where college_id=? and student_id=? order by semester",college,academics.own(a,college));
  access.college(a,college,"COLLEGE_ADMIN","TPO");return db.queryForList("select r.*,s.full_name from academic.semester_records r join academic.students s on s.id=r.student_id where r.college_id=? order by s.full_name,r.semester",college);
 }
 @PostMapping @Transactional Map<String,Object> create(Authentication a,@PathVariable UUID college,@Valid @RequestBody Semester r){
  if(r.score().compareTo(r.scale())>0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Score exceeds scale");
  UUID id=db.queryForObject("insert into academic.semester_records(college_id,student_id,semester,name,credits,score,scale,backlogs) values (?,?,?,?,?,?,?,?) returning id",UUID.class,college,academics.own(a,college),r.semester(),r.name(),r.credits(),r.score(),r.scale(),r.backlogs());
  db.update("insert into audit.events(actor,action,resource_id) values (?,?,?)",a.getName(),"SEMESTER_SUBMITTED",id);
  return Map.of("id",Objects.requireNonNull(id));
 }
 @PostMapping("/{id}/verify") @Transactional void verify(Authentication a,@PathVariable UUID college,@PathVariable UUID id){access.college(a,college,"COLLEGE_ADMIN");if(db.update("update academic.semester_records set verified=true where id=? and college_id=?",id,college)==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);db.update("insert into audit.events(actor,action,resource_id) values (?,?,?)",a.getName(),"SEMESTER_VERIFIED",id);}
}
