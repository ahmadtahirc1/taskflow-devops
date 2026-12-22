# TaskFlow - DevOps Final Term (CSC418)

**Muhammad Ahmad - FA23-BSE-217 - Instructor: Dr. M. Hasanain Ch**

Student task manager in three tiers, containerised, tested, and deployed to Kubernetes.

| Tier | Technology | Folder |
|---|---|---|
| Frontend | HTML, CSS, JavaScript on nginx | `frontend/` |
| Backend | Node.js 20 + Express REST API | `backend/` |
| Database | PostgreSQL 16 | `database/` |

## Run with Docker Compose
    copy .env.example .env
    docker compose up -d --build
    docker compose ps
    # open http://localhost:8080

## Tests
    cd backend  && npm ci && npm test
    cd frontend && npm test
    pip install -r selenium/requirements.txt && python selenium/test_taskflow.py

## Kubernetes (images from Docker Hub)
    docker compose build      (with DOCKER_USER set to your Docker Hub name)
    docker compose push
    powershell -ExecutionPolicy Bypass -File scripts\deploy-k8s.ps1 -DockerUser <name>
    # open http://<local-ip>:8081

## CI/CD
`.github/workflows/ci-cd.yml` runs on push and pull request: build, tests, Docker
build and push, deploy to a Kubernetes (kind) staging cluster.
Repository secrets needed: `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN`.

## API
| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | API and database check |
| GET | `/api/info` | Which container / pod answered |
| GET | `/api/tasks` | List tasks |
| GET | `/api/stats` | Dashboard numbers |
| POST | `/api/tasks` | Add `{title, course, priority, due_date}` |
| PATCH | `/api/tasks/:id` | Mark done / not done |
| DELETE | `/api/tasks/:id` | Delete |
