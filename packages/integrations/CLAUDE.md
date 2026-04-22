# packages/integrations — Vendor SDK Wrappers

Each subdirectory wraps one vendor. No app or package imports a vendor SDK directly — all vendor calls go through these wrappers.

Swapping a vendor = rewriting one wrapper with no changes elsewhere in the codebase.

---

## Packages

```text
packages/integrations/
  clerk/      # Clerk auth SDK — used by apps/api only
  openai/     # OpenAI SDK — used by apps/agent and apps/web (free tools)
  paystack/   # Paystack SDK — used by apps/worker only
  resend/     # Resend email SDK — used by apps/worker only
  storage/    # Hetzner Object Storage (S3-compatible) — used by apps/api + apps/worker + apps/agent
```

---

## packages/integrations/clerk

Wraps `@clerk/backend` (or `@clerk/express`). Exports:

```ts
verifyClerkToken(token: string): Promise<{ userId: string }>
verifyWebhookSignature(payload: string, headers: Headers): boolean
syncOrgSubscriptionStatus(clerkOrgId: string, status: SubscriptionStatus): Promise<void>
```

Used only in `apps/api` middleware and webhook handler.

---

## packages/integrations/openai

Wraps `openai` SDK. Exports:

```ts
transcribeAudio(audioBuffer: Buffer, mimeType: string): Promise<string>
chatWithTools(messages: ChatMessage[], tools: Tool[], systemPrompt: string): Promise<ChatResponse>
extractFromFile(fileContent: string, extractionPrompt: string): Promise<unknown>
```

`chatWithTools` handles the tool-call loop internally up to a configurable max iterations. Returns the final text response and any tool calls made.

Used by `apps/agent` (reasoning) and `apps/web` API routes (synchronous extraction for free tools).

---

## packages/integrations/paystack

Wraps `paystack` or direct Paystack REST API. Exports:

```ts
initiateBulkTransfer(transfers: PaystackTransfer[]): Promise<{ batchCode: string }>
verifyWebhookSignature(payload: string, signature: string): boolean
```

Used only in `apps/worker` payroll job handler. No other service imports this.

---

## packages/integrations/resend

Wraps `resend` SDK. Exports:

```ts
sendEmail(to: string, subject: string, html: string): Promise<void>
sendWhatsApp(to: string, message: string): Promise<void>  // placeholder until WA channel decided
```

Used only in `apps/worker` notification job handler.

---

## packages/integrations/storage

Wraps S3-compatible SDK (`@aws-sdk/client-s3` configured for Hetzner Object Storage endpoint). Exports:

```ts
uploadFile(key: string, body: Buffer, contentType: string): Promise<string>  // returns public URL or key
downloadFile(key: string): Promise<Buffer>
getSignedUrl(key: string, expiresInSeconds: number): Promise<string>
```

Used by `apps/api` (upload file on onboarding), `apps/agent` (download file for interpretation), `apps/worker` (upload generated exports).

---

## Environment variables per package

All secrets are injected by Infisical at runtime — each wrapper reads from `process.env`.

| Package | Env vars |
|---|---|
| clerk | `CLERK_SECRET_KEY`, `CLERK_WEBHOOK_SECRET` |
| openai | `OPENAI_API_KEY`, `OPENAI_MODEL` |
| paystack | `PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET` |
| resend | `RESEND_API_KEY` |
| storage | `HETZNER_STORAGE_ACCESS_KEY`, `HETZNER_STORAGE_SECRET_KEY`, `HETZNER_STORAGE_BUCKET`, `HETZNER_STORAGE_ENDPOINT` |
