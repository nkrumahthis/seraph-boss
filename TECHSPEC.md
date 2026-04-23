# BOSS

Business Operating System  ·  by Seraph

Technical Specification

v0.1 — April 2026

The business operating system for Ghanaian SMEs. Modular, affordable, built for how small businesses actually work.

1. Product Overview
BOSS (Business Operating System, by Seraph) is a modular business management platform targeting Ghanaian SMEs. It replaces the patchwork of Google Sheets, manual bank transfers, and disconnected bookkeeping tools that most small businesses rely on today. Each module delivers standalone value — businesses adopt only what they need, with no forced onboarding of the full suite.

1.1 Design Principles
Modularity over completeness — each feature works independently
Zero inter-module dependencies at setup — no unlock gates
Progressive adoption — additive, not rip-and-replace
No stakeholder unlock required — one person can start without the whole team
Familiar primitives — powered-up versions of tools people already use
Transparent flat pricing — one price, all modules, no hidden costs
Graceful data portability — clean exports at any time

1.2 Pricing


2. Monorepo Structure
Turborepo monorepo with TypeScript across all packages.

2.1 Apps


2.2 Shared Packages


No app or package imports a vendor SDK directly. All vendor interactions are isolated in packages/integrations/*. Swapping a vendor means rewriting one module with no changes elsewhere.

3. Infrastructure
3.1 Topology


3.2 Docker Compose
All backend services run on a single Hetzner CX23 VM (€3.49/month post-April 2026 pricing). Nginx sits in front of the API for SSL termination via Certbot/Let's Encrypt.

Services: api, worker, agent, postgres, redis, nginx. Postgres runs in Docker Compose for local and self-hosted environments. Hetzner Object Storage is accessed via S3-compatible SDK.

3.3 Environments


3.4 Recovery Targets


4. Authentication & Authorisation
4.1 Clerk Usage
Clerk handles sign-up, sign-in, and session management only. Clerk orgs are created as thin shells — one org per business — used solely for Clerk's invitation and membership UI. No meaningful business data is stored in Clerk.

All authorisation decisions are made from the application database, not from Clerk org metadata. This minimises Clerk's visibility into business operations and makes the auth layer swappable.

4.2 Roles (v1)

RBAC (custom roles per module) deferred to a later version.

4.3 Database Auth Model
Every API request presents a Clerk session token. The API extracts userId, queries business_members for businessId and role, then proceeds. The businesses table is the source of truth for subscription state.



4.4 Clerk Org Limits
Clerk's free tier includes 50,000 monthly retained users and 100 monthly retained organisations. The org ceiling (100 businesses) will be hit before the MAU ceiling. At 100+ businesses the Pro plan applies: $25/month base + $1/MAO beyond 100. At 500 businesses this is ~$425/month, well within revenue.

5. Data Model
5.1 Multi-tenancy Strategy
Row-level tenancy. Every table carries a business_id foreign key. All queries are scoped to the authenticated business. No schema-per-business — simpler to operate solo.

5.2 Core Resources
These are the resources the agent can CRU (no destructive deletes on financial records — soft delete only).

accounts
Represents any cash-holding entity in the business: bank account, mobile money wallet, petty cash. Multiple accounts per business.


ledger_entries
Double-entry ledger. Every money movement creates at least two entries (debit + credit). Immutable after creation — corrections via reversal entries only.


transfers
Represents movement of money between two internal accounts. Creates two ledger entries atomically.

inventory_items
Master list of materials, WIP, and finished goods.


inventory_movements
Immutable log of every inventory change. Stage transitions carry a valuation_amount to capture financial implication of raw → WIP → finished goods movement.


payroll_runs
One record per payroll execution. Contains snapshot of all payments made.

payroll_line_items
One row per employee per payroll run. Links to the Paystack transfer reference and ledger entry.

pending_operations
Durable artifact of agent decisions before user confirmation. Nothing writes to core tables until status = confirmed.


voice_notes
Raw upload record. Transcription and interpretation happen asynchronously via the worker/agent pipeline.


6. Queue Architecture
6.1 Worker vs Agent Separation
Worker and Agent are separate apps with distinct responsibilities.



6.2 Queues


6.3 Voice Note Flow
User uploads voice note → stored in Hetzner Object Storage
API enqueues transcription job with voice_note_id
Worker: transcribes via Whisper, updates voice_notes.transcript, status = transcribed
Worker: enqueues interpretation job
Agent: loads transcript + business context (accounts, inventory, recent entries)
Agent: calls CRU tools to build action plan, persists as pending_operations record, status = pending
Worker: enqueues notification job — user sees confirmation prompt in app
User confirms or rejects
On confirm: Worker executes record_creation job — single Postgres transaction
On reject: pending_operation status = rejected, no writes to core tables

6.4 ACID Strategy
All writes to core tables (ledger_entries, inventory_movements, etc.) happen in a single Postgres transaction inside one worker job. The agent never writes to core tables directly.



6.5 Idempotency
Every job carries a deterministic ID derived from its source record (e.g. transcription_{voiceNoteId}). Job handlers check for existing output before processing. BullMQ jobId deduplication prevents re-queuing the same logical job.

7. Agent
7.1 Model
Provider: OpenAI (via packages/integrations/openai)
Model: gpt-4o (configurable per environment via Infisical)
Trigger: BullMQ interpretation queue job

7.2 Context Assembly
Before invoking the model, the agent assembles a context payload from the database:
Business name and active modules
All active accounts with current balance snapshots
Active inventory items with current quantities and unit costs
Last 30 days of ledger entries (summarised, not raw rows) — limited to avoid exposing detailed financial history
List of payroll members with payment method (bank / momo)
The transcript being interpreted

Financial context is intentionally limited to what the agent needs per action. Full historical financial data is not passed to the model.

7.3 Tools (CRU Only)
The agent may call the following tools. No destructive operations are available to the agent. All tool calls are logged.



7.4 Confidence & Ambiguity
The agent returns a confidence score (0–1) with each pending_operation. Operations below 0.75 are flagged in the confirmation UI with a warning. The agent may include a clarification_question field in the payload — if present, the app prompts the user for clarification before showing the confirmation screen.

7.5 Safety Limits
Agent cannot initiate Paystack transfers — only the payroll worker can, on explicit owner confirmation
Agent cannot delete or void ledger entries
Agent cannot modify subscription or billing state
Agent cannot read other businesses' data (business_id always scoped from queue job context)

8. Product Modules
8.1 Multi-Account Cash Ledger
The trust anchor feature. Mirrors what BudgetBakers Board does well — full visibility of who holds what money across the business — but integrated with the rest of the platform.
Create accounts (bank, momo, cash) with optional holder assignment
Record transfers between accounts
Dashboard view: total balance across business, per-account breakdown, recent movements
Transfer + record as one action (Paystack API for actual money movement in later version)

8.2 Inventory
A single inventory module that serves both retail shops and manufacturers. The business sets its inventory mode — Shop or Manufacturer — via a toggle in settings. The underlying data model is identical in both modes; the UI progressively reveals complexity based on mode. A shop that grows into manufacturing flips one toggle and gains full manufacturing features with no data migration.

8.2.1 Inventory Mode Toggle
Stored as inventory_mode on the businesses table (shop | manufacturer). The frontend reads this field and conditionally renders mode-specific UI. The API and data model do not branch — mode only affects presentation.



8.2.2 Core Features (Both Modes)
Define inventory items with name, SKU, unit, unit cost
Receive stock — creates inventory_movement (purchase) + ledger_entry in one transaction
Low stock alerts via notification worker when quantity falls below threshold
Barcode / QR code per item — scan to update stock (mobile, later)
AVCO (Average Cost) costing — unit cost recalculated as rolling average on each purchase
Full movement log — every stock change is immutable and auditable
Voice input support — 'bought 3 boxes of electrodes for 45 cedis' → pending_operation → confirm → committed

8.2.3 Manufacturer Mode Features
Unlocked when inventory_mode = manufacturer. All features below are hidden in shop mode.

Stage tracking per item: raw_material | wip | finished_good
Stage transitions create inventory_movements with valuation_amount (qty × unit_cost) and linked ledger entries — balance sheet stays balanced at every point
Bill of Materials (BOM) — define a 'product recipe': list of raw materials + quantities required to produce one unit of a finished good
Production runs — owner records 'we made X units of Product Y today'; system auto-consumes raw materials per BOM, transitions WIP to finished goods, creates all valuation ledger entries in a single transaction
'What can I make right now?' view — reads BOM for each finished good, compares against current raw material stock, returns maximum producible units
Material shortage alerts — if a production run would require more material than is in stock, flag before committing
Supplier tracking — basic supplier name and contact per item for v1

8.2.4 New Tables (Manufacturer Mode)


8.2.5 Production Run Flow
Owner enters: 'Produced 10 units of Product X'
System reads BOM for Product X, calculates total material required for 10 units
If insufficient stock: show shortage warning, block confirmation
Owner confirms — single Postgres transaction:
Creates production_run record (status = confirmed)
Creates production_run_consumptions rows per material
Creates inventory_movements: consumption for each raw material consumed
Creates inventory_movement: stage_transition raw_material → wip (if applicable)
Creates inventory_movement: stage_transition wip → finished_good for quantity_produced
Creates ledger entries for each valuation event
Updates quantity_on_hand and unit_cost (AVCO) on all affected items
All steps atomic — if any fail, entire transaction rolls back

8.2.6 AVCO Costing
Average Cost (AVCO) is the costing method. On each purchase, the rolling average unit cost is recalculated as: ((current_qty × current_unit_cost) + (new_qty × new_purchase_price)) / (current_qty + new_qty). This new unit_cost is written back to the inventory_items row and used for all subsequent valuations until the next purchase.

8.2.7 Opening Balances (AI-Assisted Spreadsheet Import)
Inventory opening balances are imported via the standard module onboarding intercept (see section 14). This section describes only the inventory-specific agent behaviour during that import. Import and polling infrastructure is fully defined in section 14.
What the agent extracts
The agent reads the uploaded file and extracts one row per inventory item: name, stage (raw_material | wip | finished_good), quantity, unit, and unit cost. No template is required — column inference handles whatever format the business already uses.
Inference rules
If no stage column exists, raw_material is assumed for manufacturer mode.
Rows missing unit cost are flagged in the preview for owner review rather than defaulted to zero. The import cannot be confirmed until all flagged rows are resolved.
Ambiguous stage values are highlighted with a confidence indicator. The owner can correct them inline before confirming.
What gets written on confirm
A single Postgres transaction creates: inventory_items rows for each item; inventory_movements of movement_type = adjustment and source_type = opening_balance for each item; and corresponding ledger_entries to an “Opening Inventory” equity account. All movements are permanently visible in the immutable movement log, distinguishable from operational entries by source_type. The balance sheet is correct from day one.

8.3 Payroll
One-click payroll for businesses with mixed bank account and mobile money employees.
Employee list with payment method (bank account or momo) and amount
Owner initiates payroll run — confirmation screen shows full breakdown
On confirm: worker calls Paystack Bulk Transfer API (bank via GHIPSS, momo direct)
Each disbursement creates a ledger_entry debiting the business account
Payroll history with Paystack transfer references per employee

8.4 Agent Assistant
The agent assistant is a persistent floating widget present on every page of the app and the free tools site. It replaces the standalone voice note flow — the same underlying pipeline (transcription → interpretation → pending_operation → confirmation) is now accessed exclusively through this surface. It accepts text and voice input, knows which page and module the user is on, and can perform contextual actions or capture feedback.
Full specification is in section 15. The queue architecture and agent pipeline are unchanged from section 6 — the assistant is a new input surface, not a new backend system.

8.5 Accountant Export
Generates QuickBooks-compatible import files on demand or monthly.
On-demand: owner triggers export from dashboard
Monthly: automated export job runs on 1st of each month, uploads to storage, notifies owner
Format: QuickBooks IIF or CSV matching QuickBooks import column schema
Covers: ledger entries, accounts, payroll runs for the selected date range
Download link sent via Resend email and available in dashboard

9. Payments — Paystack Integration
9.1 Scope (v1)
Paystack is used exclusively for outbound payroll disbursements. Inbound payments (subscriptions) are handled separately via a subscriptions table + manual collection in v1.

9.2 Payroll Disbursement Flow
Owner confirms payroll run in app
API creates payroll_run record, enqueues payroll job
Worker calls Paystack Bulk Transfer API
Bank transfers routed via GHIPSS
Mobile money transfers via Paystack MoMo API
Paystack webhook confirms each transfer
Worker updates payroll_line_item with transfer reference and status
Ledger entries created per disbursement

9.3 Paystack Integration Module
All Paystack calls go through packages/integrations/paystack. No other module imports the Paystack SDK. When a PSP licence is obtained or Paystack is swapped, only this module changes.



10. Subscriptions
10.1 Model
The businesses table is the source of truth for subscription state. Clerk org metadata is synced as a shadow for middleware checks only.



10.2 Lifecycle
Business signs up → subscription_status = grace (14-day trial)
Payment received (manual v1) → status = active, expires_at = now + 1 year
7 days before expiry → Resend email reminder
On expiry → status = expired, app switches to read-only mode
30 days post-expiry → data retained but access fully blocked, owner notified
Renewal → status = active, expires_at extended by 1 year

10.3 Clerk Sync
On subscription status change, the API updates Clerk org publicMetadata with { subscription_status, subscription_expires_at }. This allows middleware to gate access without a DB call on every request. Clerk is never the authority — only the DB is.

11. API
11.1 Stack
Runtime: Node.js + Express + TypeScript
Auth middleware: Clerk SDK — verifies session token, extracts userId
Business middleware: Queries business_members for businessId + role on every request
Validation: Zod on all request bodies
ORM: Drizzle — SQL-close, TypeScript-native, no magic

11.2 Route Structure


11.3 Error Handling
All errors return a consistent shape: { error: string, code: string }. HTTP status codes follow REST conventions. Unhandled errors are caught by a global Express error handler and logged.

12. Secrets Management
Provider: Infisical (free tier)
Environments: development, production
Injection: Infisical CLI injects secrets at runtime — no .env files on server

12.1 Secret Inventory


13. Free Tools — Lead Magnet Strategy
13.1 Overview
A set of free, no-sign-up tools hosted on the marketing site (apps/web). Each tool solves a complete, immediate problem for a Ghanaian SME owner and delivers value before asking for anything. Contact capture happens after value is delivered, at the moment of highest goodwill.

This drives paid sign-ups via three channels: organic search (each tool has its own indexed URL — e.g. /tools/invoice — so SME owners Googling ‘free invoice generator Ghana’ land directly on that tool), paid ads to high-intent free tools (cheaper CPL than ads to a sign-up page), and word of mouth (business owners sharing tools that saved them time). All tools are also discoverable from the /tools hub page, which increases cross-tool discovery and passive conversion.

13.2 Architecture
Location: apps/web/app/tools/*
Backend: Next.js API route handlers (route.ts per tool)
Host: Vercel — serverless functions, no extra infrastructure
PDF generation: @react-pdf/renderer — pure JS, works in Vercel serverless, React-native styling
DB writes: Postgres via packages/db — leads table only

No separate service. No extra Docker container. Next.js API routes handle PDF generation and contact capture server-side. The marketing site already runs on Vercel so serverless functions are included. The /tools hub page uses Next.js client-side routing to switch between tools without a page reload, updating the URL to the tool-specific route (/tools/invoice, /tools/payslip, etc.) for shareability and SEO indexability while keeping the single-page experience intact.

13.3 Tool Directory


13.4 Route Structure
Each tool follows the same pattern:



13.5 Contact Capture UX
The capture flow is deliberately low-friction and post-value:
User fills in tool form and clicks Generate — no account required
PDF is generated and shown in preview
Download button is available immediately — no gate
Below the download: 'Save your details so you don't have to retype next time'
Single field shown first: WhatsApp number
On submit: name field appears, then optional email
On completion: lead written to DB, user gets a download link via WhatsApp

WhatsApp number is the priority capture field. Email is optional. Both are more valuable than a generic sign-up with no context.

13.6 Leads Table


13.7 Conversion Tracking
When a lead signs up for a paid plan, the onboarding flow checks for an existing lead record by WhatsApp or email and links it via converted_business_id and converted_at. This gives a full-funnel view: which free tool drove the most paid conversions, not just the most leads.

13.8 PDF Quality
The quality of the free PDF output is the primary marketing asset — every invoice sent by a Ghanaian SME with BOSS branding is an organic impression. PDF components must be professionally designed: business letterhead, clean typography, proper currency formatting (GHS), and a subtle 'Made with BOSS by Seraph' footer with the URL.

13.9 Monorepo Impact
The free tools require one addition to the monorepo: a leads table migration in packages/db. The apps/web app gains a tools/ route group. No new apps, no new infrastructure. packages/integrations stays unchanged.


13.10 Production Capacity Calculator
The lead magnet for the Inventory module. Solves a recurring problem for manufacturers: knowing how many units of each product they can produce with their current stock, and which material is the bottleneck. The owner uploads their existing stock sheet — any format, no template required — defines their product recipes in a simple UI, and gets an instant answer. Output is a PDF they can share or print. No sign-up required.
The upgrade path is felt, not explained. The owner has just defined their materials and recipes in the tool — signing up means that data stays current automatically, updated every time stock is received or a production run is recorded. The contact capture prompt is: “Save your materials and recipes so you don’t have to re-enter them next time.”
User flow
Owner lands on the tool page. Prompted to upload their stock sheet — accepts .xlsx, .xls, .csv, Google Sheets export.
File is sent to the Next.js API route handler. Agent extracts item names and quantities. Unit costs are extracted if present but not required for this tool. A parsed materials list is returned to the UI.
Owner reviews the parsed materials list, corrects any misread rows, then proceeds to define product recipes. Each recipe is: product name + list of raw materials with quantities required per unit. This is entered manually via a simple form — add material, set quantity, repeat. Minimum one recipe required to generate output.
Tool calculates: for each product, the maximum units producible given current stock, plus the limiting material and how much more would be needed to produce one additional batch.
Results shown instantly in the UI. PDF is generated and available for download with no gate. PDF includes: business name (if provided), date, materials list with quantities, product capacity breakdown, bottleneck callout per product, and “Made with BOSS by Seraph” footer.
Contact capture shown below download: “Save your materials and recipes so you don’t have to re-enter them next time.” WhatsApp number first, then name. Lead written to DB with tool_used = production_calculator.
Agent extraction rules
No template required. The agent infers item name and quantity columns from whatever the owner uploads. Headers, column order, and formatting are handled by inference.
Rows the agent cannot confidently parse are flagged in the review step. The owner can correct or remove them before proceeding.
Unit costs are extracted if present and stored in the lead payload for pre-population if the owner signs up — they should not have to re-enter data they already provided.
Extraction runs server-side in the Next.js API route via the agent. No BullMQ queue — the tool runs synchronously and returns results in the same request. This keeps the free tools stateless and infrastructure-free.
Route structure
app/tools/production-calculator/page.tsx — three-step UI: upload + review materials, define recipes, view results and download PDF.
app/tools/production-calculator/extract/route.ts — POST handler. Receives uploaded file, runs agent extraction, returns parsed materials list. Stateless — nothing written to DB at this step.
app/tools/production-calculator/generate/route.ts — POST handler. Receives confirmed materials list + recipes, runs capacity calculation, generates PDF via @react-pdf/renderer, returns PDF. Writes lead to DB if contact details provided.
components/pdfs/ProductionCapacity.tsx — React-PDF component. Renders materials list, per-product capacity, bottleneck callout, BOSS footer.
Conversion pre-population
When a lead from this tool signs up for BOSS, the onboarding flow checks for an existing lead record by WhatsApp and loads the stored materials list and recipes into the inventory module’s opening balance import. The owner signs up and their inventory is already populated. This is the strongest possible upgrade moment — zero re-entry friction.

14. Onboarding
Onboarding is minimal by design. The goal is to get the owner into the product in under two minutes with as little friction as possible. No setup wizards, no module selection screens, no mandatory data entry. Existing data is imported contextually — when the owner first touches a module, not before.
14.1 Sign-Up Flow
Three fields, then login. No more.
Business name
Owner name
WhatsApp number — primary contact and notification channel
Clerk then handles account creation (email + password or magic link). On completion, a businesses row and a business_members row (role = owner) are created via Clerk webhook. Subscription status is set to grace (14-day trial). The owner lands on the dashboard immediately.
No email is required at sign-up. WhatsApp is the primary channel for alerts, notifications, and support. Email is collected optionally at a later point.
14.2 Dashboard and Module Entry
After sign-up the owner sees the main dashboard — a grid of module cards (Cash Ledger, Inventory, Payroll, Voice Input, Exports). All modules are accessible immediately. There is no unlock gate and no required setup sequence.
When the owner clicks a module for the first time, the system checks whether an onboarding_job exists for that module and business. If not, one is created with status = pending and the module intercept screen is shown before the module UI loads.
14.3 Module Intercept Screen
Shown once per module, on first entry. Presents two options:
Upload existing data — accepts any file (spreadsheet, CSV, photo of a notebook). The agent determines what it contains and handles setup automatically.
Start fresh — skips import entirely. The onboarding_job is marked status = skipped and the module loads with empty data immediately. An unobtrusive “Import existing data” option remains available in the module’s settings for later use.
If the owner uploads a file, the onboarding_job status moves to processing and the UI enters a polling state. The module does not load until the import completes or fails.
14.4 Import Processing and Polling
The frontend polls GET /api/imports/{dataImportId} every three seconds. The response includes data_imports.status and, on completion or failure, the agent_response. The UI renders a progress indicator during processing. On status = completed the module loads automatically with no user action required. On status = failed the agent_response is rendered as human-readable instructions explaining what went wrong and what the owner needs to do differently — not a generic error message.
The same polling endpoint and UI state is used for manual imports triggered later from within a module. The distinction is only in source_type on data_imports (onboarding vs manual) — the frontend behaviour is identical.
14.5 Data Model
data_imports
The canonical record for every import attempt, regardless of trigger source. Both onboarding_jobs and manual imports reference this table. The UI polls this table for status.

onboarding_jobs
One row per module per business. Created when the owner first clicks a module. Controls whether the module intercept screen is shown. The UI reads onboarding_jobs.status to decide whether to gate the module or allow entry.

Unique constraint: (business_id, module) — one onboarding_job per module per business.
14.6 Queue and Agent Changes
New queue: import_interpretation — triggered when a file is uploaded via either onboarding or manual import. Replaces the earlier opening_balance_interpretation queue. The agent receives the file, the module context, and the business context, and determines what to do with the data.
The agent’s interpretation result is written to data_imports.agent_response. On success the agent enqueues a record_creation job (existing queue) and sets data_imports.status = completed on completion. On failure it sets status = failed and writes human-readable recovery instructions to agent_response.
onboarding_jobs.status mirrors data_imports.status — the worker updates both in the same transaction when resolving an import.
Import jobs for onboarding do not go through the pending_operations confirmation gate. The agent writes directly to core tables via the worker on completion — the intercept screen itself is the confirmation moment. Manual imports triggered later from within a module do go through the standard pending_operations confirmation gate.
14.7 API Routes


15. Floating Agent Assistant
A persistent floating widget present on every page of the app (apps/app) and the free tools site (apps/web). It replaces the standalone voice note flow from the previous section 8.4. The same backend pipeline (transcription — interpretation — pending_operation — confirmation) is unchanged — the assistant is a new input surface, not a new backend system.
The assistant serves two roles depending on context: inside the app it is an action-capable assistant (performs operations, answers questions, captures feedback); on the free tools site it is read-only (answers questions about the tool, captures feedback, cannot perform app actions).
15.1 Widget UI
Fixed to the bottom-right of the viewport on all screen sizes. Collapsed state: a small circular icon (the BOSS logo mark). Expanded state: a compact panel with a text input, a hold-to-record voice button, and a scrollable message thread showing the current session. Expanding and collapsing is instant — no animation delay.
Input modes
Text — type and send. No character limit.
Voice — hold the microphone button to record, release to send. Audio is transcribed via Whisper before being passed to the agent. The transcription is shown in the message thread so the user can see what was heard.
The widget is implemented as a shared React component in packages/ui, consumed by both apps/app and apps/web. Behaviour differences between app and marketing site are controlled by a required surface prop (‘app’ | ‘web’) passed at the layout level.
15.2 Context Awareness
Every message sent to the assistant includes a page_context payload constructed by the host page. This tells the agent where the user is and what data is currently visible, so it can respond and act appropriately without the user having to explain their situation.
page_context payload fields
surface — ‘app’ | ‘web’
module — which module the user is in (inventory | accounts | payroll | exports | null)
page — specific page within the module (e.g. ‘item_detail’, ‘production_run’, ‘movement_log’)
tool — for web surface, which free tool is active (invoice | payslip | production_calculator | etc | null)
entity_id — optional. If the user is viewing a specific record (e.g. an inventory item), its ID is included so the agent can read it directly.
15.3 Action Mode (App Surface Only)
When surface = ‘app’, the agent has access to its full tool set (section 7.3) and can perform operations on behalf of the user. The flow is identical to the previous voice note pipeline — the assistant produces a pending_operation, the user sees a confirmation card in the message thread, and confirms or rejects inline. On confirmation the worker executes the write.
Example interactions
“We bought 4 boxes of electrodes for 120 cedis” — creates inventory_movement (purchase) + ledger_entry
“Transfer 500 cedis from Ama to the main account” — creates transfer record + ledger entries
“How many units of Product X can we make right now?” — reads BOM and current stock, responds in the thread, no write
“The low stock alert threshold is annoying” — classified as feedback, written to feedback table, agent acknowledges and thanks the user
15.4 Feedback Capture
The agent classifies every message. If a message is identified as feedback (confusion, complaint, feature request, praise, or general suggestion) it is written to the feedback table regardless of surface. The user does not need to find a feedback form or know they are submitting feedback — they just talk to the assistant naturally. The agent always acknowledges feedback in the thread so the user knows it was received.
Feedback categories: confusion (“I don’t understand how X works”), bug_report (“X is broken”), feature_request (“I wish I could do Y”), complaint (“X is annoying”), praise (“X is great”). A message can carry multiple categories. The raw message is always stored regardless of classification — categories are for filtering, not replacement.
15.5 Free Tools Surface (Web)
When surface = ‘web’, the agent has no access to app tools and cannot perform writes. It can answer questions about the active free tool (“what does this calculator do?”, “why is my unit cost flagged?”), capture feedback, and suggest signing up when relevant. It does not push sign-up unprompted — one unsolicited sign-up prompt per session maximum, triggered only when the user expresses a clear limitation of the free tool.
On the web surface the assistant does not require authentication. Sessions are anonymous, identified by a session_id stored in a cookie for the duration of the browser session.
15.6 Data Model
feedback
Stores all feedback captured by the assistant, from both surfaces.

assistant_sessions
Stores the message thread for each session. Passed to the agent as conversation history on each turn so the assistant maintains context within a session. Sessions are scoped to a browser session (cookie lifetime). A new session begins when the cookie expires or the user opens a fresh browser session.

15.7 API Routes

15.8 Monorepo Changes
packages/ui — new AgentAssistant component. Accepts surface, session_id, and an optional page_context provider hook. Consumed by apps/app root layout and apps/web root layout.
packages/db — two new table migrations: feedback and assistant_sessions.
api — two new routes: POST /api/assistant/message and POST /api/assistant/voice. The voice route reuses the existing Whisper transcription worker job; transcription result is fed back into the message handler rather than stored as a standalone voice_note.
The voice_notes table and standalone voice note upload flow (previously section 8.4) are retired. All voice input is now routed through the assistant. Existing voice_notes data is retained in the table for historical reference but no new rows are written.
