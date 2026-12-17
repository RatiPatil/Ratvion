package com.ratvion.platform;
import java.time.OffsetDateTime;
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
@RequestMapping("/api")
class PlacementController {
 final JdbcTemplate db; final Access access;
 PlacementController(JdbcTemplate db,Access access){this.db=db;this.access=access;}
 record Company(@NotBlank String name,@NotBlank String website,@Email @NotBlank String contactEmail,@Size(max=100) String industry,@Size(max=200) String headquarters,@Size(max=100) String contactPerson,@Size(max=30) String contactPhone){Company(String name,String website,String email){this(name,website,email,null,null,null,null);}}
 record Drive(@NotNull UUID companyId,@NotBlank String title,@NotBlank String description,@NotNull @Future OffsetDateTime deadline,@Min(1950) @Max(2200) int minGraduationYear,@NotEmpty List<@NotNull UUID> collegeIds,@Size(max=60) String jobType,@Size(max=150) String location,@Min(1) Integer vacancies,@DecimalMin("0") BigDecimal salaryMin,@DecimalMin("0") BigDecimal salaryMax,@Size(max=30) List<@NotBlank @Size(max=100) String> requiredSkills){}
 @GetMapping("/companies") List<Map<String,Object>> companies(Authentication a){access.require(a,"SUPER_ADMIN");return db.queryForList("select * from placement.companies order by name");}
 @PostMapping("/companies") @Transactional Map<String,Object> company(Authentication a,@Valid @RequestBody Company c){
  access.require(a,"SUPER_ADMIN");
  UUID id=db.queryForObject("insert into placement.companies(name,website,contact_email,industry,headquarters,contact_person,contact_phone) values (?,?,?,?,?,?,?) returning id",UUID.class,c.name(),c.website(),c.contactEmail(),c.industry(),c.headquarters(),c.contactPerson(),c.contactPhone());audit(a,"COMPANY_CREATED",id);return Map.of("id",id);
 }
 @PostMapping("/drives") @Transactional Map<String,Object> drive(Authentication a,@Valid @RequestBody Drive d){
  access.require(a,"SUPER_ADMIN");
  if(d.salaryMin()!=null&&d.salaryMax()!=null&&d.salaryMax().compareTo(d.salaryMin())<0)throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Maximum salary must not be below minimum");
  List<String> skills=d.requiredSkills()==null?List.of():d.requiredSkills().stream().map(x->x.strip().toLowerCase(Locale.ROOT)).distinct().toList();
  UUID id=db.queryForObject("insert into placement.drives(company_id,title,description,deadline,min_graduation_year,job_type,location,vacancies,salary_min,salary_max,required_skills) values (?,?,?,?,?,?,?,?,?,?,coalesce(string_to_array(nullif(?,''),','),'{}'::text[])) returning id",UUID.class,d.companyId(),d.title(),d.description(),d.deadline(),d.minGraduationYear(),d.jobType(),d.location(),d.vacancies(),d.salaryMin(),d.salaryMax(),String.join(",",skills));
  for(UUID college:new HashSet<>(d.collegeIds()))db.update("insert into placement.drive_colleges values (?,?)",id,college);
  audit(a,"DRIVE_CREATED",id);return Map.of("id",id);
 }
 @GetMapping("/colleges/{id}/drives") List<Map<String,Object>> drives(Authentication a,@PathVariable UUID id){
  access.college(a,id,"COLLEGE_ADMIN","TPO","STUDENT");
  return db.queryForList("select d.id,d.company_id,d.title,d.description,d.deadline,d.min_graduation_year,d.job_type,d.location,d.vacancies,d.salary_min,d.salary_max,array_to_string(d.required_skills,', ') as required_skills,c.name as company from placement.drives d join placement.companies c on c.id=d.company_id join placement.drive_colleges dc on dc.drive_id=d.id where dc.college_id=? order by d.deadline",id);
 }
 @PostMapping("/colleges/{id}/drives/{drive}/apply") @Transactional Map<String,Object> apply(Authentication a,@PathVariable UUID id,@PathVariable UUID drive){
  access.require(a,"STUDENT");access.college(a,id,"STUDENT");
  var rows=db.queryForList("select s.id from academic.students s join placement.drive_colleges dc on dc.college_id=s.college_id join placement.drives d on d.id=dc.drive_id where s.college_id=? and s.subject=? and d.id=? and d.deadline>now() and s.graduation_year>=d.min_graduation_year",id,a.getName(),drive);
  if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,"Not eligible or drive closed");
  UUID student=(UUID)rows.getFirst().get("id");
  db.update("insert into placement.applications(drive_id,college_id,student_id) values (?,?,?) on conflict(drive_id,student_id) do nothing",drive,id,student);
  UUID app=db.queryForObject("select id from placement.applications where drive_id=? and student_id=?",UUID.class,drive,student);audit(a,"DRIVE_APPLY",app);return Map.of("id",app);
 }
 @GetMapping("/colleges/{id}/applications") List<Map<String,Object>> applications(Authentication a,@PathVariable UUID id){
  if(access.role(a,"STUDENT")&&!access.role(a,"SUPER_ADMIN")){
   access.college(a,id,"STUDENT");return db.queryForList("select a.*,d.title as drive_title,s.full_name from placement.applications a join academic.students s on s.id=a.student_id join placement.drives d on d.id=a.drive_id where a.college_id=? and s.subject=?",id,a.getName());
  }
  access.college(a,id,"COLLEGE_ADMIN","TPO");return db.queryForList("select a.*,d.title as drive_title,s.full_name from placement.applications a join academic.students s on s.id=a.student_id join placement.drives d on d.id=a.drive_id where a.college_id=?",id);
 }
 record Transition(@NotBlank String status){}
 @PostMapping("/colleges/{id}/applications/{application}/transition") @Transactional void transition(Authentication a,@PathVariable UUID id,@PathVariable UUID application,@Valid @RequestBody Transition t){
  access.college(a,id,"TPO","COLLEGE_ADMIN");
  var rows=db.queryForList("select status from placement.applications where college_id=? and id=? for update",id,application);
  if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  String current=(String)rows.getFirst().get("status");
  var allowed=Map.of("APPLIED",Set.of("SHORTLISTED","REJECTED"),"SHORTLISTED",Set.of("INTERVIEW","REJECTED"),"INTERVIEW",Set.of("OFFERED","REJECTED"));
  if(!allowed.getOrDefault(current,Set.of()).contains(t.status()))throw new ResponseStatusException(HttpStatus.CONFLICT,"Invalid application transition");
  if(t.status().equals("OFFERED")&&!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from placement.offers where application_id=?)",Boolean.class,application)))throw new ResponseStatusException(HttpStatus.CONFLICT,"Create a structured offer first");
  db.update("update placement.applications set status=? where college_id=? and id=?",t.status(),id,application);
  audit(a,"APPLICATION_"+t.status(),application);
 }
 @PostMapping("/colleges/{id}/applications/{application}/accept") @Transactional void accept(Authentication a,@PathVariable UUID id,@PathVariable UUID application){
  access.require(a,"STUDENT");access.college(a,id,"STUDENT");
  int n=db.update("update placement.applications a set status='ACCEPTED' from academic.students s where a.student_id=s.id and a.college_id=? and a.id=? and a.status='OFFERED' and s.subject=?",id,application,a.getName());
  if(n==0)throw new ResponseStatusException(HttpStatus.CONFLICT,"No available offer");
  audit(a,"APPLICATION_ACCEPTED",application);
 }
 void audit(Authentication a,String action,UUID id){db.update("insert into audit.events(actor,action,resource_id) values (?,?,?)",a.getName(),action,id);}
}
