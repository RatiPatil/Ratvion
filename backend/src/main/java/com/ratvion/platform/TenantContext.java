package com.ratvion.platform;
import java.util.stream.Collectors;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.*;
import org.springframework.core.annotation.Order;
import org.springframework.core.Ordered;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;
@Aspect @Component @Order(Ordered.HIGHEST_PRECEDENCE+20)
class TenantContext {
 final JdbcTemplate db;final TransactionTemplate tx;
 TenantContext(JdbcTemplate db,TransactionTemplate tx){this.db=db;this.tx=tx;}
 @Around("execution(* com.ratvion.platform.*Controller.*(..))")
 Object bind(ProceedingJoinPoint call){
  var auth=SecurityContextHolder.getContext().getAuthentication();
  String subject=auth==null?"":auth.getName();
  String roles=auth==null?"":auth.getAuthorities().stream().map(x->x.getAuthority()).filter(x->x.matches("ROLE_[A-Z_]+")).map(x->x.substring(5)).collect(Collectors.joining(","));
  return tx.execute(status->{
   db.queryForObject("select set_config('ratvion.subject',?,true)",String.class,subject);
   db.queryForObject("select set_config('ratvion.roles',?,true)",String.class,roles);
   try{return call.proceed();}catch(RuntimeException|Error e){throw e;}catch(Throwable e){throw new IllegalStateException(e);}
  });
 }
}
