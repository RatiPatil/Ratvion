package com.ratvion.platform;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
@Component
class Access {
 final JdbcTemplate db;
 Access(JdbcTemplate db){this.db=db;}
 boolean role(Authentication a,String role){return a.getAuthorities().stream().anyMatch(x->x.getAuthority().equals("ROLE_"+role));}
 void require(Authentication a,String role){if(!role(a,role)) deny();}
 void college(Authentication a,UUID id,String... roles){
  if(role(a,"SUPER_ADMIN"))return;
  for(String r:roles) if(role(a,r)&&Boolean.TRUE.equals(db.queryForObject("select exists(select 1 from iam.memberships where subject=? and college_id=? and role=?)",Boolean.class,a.getName(),id,r)))return;
  deny();
 }
 void deny(){throw new ResponseStatusException(HttpStatus.FORBIDDEN);}
}
