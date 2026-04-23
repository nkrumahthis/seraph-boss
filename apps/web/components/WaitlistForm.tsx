"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight } from "lucide-react";
import { submitToApi } from "@/lib/submit";

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "error"; message: string }
  | { kind: "success" };

export function WaitlistForm() {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = {
      whatsappNumber: String(form.get("whatsappNumber") ?? "").trim(),
      firstName: String(form.get("firstName") ?? "").trim(),
      businessName: String(form.get("businessName") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      source: "landing",
    };

    if (!body.whatsappNumber) {
      setStatus({ kind: "error", message: "WhatsApp number is required." });
      return;
    }

    setStatus({ kind: "submitting" });
    try {
      await submitToApi("/api/waitlist", body);
      setStatus({ kind: "success" });
      (event.target as HTMLFormElement).reset();
    } catch (err) {
      setStatus({
        kind: "error",
        message: err instanceof Error ? err.message : "Something went wrong.",
      });
    }
  }

  if (status.kind === "success") {
    return (
      <div className="max-w-lg mx-auto text-center p-10 rounded-3xl bg-amber-50 border border-amber-200">
        <p className="text-xl font-bold text-zinc-900 mb-2">You&apos;re on the list.</p>
        <p className="text-zinc-600">
          We&apos;ll reach out on WhatsApp when your batch opens up.
        </p>
      </div>
    );
  }

  return (
    <form className="max-w-lg mx-auto space-y-4" onSubmit={onSubmit}>
      <input
        name="whatsappNumber"
        type="tel"
        required
        placeholder="WhatsApp Number"
        className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:border-zinc-900 focus:outline-none transition-all font-medium text-lg"
      />
      <div className="grid sm:grid-cols-2 gap-4">
        <input
          name="firstName"
          type="text"
          placeholder="First Name"
          className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:border-zinc-900 focus:outline-none transition-all font-medium"
        />
        <input
          name="businessName"
          type="text"
          placeholder="Business Name"
          className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:border-zinc-900 focus:outline-none transition-all font-medium"
        />
      </div>
      <input
        name="email"
        type="email"
        placeholder="Email Address (Optional)"
        className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:border-zinc-900 focus:outline-none transition-all font-medium"
      />
      <button
        type="submit"
        disabled={status.kind === "submitting"}
        className="w-full bg-zinc-900 text-white px-8 py-5 rounded-2xl font-bold text-xl hover:bg-zinc-800 transition-all shadow-xl shadow-zinc-200 flex items-center justify-center gap-3 active:scale-[0.98] font-heading disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {status.kind === "submitting" ? "Joining…" : "Join the Waitlist"}
        <ArrowRight className="w-6 h-6" />
      </button>
      {status.kind === "error" ? (
        <p className="text-center text-red-600 text-sm font-medium">{status.message}</p>
      ) : (
        <p className="text-center text-zinc-400 text-sm font-medium">
          By joining, you agree to receive early access updates via email and WhatsApp.
        </p>
      )}
    </form>
  );
}
