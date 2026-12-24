# DevOps Incident & Uptime Monitor

A full-stack DevOps incident management and automated uptime monitoring platform. It continuously monitors target APIs/endpoints, collects real-time Prometheus metrics, automatically triggers incidents and webhook alerts on downtime, and visualizes system health via Grafana and a Next.js dashboard.

## Features

- **User Authentication:** Secure registration and login with `bcrypt` password hashing and JWT protection.
- **Automated URL Monitoring:** Register any API or website URL (`POST /api/monitors`) to ping at regular intervals.
- **Auto-Incident & Webhook Alerts:** Automatically creates an `OPEN` incident in PostgreSQL and sends Discord/Slack alerts when a monitored endpoint goes down (`5xx` or timeout), and auto-resolves when it recovers.
- **Manual Incident Management:** Create, triage, assign engineers, and resolve incidents via REST APIs and dashboard.
- **Observability & Metrics:** Exposes HTTP request counts, latency, and system metrics at `GET /metrics` for Prometheus scraping and Grafana dashboards.
- **Containerized Stack & CI:** Multi-container Docker Compose setup (Node.js API, PostgreSQL, Prometheus, Grafana) with automated GitHub Actions CI testing.

## Tech Stack

- **Backend:** Node.js, Express.js, PostgreSQL (`pg`), JWT, `bcrypt`, `node-cron`
- **DevOps & Monitoring:** Docker, Docker Compose, Prometheus (`@prometheus-io/client`), Grafana, GitHub Actions
- **Frontend:** Next.js, TypeScript, Tailwind CSS

## Project Structure

```text
devops-incident-monitor/
├── .github/workflows/ci.yml        # Automated CI testing pipeline
├── prometheus/prometheus.yml       # Prometheus scrape config
├── src/
│   ├── config/database.js          # PostgreSQL connection pool
│   ├── controllers/                # Request handlers (auth, monitor, incident)
│   ├── middleware/                 # JWT auth & Prometheus metrics middleware
│   ├── migrations/                 # SQL table schemas (users, monitors, incidents)
│   ├── routes/                     # Express API routes
│   ├── services/                   # Business logic & Discord/Slack webhook alerts
│   ├── workers/uptime.worker.js    # Background URL health-check scheduler
│   └── server.js                   # App entry point & /metrics endpoint
├── Dockerfile
├── docker-compose.yml              # Runs API + PostgreSQL + Prometheus + Grafana
├── package.json
└── .env.example