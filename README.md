# AI Contract Review Agent

A monorepo for an AI-powered contract review application. This project uses Next.js for the frontend, Trigger.dev for background tasks, Prisma for database management, and integrates with Gemini/Claude for AI analysis.

## Architecture

The project follows a modular monorepo architecture designed for scalability, provider-agnosticism, and human-in-the-loop workflows.

### 1. System Components

- **`apps/web` (Interaction Layer):** A Next.js application that serves as the primary interface. It handles user authentication, file uploads (up to 10MB), and human-facing actions. It is designed to be an exchangeable interaction layer; all business workflows are triggered from here but defined elsewhere.
- **`packages/tasks` (Workflow Definition):** The "muscle" of the system. Powered by Trigger.dev, this package defines the long-running analysis pipelines, orchestrates parallel AI calls, and manages state transitions through "wait" tokens for human intervention.
- **Shared Packages (`@packages/*`):**
  - **`ai`:** A strict interface layer providing a platform-agnostic abstraction for LLM providers (Gemini, Claude).
  - **`database`:** Centralized Prisma schema and client, acting as the single source of truth for the entire system.
  - **`infrastructure`:** Encapsulated business communication channels (e.g., Email via Resend).
- **Auth**: It is implemented using [`BETTER AUTH`](https://better-auth.com)

### 2. Analysis Lifecycle (State Machine)

The contract review process is a linear state machine persisted in the database:

1. **Ingestion:** User uploads a PDF via `apps/web`. A `Contract` record is created with `PENDING` status, and the `processContractUpload` task is triggered.
2. **Decomposition:** The AI splits the contract into logical `Clauses` (Definitions, Warranties, etc.). This stage features **real-time token streaming** in the UI, allowing users to see the AI's "thought process" live.
3. **Parallel Analysis:** Each clause is analyzed in parallel for risk and ambiguity using a controlled-concurrency queue.
4. **Human Gate (WAITING):** The workflow suspends using `wait.forToken`. The system sends a notification via `infrastructure` and waits for user review in the dashboard.
5. **Reminder System:** If a review remains pending, a **7-day reminder task** automatically triggers to notify the user via email.
6. **Synthesis:** Once the user completes the review, the task resumes, generates a final executive summary, and moves the status to `COMPLETED`.

### 3. Key Design Principles

- **Real-time Visibility:** Built-in support for Trigger.dev Realtime, enabling live streaming of AI tokens and event-driven UI state transitions (phases) directly to the browser.
- **Provider Agnosticism:** The system interacts with LLMs exclusively through the `LLMProvider` interface. Switching between Gemini and Claude is a simple environment variable change (`AI_PROVIDER`), requiring zero modifications to the workflow logic.
- **Bring Your Own Key (BYOK):** Users provide their own AI API keys. This means all token usage, associated costs, and rate limits are managed directly through the user's provider account.
- **Database as Source of Truth:** Consistency between the Web layer and background tasks is maintained via the shared PostgreSQL database, ensuring that task states are always recoverable and verifiable.
- **Strict Separation of Concerns:** Web handles _User Intent & Persistence_, while Tasks handle _Workflow Orchestration & Side-effects_.

## Prerequisites

- [Node.js](https://nodejs.org/) (I used v22.13.1)
- [pnpm](https://pnpm.io/) (I used v11.5.0)
- [Docker](https://www.docker.com/) (for running the local database)
- [Trigger.dev Account](https://trigger.dev/) (for background tasks)
- [Resend Account]()<https://resend.com/emails> (for sending emails)

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/SaidiBTW/ai-contract-review-agent.git
cd ai-contract-review-agent
```

### 2. Install dependencies

```bash
pnpm install
```

### 3. Set up environment variables

Create a `.env` file in the directory if apps/web with the following variables:

```env
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ai_contract_review?schema=public"

# Better Auth
BETTER_AUTH_SECRET="your-better-auth-secret"
BETTER_AUTH_URL-http://localhost:3000
NEXT_PUBLIC_APP_URL="http://localhost:3000"



# Trigger.dev
TRIGGER_API_KEY="your-trigger-api-key"
```

Create a `.env` file in the directory if packages/tasks with the following variables:

```env
# Database
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ai_contract_review?schema=public"

# AI Providers
AI_PROVIDER="gemini" # or "claude"
GEMINI_API_KEY="your-gemini-api-key"
CLAUDE_API_KEY="your-claude-api-key"

CLAUDE_MODEL="claude-opus-4-7"
GEMINI_MODEL="gemini-2.5-flash-lite"

# Email
RESEND_API_KEY="your-resend-api-key"

```

Create a `.env` file in the directory if packages/database with the following variables to enable pushing the schema to the database

```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/ai_contract_review"
```

### 4. Start the database

Use Docker Compose to start the PostgreSQL database:

```bash
docker-compose up -d
```

### 5. Initialize the database

Generate the Prisma client and run migrations:

```bash
pnpm --filter @packages/database db:generate
pnpm --filter @packages/database db:push
```

### 6. Run the application

You can start the web app and background tasks in development mode using:

```bash
pnpm dev
```

This will concurrently run:

- The Next.js app (`apps/web`) on [http://localhost:3000](http://localhost:3000)
- The Trigger.dev CLI for background tasks (`packages/tasks`)

## Background Tasks (Trigger.dev)

The project relies on Trigger.dev for long-running AI analysis. When `pnpm dev` is running, the Trigger.dev CLI will automatically connect to your local environment.

To view and manage tasks, visit your [Trigger.dev Dashboard](https://cloud.trigger.dev).

## Scripts

- `pnpm dev`: Runs all applications and packages in development mode.
- `pnpm --filter @packages/database db:studio`: Opens Prisma Studio to view/edit data.

## Features Completed

- [x] **Real-time AI Streaming:** Integrated Trigger.dev `useRealtimeStream` to show live token generation during analysis.
- [x] **Event-Driven UI:** State machine phases (`EXTRACTING_TEXT`, `IDENTIFYING_CLAUSES`, etc.) are propagated from tasks to the frontend via root metadata.
- [x] **Automated Reminders:** Implemented a delayed task system to send follow-up emails after 7 days of inactivity.

## Future Improvements

- **Real-time Throttling:** Defining the granularity of metadata heartbeats to balance a "live" UI experience with the performance cost of high-frequency websocket updates.
