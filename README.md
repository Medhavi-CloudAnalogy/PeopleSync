# PeopleSync — HRMS Platform

PeopleSync is a modern **Human Resource Management System (HRMS)** designed to centralize employee management, attendance, leave management, roles, permissions, and other HR operations in a single platform.

The platform is being built with a scalable architecture so additional HR features such as payroll, recruitment, performance management, and reporting can be added over time.

---

## 🚀 Project Overview

PeopleSync provides organizations with a centralized platform to manage their workforce and HR operations.

### Core Goals

- Manage employees and organizational structure
- Provide secure authentication and authorization
- Manage departments, roles, and permissions
- Track employee attendance
- Manage leave requests and approvals
- Provide role-based dashboards
- Maintain a scalable and maintainable backend architecture
- Support future HR modules such as payroll and performance management

---

## 🏗️ Technology Stack

### Frontend

- **Next.js**
- **React**
- **Ant Design**
- **styled-components**

### Backend

- **Node.js**
- **Express.js**
- **GraphQL**
- **Apollo Server**

### Database

- **PostgreSQL**
- **Prisma ORM**

### Authentication & Firebase Services

- **Firebase Authentication**
- **Firebase Admin SDK**
- **Firebase Cloud Messaging (FCM)**
- **Firebase Storage**

### Development

- **JavaScript**
- **CommonJS**
- **npm**
- **Git**

---

## 🧩 Core Modules

### Authentication

- Firebase Authentication
- Firebase ID token verification
- Secure authenticated GraphQL requests
- User authentication context
- Role-based authorization
- Light/dark mode and accent-color theme controls are available from the signed-in app profile menu; saved display mode and accent color are restored on the landing page and app.

### Annual leave calendars

- **Leave Calendar** (`/leave-calendar`) shows the annual company holidays and non-working days for the employee's assigned calendar.
- The Leave Calendar sidebar link is shown only to SUPER_ADMIN and ADMIN, who can edit calendar dates. HR can still view schedules and manage employee calendar assignments from other authorized flows.
- Each employee is assigned to either the **Trainee** or **Permanent employee** calendar. HR and admins manage employee assignments; existing employees default to Permanent until assigned otherwise.
- SUPER_ADMIN and ADMIN can add, edit, and remove dates for either calendar and any supported year. HR can view both schedules and manage assignments, but cannot edit calendar dates.
- Calendar holidays are excluded from chargeable leave weekdays and are not marked as `ON_LEAVE` when a request is approved.
- The compact dashboard Holidays card shows the next date on the employee's assigned calendar within the current calendar year. Clean festival artwork is fitted to the right without duplicating text; left and right arrows browse holidays within that year and disable at its first and last entries. Past holidays are faded only in the year-selectable, two-column **View All** list.
- The dashboard and annual admin calendar use festival-specific artwork for Christmas, Guru Nanak Jayanti, Dussehra, Mahatma Gandhi Jayanti, Ganesh Chaturthi, Raksha Bandhan, and Govardhan Puja. The **View All** list keeps one compact month/day tile per holiday.

After updating the Prisma schema, create/apply the migration and regenerate Prisma Client from `server`:

```powershell
npm run db:migrate -- --name annual_leave_calendars
npm run db:generate
```

### Personal attendance

- **Me → Attendance** keeps Attendance Log, Calendar, and Attendance Requests as in-page tabs, so switching views does not navigate away from the attendance page or replace its summary cards.
- The calendar shows a Monday-first month grid with attendance, weekly-off, leave, holiday, and regularization status where available. Attendance Requests lists the signed-in employee's regularization requests.
- Work From Home / On Duty and Remote Clock-in request panels show the empty state; those request types are not currently exposed by the PeopleSync API.

### My Team

- **My Team** (`/my-team`) shows the signed-in employee, their own direct and indirect reports, and the other employees below their manager, with today's leave/attendance summary, a month-by-month team calendar, and employee contact cards. If the employee has no manager, the roster is limited to them and their own reports.
- The team view is scoped to reporting relationships rather than everyone assigned to the same team; phone numbers follow the existing directory visibility rules.

### Dashboard employee milestones

- The dashboard greeting uses the employee's first and last name when available, and falls back to the first name when no last name is set.
- The dashboard groups birthdays and work anniversaries happening today separately from upcoming events within the next 15 days using the company's calendar date, and shows today's and recent joiners.
- Hovering an employee avatar shows their full name and milestone. The three-dot action opens a compact contact and work-details card; its profile button opens `/employees/[id]`.
- Employee records currently have no profile-photo or secondary-job-title fields, so milestone avatars use initials and that title displays as unavailable. Phone numbers in the details card follow the existing employee-profile visibility rules.

