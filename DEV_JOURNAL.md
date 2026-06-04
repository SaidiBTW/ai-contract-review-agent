# Dev Journal

A running log of decisions made while building this project.
Auto-maintained by Claude during development sessions.

---

### 2026-05-30 21:50 — Restructured to pnpm monorepo

- **Decision:** Moved Next.js to `apps/web` and Trigger.dev to `apps/trigger`.
- **Why:** To improve maintainability and isolate backend tasks from the frontend project.
- **Files:** `apps/web/`, `apps/trigger/`, `package.json`, `pnpm-workspace.yaml`.

### 2026-05-30 21:55 — Added Docker Compose for PostgreSQL

- **Decision:** Added `docker-compose.yml` with Postgres 16
- **Why:** Provide local persistence for the review agent and tasks.
- **Files:** `docker-compose.yml`

### 2026-05-30 22:05 — Implemented Better Auth Sign-up/Sign-in

- **Decision:** Enabled `emailAndPassword` plugin and created auth UI.
- **Why:** To support user-managed authentication for the platform.
- **Files:** `apps/web/app/signup/page.tsx`, `apps/web/app/signin/page.tsx`, `apps/web/utils/auth.ts`, `apps/web/utils/auth-client.ts`, `apps/web/app/api/auth/[...better-auth]/route.ts`.

### 2026-05-30 22:15 — Refactored Auth to TanStack Query

- **Decision:** Integrated `@tanstack/react-query` for auth mutations.
- **Why:** Better state management, error handling, and future scalability for the dashboard.
- **Files:** `apps/web/app/signup/page.tsx`, `apps/web/app/signin/page.tsx`, `apps/web/components/providers.tsx`.

### 2026-05-30 22:30 — Updated Landing Page

- **Decision:** Implemented a dual-state landing page on the root route.
- **Why:** To provide product explanation for new users and quick actions for authenticated users.
- **Files:** apps/web/app/page.tsx

### 2026-05-30 22:45 — Redesigned Theme (Legal Tech Noir)

- **Decision:** Adopted a cinematic, high-contrast dark theme.
- **Why:** To differentiate the product as a sophisticated, precise legal tool rather than a generic SaaS.
- **Files:** apps/web/app/globals.css, apps/web/app/page.tsx, apps/web/app/signup/page.tsx, apps/web/app/signin/page.tsx

### 2026-05-30 23:05 — Simplified Theme Redesign

- **Decision:** Pivoted from 'Tech Noir' to a clean, vibrant 'AI-First' professional theme.
- **Why:** To improve clarity, trust, and usability while keeping a strong brand identity with vibrant indigo.
- **Files:** apps/web/app/globals.css, apps/web/app/page.tsx, apps/web/app/signup/page.tsx, apps/web/app/signin/page.tsx

### 2026-05-30 23:15 — Implemented Document Upload Flow

- **Decision:** Added Contract model to Prisma and created local file upload API.
- **Why:** To enable users to upload PDF contracts for subsequent AI analysis.
- **Files:** apps/web/prisma/schema.prisma, apps/web/app/api/contracts/upload/route.ts, apps/web/app/new-review/page.tsx, apps/web/uploads/

### 2026-05-30 23:25 — Integrated Trigger.dev as a Workspace Module

- **Decision:** Configured apps/trigger as a @ai-contract/trigger package and linked it to apps/web.
- **Why:** To enable type-safe task triggering directly from the web application.
- **Files:** apps/trigger/package.json, apps/web/package.json, apps/web/app/api/contracts/upload/route.ts

### 2026-06-01 10:45 — Implemented Drag-and-Drop in NewReviewPage
- **Decision:** Added global and local drag-and-drop event handlers.
- **Why:** Browser was capturing drops and opening files in new tabs; improved UX with visual feedback.
- **Files:** `apps/web/app/new-review/page.tsx`

