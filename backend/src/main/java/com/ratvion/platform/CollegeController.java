package com.ratvion.platform;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api")
class CollegeController {
 final JdbcTemplate db; final Access access;
 CollegeController(JdbcTemplate db,Access access){this.db=db;this.access=access;}
 record College(@NotBlank @Size(max=200) String name,@NotBlank @Size(max=30) String code,@NotBlank @Size(max=100) String city){}
 record Member(@NotBlank String subject,@NotBlank @Pattern(regexp="COLLEGE_ADMIN|TPO|DEPARTMENT_ADMIN|FACULTY|STUDENT") String role){}
 record Student(@NotBlank String enrollmentNo,@NotBlank String fullName,@NotBlank @Email String email,@NotBlank String program,@Min(1950) @Max(2200) int graduationYear,String subject){}
 @GetMapping("/me") Map<String,Object> me(Authentication a){return Map.of("subject",a.getName(),"roles",a.getAuthorities().stream().map(x->x.getAuthority().replaceFirst("^ROLE_","")).toList());}
 @GetMapping("/colleges") List<Map<String,Object>> colleges(Authentication a){
  if(access.role(a,"SUPER_ADMIN"))return db.queryForList("select * from tenant.colleges order by name");
  return db.queryForList("select distinct c.* from tenant.colleges c join iam.memberships m on c.id=m.college_id where m.subject=? order by c.name",a.getName());
 }
 @PostMapping("/colleges") @Transactional Map<String,Object> create(Authentication a,@Valid @RequestBody College c){
  access.require(a,"SUPER_ADMIN");
  var id=db.queryForObject("insert into tenant.colleges(name,code,city) values (?,?,?) returning id",UUID.class,c.name(),c.code(),c.city());
  audit(a,"COLLEGE_CREATED",id); return Map.of("id",id);
 }
 @PostMapping("/colleges/{id}/members") @Transactional void member(Authentication a,@PathVariable UUID id,@Valid @RequestBody Member m){
  access.require(a,"SUPER_ADMIN");
  db.update("insert into iam.memberships(subject,college_id,role) values (?,?,?) on conflict do nothing",m.subject(),id,m.role());
  audit(a,"MEMBERSHIP_GRANTED",id);
 }
 @GetMapping("/colleges/{id}/students") List<Map<String,Object>> students(Authentication a,@PathVariable UUID id){
  access.college(a,id,"COLLEGE_ADMIN","TPO");
  return db.queryForList("select * from academic.students where college_id=? order by full_name",id);
 }
 @PostMapping("/colleges/{id}/students") @Transactional Map<String,Object> student(Authentication a,@PathVariable UUID id,@Valid @RequestBody Student s){
  access.college(a,id,"COLLEGE_ADMIN");
  var sid=db.queryForObject("insert into academic.students(college_id,enrollment_no,full_name,email,program,graduation_year,subject) values (?,?,?,?,?,?,?) returning id",UUID.class,id,s.enrollmentNo(),s.fullName(),s.email(),s.program(),s.graduationYear(),s.subject());
  audit(a,"STUDENT_CREATED",sid); return Map.of("id",sid);
 }
 @PatchMapping("/colleges/{id}/students/{sid}") @Transactional void update(Authentication a,@PathVariable UUID id,@PathVariable UUID sid,@Valid @RequestBody Student s){
  access.college(a,id,"COLLEGE_ADMIN");
  int count=db.update("update academic.students set enrollment_no=?,full_name=?,email=?,program=?,graduation_year=?,subject=? where college_id=? and id=?",s.enrollmentNo(),s.fullName(),s.email(),s.program(),s.graduationYear(),s.subject(),id,sid);
  if(count==0)throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND);
  audit(a,"STUDENT_UPDATED",sid);
 }
 void audit(Authentication a,String action,UUID id){db.update("insert into audit.events(actor,action,resource_id) values (?,?,?)",a.getName(),action,id);}
}
