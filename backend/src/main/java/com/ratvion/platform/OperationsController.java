package com.ratvion.platform;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;
@RestController
@RequestMapping("/api")
class OperationsController {
 final JdbcTemplate db;final Access access;final AcademicController academics;
 OperationsController(JdbcTemplate db,Access access,AcademicController academics){this.db=db;this.access=access;this.academics=academics;}
 record Plan(@NotBlank @Size(max=100) String name,@Min(1) int studentLimit,@NotNull @DecimalMin("0") BigDecimal annualFee){}
 record Subscription(@NotNull UUID planId,@NotNull LocalDate startsOn,@NotNull LocalDate endsOn){}
 @GetMapping("/billing/plans") List<Map<String,Object>> plans(Authentication a){access.require(a,"SUPER_ADMIN");return db.queryForList("select * from billing.plans order by name");}
 @PostMapping("/billing/plans") Map<String,Object> plan(Authentication a,@Valid @RequestBody Plan p){access.require(a,"SUPER_ADMIN");return Map.of("id",Objects.requireNonNull(db.queryForObject("insert into billing.plans(name,student_limit,annual_fee) values (?,?,?) returning id",UUID.class,p.name(),p.studentLimit(),p.annualFee())));}
 @GetMapping("/colleges/{college}/subscription") List<Map<String,Object>> subscription(Authentication a,@PathVariable UUID college){access.college(a,college,"COLLEGE_ADMIN");return db.queryForList("select s.*,p.name,p.student_limit,p.annual_fee,p.currency from billing.subscriptions s join billing.plans p on p.id=s.plan_id where s.college_id=?",college);}
 @PostMapping("/colleges/{college}/subscription") @Transactional void subscribe(Authentication a,@PathVariable UUID college,@Valid @RequestBody Subscription s){access.require(a,"SUPER_ADMIN");if(s.endsOn().isBefore(s.startsOn()))throw new ResponseStatusException(HttpStatus.BAD_REQUEST);db.update("insert into billing.subscriptions values (?,?,?,?) on conflict(college_id) do update set plan_id=excluded.plan_id,starts_on=excluded.starts_on,ends_on=excluded.ends_on",college,s.planId(),s.startsOn(),s.endsOn());db.update("insert into audit.events(actor,action,resource_id) values (?,?,?)",a.getName(),"SUBSCRIPTION_ASSIGNED",college);}
 @GetMapping("/notifications") List<Map<String,Object>> notifications(Authentication a){return db.queryForList("select id,message,read_at,created_at from communication.notifications where subject=? order by created_at desc limit 100",a.getName());}
 @PostMapping("/notifications/{id}/read") void read(Authentication a,@PathVariable UUID id){if(db.update("update communication.notifications set read_at=coalesce(read_at,now()) where id=? and subject=?",id,a.getName())==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);}
 @GetMapping("/colleges/{college}/documents") List<Map<String,Object>> docs(Authentication a,@PathVariable UUID college){return db.queryForList("select id,name,category,created_at from storage.documents where student_id=? order by created_at desc",academics.own(a,college));}
 @PostMapping("/colleges/{college}/documents") @Transactional Map<String,Object> upload(Authentication a,@PathVariable UUID college,@RequestParam String category,@RequestParam MultipartFile file) throws java.io.IOException {
  UUID student=academics.own(a,college);
  if(!Set.of("RESUME","CERTIFICATE","ACADEMIC").contains(category)||file.getSize()>5242880||file.getSize()<5)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
  byte[] content=file.getBytes();if(content[0]!='%'||content[1]!='P'||content[2]!='D'||content[3]!='F'||content[4]!='-')throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,"Only PDF documents");
  String name=Optional.ofNullable(file.getOriginalFilename()).orElse("document.pdf").replaceAll("[^A-Za-z0-9_. -]","_");if(name.length()>120)name=name.substring(0,116)+".pdf";
  UUID id=db.queryForObject("insert into storage.documents(student_id,name,category,content) values (?,?,?,?) returning id",UUID.class,student,name,category,content);
  return Map.of("id",Objects.requireNonNull(id));
 }
 @GetMapping("/colleges/{college}/documents/{id}") ResponseEntity<byte[]> download(Authentication a,@PathVariable UUID college,@PathVariable UUID id){var rows=db.queryForList("select name,content from storage.documents where id=? and student_id=?",id,academics.own(a,college));if(rows.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);var row=rows.getFirst();return ResponseEntity.ok().contentType(MediaType.APPLICATION_OCTET_STREAM).header(HttpHeaders.CONTENT_DISPOSITION,ContentDisposition.attachment().filename(String.valueOf(row.get("name"))).build().toString()).header("X-Content-Type-Options","nosniff").cacheControl(CacheControl.noStore()).body((byte[])row.get("content"));}
}