### Projects and timesheets

- **Projects** (`/projects`): list, create and edit projects, change status (Active, On hold, Closed), manage members and roles, and add, edit or deactivate tasks. Project codes are generated and saved by the backend using the client name; new codes follow `CA-[client code]-[client number]-PC[project number]` and increment within each client. Projects without a client use the internal code `CA-IN-0001-PCxx`. SUPER_ADMIN, ADMIN and HR manage every project; a project manager manages only their own members and tasks.
- **Team Timesheets** (`/timesheets/team`): managers can view submitted timesheets for all direct and indirect reports, as well as eligible members of projects they manage; reporting ancestors are excluded from project-based access. Approval remains limited to direct reporting managers and eligible project managers. HR can view all but only approve or reject where they are the reviewer.
- **Review Queue** (`/timesheets/queue`): every submitted task-week waiting for your approval, oldest week first, with a link to the employee's week.
- **Audit fields**: projects and tasks record who created and last updated them (shown on the project page); every change is also written to the audit log.

### Performance objectives

- The My Space sidebar's **Performance** link opens `/me/performance`, which redirects to the employee's objectives dashboard.
- Employee-created individual objectives remain pending until an eligible manager approves them. Managers review objectives and pending changes in **Inbox → Take Action**; HR and admin roles can also review them.
- Managers can approve or reject an objective or change request and add an optional rejection note. Rejected objectives can be edited and resubmitted. Employees cannot request deletion while an objective's initial approval is pending or rejected. After approval, deletion remains a manager-reviewed request; rejected deletion requests leave the objective unchanged.
- Managers can assign objectives directly to their direct reports at `/performance/objectives/assign`. Assignments are active immediately and do not require the manager to approve their own assignment.
- Adding a task or sub-objective opens a dedicated parent-aware form for its owner, description, timeframe, and success metric. Items added to an approved employee objective are created after manager approval.
- Employees can add sub-objectives while an objective awaits its initial approval, but cannot remove them until approval. Sub-objective progress is independently editable from 0% to 100%, including after reaching 100%, using a check-in dialog that shows the current and target values, derives status from progress, and accepts an optional note recorded in objective history. The parent progress is the average of its sub-objectives and updates after approval when their progress changes or sub-objectives are added, edited, or removed. Progress entered before approval is retained but does not affect the parent until approval.
- Editing a sub-objective opens the full objective editor so its description, type, priority, timeframe, and success metric can be maintained independently; its owner follows the parent objective.
- Objectives without sub-objectives retain the existing manual progress update flow. Existing objectives without a pending approval history remain available as before.
- Objective review notifications link to **Inbox → Take Action** and refresh the performance review queue through the live notification stream.

This feature adds the `GoalChangeRequest` model and notification enum values. After updating the server schema, create/apply the migration and regenerate Prisma Client from `server`:

```powershell
npm run db:migrate -- --name objective_change_requests
npm run db:generate
```

### In-app notifications

- Real-time notifications are delivered to authenticated clients over a Server-Sent Events (SSE) stream; this implementation does not use Socket.IO.
- Leave and attendance regularization requests and cancellations notify the eligible reporting manager, or HR when there is no eligible manager. Regularization reviewers can use `/attendance/regularizations` to review pending requests and inspect cancellations.
- Timesheet submissions notify the active direct manager and eligible active project managers for non-learning tasks. Reviewers open `/timesheets/queue`; indirect reporting visibility alone does not grant approval.
- Rejections notify the employee, including the review note when supplied. Approvals do not create notifications; previously saved approval notifications remain in the inbox.
- The notification stream refreshes leave, regularization, attendance, timesheet, and dashboard data. Silent approval refreshes require the PostgreSQL listener (`DATABASE_DIRECT_URL`); without it, notification polling still delivers saved notifications, and approval changes appear on the next normal refresh.
- Project assignment, role-change and removal notifications are disabled by default until the database has the new notification enum values. After updating the database schema, set `PROJECT_MEMBERSHIP_NOTIFICATIONS=true` in the server environment and restart the API. Notification links open the employee's allocated-projects page; existing memberships are not notified retroactively.

### Employee directory API

