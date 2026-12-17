package com.ratvion.platform;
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
@RequestMapping("/api/support")
class SupportController {
 final JdbcTemplate db;final Access access;
 SupportController(JdbcTemplate db,Access access){this.db=db;this.access=access;}
 record Ticket(@NotBlank @Size(max=150) String title,@NotBlank @Size(max=4000) String description){}
 record Reply(@NotBlank @Size(max=4000) String body){}
 boolean staff(Authentication a){return access.role(a,"SUPPORT_ADMIN")||access.role(a,"SUPER_ADMIN");}
 void allowed(Authentication a,UUID id){if(!Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from support.tickets where id=? and (subject=? or ?))",Boolean.class,id,a.getName(),staff(a))))throw new ResponseStatusException(HttpStatus.NOT_FOUND);}
 @GetMapping("/tickets") List<Map<String,Object>> list(Authentication a){return db.queryForList("select id,title,description,state,created_at from support.tickets where subject=? or ? order by created_at desc limit 100",a.getName(),staff(a));}
 @PostMapping("/tickets") Map<String,Object> create(Authentication a,@Valid @RequestBody Ticket t){return Map.of("id",Objects.requireNonNull(db.queryForObject("insert into support.tickets(subject,title,description) values (?,?,?) returning id",UUID.class,a.getName(),t.title(),t.description())));}
 @GetMapping("/tickets/{id}/messages") List<Map<String,Object>> messages(Authentication a,@PathVariable UUID id){allowed(a,id);return db.queryForList("select body,created_at,(author=?) as mine from support.messages where ticket_id=? order by created_at",a.getName(),id);}
 @PostMapping("/tickets/{id}/messages") @Transactional void reply(Authentication a,@PathVariable UUID id,@Valid @RequestBody Reply r){allowed(a,id);db.queryForObject("select pg_advisory_xact_lock(hashtext(?))::text",String.class,id.toString());if(!"OPEN".equals(db.queryForObject("select state from support.tickets where id=?",String.class,id)))throw new ResponseStatusException(HttpStatus.CONFLICT);db.update("insert into support.messages(ticket_id,author,body) values (?,?,?)",id,a.getName(),r.body());}
 @PostMapping("/tickets/{id}/resolve") @Transactional void resolve(Authentication a,@PathVariable UUID id){if(!staff(a))access.deny();db.queryForObject("select pg_advisory_xact_lock(hashtext(?))::text",String.class,id.toString());if(db.update("update support.tickets set state='RESOLVED' where id=?",id)==0)throw new ResponseStatusException(HttpStatus.NOT_FOUND);db.update("insert into audit.events(actor,action,resource_id) values (?,?,?)",a.getName(),"TICKET_RESOLVED",id);}
}
