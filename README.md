# RATVION
Campus talent intelligence · Code. Compete. Conquer.

## Foundation release (development only)
Java 21 / Spring Boot, PostgreSQL / Flyway, Keycloak OIDC, Next.js / TypeScript. Separate role entry routes and server-verified role claims. Initial college, membership, student, company, recruitment drive and application workflows.

## Run locally
Install Docker with Compose. Copy `.env.example` to `.env`; choose strong unique passwords for PostgreSQL and the Keycloak bootstrap admin. Run `docker compose up --build`. Open http://localhost:3000. The service ports bind to loopback.

In Keycloak at http://localhost:8080/admin, log in with the bootstrap admin, select realm ratvion, create a user, configure a password, and assign SUPER_ADMIN realm role. Sign in through the Super Admin portal. Create colleges, add other Keycloak users with appropriate realm roles, and grant matching college memberships using their Keycloak subject IDs. A student record must link to that subject to apply to a drive. Do not expose this dev configuration to the Internet.

## Status
This is a first source implementation, not a production-ready release. No real data. Remaining work: database runtime/migration role separation and forced RLS, department/faculty/recruiter scope, academic UI, student editing UI, placement stages and offers, assessments, Judge0, AI, billing, protected storage, support tickets, operational monitoring, accessibility and end-to-end verification. Unimplemented screens explicitly show only available features.

### Codevia coding practice

The local Docker demo runs Java 17, C++17, Python 3 and JavaScript. See the [execution guide](docs/execution.md) for setup, examples, limits and troubleshooting.

## RATVION Simple
The current local application has four student modules: Dashboard, Coding, Placement and Profile. Sign up, complete onboarding, then sign in normally. A single Super Admin can manage students, problems, drives and application statuses. Run `powershell -ExecutionPolicy Bypass -File infra/start-demo.ps1` on Windows. The script generates the admin password in the ignored local `.env.demo` (email `admin@ratvion.local`). The new app uses an independent `app_v2` database schema and does not delete older records. Existing legacy services and APIs are not enabled in Simple mode. The localhost configuration is for development, not public deployment.

### Quick Windows startup
Run `run.cmd` from the repository root to start the existing Docker images without a forced rebuild. On the first startup, Compose builds missing images. Run `run.cmd update` on the development branch to pull changes and rebuild. Both commands preserve the database volume and local `.env.demo` credentials.
