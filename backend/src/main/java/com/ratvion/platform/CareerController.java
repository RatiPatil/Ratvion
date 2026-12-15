package com.ratvion.platform;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/colleges/{college}/career")
class CareerController {
 final JdbcTemplate db;final AcademicController academics;
 CareerController(JdbcTemplate db,AcademicController academics){this.db=db;this.academics=academics;}
 record Project(@NotBlank @Size(max=150) String title,@NotBlank @Size(max=4000) String description){}
 @GetMapping("/projects") List<Map<String,Object>> projects(Authentication a,@PathVariable UUID college){return db.queryForList("select id,title,description from career.projects where student_id=?",academics.own(a,college));}
 @PostMapping("/projects") void project(Authentication a,@PathVariable UUID college,@Valid @RequestBody Project p){db.update("insert into career.projects(student_id,title,description) values (?,?,?)",academics.own(a,college),p.title(),p.description());}
 record Skill(@NotBlank @Size(max=100) String name,@NotBlank @Pattern(regexp="BEGINNER|INTERMEDIATE|ADVANCED") String level){}
 @GetMapping("/skills") List<Map<String,Object>> skills(Authentication a,@PathVariable UUID college){return db.queryForList("select id,name,level from career.skills where student_id=? order by name",academics.own(a,college));}
 @PostMapping("/skills") void skill(Authentication a,@PathVariable UUID college,@Valid @RequestBody Skill s){db.update("insert into career.skills(student_id,name,level) values (?,?,?) on conflict(student_id,name) do update set level=excluded.level",academics.own(a,college),s.name().strip().toLowerCase(Locale.ROOT),s.level());}
 @GetMapping("/passport") Map<String,Object> passport(Authentication a,@PathVariable UUID college){UUID id=academics.own(a,college);return Map.of("profile",db.queryForMap("select full_name,program,graduation_year from academic.students where id=?",id),"education",db.queryForList("select qualification,institution,score,scale,verified from academic.education_records where student_id=?",id),"skills",skills(a,college),"projects",projects(a,college),"acceptedProblems",Objects.requireNonNull(db.queryForObject("select count(distinct problem_id) from coding.submissions where subject=? and status='ACCEPTED'",Integer.class,a.getName())));}
}
