package com.ratvion.platform;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
@RestController
@RequestMapping("/api/company-workspace")
class CompanyController {
 final JdbcTemplate db;final Access access;
 CompanyController(JdbcTemplate db,Access access){this.db=db;this.access=access;}
 record Member(@NotNull UUID companyId,@NotBlank String subject,@NotBlank @Pattern(regexp="COMPANY_ADMIN|RECRUITER") String role){}
 record Recruiter(@NotBlank String subject){}
 boolean admin(Authentication a,UUID company){return access.role(a,"SUPER_ADMIN")||(access.role(a,"COMPANY_ADMIN")&&Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from placement.company_memberships where company_id=? and subject=? and role='COMPANY_ADMIN')",Boolean.class,company,a.getName())));}
 void driveAccess(Authentication a,UUID company,UUID drive){if(!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from placement.drives where id=? and company_id=?)",Boolean.class,drive,company)))access.deny();if(admin(a,company))return;if(!access.role(a,"RECRUITER")||!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from placement.recruiter_drives r join placement.company_memberships m on m.subject=r.subject where r.drive_id=? and r.subject=? and m.company_id=? and m.role='RECRUITER')",Boolean.class,drive,a.getName(),company)))access.deny();}
 @GetMapping("/companies") List<Map<String,Object>> companies(Authentication a){if(access.role(a,"SUPER_ADMIN"))return db.queryForList("select * from placement.companies order by name");return db.queryForList("select distinct c.* from placement.companies c join placement.company_memberships m on m.company_id=c.id where m.subject=? and ((m.role='COMPANY_ADMIN' and ?) or (m.role='RECRUITER' and ?))",a.getName(),access.role(a,"COMPANY_ADMIN"),access.role(a,"RECRUITER"));}
 @PostMapping("/members") @Transactional void member(Authentication a,@Valid @RequestBody Member m){if(!access.role(a,"SUPER_ADMIN")&&(!admin(a,m.companyId())||!m.role().equals("RECRUITER")))access.deny();db.update("insert into placement.company_memberships(company_id,subject,role) values (?,?,?) on conflict do nothing",m.companyId(),m.subject(),m.role());}
 @GetMapping("/companies/{company}/drives") List<Map<String,Object>> drives(Authentication a,@PathVariable UUID company){if(admin(a,company))return db.queryForList("select id,company_id,title,description,deadline,min_graduation_year,job_type,location,vacancies,salary_min,salary_max,array_to_string(required_skills,', ') as required_skills from placement.drives where company_id=?",company);access.require(a,"RECRUITER");return db.queryForList("select d.id,d.company_id,d.title,d.description,d.deadline,d.min_graduation_year,d.job_type,d.location,d.vacancies,d.salary_min,d.salary_max,array_to_string(d.required_skills,', ') as required_skills from placement.drives d join placement.recruiter_drives r on r.drive_id=d.id join placement.company_memberships m on m.company_id=d.company_id and m.subject=r.subject where d.company_id=? and r.subject=? and m.role='RECRUITER'",company,a.getName());}
 @PostMapping("/companies/{company}/drives/{drive}/recruiters") void assign(Authentication a,@PathVariable UUID company,@PathVariable UUID drive,@Valid @RequestBody Recruiter r){if(!admin(a,company))access.deny();driveAccess(a,company,drive);if(!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from placement.company_memberships where company_id=? and subject=? and role='RECRUITER')",Boolean.class,company,r.subject())))access.deny();db.update("insert into placement.recruiter_drives values (?,?) on conflict do nothing",drive,r.subject());}
 @GetMapping("/companies/{company}/drives/{drive}/candidates") List<Map<String,Object>> candidates(Authentication a,@PathVariable UUID company,@PathVariable UUID drive){driveAccess(a,company,drive);return db.queryForList("select a.id as application_id,a.status,s.full_name,s.program,s.graduation_year from placement.applications a join academic.students s on s.id=a.student_id where a.drive_id=? order by s.full_name",drive);}
}
