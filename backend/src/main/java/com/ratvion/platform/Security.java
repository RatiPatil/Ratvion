package com.ratvion.platform;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;
@Configuration
@org.springframework.context.annotation.Profile("!demo & !simple")
class Security {
 @Bean JwtDecoder decoder(@Value("${spring.security.oauth2.resourceserver.jwt.issuer-uri}") String issuer,
  @Value("${spring.security.oauth2.resourceserver.jwt.jwk-set-uri}") String jwks) {
  var decoder = NimbusJwtDecoder.withJwkSetUri(jwks).build();
  decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer(issuer),
   jwt -> jwt.getAudience().contains("ratvion-api") ? OAuth2TokenValidatorResult.success() :
   OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token","Incorrect audience",null))));
  return decoder;
 }
 @Bean SecurityFilterChain filter(HttpSecurity http) throws Exception {
  var converter = new JwtAuthenticationConverter();
  converter.setJwtGrantedAuthoritiesConverter(jwt -> {
   Map<String,Object> access=jwt.getClaimAsMap("realm_access");
   if(access==null || !(access.get("roles") instanceof Collection<?> roles)) return List.of();
   return roles.stream().filter(String.class::isInstance).<org.springframework.security.core.GrantedAuthority>map(r -> new SimpleGrantedAuthority("ROLE_"+r)).toList();
  });
  return http.csrf(c->c.disable()).cors(c->c.configurationSource(cors())).sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
   .authorizeHttpRequests(a->a.requestMatchers("/actuator/health").permitAll().anyRequest().authenticated())
   .oauth2ResourceServer(o->o.jwt(j->j.jwtAuthenticationConverter(converter))).build();
 }
 @Bean CorsConfigurationSource cors() {
  var c=new CorsConfiguration(); c.setAllowedOrigins(List.of("http://localhost:3000"));
  c.setAllowedMethods(List.of("GET","POST","PATCH","OPTIONS")); c.setAllowedHeaders(List.of("Authorization","Content-Type"));
  var s=new UrlBasedCorsConfigurationSource(); s.registerCorsConfiguration("/api/**",c); return s;
 }
}
