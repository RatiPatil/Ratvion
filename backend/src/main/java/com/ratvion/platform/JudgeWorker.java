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
import org.springframework.transaction.support.TransactionTemplate;
@Component
class JudgeWorker {
 private final JdbcTemplate db;private final ObjectMapper json;private final String url,authToken,mode;private final TransactionTemplate tx;
 private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
 JudgeWorker(JdbcTemplate db,ObjectMapper json,@Value("${ratvion.judge.url:}") String url,@Value("${ratvion.judge.token:}") String authToken,@Value("${ratvion.judge.mode:external}") String mode,TransactionTemplate tx){this.db=db;this.json=json;this.url=url.replaceAll("/+$","");this.authToken=authToken;this.mode=mode;this.tx=tx;}
 boolean configured(){return !url.isBlank();}
 String mode(){return configured()?mode:"offline";}
 List<Integer> languages(){return !configured()?List.of():mode.equals("local-js")?List.of(63):List.of(50,54,62,71,63);}
 boolean supports(int id){return languages().contains(id);}
 private JsonNode execute(Map<String,Object> job,String input,String expected)throws Exception{
  Map<String,Object> payload=new HashMap<>(Map.of("source_code",job.get("source"),"language_id",job.get("language_id"),"stdin",input,"cpu_time_limit",2,"wall_time_limit",5,"memory_limit",128000,"enable_network",false,"max_processes_and_or_threads",32));
  if(expected!=null)payload.put("expected_output",expected);
  var req=HttpRequest.newBuilder(URI.create(url+"/submissions?base64_encoded=false&wait=true")).timeout(Duration.ofSeconds(20)).header("Content-Type","application/json");
  if(!authToken.isBlank())req.header("X-Auth-Token",authToken);
  var response=http.send(req.POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(payload))).build(),HttpResponse.BodyHandlers.ofString());
  if(response.statusCode()<200||response.statusCode()>=300)throw new IllegalStateException("Judge returned HTTP error");
  return json.readTree(response.body());
 }
 private String verdict(JsonNode r){return switch(r.path("status").path("id").asInt(-1)){case 3->"ACCEPTED";case 4->"WRONG_ANSWER";case 5->"TIME_LIMIT";case 6->"COMPILATION_ERROR";case 7,8,9,10,11,12->"RUNTIME_ERROR";default->"EXECUTION_ERROR";};}
 private String output(JsonNode node,String field){String s=node.path(field).asText("");return s.substring(0,Math.min(s.length(),20000));}
 private List<Map<String,Object>> claim(String table){return db.queryForList("update coding."+table+" set status='RUNNING',lease_until=now()+interval '10 minutes',lease_token=gen_random_uuid() where id=(select id from coding."+table+" where status='QUEUED' or (status='RUNNING' and lease_until<now()) order by created_at for update skip locked limit 1) returning *");}
 @Scheduled(fixedDelay=1000)
 void run(){if(!configured())return;custom();submission();}
 private void custom(){
  var jobs=claim("runs");if(jobs.isEmpty())return;var j=jobs.getFirst();String status="EXECUTION_ERROR",stdout="",diagnostic="Execution service unavailable";
  try{var r=execute(j,(String)j.get("stdin"),null);status=verdict(r);if(status.equals("WRONG_ANSWER"))status="EXECUTION_ERROR";stdout=output(r,"stdout");diagnostic=output(r,"compile_output");if(diagnostic.isBlank())diagnostic=output(r,"stderr");}catch(InterruptedException e){Thread.currentThread().interrupt();}catch(Exception ignored){}
  db.update("update coding.runs set status=?,stdout=?,diagnostic=?,lease_until=null,lease_token=null where id=? and lease_token=?",status,stdout,diagnostic,j.get("id"),j.get("lease_token"));
 }
 private void submission(){
  var jobs=claim("submissions");if(jobs.isEmpty())return;var j=jobs.getFirst();int passed=0,total=0;String result="ACCEPTED";List<String> results=new ArrayList<>();
  try{var cases=db.queryForList("select stdin,expected_output from coding.test_cases where problem_id=? order by id",j.get("problem_id"));total=cases.size();if(total==0)throw new IllegalStateException("No tests");
   for(var c:cases){String v=verdict(execute(j,(String)c.get("stdin"),(String)c.get("expected_output")));results.add(v);if(v.equals("ACCEPTED"))passed++;else if(result.equals("ACCEPTED"))result=v;if(Set.of("COMPILATION_ERROR","TIME_LIMIT","EXECUTION_ERROR").contains(v))break;}
  }catch(InterruptedException e){Thread.currentThread().interrupt();result="EXECUTION_ERROR";}catch(Exception e){result="EXECUTION_ERROR";}
  final String outcome=result;final int count=passed,number=total;
  tx.executeWithoutResult(t->{if(db.update("update coding.submissions set status=?,passed=?,total=?,lease_until=null,lease_token=null where id=? and lease_token=?",outcome,count,number,j.get("id"),j.get("lease_token"))==1){db.update("delete from coding.submission_cases where submission_id=?",j.get("id"));for(int i=0;i<results.size();i++)db.update("insert into coding.submission_cases values (?,?,?)",j.get("id"),i+1,results.get(i));}});
 }
}
