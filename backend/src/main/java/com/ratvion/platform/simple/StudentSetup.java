package com.ratvion.platform.simple;

import java.nio.file.*;
import java.time.*;
import java.util.*;
import java.util.stream.*;
import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

final class StudentSetup {
 record Office(String pin,String office,String taluk,String district,String state){}
 static ResponseStatusException invalid(String msg){return new ResponseStatusException(HttpStatus.BAD_REQUEST,msg);}
 static List<Office> offices(String pin){
  if(!pin.matches("[1-9][0-9]{5}"))throw invalid("Enter a six-digit Indian PIN code.");
  Path root=Path.of("/app/postal");
  if(!Files.isDirectory(root))throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Postal directory unavailable. Please retry.");
  Path file=root.resolve(pin.substring(0,3)+".tsv");
  if(!Files.exists(file))return List.of();
  try(var lines=Files.lines(file)){
   return lines.filter(s->s.startsWith(pin+"\t")).map(s->s.split("\t",-1))
    .map(f->new Office(f[0],f[1],f[2],f[3],f[4])).toList();
  }catch(java.io.IOException e){throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Postal lookup unavailable.");}
 }
 static final Map<String,List<String>> options=Map.of(
  "course",List.of("BCA","MCA","B.Tech","M.Tech","BE","ME","B.Sc","M.Sc","B.Com","BBA","MBA","BA","Diploma","Other"),
  "specialty",List.of("Computer Science","Computer Applications","Information Technology","AI & Data Science","Electronics","Mechanical","Civil","Commerce","General","Other"),
  "experience",List.of("Beginner","Intermediate","Advanced"),
  "goal",List.of("Learn programming","Learn arrays","Prepare for interviews","Build projects","Competitive programming","Improve problem solving"),
  "skills",List.of("Java","Python","C","C++","JavaScript","TypeScript","SQL","HTML","CSS","React","Spring Boot","Git","New to coding"),
  "interests",List.of("Web development","Mobile apps","Data science","AI & ML","Cloud","Databases","Algorithms","Exploring"),
  "localityType",List.of("City","Town","Village"));
 static int year(){return Year.now(ZoneId.of("Asia/Kolkata")).getValue();}
 final JsonNode v;
 StudentSetup(JsonNode values){
  if(values==null||!values.isObject()||values.toString().length()>12000)throw invalid("Invalid profile.");
  v=values;
 }
 String get(String k){return v.path(k).asText("").strip();}
 int number(String k,int min,int max){
  String raw=get(k);
  if(!raw.matches("[0-9]{1,4}"))throw invalid("Select a valid value for "+k);
  int n=Integer.parseInt(raw);
  if(n<min||n>max)throw invalid("Check "+k+" ("+min+"–"+max+").");
  return n;
 }
 String text(String k,int max){
  String t=get(k);
  if(t.length()<2||t.length()>max||t.codePoints().noneMatch(Character::isLetter)||t.codePoints().anyMatch(Character::isISOControl))throw invalid("Check the "+k+" field.");
  return t;
 }
 String choice(String k){
  String value=get(k);
  if(!options.get(k).contains(value))throw invalid("Select a valid "+k+".");
  return value.equals("Other")?text(k+"Other",100):value;
 }
 String multi(String k){
  var items=new LinkedHashSet<String>();
  for(var item:v.path(k)){
   if(!options.get(k).contains(item.asText())||!items.add(item.asText()))throw invalid("Check your "+k+".");
  }
  if(!v.path(k).isArray()||items.isEmpty()||(items.contains("New to coding")&&items.size()>1))throw invalid("Select your "+k+".");
  return String.join(", ",items);
 }
 Office address(){
  return offices(get("pin")).stream().filter(o->o.office.equals(get("office"))&&o.district.equals(get("district"))&&o.state.equals(get("state"))&&o.taluk.equals(get("taluk"))).findFirst().orElseThrow(()->invalid("Choose a matching post office."));
 }
 void validate(int step){
  String name=text("name",100);
  if(!name.matches("[\\p{L}\\p{M} .’'-]+"))throw invalid("Use letters, spaces, apostrophes, dots or hyphens for your name.");
  if(!get("mobile").matches("[6-9][0-9]{9}"))throw invalid("Enter a valid ten-digit Indian mobile number.");
  if(step<2)return;
  address();choice("localityType");text("city",100);
  if(step<3)return;
  text("college",160);text("university",160);choice("course");choice("specialty");
  int start=number("enrollmentYear",year()-12,year());
  int end=number("graduationYear",start+1,Math.min(start+6,year()+6));
  number("semester",1,Math.min(12,(end-start)*2));
  if(step<4)return;
  choice("experience");multi("skills");multi("interests");choice("goal");number("weekly",1,50);
 }
}
