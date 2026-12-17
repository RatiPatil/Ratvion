package com.ratvion.platform;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
class ScopeTest {
 final JdbcTemplate db=mock(JdbcTemplate.class); final Access access=new Access(db);
 UsernamePasswordAuthenticationToken user(String role){return new UsernamePasswordAuthenticationToken("subject","",AuthorityUtils.createAuthorityList("ROLE_"+role));}
 @Test void recruiterCannotCreateCompanyMembers(){var c=new CompanyController(db,access);assertThrows(ResponseStatusException.class,()->c.member(user("RECRUITER"),new CompanyController.Member(UUID.randomUUID(),"other","RECRUITER")));verifyNoInteractions(db);}
 @Test void facultyCannotCreateDepartments(){var c=new InstitutionController(db,access);assertThrows(ResponseStatusException.class,()->c.department(user("FACULTY"),UUID.randomUUID(),new InstitutionController.Department("Computer Science","CS")));verifyNoInteractions(db);}
 @Test void studentCannotCreateContests(){var c=new ContestController(db,access);var now=java.time.OffsetDateTime.now();assertThrows(ResponseStatusException.class,()->c.create(user("STUDENT"),new ContestController.Contest("Contest",now,now.plusHours(1))));verifyNoInteractions(db);}
 @Test void studentCannotCreateCodingProblems(){var c=new CodingController(db,access,mock(JudgeWorker.class));assertThrows(ResponseStatusException.class,()->c.create(user("STUDENT"),new CodingController.Problem("Title","Statement","EASY")));verifyNoInteractions(db);}
 @Test void studentCannotResolveSupportTickets(){var c=new SupportController(db,access);assertThrows(ResponseStatusException.class,()->c.resolve(user("STUDENT"),UUID.randomUUID()));verifyNoInteractions(db);}
}
