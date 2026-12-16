package com.ratvion.platform;
import java.math.BigDecimal;
import java.time.*;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
@RestController
@RequestMapping("/api/recruitment/applications/{application}")
class RecruitmentDetailController {
 final JdbcTemplate db;
 RecruitmentDetailController(JdbcTemplate db){this.db=db;}
 record Interview(@NotBlank @Size(max=120) String roundName,@NotNull @Future OffsetDateTime scheduledAt,@NotBlank @Size(max=300) String venue){}
 record InterviewResult(@NotBlank @Pattern(regexp="COMPLETED|CANCELLED") String status,@Size(max=4000) String feedback){}
 record Offer(@NotBlank @Size(max=120) String position,@NotNull @DecimalMin("0") BigDecimal annualCtc,@NotNull @FutureOrPresent LocalDate joiningDate,@NotBlank @Size(max=5000) String terms){}
 void check(UUID app,boolean write){if(!Boolean.TRUE.equals(db.queryForObject("select iam.application_access(?,?)",Boolean.class,app,write)))throw new ResponseStatusException(HttpStatus.NOT_FOUND);}
 @GetMapping("/interviews") List<Map<String,Object>> interviews(@PathVariable UUID application){check(application,false);return db.queryForList("select id,round_name,scheduled_at,venue,status,case when iam.application_access(application_id,true) then feedback else null end as feedback from placement.interview_schedule where application_id=? order by scheduled_at",application);}
 @PostMapping("/interviews") @Transactional Map<String,Object> interview(Authentication a,@PathVariable UUID application,@Valid @RequestBody Interview r){check(application,true);UUID id=db.queryForObject("insert into placement.interview_schedule(application_id,round_name,scheduled_at,venue) values (?,?,?,?) returning id",UUID.class,application,r.roundName(),r.scheduledAt(),r.venue());audit(a,"INTERVIEW_SCHEDULED",id);return Map.of("id",Objects.requireNonNull(id));}
 @PostMapping("/interviews/{id}/result") @Transactional void result(Authentication a,@PathVariable UUID application,@PathVariable UUID id,@Valid @RequestBody InterviewResult r){check(application,true);if(db.update("update placement.interview_schedule set status=?,feedback=? where id=? and application_id=? and status='SCHEDULED'",r.status(),r.feedback(),id,application)==0)throw new ResponseStatusException(HttpStatus.CONFLICT,"Interview is not scheduled");audit(a,"INTERVIEW_"+r.status(),id);}
 @GetMapping("/offer") List<Map<String,Object>> offer(@PathVariable UUID application){check(application,false);return db.queryForList("select id,position,annual_ctc,currency,joining_date,terms from placement.offers where application_id=?",application);}
 @PostMapping("/offer") @Transactional Map<String,Object> offer(Authentication a,@PathVariable UUID application,@Valid @RequestBody Offer r){check(application,true);String status=db.queryForObject("select status from placement.applications where id=?",String.class,application);if(!Set.of("INTERVIEW","OFFERED").contains(status))throw new ResponseStatusException(HttpStatus.CONFLICT,"Offer requires interview stage");UUID id=db.queryForObject("insert into placement.offers(application_id,position,annual_ctc,joining_date,terms) values (?,?,?,?,?) returning id",UUID.class,application,r.position(),r.annualCtc(),r.joiningDate(),r.terms());audit(a,"OFFER_CREATED",id);return Map.of("id",Objects.requireNonNull(id));}
 void audit(Authentication a,String action,UUID id){db.update("insert into audit.events(actor,action,resource_id) values (?,?,?)",a.getName(),action,id);}
}
