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
