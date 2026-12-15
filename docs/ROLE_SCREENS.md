# Role-specific screens
All routes require server-side authorization. Navigation visibility is not authorization. Users with multiple memberships choose an authorized active organization and role. Keycloak provides one identity login; role-specific entry pages may redirect to it.
| Role | Dashboard route | Modules |
|---|---|---|
| Super Admin | /admin | Colleges, companies, roles, audit, plans |
| College Admin | /college | Departments, programs, staff, students |
| TPO | /placement | Drives, eligibility, applications, offers |
| Department Admin | /department | Department students, faculty, analytics |
| Faculty | /faculty | Assigned classes, assessments, progress |
| Problem Setter | /problems | Drafts, tests, review, publication |
| Company Admin | /company | Recruiters, company profile, drives |
| Recruiter | /recruiter | Assigned drives, candidates, interviews |
| Student | /student | Onboarding, coding, contests, career, AI |
| Support Admin | /support | Tickets, restricted audited operations |

All screens are planned, not implemented. Test direct URL access, API access, tenant switching and unauthorized identifiers.
