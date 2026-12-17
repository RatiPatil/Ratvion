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
@RequestMapping("/api/colleges/{college}/academic")
class AcademicController {
 final JdbcTemplate db;final Access access;
 AcademicController(JdbcTemplate db,Access access){this.db=db;this.access=access;}
 record Education(@NotBlank String qualification,@NotBlank String institution,@NotNull @DecimalMin("0") BigDecimal score,@NotNull @DecimalMin("0.01") BigDecimal scale){}
 UUID own(Authentication a,UUID college){
  access.require(a,"STUDENT");access.college(a,college,"STUDENT");
  var rows=db.queryForList("select id from academic.students where college_id=? and subject=?",college,a.getName());
  if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND,"Student profile not linked");
  return (UUID)rows.getFirst().get("id");
 }
 @GetMapping("/me") Map<String,Object> profile(Authentication a,@PathVariable UUID college){
  return db.queryForMap("select * from academic.students where college_id=? and id=?",college,own(a,college));
 }
 @GetMapping("/me/education") List<Map<String,Object>> education(Authentication a,@PathVariable UUID college){
  return db.queryForList("select * from academic.education_records where college_id=? and student_id=? order by qualification",college,own(a,college));
 }
 @PostMapping("/me/education") @Transactional Map<String,Object> create(Authentication a,@PathVariable UUID college,@Valid @RequestBody Education e){
  if(e.score().compareTo(e.scale())>0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Score exceeds scale");
  UUID id=db.queryForObject("insert into academic.education_records(college_id,student_id,qualification,institution,score,scale) values (?,?,?,?,?,?) returning id",UUID.class,college,own(a,college),e.qualification(),e.institution(),e.score(),e.scale());
  db.update("insert into audit.events(actor,action,resource_id) values (?,?,?)",a.getName(),"EDUCATION_ADDED",id);return Map.of("id",id);
 }
 @GetMapping("/records") List<Map<String,Object>> review(Authentication a,@PathVariable UUID college){
  access.college(a,college,"COLLEGE_ADMIN","TPO");
  return db.queryForList("select e.*,s.full_name from academic.education_records e join academic.students s on s.id=e.student_id where e.college_id=? order by s.full_name",college);
 }
 @PostMapping("/records/{id}/verify") @Transactional void verify(Authentication a,@PathVariable UUID college,@PathVariable UUID id){
  access.college(a,college,"COLLEGE_ADMIN");
  if(db.update("update academic.education_records set verified=true where college_id=? and id=?",college,id)==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  db.update("insert into audit.events(actor,action,resource_id) values (?,?,?)",a.getName(),"EDUCATION_VERIFIED",id);
 }
}
