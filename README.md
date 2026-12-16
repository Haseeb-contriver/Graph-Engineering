# Mental Wellness Platform

A production-oriented Mental Wellness Platform built with strict separation across **Frontend Engineering**, **Backend Engineering**, **Data Engineering**, **Graph Engineering**, **AI/LLM Engineering**, and **DevOps / Infrastructure**.

> **Important Scope Notice:** This is a personal wellness-support platform, **not** a medical diagnosis, clinical treatment, or emergency monitoring system. AI features never diagnose conditions, fabricate data, or imply medical causation.

---

## 1. Mandatory Workspace Structure

```text
Graph Engineering/
├── GraphEngineering-FE/      # Next.js + TypeScript frontend (ONLY frontend code)
│   ├── .env.example
│   └── README.md
├── GraphEngineering-BE/      # Django + DRF + ETL + Neo4j + AI backend (ONLY backend code)
│   ├── .env.example
│   └── README.md
├── docker-compose.yml        # Local PostgreSQL & Neo4j infrastructure (+ FE/BE in Phase 7)
├── .gitignore
└── README.md                 # Master architecture & domain traceability document
```

---

## 2. System Architecture

```text
+---------------------------+        REST + JWT (/api/v1/*)       +-----------------------------------+
|   GraphEngineering-FE     | <---------------------------------> |        GraphEngineering-BE        |
|  Next.js 15 / TypeScript  |                                     |  Django 5.1 / DRF / Python 3.11   |
|  Tailwind / Recharts / RQ |                                     |                                   |
|  7 Pages + Page Copilots  |                                     |  +-----------------------------+  |
+---------------------------+                                     |  |     Backend Apps Layer      |  |
                                                                  |  | accounts, profiles, goals,  |  |
                                                                  |  | observations, activities,   |  |
                                                                  |  | care_circle, insights,      |  |
                                                                  |  | copilot, notifications      |  |
                                                                  |  +--------------+--------------+  |
                                                                  |                 |                 |
                                                                  |                 v                 |
                                                                  |  +-----------------------------+  |
                                                                  |  |    PostgreSQL (Primary)     |  |
                                                                  |  |  Transactional + Analytics  |  |
                                                                  |  +------+---------------+------+  |
                                                                  |         |               ^         |
                                                                  |         v               |         |
                                                                  |  +-----------------------------+  |
                                                                  |  |   Data Engineering (ETL)    |  |
                                                                  |  | Extract -> Validate ->      |  |
                                                                  |  | Transform (Pandas/SQL) ->   |  |
                                                                  |  | Load (Idempotent/Watermarks)|  |
                                                                  |  +--------------+--------------+  |
                                                                  |                 |                 |
                                                                  |                 v                 |
                                                                  |  +-----------------------------+  |
                                                                  |  | Graph Engineering (Sync)    |  |
                                                                  |  | PG -> Neo4j Traceable Map   |  |
                                                                  |  +--------------+--------------+  |
                                                                  |                 |                 |
                                                                  |                 v                 |
                                                                  |  +-----------------------------+  |
                                                                  |  |  Neo4j (Derived Graph DB)   |  |
                                                                  |  +-----------------------------+  |
                                                                  |                                   |
                                                                  |  +-----------------------------+  |
                                                                  |  | AI/LLM Engineering (Copilot)|  |
                                                                  |  | Context Builder (ORM/Auth)  |  |
                                                                  |  | -> Prompt Mgr -> OpenAI API |  |
                                                                  |  | -> Response Validator       |  |
                                                                  |  | (NO RAG / NO Vector DB)     |  |
                                                                  |  +-----------------------------+  |
                                                                  +-----------------------------------+
```

---

## 3. Engineering Domain Separation & Traceability

| Engineering Category | Owned Modules | Core Responsibilities |
|---|---|---|
| **Frontend Engineering** | `GraphEngineering-FE/` | 7 App Router pages, typed REST client, Recharts visualizations from real backend analytics, Care Circle UI, page-specific Copilot drawers, Vitest/RTL tests |
| **Backend Engineering** | `GraphEngineering-BE/config/`, `apps/*` | Auth (JWT), user isolation, CRUD REST APIs, Care Circle permission enforcement, DRF serializers/viewsets, read endpoints for Insights |
| **Data Engineering** | `GraphEngineering-BE/data_engineering/` | Incremental extraction from PostgreSQL, data quality checks, Pandas/SQL daily & weekly aggregations, idempotent loading into analytics tables, pipeline run tracking |
| **Graph Engineering** | `GraphEngineering-BE/graph_engineering/` | Neo4j connection pooling, node/relationship schema & constraints, PostgreSQL-to-Neo4j sync (`pg_id` traceability), duplicate prevention, Cypher query services |
| **AI / LLM Engineering** | `GraphEngineering-BE/ai_engineering/` | Context Builder (authenticated ORM + analytics + authorized Care Circle data), Prompt Manager, AI Orchestrator, OpenAI service, Response Validator (no RAG) |
| **DevOps / Infrastructure** | `docker-compose.yml`, `.gitignore`, Dockerfiles, `.env.example` | Local PostgreSQL & Neo4j containers, service healthchecks, environment isolation, logging, deployment readiness |

---

## 4. Phased Implementation Roadmap

1. **Phase 1 — Workspace & Architecture** *(Current Phase)*: Environment inspection, directory setup, Compose infrastructure, architecture & schema design.
2. **Phase 2 — Backend Foundation**: Django project, PostgreSQL schema & migrations, JWT auth, user isolation, core CRUD APIs (Profiles, Observations, Activities, Goals, Care Circle).
3. **Phase 3 — Frontend Foundation**: Next.js + TypeScript setup, layout & auth flow, all 7 pages, real API integration, Insights charts.
4. **Phase 4 — Data Engineering**: ETL extractors, validators, Pandas/SQL transformers, analytics tables, incremental watermarks, management commands, ETL tests.
5. **Phase 5 — Graph Engineering**: Neo4j connection, schema constraints, PG-to-Neo4j synchronization with `pg_id` traceability, Cypher query services, graph tests.
6. **Phase 6 — AI / LLM Engineering**: OpenAI integration, Context Builder, Prompt Manager, AI Orchestrator, Response Validator, all page-specific Copilots (FE + BE), mocked AI tests.
7. **Phase 7 — Integration & Deployment**: End-to-end verification, FE/BE Dockerfiles, full Docker Compose stack, logging/monitoring, deployment guide.
