package com.ratvion.security;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
@Configuration
public class SecurityConfig {
 @Bean SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
  // Deny all business endpoints until OIDC and scoped authorization are implemented.
  return http.authorizeHttpRequests(a -> a.requestMatchers("/api/health").permitAll().anyRequest().denyAll()).build();
 }
}
