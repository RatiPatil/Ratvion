package com.ratvion.platform;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class AccessTest {
 final JdbcTemplate db=mock(JdbcTemplate.class);
 final Access access=new Access(db);
 final UUID college=UUID.randomUUID();
 private UsernamePasswordAuthenticationToken user(String role){return new UsernamePasswordAuthenticationToken("subject","",AuthorityUtils.createAuthorityList("ROLE_"+role));}
 @Test void superAdminMayAccessCollege(){assertDoesNotThrow(()->access.college(user("SUPER_ADMIN"),college,"COLLEGE_ADMIN"));verifyNoInteractions(db);}
 @Test void unrelatedRoleIsDeniedWithoutQuery(){assertThrows(ResponseStatusException.class,()->access.college(user("STUDENT"),college,"COLLEGE_ADMIN"));verifyNoInteractions(db);}
 @Test void adminWithoutMembershipDenied(){when(db.queryForObject(anyString(),eq(Boolean.class),eq("subject"),eq(college),eq("COLLEGE_ADMIN"))).thenReturn(false);assertThrows(ResponseStatusException.class,()->access.college(user("COLLEGE_ADMIN"),college,"COLLEGE_ADMIN"));}
 @Test void adminWithMembershipAllowed(){when(db.queryForObject(anyString(),eq(Boolean.class),eq("subject"),eq(college),eq("COLLEGE_ADMIN"))).thenReturn(true);assertDoesNotThrow(()->access.college(user("COLLEGE_ADMIN"),college,"COLLEGE_ADMIN"));}
 @Test void onlySuperAdminCanRegisterCompany(){var controller=new PlacementController(db,access);assertThrows(ResponseStatusException.class,()->controller.company(user("COLLEGE_ADMIN"),new PlacementController.Company("Example","https://example.org","info@example.org")));verifyNoInteractions(db);}
}
