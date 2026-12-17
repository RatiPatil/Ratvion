# RATVION checkpoint ledger
Development branch; production main not merged.

| Domain | Implemented source | Remaining release work |
|---|---|---|
| Identity | 10 role routes, Keycloak OIDC, JWT audience verification, memberships | Live login integration, MFA/recovery, role-switch UI |
| Tenancy | Colleges/departments/programs, scoped students, separate DB roles, RLS | Full class/batch model, real Postgres CI and adversarial authorization tests |
| Academics | Student CRUD, qualifications, verification | Detailed semesters/subjects/backlogs, bulk import, correction review |
| Placement | Companies, assignments, drives, applicants, status transitions | Structured rounds/offer documents, employer evaluation, richer eligibility |
| Coding | Monaco, original drafts, hidden tests, protected Judge0 queue | Provision and harden Judge0; test languages/verdicts, retries, versioning, custom runs |
| Assessments | Timed MCQ, attempt scoring, one attempt | Browser timer/resume, rich question types, integrity and exam policies |
| Contests | Registration, timed submissions, live rank query | Unseen contest content, cohorts and large-scale load tests |
| Career | Skills, projects, talent passport, PDF upload/download | Resume versions, semantic matching, readiness evaluation |
| AI | Optional stateless FastAPI/Ollama gateway, rate limiting, assessment/contest restrictions | Real model deployment/evaluation, safety and latency benchmarks |
| Operations | Support tickets, notifications, manual plans, active quota, live dashboard and audit | Payment integration, protected object storage, email delivery, backups, monitoring |
| Quality | TypeScript and frontend builds, nine SQL migrations and embedded Postgres scope checks, Python gateway tests; CI configuration | Full backend compilation, unit/integration tests, Keycloak/PostgreSQL/Judge0/Ollama integration, production security/load/restore drills |

Source implementation is not a declaration of full acceptance or production readiness.