The authenticated GraphQL API provides employee directory search and filters, employee cards, manager/reporting-chain lookups, direct reports, and a depth-limited organization tree. Former employees are limited to HR roles, and phone numbers are only returned to privileged users, the employee, their manager, or their direct reports. After changing server GraphQL schemas, run `npm run codegen` from `server` to refresh the published schema and resolver types.

For a development database, verify `server\.env` points to the intended database, then create and apply the migration yourself:

```powershell
cd server
npx prisma migrate dev --name project_membership_notifications
```

Commit and deploy the resulting migration through the normal deployment process before enabling the flag in other environments.

### Organization module

- **Structure management**: departments support parent/sub-department hierarchy and head assignment; designations support levels and grades; locations store office address details; teams support department placement and lead assignment. All reference entities support search, active-state filtering, sorting, pagination, and audited create/update/deactivate/reactivate operations.
- **Organization mappings**: cost centres and business units have unique codes and employee assignment counts. Employee profiles and bulk workflows can assign department, designation, location, team, primary manager, dotted-line manager, cost centre, and business unit. Invalid, inactive, self-reporting, and circular primary-reporting assignments are rejected.
- **Employee directory and chart**: authenticated users can use the advanced directory and lazy organization chart. HR roles can view former employees and perform management actions. Charts can be scoped by department, location, or team, searched, individually expanded, globally expanded, printed to PDF, or exported as SVG.
- **Reporting and history**: the system exposes my manager, direct reports, reporting chains, manager reassignment, and dotted-line managers. Manager exits automatically reassign primary reports to the exited manager's manager and clear obsolete secondary relationships. Organizational assignment changes are append-only and retain effective date, reason, actor, old value, new value, and creation timestamp.
- **Analytics and exports**: the organization overview includes active headcount and distributions by department, designation, location, team, employment type, status, cost centre, and business unit. HR users can export every matching directory row to CSV or Excel; sensitive phone visibility remains controlled by the directory API.

The additive Prisma schema changes for this module have not been applied to a database automatically. Review the generated Prisma schema, then create and apply the migration through your normal database workflow:

```powershell
cd server
npx prisma migrate dev --name complete_organization_module
npx prisma generate
cd ..\client
npm run codegen
```

No existing organization records are deleted by the migration or by these code changes. Deploy the migration before enabling the new organization operations in an environment.

### Employee identity and payroll profiles

Employees can read their own identity and payroll profile; HR, ADMIN, and SUPER_ADMIN can manage identity documents, verify them, and edit payroll details. Managers cannot access these records. Identity numbers and payroll identifiers are encrypted with `BANK_ENCRYPTION_KEY`; employees see only masked payroll identifiers.

Identity-document uploads require a private S3 bucket. Set `IDENTITY_DOCUMENT_S3_BUCKET` and `IDENTITY_DOCUMENT_S3_REGION` in `server\.env`, and configure the server's AWS credential provider with access limited to the identity-document object prefix (`PutObject`, `HeadObject`, `GetObject`, and `DeleteObject`). Keep S3 Block Public Access enabled and configure bucket CORS to allow the client origin to `PUT` with `Content-Type` and `x-amz-server-side-encryption` headers. The server signs short-lived upload and download URLs and requires AES256 server-side encryption for uploads.

The identity-file and encrypted-payroll schema migration is not applied automatically. Prisma migrations use `DATABASE_DIRECT_URL` when configured; set it to the current non-pooled Prisma Postgres connection string because the pooled URL may not support migration advisory locks. After reviewing the migration and taking the required database backup, deploy it, generate Prisma Client, then run `npm run payroll:encrypt-legacy` from `server` to encrypt and clear any existing plaintext PF, UAN, and ESI numbers. Do not start the one-time backfill before the migration is applied. Salary revisions and payslip publishing are separate workflows and are not exposed in the current profile UI/API.

---

## 💻 Develop with live reload (recommended)

Docker images contain a built snapshot of the code, so edits are not picked up until you rebuild. For day-to-day work, run only PostgreSQL in Docker and run the apps with `npm run dev` (instant reload, low resource use).

1. Start the database (from the project root):

   ```powershell
   docker compose up -d db
   ```

2. In `server\.env`, point `DATABASE_URL` at the Docker database (use the `POSTGRES_PASSWORD` from the root `.env`; if you changed `POSTGRES_PORT`, use that port):

   ```
   DATABASE_URL="postgresql://peoplesync:<POSTGRES_PASSWORD>@localhost:5432/peoplesync?schema=public"
   ```

3. Terminal 1, the API (`tsx watch`, restarts on every change):

   ```powershell
   cd server
   npm install            # first time only
   npx prisma migrate deploy   # first time, or after pulling new migrations
   npm run dev
   ```

