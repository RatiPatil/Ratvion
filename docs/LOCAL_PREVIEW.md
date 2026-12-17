# Application-first local preview

On Windows, keep Docker Desktop running and execute:

```cmd
cd /d C:\Users\ratik\Ratvion && git pull origin development && powershell -ExecutionPolicy Bypass -File infra/start-demo.ps1
```

Open http://localhost:3001 and choose any role. No identity setup required for this preview.

- Separate Compose project `ratvion-demo`, database `ratvion_demo`, and named volume. Do not use real student records in this no-login environment.
- The browser calls the same-origin frontend API proxy, and the API uses restricted synthetic identities, unchanged business rules, and PostgreSQL row-level policies. The header-based demo mechanism is enabled only by the demo Spring profile with the exact dedicated database URL.
- Existing secure RATVION runs separately at http://localhost:3000. Its Keycloak login and existing data are preserved.
- The preview supports real registration, verification, semester results, application lifecycle, interviews, offers, MCQ scoring, contest registration, skills, projects, certifications, career matching, notifications, subscriptions and support.
- Judge0 and Ollama remain external optional providers. No simulated compilation verdicts or AI answers are used.
- Changing local demo records persists in the demo volume; normal shutdown does not delete it.

Stop only the preview:

```cmd
docker compose --env-file .env.demo -f compose.demo.yaml -p ratvion-demo down
```

The workspace selector groups roles by area. Dashboards use grouped navigation, responsive mobile menus and paginated searchable tables. Review the Local demo end-to-end CI workflow for server and browser tests. Never expose this demo as a public deployment.
