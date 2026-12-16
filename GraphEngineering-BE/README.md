# GraphEngineering-BE — Mental Wellness Platform Backend

> **Strict Separation Rule:** This directory contains **Backend, Data Engineering, Graph Engineering, and AI/LLM Engineering** code only. Never place frontend source code inside `GraphEngineering-BE/`.

## Domain Architecture & Module Separation

| Package | Engineering Domain | Responsibility |
|---|---|---|
| `config/` | Backend Engineering | Django settings (`base`, `local`, `test`, `prod`), root URLs, ASGI/WSGI |
| `apps/accounts/` | Backend Engineering | Custom User model, JWT auth, registration, account deletion |
| `apps/profiles/` | Backend Engineering | User wellness profile, routine, preferences, baseline stressors |
| `apps/observations/` | Backend Engineering | Daily observations, mood, stress, energy, sleep, journal entries |
| `apps/activities/` | Backend Engineering | Activity catalog, logged activities, activity-observation links |
| `apps/insights/` | Backend Engineering | Read-only REST endpoints serving Data Engineering analytics tables |
| `apps/goals/` | Backend Engineering | Personal goals, progress logs, status transitions |
| `apps/care_circle/` | Backend Engineering | Supporter invitations, granular scope permissions, revocation |
| `apps/copilot/` | Backend / AI API | Authenticated REST endpoint for page-specific Copilot requests |
| `apps/notifications/` | Backend Engineering | Supportive reminders & Care Circle invitation notifications |
| `data_engineering/` | Data Engineering | Extractors, validators, Pandas/SQL transformers, loaders, aggregations, ETL monitoring |
| `graph_engineering/` | Graph Engineering | Neo4j driver connection, graph models, repositories, sync services, Cypher queries |
| `ai_engineering/` | AI / LLM Engineering | Context Builders (ORM/Analytics/Auth), Prompt Manager, Orchestrator, OpenAI client, Response Validator |
| `tests/` | Cross-Domain QA | Pytest suites covering auth, isolation, APIs, ETL, Neo4j sync, and mocked AI Copilot |

## Technology Stack (Python 3.11)

- **Web & API:** Django 5.1, Django REST Framework, `djangorestframework-simplejwt`, `django-cors-headers`, `drf-spectacular`
- **Database:** PostgreSQL (`psycopg[binary]`) — **sole source of truth**
- **Data Engineering:** `pandas`, SQL aggregations, Django management commands, pipeline execution tracking models
- **Graph Engineering:** `neo4j` official Python driver — derived, traceable (`pg_id`) graph layer
- **AI / LLM Engineering:** `openai` official Python SDK — **Context-Aware Copilot only (no RAG, no embeddings, no vector DB)**
- **Testing & Quality:** `pytest`, `pytest-django`, `factory-boy`, `ruff`

## Core Engineering Guardrails

1. **PostgreSQL is the single source of truth.** Neo4j holds a derived subset of entities and modeled associations (`pg_id` references back to PostgreSQL).
2. **No inline ETL in API requests.** Pipelines run via management commands (e.g., `manage.py run_etl_pipeline`) with idempotent, incremental watermarks.
3. **Zero trust on client `user_id`.** Every query, ETL export, graph traversal, and Copilot context build derives identity from the authenticated `request.user` and enforces Care Circle permissions server-side.
4. **Non-medical wellness support.** AI outputs are validated against medical diagnosis claims, fabricated statistics, and unsupported causation, and surface crisis-support resources if immediate danger is detected.

## Local Setup (Available starting Phase 2)

```bash
cp .env.example .env
uv venv --python python3.11 .venv
source .venv/bin/activate
uv pip install -r requirements/local.txt
python manage.py migrate
python manage.py runserver
```