4. Terminal 2, the client (hot reload):

   ```powershell
   cd client
   npm install            # first time only
   npm run dev
   ```

   Open http://localhost:3000. The client needs `NEXT_PUBLIC_*` values in `client\.env` (see `client\.env.example`).

Before opening a PR, do one full-stack check with `docker compose up --build -d` (see below). Run `docker compose stop api client` first if the Docker API/client are already running, because they use the same ports (4000 and 3000).

---

## 🐳 Run with Docker

[docker-compose.yml](docker-compose.yml) runs four things:

| Service | Purpose | Port |
|---|---|---|
| `db` | PostgreSQL 17 (data kept in the `postgres_data` volume) | `127.0.0.1:5432` (`POSTGRES_PORT`) |
| `migrate` | Runs `prisma migrate deploy`, then exits | - |
| `api` | Express + GraphQL backend | `4000` |
| `client` | Next.js frontend | `3000` |
| `seed` | Demo seed, **opt-in** (`tools` profile) | - |

Run all commands from the project root in PowerShell.

### 1. First-time setup

1. Install and start Docker Desktop.
2. Create the env files:

   ```powershell
   Copy-Item .env.example .env
   Copy-Item server\.env.example server\.env
   ```

3. Root `.env` (used by Compose): set `POSTGRES_PASSWORD` (a password you choose for the Docker DB) and the `NEXT_PUBLIC_FIREBASE_*` values.
4. `server\.env`: set the Firebase Admin credentials, `BANK_ENCRYPTION_KEY`, etc. `DATABASE_URL` is supplied by Compose and overrides this file inside containers.
5. Never commit `.env` files (they are git-ignored). Compose reads only the **root** `.env` for `${...}` values.

> If port 5432 is taken by a local PostgreSQL, set `POSTGRES_PORT=5433` in `.env`.

### 2. Start / build

```powershell
docker compose up -d db               # PostgreSQL only
docker compose up -d                  # everything
docker compose up --build -d          # rebuild images, then start
docker compose build                  # build images only
docker compose build --no-cache api   # rebuild one service from scratch
docker compose up -d --build client   # rebuild + restart one service
```

Open the app at <http://localhost:3000>; GraphQL is at <http://localhost:4000/graphql>. `NEXT_PUBLIC_*` values are baked in at build time, so rebuild the client after changing them.

#### Run all services or one at a time

| Goal | Command | Notes |
|---|---|---|
| All services | `docker compose up -d` | Starts `db` → `migrate` → `api` → `client` |
| All services, rebuild first | `docker compose up --build -d` | Use after code changes |
| Database only | `docker compose up -d db` | |
| Run migrations only | `docker compose run --rm migrate` | Starts `db` if needed |
| API | `docker compose up -d api` | Also starts `db` and `migrate` |
| Client | `docker compose up -d client` | Also starts `db`, `migrate` and `api` |
| One service, no dependencies | `docker compose up -d --no-deps api` | Dependencies must already be running |
| Rebuild + restart one service | `docker compose up -d --build api` | Same for `client` |
| Stop one service | `docker compose stop client` | |
| Stop all | `docker compose stop` | Keeps containers and data |
| Remove containers | `docker compose down` | Keeps database data |


Service dependencies are automatic: `api` waits for `db` and a successful `migrate`, and `client` waits for a healthy `api`.

| Service | URL / address |
|---|---|
| Frontend (`client`) | <http://localhost:3000> |
| API (`api`) | <http://localhost:4000/graphql> |
| Database (`db`) | `127.0.0.1:5432` (`POSTGRES_PORT`) |

**Mixed workflow (Docker database, apps run locally):**

| Step | Command |
|---|---|
| Start the database | `docker compose up -d db` |
| Run the API locally | `cd server; npm run dev` (`DATABASE_URL` in `server\.env` must point to `127.0.0.1:5432`) |
| Run the frontend locally | `cd client; npm run dev` |

### 3. Stop / remove

```powershell
docker compose stop                   # stop containers (keep them)
docker compose start                  # start stopped containers
docker compose restart api            # restart one service
docker compose down                   # remove containers + network, KEEP data
docker compose down --rmi local       # also remove images built here
docker compose down -v                # DELETES the database volume (all data lost!)
```

### 4. Status and logs

```powershell
docker compose ps                     # running containers
docker compose ps -a                  # include exited ones (e.g. migrate)
docker compose logs -f api            # follow one service
docker compose logs -f db client      # follow several
docker compose logs --tail 100 migrate
docker compose config                 # validate .env and show resolved config
```

