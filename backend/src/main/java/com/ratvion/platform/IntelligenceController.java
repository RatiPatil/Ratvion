package com.ratvion.platform;
import java.net.URI;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
@RestController
@RequestMapping("/api/intelligence")
class IntelligenceController {
 final Access access;final JdbcTemplate db;final ObjectMapper json;final String url,token;
 final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
 IntelligenceController(Access access,JdbcTemplate db,ObjectMapper json,@Value("${ratvion.ai.url:}") String url,@Value("${ratvion.ai.token:}") String token){this.access=access;this.db=db;this.json=json;this.url=url.replaceAll("/+$","");this.token=token;}
 record Prompt(@NotBlank @Size(max=4000) String topic,@NotBlank @Pattern(regexp="CODING_HINT|CAREER_ROADMAP|INTERVIEW_PRACTICE|RESUME_FEEDBACK") String mode){}
 @PostMapping("/mentor") Map<String,String> mentor(Authentication a,@Valid @RequestBody Prompt p){
  access.require(a,"STUDENT");
  if(Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from assessment.attempts a join academic.students s on s.id=a.student_id where s.subject=? and a.submitted_at is null and a.deadline>now())",Boolean.class,a.getName())))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"AI disabled during active assessments");
  if(Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from coding.contest_registrations r join coding.contests c on c.id=r.contest_id where r.subject=? and c.published and now() between c.opens_at and c.closes_at)",Boolean.class,a.getName())))throw new ResponseStatusException(HttpStatus.FORBIDDEN,"AI disabled during active contests");
  if(url.isBlank()||token.isBlank())throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"AI provider not configured");
  if(db.update("insert into intelligence.requests(subject,bucket,used) values (?,date_trunc('minute',now()),1) on conflict(subject,bucket) do update set used=intelligence.requests.used+1 where intelligence.requests.used<5",a.getName())==0)throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS);
  try{
   var r=http.send(HttpRequest.newBuilder(URI.create(url+"/mentor")).header("Content-Type","application/json").header("X-Internal-Token",token).timeout(Duration.ofSeconds(65)).POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(p))).build(),HttpResponse.BodyHandlers.ofString());
   if(r.statusCode()!=200)throw new IllegalStateException();
   String answer=json.readTree(r.body()).path("answer").asText("");if(answer.isBlank())throw new IllegalStateException();
   return Map.of("answer",answer);
  }catch(InterruptedException e){Thread.currentThread().interrupt();throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Model interrupted");}catch(Exception e){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Model unavailable");}
 }
}
