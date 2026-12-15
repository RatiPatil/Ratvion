# RATVION
Campus talent intelligence · Code. Compete. Conquer.

## Foundation release (development only)
Java 21 / Spring Boot, PostgreSQL / Flyway, Keycloak OIDC, Next.js / TypeScript. Separate role entry routes and server-verified role claims. Initial college, membership, student, company, recruitment drive and application workflows, student education submission, academic verification and placement status transitions.

## Run locally
Install Docker with Compose. Copy `.env.example` to `.env`; choose strong unique passwords for PostgreSQL and the Keycloak bootstrap admin. Run `docker compose up --build`. Open http://localhost:3000. The service ports bind to loopback.

In Keycloak at http://localhost:8080/admin, log in with the bootstrap admin, select realm ratvion, create a user, configure a password, and assign SUPER_ADMIN realm role. Sign in through the Super Admin portal. Create colleges, add other Keycloak users with appropriate realm roles, and grant matching college memberships using their Keycloak subject IDs. A student record must link to that subject to apply to a drive. Do not expose this dev configuration to the Internet.

## Status
This is a first source implementation, not a production-ready release. No real data. Remaining work: database runtime/migration role separation and forced RLS, department/faculty/recruiter scope, comprehensive academic UI, student editing UI, structured interview and offer records, assessments, Judge0, AI, billing, protected storage, support tickets, operational monitoring, accessibility and end-to-end verification. Unimplemented screens explicitly show only available features.

## Verification
Frontend dependency installation, TypeScript typecheck, and Next.js production build passed. HTTP smoke test: landing and all ten portal routes returned 200; unknown route returned 404. These are rendering checks only, not authenticated workflow tests. Backend Maven tests could not execute because dependency retrieval failed with the environment's Java TLS/proxy configuration. Docker is unavailable locally, so database migrations and Keycloak integration are not yet verified. Keep the development branch separate until these checks pass.

## Learning and support increment
Problem setters can draft original problems and add tests before publication. Students submit code to an explicitly configured private Judge0 instance; the database queue reports real results only. Set RATVION_JUDGE_URL and optionally RATVION_JUDGE_TOKEN after provisioning a separate hardened Judge0 instance with network-disabled execution, wait mode and restricted access. No execution service is bundled or verified here. Timed one-attempt MCQ assessments, a self-reported skill passport and private support tickets are also implemented. These new backend workflows require integration verification. Future work includes coding contests, richer career intelligence, institutional scopes, billing, storage, and RLS.

## Institutional scope and AI increment
College admins can create departments/programs, assign existing department staff, and link students to programs. Department/faculty lists are department-scoped (class-level assignment pending). Company admins and recruiters use explicit company memberships and assigned recruitment drives; recruiter access is restricted to candidates in assigned drives. Optional internal AI gateway: configure RATVION_AI_URL=http://ai:8000, AI_INTERNAL_TOKEN (strong shared secret), and OLLAMA_URL (reachable private Ollama instance) in .env, then run docker compose --profile ai up --build. AI is disabled during active timed assessments, rate-limited, and never receives database records automatically. No model execution is verified in this environment.

## Contests and database security
Coding contests support registration, timed problem submissions and leaderboard ranking by solved problems/first accepted time. Practice problems are reused for this initial contest implementation; unseen contest-only content is future work. Fresh Compose installations require APP_DATABASE_PASSWORD in addition to POSTGRES_PASSWORD. The database initialization provisions a restricted ratvion_app account, Flyway uses the migration administrator, and core tenant tables now use FORCE RLS with transaction-local JWT-derived context. Existing volumes must provision ratvion_app before deploying V006; never delete data to apply this change. The SQL migration/scope tests are configured in CI against disposable PostgreSQL. Migration administrator must have BYPASSRLS to support the constrained definer helpers. These security policies are unverified until CI passes.

## Operations and verification
Manual subscription plans and active-plan student limits, application status notifications, private student document upload/download (bounded PDFs in PostgreSQL for this prototype), projects and student edit UI are implemented. Student identity binding is Super Admin-only and requires a matching college membership. No payment processor or production object storage is included. All eight SQL migrations and expanded actor/tenant/recruiter/notification checks were executed successfully against an ephemeral embedded PostgreSQL (PGlite) instance. Frontend TypeScript and production build completed. Live PostgreSQL, actual Keycloak login, Judge0 and AI integration, full Java compilation and release security tests remain required; these checks are not implied by the embedded SQL tests.

## Extended security and role dashboards
RLS now also covers department and company assignments, assessments, support and audit. All nine migrations and expanded tenant/recruiter/notification SQL tests passed on embedded PostgreSQL. Four Python AI gateway tests passed (health, invalid mode, missing authentication and missing model). Dashboard counts and Super Admin audit view now use authorized real records. Frontend typecheck and build checks passed before the dashboard update; rerun CI for this commit. No live AI/compilation verdicts are simulated.


## Local editor and startup
Monaco assets are copied from the pinned npm package during frontend build; there is no editor CDN dependency, and a plain-text fallback is available. On a fresh Windows system with Docker Desktop, run `powershell -ExecutionPolicy Bypass -File infra/start-local.ps1` from the checkout (the execution-policy change is limited to that invocation). The script generates unique local secrets only if .env does not exist and never deletes data volumes. Existing .env installations must supply APP_DATABASE_PASSWORD and provision the runtime role before deployment. See docs/ROADMAP.md for the verified/pending ledger. Expanded SQL checks for assessments and support also passed on embedded PostgreSQL.
