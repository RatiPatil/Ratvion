package com.ratvion.platform;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api")
class DashboardController {
 final JdbcTemplate db;final Access access;
 DashboardController(JdbcTemplate db,Access access){this.db=db;this.access=access;}
 long count(String sql,Object... args){return Objects.requireNonNull(db.queryForObject(sql,Long.class,args));}
 @GetMapping("/dashboard") Map<String,Long> dashboard(Authentication a,@RequestParam String role,@RequestParam(required=false) UUID college){
  access.require(a,role);
  return switch(role){
   case "SUPER_ADMIN"->Map.of("Colleges",count("select count(*) from tenant.colleges"),"Students",count("select count(*) from academic.students"),"Companies",count("select count(*) from placement.companies"),"Drives",count("select count(*) from placement.drives"),"Applications",count("select count(*) from placement.applications"),"Published problems",count("select count(*) from coding.problems where published"));
   case "COLLEGE_ADMIN","TPO"->{if(college==null)yield Map.of();access.college(a,college,role);yield Map.of("Students",count("select count(*) from academic.students where college_id=?",college),"Assigned drives",count("select count(*) from placement.drive_colleges where college_id=?",college),"Applications",count("select count(*) from placement.applications where college_id=?",college),"Offers accepted",count("select count(*) from placement.applications where college_id=? and status='ACCEPTED'",college));}
   case "DEPARTMENT_ADMIN","FACULTY"->{if(college==null)yield Map.of();access.college(a,college,role);yield Map.of("Assigned departments",count("select count(*) from tenant.department_assignments where college_id=? and subject=? and role=?",college,a.getName(),role),"Assigned students",count("select count(distinct s.id) from academic.students s join tenant.programs p on p.id=s.program_id join tenant.department_assignments d on d.department_id=p.department_id where s.college_id=? and d.subject=? and d.role=?",college,a.getName(),role));}
   case "STUDENT"->Map.of("Solved problems",count("select count(distinct problem_id) from coding.submissions where subject=? and status='ACCEPTED'",a.getName()),"Submissions",count("select count(*) from coding.submissions where subject=?",a.getName()),"Applications",count("select count(*) from placement.applications a join academic.students s on s.id=a.student_id where s.subject=?",a.getName()),"Unread notifications",count("select count(*) from communication.notifications where subject=? and read_at is null",a.getName()));
   case "COMPANY_ADMIN","RECRUITER"->Map.of("Companies",count("select count(distinct company_id) from placement.company_memberships where subject=? and role=?",a.getName(),role),"Accessible drives",count("select count(*) from placement.drives d where iam.company_drive_access(d.id)"),"Candidates",count("select count(*) from placement.applications a where iam.company_drive_access(a.drive_id)"));
   case "PROBLEM_SETTER"->Map.of("My drafts",count("select count(*) from coding.problems where author=? and not published",a.getName()),"Published problems",count("select count(*) from coding.problems where author=? and published",a.getName()));
   case "SUPPORT_ADMIN"->Map.of("Open tickets",count("select count(*) from support.tickets where state='OPEN'"),"Resolved tickets",count("select count(*) from support.tickets where state='RESOLVED'"));
   default->Map.of();
  };
 }
 @GetMapping("/audit") List<Map<String,Object>> audit(Authentication a){access.require(a,"SUPER_ADMIN");return db.queryForList("select * from audit.events order by happened_at desc limit 100");}
}