### 2026-06-01 11:15 — Integrated Gemini for Clause Analysis
- **Decision:** Implemented analyzeContractTask using Gemini 1.5 Flash and structured output.
- **Why:** To automatically split contract text into logical units (Definitions, Warranties, etc.) as requested.
- **Files:** packages/tasks/tasks/analyzeContract.ts, packages/tasks/tasks/processContractUpload.ts, packages/database/prisma/schema.prisma
- **Watch out:** Gemini API requires GEMINI_API_KEY to be set in the environment.

### 2026-06-01 11:35 — Implemented Parallel Clause Risk Analysis
- **Decision:** Added analyzeClauseTask with a dedicated queue for concurrency control (limit: 5) and retry logic.
- **Why:** To perform detailed risk and ambiguity analysis on each clause in parallel without hitting API rate limits.
- **Files:** packages/tasks/tasks/analyzeClause.ts, packages/tasks/tasks/analyzeContract.ts, packages/database/prisma/schema.prisma
- **Watch out:** Uses batchTriggerAndWait to orchestrate parallel clause processing.

### 2026-06-01 14:50 — Added Human Review Pause Point
- **Decision:** Integrated Trigger.dev wait.createToken and wait.forToken into the analysis workflow.
- **Why:** To aggregate AI clause findings and suspend execution until a human reviews the structured report.
- **Files:** packages/tasks/tasks/analyzeContract.ts, packages/database/prisma/schema.prisma
- **Watch out:** The task remains suspended in an AWAITING_REVIEW state until the token is externally completed.

### 2026-06-01 15:10 — Integrated Email Notifications for Review
- **Decision:** Used @packages/infrastructure to send email notifications via Resend when a contract is ready for review.
- **Why:** To alert users that their analysis is complete and requires manual intervention, providing a direct link to the dashboard.
- **Files:** packages/tasks/tasks/analyzeContract.ts, packages/infrastracture/src/email/resend.ts
- **Watch out:** Resend requires RESEND_API_KEY to be configured in the environment.

### 2026-06-01 17:30 — Built Contract Review Dashboard
- **Decision:** Implemented a "Legal Command Center" dashboard with a split-pane review interface.
- **Why:** To allow users to interactively review AI-flagged clauses, provide annotations, and approve/reject changes.
- **Files:** apps/web/app/dashboard/page.tsx, apps/web/app/dashboard/review/[id]/page.tsx, apps/web/app/api/contracts/[id]/review-complete/route.ts
- **Watch out:** Resuming the Trigger.dev task is handled via wait.completeToken in the review completion API.

### 2026-06-01 17:45 — Refined Review Dashboard UX
- **Decision:** Implemented a fixed-height, app-like layout for the contract review interface.
- **Why:** To ensure actionable content is always pinned to the viewport and prevent messy full-page scrolling.
- **Files:** apps/web/app/dashboard/review/[id]/ReviewClient.tsx
- **Watch out:** Uses h-screen overflow-hidden with nested scroll containers for precise control over widget sizing.

### 2026-06-01 18:10 — Finalized Review Workflow & Annotations
- **Decision:** Switched to Gemini 3.5 Flash model and renamed status from AWAITING_REVIEW to WAITING.
- **Why:** 1.5 model availability issues; aligned status naming with user requirements; implemented full support for overall review summaries and human annotations.
- **Files:** packages/tasks/tasks/analyzeContract.ts, apps/web/app/dashboard/page.tsx, apps/web/app/dashboard/review/[id]/ReviewClient.tsx, apps/web/app/api/contracts/[id]/review-complete/route.ts