### 5. Run commands in containers

```powershell
docker compose exec db psql -U peoplesync -d peoplesync       # SQL prompt
docker compose exec db pg_isready -U peoplesync -d peoplesync # health check
docker compose exec api sh                                    # shell in API container
docker compose run --rm migrate                               # re-run migrations
docker compose --profile tools run --rm seed                  # demo seed (opt-in)
```

Use your `.env` values instead of `peoplesync` if you changed `POSTGRES_USER` / `POSTGRES_DB`. The demo seed creates Firebase-backed demo accounts, employees, attendance, leave and regularization requests, notifications, audit logs, and two projects with timesheets. Run it from `server\` against the intended database after its schema is up to date:

```powershell
cd server
$env:SEED_PASSWORD = "Use-a-strong-demo-password"
npm run seed:demo
```

Choose a password for your demo Firebase accounts; do not use a production password. The people seed resets its demo employees before reseeding them, while the project seed replaces its two demo projects.

To restore only the Super Admin account and its employee profile, configure `SUPER_ADMIN_EMAIL` in `server\.env` and run:

```powershell
cd server
$env:SUPER_ADMIN_PASSWORD = "Use-a-strong-admin-password" # needed only if the Firebase account does not exist
npm run seed:superadmin
```

This only repairs/creates the configured Super Admin and does not reset other users. If the Firebase account already exists, its password is left unchanged.

### 6. Browse the database

**Prisma Studio** (reads the root `.env`, no password prompt; needs the `db` container running):

```powershell
cd server
npm run db
```

**pgAdmin / DBeaver:** host `127.0.0.1`, port `5432` (or your `POSTGRES_PORT`), database `peoplesync`, user `peoplesync`, and your `POSTGRES_PASSWORD`. Leave *Role* blank.

### 6b. Change the schema (migrate + generate)

After editing `server\prisma\schema.prisma`, run from `server\` (needs the `db` container running; these read the root `.env`):

```powershell
cd server
npm run db:migrate -- --name describe_your_change   # create + apply migration, regenerates Prisma client
npm run db:status                                   # check pending/applied migrations
npm run db:deploy                                   # apply existing migrations only (never resets)
npm run db:generate                                 # regenerate the Prisma client only
```

Commit the new folder in `server\prisma\migrations\`. Then rebuild so the API image includes it:

```powershell
cd ..
docker compose up --build -d
```

`db:migrate` is for local/dev databases only: if it offers to **reset** the database, answer no, because a reset wipes all data.

### 7. Load an existing database (one-time copy)

Restore **before** starting the API so migrations apply on top of the restored data. This copies PostgreSQL data only, not Firebase users or files. Keep dumps private.

```powershell
docker compose up -d db

# dump the source database (prompts for its password)
pg_dump -h <host> -p <port> -U <user> -d <database> -W --format=custom --no-owner --no-acl --file=peoplesync.dump

# restore into Docker
docker compose cp peoplesync.dump db:/tmp/peoplesync.dump
docker compose exec db pg_restore -U peoplesync -d peoplesync --no-owner --no-acl --clean --if-exists /tmp/peoplesync.dump

