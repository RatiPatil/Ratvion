package com.ratvion.platform;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
@RestController
@RequestMapping("/api/colleges/{college}/structure")
class InstitutionController {
 final JdbcTemplate db;final Access access;
 InstitutionController(JdbcTemplate db,Access access){this.db=db;this.access=access;}
 record Department(@NotBlank @Size(max=150) String name,@NotBlank @Size(max=30) String code){}
 record Program(@NotNull UUID departmentId,@NotBlank @Size(max=150) String name){}
 record Assignment(@NotNull UUID departmentId,@NotBlank String subject,@NotBlank @Pattern(regexp="DEPARTMENT_ADMIN|FACULTY") String role){}
 record StudentProgram(@NotNull UUID studentId,@NotNull UUID programId){}
 boolean manager(Authentication a,UUID college){try{access.college(a,college,"COLLEGE_ADMIN");return true;}catch(ResponseStatusException e){return false;}}
 @GetMapping("/departments") List<Map<String,Object>> departments(Authentication a,@PathVariable UUID college){
  if(manager(a,college))return db.queryForList("select * from tenant.departments where college_id=? order by name",college);
  access.college(a,college,"DEPARTMENT_ADMIN","FACULTY");
  return db.queryForList("select distinct d.* from tenant.departments d join tenant.department_assignments x on x.department_id=d.id where d.college_id=? and x.subject=? and ((x.role='DEPARTMENT_ADMIN' and ?) or (x.role='FACULTY' and ?))",college,a.getName(),access.role(a,"DEPARTMENT_ADMIN"),access.role(a,"FACULTY"));
 }
 @PostMapping("/departments") @Transactional Map<String,Object> department(Authentication a,@PathVariable UUID college,@Valid @RequestBody Department d){access.college(a,college,"COLLEGE_ADMIN");return Map.of("id",Objects.requireNonNull(db.queryForObject("insert into tenant.departments(college_id,name,code) values (?,?,?) returning id",UUID.class,college,d.name(),d.code())));}
 @GetMapping("/programs") List<Map<String,Object>> programs(Authentication a,@PathVariable UUID college){
  if(manager(a,college))return db.queryForList("select p.*,d.name as department from tenant.programs p join tenant.departments d on d.id=p.department_id where p.college_id=? order by p.name",college);
  access.college(a,college,"DEPARTMENT_ADMIN","FACULTY");return db.queryForList("select distinct p.*,d.name as department from tenant.programs p join tenant.departments d on d.id=p.department_id join tenant.department_assignments x on x.department_id=d.id where p.college_id=? and x.subject=? and ((x.role='DEPARTMENT_ADMIN' and ?) or (x.role='FACULTY' and ?))",college,a.getName(),access.role(a,"DEPARTMENT_ADMIN"),access.role(a,"FACULTY"));
 }
 @PostMapping("/programs") Map<String,Object> program(Authentication a,@PathVariable UUID college,@Valid @RequestBody Program p){access.college(a,college,"COLLEGE_ADMIN");return Map.of("id",Objects.requireNonNull(db.queryForObject("insert into tenant.programs(college_id,department_id,name) values (?,?,?) returning id",UUID.class,college,p.departmentId(),p.name())));}
 @PostMapping("/assignments") void assign(Authentication a,@PathVariable UUID college,@Valid @RequestBody Assignment x){access.college(a,college,"COLLEGE_ADMIN");db.update("insert into tenant.department_assignments(college_id,department_id,subject,role) values (?,?,?,?) on conflict do nothing",college,x.departmentId(),x.subject(),x.role());}
 @PostMapping("/student-program") void studentProgram(Authentication a,@PathVariable UUID college,@Valid @RequestBody StudentProgram s){access.college(a,college,"COLLEGE_ADMIN");int n=db.update("update academic.students s set program_id=p.id,program=p.name from tenant.programs p where s.id=? and s.college_id=? and p.id=? and p.college_id=s.college_id",s.studentId(),college,s.programId());if(n==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);}
 @GetMapping("/students") List<Map<String,Object>> students(Authentication a,@PathVariable UUID college){access.college(a,college,"DEPARTMENT_ADMIN","FACULTY");return db.queryForList("select distinct s.id,s.enrollment_no,s.full_name,s.program,s.graduation_year from academic.students s join tenant.programs p on p.id=s.program_id join tenant.department_assignments x on x.department_id=p.department_id where s.college_id=? and x.subject=? and ((x.role='DEPARTMENT_ADMIN' and ?) or (x.role='FACULTY' and ?)) order by s.full_name",college,a.getName(),access.role(a,"DEPARTMENT_ADMIN"),access.role(a,"FACULTY"));}
}
