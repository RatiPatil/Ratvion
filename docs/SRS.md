# Requirements

RATVION integrates academic records, coding practice, assessments, recruitment and AI career assistance.

## Roles and scope
Platform super admin; college admin; TPO; department admin; faculty; problem setter; company admin; recruiter; student; support admin. All protected actions require server-side permission and organization scope checks. Student access is limited to own records. Recruiters access only authorized drive applicants. Support access is restricted and audited.

## Modules
Identity, organizations, departments, programs, student onboarding (10th, 12th, diploma, UG, PG and other qualifications), skills, resumes, coding problems and versioned tests, submissions, contests, exams, companies, drives, eligibility, applications, rounds, offers, placement records, AI mentoring and matching, notifications, analytics, subscriptions, audit, support.

## Acceptance
Real code execution in isolated workers; no cross-tenant access; verified grades with original grading scales; historical recruitment transitions; role-specific screens; responsive accessible UI; AI disabled in restricted exams; no automatic AI candidate rejection. Test database constraints and authorization with PostgreSQL integration tests. Performance targets require measured workloads. No real student data in development.