docker compose up --build -d
```

### 8. Back up the Docker database

```powershell
docker compose exec db pg_dump -U peoplesync -d peoplesync -Fc -f /tmp/backup.dump
docker compose cp db:/tmp/backup.dump .\backup.dump
```

### 9. Images, containers, volumes

```powershell
docker images                         # list images
docker ps -a                          # all containers
docker volume ls                      # volumes (peoplesync_postgres_data)
docker image rm peoplesync-api        # delete an image
docker image prune                    # remove dangling images
docker system df                      # disk usage
```

### Is my data safe?

Data lives in the `postgres_data` volume, not in the container.

| Action | Data kept? |
|---|---|
| `stop`, `restart`, `down`, removing containers/images, rebooting | Yes |
| `down -v`, `docker volume rm`, `docker volume prune`, resetting/uninstalling Docker Desktop | **No** |

Keep a recent backup (section 8) before risky operations.

## ⚙️ CI/CD

### GitHub Actions (`.github/workflows/`)

- `server-ci.yml` / `client-ci.yml`: type check, tests and build (plus lint for the client, and a Prisma migration check for the server) on pull requests and pushes to `dev` / `main`.
- `pr-description.yml`: fills the PR description when a PR is opened or marked ready for review, only if the body is still the untouched `.github/pull_request_template.md`. Human-edited bodies, drafts and fork PRs are left alone.
  - **Checklist and "Tested" are computed from the diff**, not by the AI: the schema box is unticked with a ⚠️ if `server/prisma/schema.prisma` changed without a new folder under `server/prisma/migrations/`; the env box is unticked with a ⚠️ if new env keys are added (zod keys in `server/src/config/index.ts` or new `process.env.X` reads) without a `.env.example` change; "Tested" lists the changed test files.
  - **Only the "What changed" bullets come from the AI** (Groq's OpenAI-compatible API, default model `openai/gpt-oss-20b`, free tier). GitHub Models was retired on 2026-07-30, so this needs a free Groq key: create one at https://console.groq.com/keys, then add it as the repo secret **`GROQ_API_KEY`** (Settings → Secrets and variables → Actions). To use another model, set a repo variable `GROQ_MODEL`. The AI gets only the first ~12 KB of the diff to stay inside Groq's free token limit. If the secret is missing or the call fails, the rest is still filled in and "What changed" shows a placeholder.
  - Lockfiles and generated code (`client/src/gql/`) are excluded from the diff, which is truncated at 60 KB.
  - Add the **`ai-describe`** label to a PR to regenerate the description (this overwrites the current body). Always review and edit the result.

### Jenkins (optional, self-hosted, free)

The root `Jenkinsfile` runs the same server and client checks in `node:22` containers. The Jenkins image (`jenkins/Dockerfile`) adds the Docker CLI. The `jenkins` service in `docker-compose.yml` uses the `ci` profile, so it never starts with the app stack. Its data lives in the `jenkins_home` volume.

> The service mounts the Docker socket and runs as root. Use it on a local machine only.

#### First-time setup

```powershell
docker compose --profile ci up -d --build --no-deps jenkins
docker compose logs jenkins   # initial admin password
```

1. Open http://localhost:8080 and unlock Jenkins with the password from the logs.
2. Choose **Install suggested plugins**, create an admin user, then install **Docker Pipeline** (Manage Jenkins → Plugins).
3. Create a **Multibranch Pipeline** job pointing at `https://github.com/ArvindCloudAnalogy/PeopleSync` (add a GitHub token credential if needed).

#### Daily use

Start Docker Desktop first and wait until the engine is running (`docker --version`, `docker compose version`).

| Task | Command |
|---|---|
| Start | `docker compose --profile ci up -d --no-deps jenkins` |
| Status | `docker ps` (container `peoplesync-jenkins-1`) |
| Logs | `docker logs -f peoplesync-jenkins-1` (`Ctrl+C` to stop viewing) |
| Restart | `docker compose --profile ci restart jenkins` |
| Stop (data kept) | `docker compose --profile ci stop jenkins` |
| Rebuild after editing `jenkins/Dockerfile` | `docker compose --profile ci up -d --build --no-deps jenkins` |

Use `stop`, not `down -v`: removing the `jenkins_home` volume deletes all jobs, users and credentials.

#### Jenkins URL

Open Jenkins at [https://sappy-gradation-joyride.ngrok-free.dev/](https://sappy-gradation-joyride.ngrok-free.dev/). It is reachable only while the ngrok endpoint and local Jenkins are running.


#### Automatic builds with a Cloudflare Tunnel

GitHub cannot reach `localhost`, so a tunnel exposes Jenkins publicly.

```
Developer → git push → GitHub → webhook → Cloudflare Tunnel → local Jenkins → build
```

1. In a **separate** terminal, keep this running:
   ```powershell
   cloudflared tunnel --url http://localhost:8080
   ```
   It prints a URL like `https://<random-words>.trycloudflare.com`. Anyone with that URL and a Jenkins account can reach Jenkins.
2. In GitHub: **PeopleSync → Settings → Webhooks**, set the payload URL to `https://<your-url>/github-webhook/`, content type `application/json`, event **Push**.
3. The quick-tunnel URL is temporary. If you close the terminal or restart the tunnel, the URL changes, so update the webhook's payload URL.
4. Jenkins needs the **GitHub** plugin for the webhook to trigger scans.

#### Troubleshooting

- Jenkins doesn't open: check `docker ps`, then `docker logs peoplesync-jenkins-1`.
- Pipeline fails with `permission denied ... docker.sock`: confirm `user: root` is set on the `jenkins` service.
- Compose asks for `POSTGRES_PASSWORD`: keep `--no-deps` in the commands above, or set it in the root `.env`.

