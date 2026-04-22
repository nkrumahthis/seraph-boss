# packages/ui — Shared Component Library

Shared React components consumed by `apps/web` and `apps/app`. Anything that needs to render identically across both apps lives here.

---

## What belongs here

- `AgentAssistant` — the floating widget (the primary component this package exists for)
- Design tokens / CSS variables that extend the shadcn theme (if needed)
- Any other component used by both apps (unlikely in v1 — keep the package lean)

Do not put app-specific components here. If a component is only used in one app, it belongs in that app's `components/` directory.

---

## Stack

- React 19, TypeScript
- Tailwind CSS v4 — the consuming app provides the Tailwind config; this package does not bundle CSS
- shadcn/ui primitives — import from the consuming app's `@/components/ui`, not from this package

---

## AgentAssistant component

This is the core output of this package. It is a floating widget mounted in the root layout of both apps.

### Props

```ts
interface AgentAssistantProps {
  surface: 'app' | 'web'
  sessionId: string              // UUID stored in cookie — caller manages the cookie
  pageContext?: PageContext       // constructed by each page, passed down to root layout
  apiBaseUrl: string             // e.g. process.env.NEXT_PUBLIC_API_URL
}

interface PageContext {
  surface: 'app' | 'web'
  module?: 'inventory' | 'accounts' | 'payroll' | 'exports' | null
  page?: string                  // e.g. 'item_detail', 'production_run'
  tool?: string | null           // free tool name on web surface
  entityId?: string              // ID of the entity currently on screen
}
```

### Visual states

**Collapsed:** fixed bottom-right circle (48px), BOSS logomark, subtle shadow. Always visible.

**Expanded:** fixed bottom-right panel, 360px wide, max-height 560px. Contains:

- Header bar with title "BOSS Assistant" and a close button
- Scrollable message thread (most recent at bottom)
- Text input at the bottom
- Microphone button (hold to record, release to send)
- Sending indicator while waiting for response

No animation delay on expand/collapse — instant show/hide.

### Message thread items

Three variants:

1. **User message** — right-aligned, text content
2. **Assistant message** — left-aligned, text content (may include markdown)
3. **ConfirmationCard** — left-aligned card with action summary, optional confidence warning, optional clarification prompt, Confirm and Reject buttons

`ConfirmationCard` is only rendered when the assistant response includes a `pendingOperationId`. It calls `POST /api/operations/{id}/confirm` or `POST /api/operations/{id}/reject` on button press, then updates the card to show the result inline.

### Voice input

Hold the microphone button: browser `MediaRecorder` captures audio. Release: audio blob sent to `POST /api/assistant/voice` as `multipart/form-data`. The transcription is shown in the thread as a user message before the assistant responds.

On `surface = 'web'`: same component, same voice flow, but the API responses will never return `pending_operation` payloads (web surface is read-only). `ConfirmationCard` is never rendered on web.

### Polling for responses

After sending a message, the widget polls `GET /api/assistant/sessions/{sessionId}/messages?after={lastMessageId}` every 2 seconds until a new assistant message appears. Display a typing indicator in the thread while polling.

### Session management

The caller (root layout of each app) manages the `session_id` cookie:

```ts
// In root layout
const sessionId = cookies().get('boss_assistant_session')?.value ?? crypto.randomUUID()
// Set cookie with 24h expiry on first request
```

Pass `sessionId` as a prop to `AgentAssistant`. The component does not touch cookies itself.

---

## File structure

```text
src/
  index.ts                  # exports AgentAssistant and types
  AgentAssistant/
    index.tsx               # main component
    ConfirmationCard.tsx
    MessageThread.tsx
    VoiceButton.tsx
    types.ts                # PageContext, Message, PendingOperation types
```

---

## Constraints

- No server components — this package exports client components only (`'use client'`)
- No direct API calls in this package — all network calls use the `apiBaseUrl` prop
- No Clerk imports — auth is handled by the consuming app
- Keep bundle size small — do not add heavy dependencies
