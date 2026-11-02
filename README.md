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

Use your `.env` values instead of `peoplesync` if you changed `POSTGRES_USER` / `POSTGRES_DB`. The seed scripts create Firebase-backed demo accounts, so configure `server\.env` and `SEED_PASSWORD` first and only run them on a database where that is appropriate.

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
- `pr-description.yml`: when a PR is opened with an untouched template, GitHub Models (`openai/gpt-4o-mini`) drafts the description from the diff using `.github/pull_request_template.md`. It uses the built-in `GITHUB_TOKEN`, so no API key is needed. Review and edit the result.

### Jenkins (optional, self-hosted, free)

The root `Jenkinsfile` runs the same server and client checks in `node:22` containers. The Jenkins image (`jenkins/Dockerfile`) adds the Docker CLI.

```bash
docker compose --profile ci up -d --build --no-deps jenkins
docker compose logs jenkins   # initial admin password
```

Open http://localhost:8080, install the **Docker Pipeline** plugin, then create a **Multibranch Pipeline** job pointing at this repo. The service mounts the Docker socket and runs as root, so use it on a local machine only.
