@AGENTS.md

# apps/web — Marketing Site + Free Tools

Next.js 16.2.4 app, deployed to Vercel. Two distinct sections:
- `/` — marketing / landing pages
- `/tools/*` — free lead-magnet tools (no sign-up required)

---

## Stack

- **Framework:** Next.js 16 App Router, React 19, TypeScript
- **Styling:** Tailwind CSS v4 + shadcn/ui (radix-nova style, neutral base, CSS variables)
- **Icons:** lucide-react
- **Font:** Geist Sans + Geist Mono (already wired in layout.tsx)
- **PDF:** @react-pdf/renderer — runs in Next.js API route handlers (serverless-safe, no canvas dep)
- **DB writes:** `packages/db` — leads table only. No other tables are written from this app.
- **AI extraction:** `packages/integrations/openai` — synchronous, inside API route handlers. No BullMQ.

---

## Directory layout

```
app/
  layout.tsx              # root layout — AgentAssistant widget (surface="web") goes here
  page.tsx                # marketing home
  tools/
    layout.tsx            # tools shell: left sidebar nav + right content area
    page.tsx              # /tools hub — redirects to first tool
    invoice/
      page.tsx            # Invoice generator UI
      generate/route.ts   # POST — generate PDF, optionally write lead
    receipt/
      page.tsx
      generate/route.ts
    payslip/
      page.tsx
      generate/route.ts
    cash-snapshot/
      page.tsx
      generate/route.ts
    production-calculator/
      page.tsx            # 3-step UI: upload → review materials → view results
      extract/route.ts    # POST — file upload → agent extraction → parsed materials list
      generate/route.ts   # POST — materials + recipes → capacity calc → PDF + optional lead write
    inventory-sheet/
      page.tsx
      generate/route.ts
    checklist/
      page.tsx
      generate/route.ts
components/
  pdfs/                   # React-PDF components (one per tool)
    Invoice.tsx
    Receipt.tsx
    Payslip.tsx
    CashSnapshot.tsx
    ProductionCapacity.tsx
    InventorySheet.tsx
    Checklist.tsx
lib/
  leads.ts                # writeLeadIfProvided(contact, toolUsed) — single helper
```

---

## Tools shell layout (important)

`app/tools/layout.tsx` renders a left sidebar listing all tools. Selecting a tool updates the URL via `router.push('/tools/[tool]')` but does NOT trigger a full page reload — use Next.js client-side routing. Each tool's own page renders as the right-side content. This keeps the single-page feel while making each tool URL shareable and SEO-indexable.

---

## Free tool API route pattern

Every tool follows this contract:

```ts
// app/tools/[tool]/generate/route.ts
export async function POST(req: Request) {
  const body = await req.json()
  // 1. validate with zod
  // 2. generate PDF via @react-pdf/renderer renderToBuffer()
  // 3. if contact details present: writeLeadIfProvided(contact, 'invoice')
  // 4. return PDF as Response with Content-Type: application/pdf
  //    OR return { pdfBase64, leadSaved: boolean } as JSON if preview needed
}
```

Extraction routes (production-calculator only):
```ts
// app/tools/production-calculator/extract/route.ts
export async function POST(req: Request) {
  // 1. receive multipart file upload
  // 2. call openai integration synchronously to extract materials list
  // 3. return { materials: [{name, quantity, unit, unitCost?}], flagged: string[] }
  // no DB write here
}
```

---

## PDF quality requirements

The PDF is the primary marketing asset. Every document must have:
- Business name and date as letterhead
- Clean typography (Geist or a clean sans-serif embedded in the PDF)
- GHS currency formatting (e.g. "GHS 1,200.00")
- Subtle footer: "Made with BOSS by Seraph" + the product URL
- Professional spacing — not a wall of text

Do not use inline styles for everything. Define a consistent styleSheet at the top of each PDF component.

---

## Contact capture

Contact capture is shown BELOW the download button — never as a gate.

Flow:
1. User fills form → clicks Generate → PDF rendered and shown in preview
2. Download available immediately (no gate)
3. Below download: "Save your details so you don't have to retype next time"
4. WhatsApp number field shown first
5. On submit: name field appears, then optional email
6. On completion: `writeLeadIfProvided` writes to leads table

`writeLeadIfProvided` is idempotent — if a lead with that WhatsApp number exists and `tool_used` matches, it updates rather than duplicates.

---

## AgentAssistant widget

The `AgentAssistant` component from `packages/ui` is mounted in the root layout (`app/layout.tsx`) with `surface="web"`. It is read-only on this surface — no app writes, no auth required. It can answer questions about the active free tool and capture feedback. It uses an anonymous `session_id` cookie.

Pass `page_context` from the tool page down to the widget. Each tool page exports a `toolName` constant that the layout uses to construct `{ surface: 'web', tool: toolName }`.

---

## Leads table (from packages/db)

```ts
// Only these fields are written from apps/web
{
  whatsapp_number: string   // required, primary capture field
  name: string | null
  email: string | null
  tool_used: ToolUsed       // enum: invoice | receipt | payslip | cash_snapshot | production_calculator | inventory_sheet | checklist
  payload: jsonb | null     // tool-specific data (e.g. materials list from production calculator)
}
```

`converted_business_id` and `converted_at` are written by `apps/api` during onboarding — not from here.

---

## No vendor SDK imports

Do not import from `@clerk/nextjs`, `openai`, `@paystack/*`, etc. directly in this app.
- DB: use `packages/db`
- AI: use `packages/integrations/openai`

---

## Environment variables (from Infisical)

```
DATABASE_URL          # Postgres connection string
OPENAI_API_KEY        # via packages/integrations/openai
```

No Clerk keys needed — this app has no authentication.

---

## Build first

The production capacity calculator is the primary inventory lead magnet. Build it first among the free tools. It has the most complex flow (file upload → AI extraction → recipe definition → calculation → PDF).
