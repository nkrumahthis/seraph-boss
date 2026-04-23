"use client";

import { useState, type SubmitEventHandler } from "react";
import { ArrowRight } from "lucide-react";
import { joinWaitlistAction } from "@/app/actions";
import { z } from "zod";

const waitlistSchema = z.object({
  whatsappNumber: z
    .string()
    .transform((val) => {
      const cleaned = val.replace(/\s+/g, "").trim();
      // If it starts with 0 and is 10 digits (local format)
      if (/^0[0-9]{9}$/.test(cleaned)) {
        return "+233" + cleaned.substring(1);
      }
      // If it starts with 233 and is 12 digits (missing +)
      if (/^233[0-9]{9}$/.test(cleaned)) {
        return "+" + cleaned;
      }
      return cleaned;
    })
    .pipe(
      z.string().regex(/^\+233[0-9]{9}$/, "Please use format +233XXXXXXXXX or 0XXXXXXXXX")
    ),
  firstName: z.string().optional(),
  businessName: z.string().optional(),
  email: z.email("Invalid email address").optional().or(z.literal("")),
  source: z.literal("landing"),
});

type Status =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "error"; message: string }
  | { kind: "success" };

interface WaitlistFormProps {
  number: string;
  onNumberChange: (value: string) => void;
}

export function WaitlistForm({ number, onNumberChange }: WaitlistFormProps) {
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const onSubmit: SubmitEventHandler<HTMLFormElement> = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const rawBody = {
      whatsappNumber: String(form.get("whatsappNumber") ?? "").trim(),
      firstName: String(form.get("firstName") ?? "").trim(),
      businessName: String(form.get("businessName") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      source: "landing",
    };

    const parsed = waitlistSchema.safeParse(rawBody);

    if (!parsed.success) {
      setStatus({
        kind: "error",
        message: parsed.error.issues[0]?.message || "Invalid input"
      });
      return;
    }
    setStatus({ kind: "submitting" });
    try {
      const actionResult = await joinWaitlistAction(parsed.data);

      if (!actionResult.success) {
        throw new Error(actionResult.error);
      }

      setStatus({ kind: "success" });
      formElement.reset();
      onNumberChange("");
    } catch (err) {
      console.error("Waitlist submission failed:", err);
      setStatus({
        kind: "error",
        message: "Something went wrong. Please try again or contact us on WhatsApp.",
      });
    }
  };

  if (status.kind === "success") {
    return (
      <div className="max-w-lg mx-auto text-center p-10 rounded-3xl bg-amber-50 border border-amber-200">
        <p className="text-xl font-bold text-zinc-900 mb-2 font-heading">You&apos;re on the list.</p>
        <p className="text-zinc-600">
          We&apos;ll reach out on WhatsApp when your batch opens up.
        </p>
      </div>
    );
  }

  return (
    <form className="max-w-lg mx-auto space-y-4" onSubmit={onSubmit}>
      <div className="relative group">
        <input
          name="whatsappNumber"
          type="tel"
          required
          value={number}
          onChange={(e) => {
            onNumberChange(e.target.value);
            if (status.kind === "error") {
              setStatus({ kind: "idle" });
            }
          }}
          placeholder="024XXXXXXX or +233..."
          className="w-full px-6 py-4 rounded-2xl border border-zinc-200 focus:border-zinc-900 focus:outline-none transition-all font-medium text-lg pr-20"
        />
        <span className="absolute right-6 top-1/2 -translate-y-1/2 text-xs font-bold text-zinc-400 uppercase tracking-widest pointer-events-none group-focus-within:text-amber-600 transition-colors">
          Ghana 🇬🇭
        </span>
      </div>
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
        className="w-full bg-zinc-900 text-white px-8 py-5 rounded-2xl font-bold text-xl hover:bg-zinc-800 transition-all shadow-xl shadow-zinc-200 flex items-center justify-center gap-3 active:scale-[0.98] font-heading disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        {status.kind === "submitting" ? "Joining…" : "Join the Waitlist"}
        <ArrowRight className="w-6 h-6" />
      </button>
      {status.kind === "error" ? (
        <div className="text-center space-y-2">
          <p className="text-red-600 text-sm font-medium">{status.message}</p>
          <a 
            href="https://wa.me/233552577640" 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-block text-zinc-900 font-bold text-xs underline underline-offset-4 decoration-amber-400 hover:text-amber-600 transition-colors cursor-pointer"
          >
            Chat with us on WhatsApp
          </a>
        </div>
      ) : (
        <p className="text-center text-zinc-400 text-sm font-medium">
          By joining, you agree to receive early access updates via email and WhatsApp.
        </p>
      )}
    </form>
  );
}
