package com.ratvion.platform;
import java.time.LocalDate;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
@RestController
@RequestMapping("/api/colleges/{college}/talent")
class TalentController {
 final JdbcTemplate db;final AcademicController academics;
 TalentController(JdbcTemplate db,AcademicController academics){this.db=db;this.academics=academics;}
 record Profile(@Size(max=30) String phone,@Size(max=100) String city,@Size(max=150) String headline,@Size(max=3000) String summary,@Size(max=100) String targetRole,@Size(max=250) String portfolioUrl){}
 record Certification(@NotBlank @Size(max=150) String name,@NotBlank @Size(max=150) String issuer,@NotNull @PastOrPresent LocalDate issuedOn,@Size(max=250) String credentialUrl){}
 @GetMapping("/profile") Map<String,Object> profile(Authentication a,@PathVariable UUID college){UUID student=academics.own(a,college);var entries=db.queryForList("select phone,city,headline,summary,target_role,portfolio_url from career.profiles where student_id=?",student);return entries.isEmpty()?Map.of():entries.getFirst();}
 @PostMapping("/profile") void profile(Authentication a,@PathVariable UUID college,@Valid @RequestBody Profile p){db.update("insert into career.profiles(student_id,phone,city,headline,summary,target_role,portfolio_url) values (?,?,?,?,?,?,?) on conflict(student_id) do update set phone=excluded.phone,city=excluded.city,headline=excluded.headline,summary=excluded.summary,target_role=excluded.target_role,portfolio_url=excluded.portfolio_url,updated_at=now()",academics.own(a,college),p.phone(),p.city(),p.headline(),p.summary(),p.targetRole(),p.portfolioUrl());}
 @GetMapping("/certifications") List<Map<String,Object>> certificates(Authentication a,@PathVariable UUID college){return db.queryForList("select id,name,issuer,issued_on,credential_url from career.certifications where student_id=? order by issued_on desc",academics.own(a,college));}
 @PostMapping("/certifications") void certificate(Authentication a,@PathVariable UUID college,@Valid @RequestBody Certification r){db.update("insert into career.certifications(student_id,name,issuer,issued_on,credential_url) values (?,?,?,?,?)",academics.own(a,college),r.name(),r.issuer(),r.issuedOn(),r.credentialUrl());}
 @GetMapping("/matches") List<Map<String,Object>> matches(Authentication a,@PathVariable UUID college){
  UUID student=academics.own(a,college);
  var drives=db.queryForList("select d.id,d.title,c.name as company,d.deadline,d.min_graduation_year,s.graduation_year,array_to_string(d.required_skills,',') as required_skills from placement.drives d join placement.drive_colleges dc on dc.drive_id=d.id join placement.companies c on c.id=d.company_id join academic.students s on s.college_id=dc.college_id where dc.college_id=? and s.id=? and d.deadline>now() order by d.deadline",college,student);
  Set<String> skills=new HashSet<>(db.queryForList("select name from career.skills where student_id=?",String.class,student));
  List<Map<String,Object>> result=new ArrayList<>();
  for(var d:drives){String raw=Objects.toString(d.get("required_skills"),"");List<String> required=raw.isBlank()?List.of():Arrays.asList(raw.split(","));List<String> missing=required.stream().filter(x->!skills.contains(x)).toList();var item=new LinkedHashMap<>(d);item.put("eligible_year",((Number)d.get("graduation_year")).intValue()>=((Number)d.get("min_graduation_year")).intValue());item.put("matched_skills",required.size()-missing.size());item.put("total_required_skills",required.size());item.put("suggested_skill_gaps",missing);result.add(item);}
  return result;
 }
}
