# RATVION

Code. Compete. Conquer.

AI-powered multi-college competitive programming and campus recruitment platform.

## Status
Phase 1: database-first foundation in progress. Not production-ready. No working login or compiler is claimed yet.

## Stack
Java 21, Spring Boot, React/Next.js, TypeScript, PostgreSQL, Flyway, Spring Security, Keycloak, Python/FastAPI, Ollama, Judge0 CE. Local development uses free software; production infrastructure may incur costs.

## Problem statement
Colleges, students and recruiters use disconnected systems for academic records, coding practice, assessments and placement tracking. RATVION integrates these workflows with tenant isolation, verified academic histories and AI-assisted career development.

## Roadmap
1. Database constraints, migrations, isolation tests and architecture.
2. Authentication and role-specific dashboards.
3. College administration and student onboarding.
4. Coding arena, contests and assessments.
5. Companies, recruitment drives, eligibility, applications and offers.
6. AI mentor, resume analysis and career recommendations.
7. Analytics, notifications, security and pilot testing.

## Roles
Super Admin, College Admin, TPO, Department Admin, Faculty, Problem Setter, Company Admin, Recruiter, Student, Support Admin. Permissions are scoped to organizations and enforced on the server.

## Database policy
Flyway SQL is the source of truth; Hibernate validates rather than mutates schemas. Use UUIDs, composite tenant foreign keys, transaction-local tenant context, least privilege and row-level security. Never commit secrets or real student data.

## Running locally
Runnable setup instructions will be added with the application foundation. Java 21, Maven, Node.js LTS, PostgreSQL and Docker/WSL2 are planned prerequisites.

## Verification
Initial documentation only; builds and integration tests are pending. Trademark clearance and production security review are pending.
