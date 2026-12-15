package com.ratvion.platform;
import java.net.*;
import java.net.http.*;
import java.time.Duration;
import java.util.*;
import com.fasterxml.jackson.databind.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
@Component
class JudgeWorker {
 private final JdbcTemplate db;private final ObjectMapper json;private final String url;private final String authToken;
 private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
 JudgeWorker(JdbcTemplate db,ObjectMapper json,@Value("${ratvion.judge.url:}") String url,@Value("${ratvion.judge.token:}") String authToken){this.db=db;this.json=json;this.url=url.replaceAll("/+$","");this.authToken=authToken;}
 boolean configured(){return !url.isBlank();}
 @Scheduled(fixedDelay=2000)
 void run(){
  if(!configured())return;
  var jobs=db.queryForList("update coding.submissions set status='RUNNING',lease_until=now()+interval '30 minutes' where id=(select id from coding.submissions where status='QUEUED' or (status='RUNNING' and lease_until<now()) order by created_at for update skip locked limit 1) returning id,problem_id,language_id,source");
  if(jobs.isEmpty())return;
  var j=jobs.getFirst();UUID id=(UUID)j.get("id");int passed=0,total=0;String verdict="ACCEPTED";
  try{
   var cases=db.queryForList("select stdin,expected_output from coding.test_cases where problem_id=? order by id",j.get("problem_id"));total=cases.size();
   if(total==0)throw new IllegalStateException("No tests");
   for(var t:cases){
    Map<String,Object> payload=Map.of("source_code",j.get("source"),"language_id",j.get("language_id"),"stdin",t.get("stdin"),"expected_output",t.get("expected_output"),"cpu_time_limit",2,"wall_time_limit",5,"memory_limit",128000,"enable_network",false,"max_processes_and_or_threads",32);
    var req=HttpRequest.newBuilder(URI.create(url+"/submissions?base64_encoded=false&wait=true")).timeout(Duration.ofSeconds(20)).header("Content-Type","application/json");
    if(!authToken.isBlank())req.header("X-Auth-Token",authToken);
    var response=http.send(req.POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload))).build(),HttpResponse.BodyHandlers.ofString());
    if(response.statusCode()<200||response.statusCode()>=300)throw new IllegalStateException("Judge returned HTTP error");
    int code=json.readTree(response.body()).path("status").path("id").asInt(-1);
    if(code==3){passed++;continue;}
    verdict=switch(code){case 4->"WRONG_ANSWER";case 5->"TIME_LIMIT";case 6->"COMPILATION_ERROR";case 7,8,9,10,11,12->"RUNTIME_ERROR";default->"EXECUTION_ERROR";};break;
   }
  }catch(InterruptedException e){Thread.currentThread().interrupt();verdict="EXECUTION_ERROR";}catch(Exception e){verdict="EXECUTION_ERROR";}
  db.update("update coding.submissions set status=?,passed=?,total=?,lease_until=null where id=?",verdict,passed,total,id);
 }
}
