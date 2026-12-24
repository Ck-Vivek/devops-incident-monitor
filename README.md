# DevOps Service Monitoring & Incident Tracking API

A backend observability and incident management API built with Node.js, Express, PostgreSQL, Docker, `node-cron`, and Prometheus. The service automates endpoint health checks, manages incident lifecycles with duplicate prevention and auto-resolution, and exposes live HTTP and runtime metrics for scraping.

---

## Overview

Modern backend services need automated detection and clean incident state tracking without manual polling. This project provides a RESTful API backed by PostgreSQL that allows authenticated users to register target services, run on-demand or scheduled health checks, track outages from `OPEN` through `RESOLVED`, and monitor API performance via Prometheus.

---

## Core Capabilities

| Area | Implementation |
| --- | --- |
| **Authentication** | JWT-based registration and login with protected API routes |
| **Service Management** | Full CRUD for monitored endpoints plus manual health-check triggers |
| **Automated Monitoring** | `node-cron` worker (`*/1 * * * *`) with an in-memory overlap lock |
| **Incident Lifecycle** | Auto-creates `OPEN` incidents on failure, guards against duplicates, and auto-resolves with timestamps and notes on recovery |
| **Database Schema** | Versioned SQL migrations (`001`–`005`) mounted directly into PostgreSQL via Docker Compose |
| **Observability** | `prom-client` middleware exporting Node.js runtime metrics, `http_requests_total`, and `http_request_duration_seconds` at `GET /metrics` |

---

## Architecture Flow

```text
Client / Thunder Client
        │
        ▼
Express API (Port 5000) ────► metrics.middleware.js ────► GET /metrics ◄──── Prometheus (Port 9090)
        │
        ├──► Auth, Services & Incidents Routes
        │
        ├──► PostgreSQL (Port 5433 -> 5432, Migrations 001–005)
        │
        └──► node-cron Worker (src/workers/uptime.worker.js)
                    │
                    └──► Pings registered URLs every 1 min
                           ├── DOWN ──► Creates OPEN incident (deduplicated)
                           └── UP   ──► Auto-resolves active incident
