package com.ratvion.platform;

import java.io.IOException;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.AnonymousAuthenticationFilter;
import org.springframework.web.cors.*;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
@Profile("demo")
class DemoSecurity {
 private static final Set<String> ROLES=Set.of("SUPER_ADMIN","COLLEGE_ADMIN","TPO","DEPARTMENT_ADMIN","FACULTY","PROBLEM_SETTER","COMPANY_ADMIN","RECRUITER","STUDENT","SUPPORT_ADMIN");
 DemoSecurity(@Value("${spring.datasource.url}") String url,@Value("${ratvion.demo.enabled:false}") boolean enabled){
  if(!enabled||!url.equals("jdbc:postgresql://postgres:5432/ratvion_demo"))throw new IllegalStateException("Demo mode requires its dedicated local database");
 }
 @Bean SecurityFilterChain demoFilter(HttpSecurity http) throws Exception {
  return http.csrf(c->c.disable()).cors(c->c.configurationSource(demoCors())).sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
   .addFilterBefore(new OncePerRequestFilter(){
    @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain) throws ServletException,IOException{
     String role=req.getHeader("X-Ratvion-Demo-Role");
     if(role!=null&&ROLES.contains(role)){
      var identity=new UsernamePasswordAuthenticationToken("demo-"+role.toLowerCase(Locale.ROOT),"",AuthorityUtils.createAuthorityList("ROLE_"+role));
      SecurityContextHolder.getContext().setAuthentication(identity);
     }
     chain.doFilter(req,res);
    }
   },AnonymousAuthenticationFilter.class)
   .authorizeHttpRequests(a->a.requestMatchers("/actuator/health").permitAll().anyRequest().authenticated()).build();
 }
 @Bean CorsConfigurationSource demoCors(){
  var c=new CorsConfiguration();c.setAllowedOrigins(List.of("http://localhost:3001","http://127.0.0.1:3001"));c.setAllowedMethods(List.of("GET","POST","PATCH","OPTIONS"));c.setAllowedHeaders(List.of("X-Ratvion-Demo-Role","Content-Type"));
  var s=new UrlBasedCorsConfigurationSource();s.registerCorsConfiguration("/api/**",c);return s;
 }
}