### 2026-06-01 18:30 — Created Platform-Agnostic LLM Abstraction
- **Decision:** Implemented @packages/ai to abstract LLM providers, with Gemini as the initial implementation.
- **Why:** To make the application platform-agnostic, allowing easy swapping of LLM providers (e.g., Claude) via environment variables without changing business logic.
- **Files:** packages/ai/*, packages/tasks/tasks/analyzeContract.ts, packages/tasks/tasks/analyzeClause.ts
- **Watch out:** Uses AI_PROVIDER and GEMINI_API_KEY / GEMINI_MODEL env vars for configuration.

### 2026-06-01 19:10 — Implemented Final Executive Summary Generation
- **Decision:** Added generateSummaryTask to aggregate all AI findings and human decisions into a comprehensive final report.
- **Why:** To provide users with a professional, synthesized overview of the contract's risk profile and final recommendations after the human review is complete.
- **Files:** packages/tasks/tasks/generateSummary.ts, packages/tasks/tasks/analyzeContract.ts
- **Watch out:** Uses triggerAndWait() to ensure the final report is generated and stored before the workflow completes.

### 2026-06-01 20:35 — Persisted Final Contract Summary to Database
- **Decision:** Created a dedicated ContractSummary model to store finalized executive reports.
- **Why:** To ensure structured, persistent storage of the final legal synthesis, linked directly to the Contract ID.
- **Files:** packages/database/prisma/schema.prisma, packages/tasks/tasks/generateSummary.ts

### 2026-06-01 21:15 — Integrated Automated Email Reports
- **Decision:** Updated generateSummaryTask to automatically email the finalized executive summary to the user upon review completion.
- **Why:** To ensure users receive immediate value and a permanent record of the contract analysis via their primary communication channel.
- **Files:** packages/tasks/tasks/generateSummary.ts, apps/web/components/FinalSummary.tsx, apps/web/app/dashboard/page.tsx

### 2026-06-01 21:45 — Implemented Per-Review Summary Results Page
- **Decision:** Relocated the final contract summary from the main dashboard to a dedicated, per-review results view (SummaryResult).
- **Why:** To provide a focused, comprehensive record of the final analysis outcomes, including key findings and clause-by-clause decisions, contextually linked to each review.
- **Files:** apps/web/app/dashboard/review/[id]/page.tsx, apps/web/app/dashboard/review/[id]/SummaryResult.tsx, apps/web/app/dashboard/page.tsx

### 2026-06-01 22:15 — Implemented Annotated Clause Tooltips
- **Decision:** Designed and implemented contextual tooltips for "Approved with notes" status across both the review editor and final results page.
- **Why:** To allow users to quickly view specific reviewer instructions or reasoning without navigating away from the current context.
- **Files:** apps/web/app/dashboard/review/[id]/SummaryResult.tsx, apps/web/app/dashboard/review/[id]/ReviewClient.tsx, packages/tasks/tasks/generateSummary.ts

### 2026-06-01 22:30 — Redesigned Email Notifications with HTML Templates
- **Decision:** Replaced raw markdown-style emails with branded, professionally designed HTML templates using inline CSS.
- **Why:** To provide a premium, modern user experience and clear, actionable communication via email.
- **Files:** packages/tasks/tasks/analyzeContract.ts, packages/tasks/tasks/generateSummary.ts, apps/web/app/api/contracts/[id]/forward/route.ts
- **Override:** Manually integrated the `markdown-it` package from npm to safely render AI-generated markdown content into the final HTML email templates, ensuring consistent formatting for executive summaries.

### 2026-06-03 14:00 — Updated Claude Provider for Structured Outputs
- **Decision:** Aligned ClaudeProvider with Anthropic Messages API and added schema transformation.
- **Why:** Previous implementation used incorrect field naming (camelCase) and uppercase types incompatible with Anthropic.
- **Files:** packages/ai/src/providers/claude.ts
- **Watch out:** Automatically injects `additionalProperties: false` for strict schema adherence.

### 2026-06-03 14:15 — Documented Core Architecture in README
- **Decision:** Formulated and committed a detailed "Architecture" section to the root README.md.
- **Why:** To clarify the division of labor between the Web interaction layer and Task workflow definition.
- **Watch out:** Emphasizes provider-agnosticism as a core architectural constraint.

### 2026-06-03 14:30 — Implemented Task Failure Handling & FAILED Status
- **Decision:** Wrapped all Trigger.dev tasks in try/catch blocks that update the Contract status to "FAILED" on error.
- **Why:** To ensure the system and dashboard accurately reflect unrecoverable analysis errors and prevent "zombie" tasks from appearing pending.
- **Files:** `packages/tasks/tasks/analyzeContract.ts`, `packages/tasks/tasks/generateSummary.ts`, `packages/tasks/tasks/processContractUpload.ts`, `apps/web/app/dashboard/page.tsx`, `apps/web/app/api/contracts/[id]/review-complete/route.ts`
- **Watch out:** Prevents completing tokens for contracts in a FAILED state.

### 2026-06-03 14:45 — Implemented Server-Side Dashboard Search
- **Decision:** Built a debounced client-side `SearchInput` that updates URL query parameters, coupled with server-side Prisma filtering.
- **Why:** To provide a responsive, performant search experience without converting the entire dashboard to a client component.
- **Files:** `apps/web/app/dashboard/SearchInput.tsx`, `apps/web/app/dashboard/page.tsx`
- **Watch out:** Wrapped search input in `Suspense` to comply with Next.js client-side search requirements.

### 2026-06-03 15:00 — Expanded LLM Token Limits for Large Contracts
- **Decision:** Increased default `max_tokens` to 8192 across all AI providers.
- **Why:** To support high-density decomposition and analysis of contracts up to ~50 pages without JSON truncation.
- **Files:** `packages/ai/src/providers/claude.ts`, `packages/ai/src/providers/gemini.ts`, `README.md`
- **Watch out:** BYOK policy ensures users are responsible for token costs associated with larger documents.

### 2026-06-03 15:15 — Integrated Trigger.dev Realtime for Dashboard Updates
- **Decision:** Replaced static status polling with Trigger.dev Realtime subscriptions using tags.
- **Why:** To provide a seamless, live experience where contract analysis status updates instantly without manual page refreshes.
- **Files:** `apps/web/app/api/contracts/[id]/realtime-token/route.ts`, `apps/web/app/dashboard/RealtimeStatus.tsx`, `apps/web/app/dashboard/page.tsx`, `apps/web/app/api/contracts/upload/route.ts`
- **Watch out:** Uses scoped public tokens with `contract:ID` tags for secure frontend-only subscriptions.

### 2026-06-03 15:30 — Reverted Trigger.dev Realtime Implementation
- **Decision:** Fully reverted the real-time status update implementation and deleted associated components/routes.
- **Why:** The implementation caused infinite fetch loops in the dashboard; reverted to stable static status badges to restore system integrity.
- **Files:** `apps/web/app/api/contracts/[id]/realtime-token/route.ts`, `apps/web/app/dashboard/RealtimeStatus.tsx`, `apps/web/app/api/contracts/upload/route.ts`

### 2026-06-04 19:04 — AI Stream Pipe Logic with Trigger.dev
- **Decision:** AI stream pipe logic manually implemented by user
- **Why:** Agent was unable to successfully manage Trigger.dev v3 streaming API (.pipe/.write/.append)
- **Files:** packages/tasks/tasks/analyzeContract.ts, packages/tasks/tasks/analyzeClause.ts

### 2026-06-04 19:15 — Event-Driven UI with Root Metadata
- **Decision:** Use metadata.root.set() to aggregate all task lifecycle phases on the root run.
- **Why:** Simplifies frontend logic; allows a single useRealtimeRun subscription to drive the entire UI state machine.
- **Files:** apps/web/components/RealtimeComponent.tsx, packages/tasks/tasks/analyzeContract.ts, packages/tasks/tasks/processContractUpload.ts
- **Watch out:** Ensure root run ID is correctly tracked in metadata for stream sub-run switching.

### 2026-06-04 19:25 — Dynamic UI from AI Stream (Vertical Feed)
- **Decision:** Implemented a best-effort partial JSON parser on the client.
- **Why:** Allows rendering structured "Clause Cards" in real-time as the AI streams a JSON-wrapped array, providing a high-fidelity visualization.
- **Files:** apps/web/components/RealtimeComponent.tsx
- **Watch out:** The parser assumes a standard {"clauses": [...]} structure; ensure prompt stability.
