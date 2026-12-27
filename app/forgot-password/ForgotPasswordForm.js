"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ErrorAlert,
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/app/components/ui";
import { isValidEmail } from "@/app/lib/validate";

export default function ForgotPasswordForm({ ttlMinutes = 30 }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");

    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        setError(
          data.error || "Something went wrong. Please try again in a moment."
        );
        return;
      }

      setNotice(
        data.message ||
          "If an account exists for that email, we've sent a password reset link."
      );
      setSent(true);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="mt-8 space-y-5">
        <div
          role="status"
          className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-4 text-sm leading-relaxed text-emerald-800"
        >
          <p className="font-semibold">Check your inbox</p>
          <p className="mt-1">{notice}</p>
          <p className="mt-2 text-[13px] text-emerald-700">
            The link expires in {ttlMinutes} minutes and can be used only once.
            Didn&apos;t get it? Check your spam folder, or try again below.
          </p>
        </div>

        <Link href="/login" className={primaryButtonClass}>
          Back to log in
        </Link>

        <button
          type="button"
          onClick={() => {
            setSent(false);
            setNotice("");
          }}
          className="w-full text-center text-sm font-semibold text-emerald-600 hover:text-emerald-700"
        >
          Use a different email
        </button>
      </div>
    );
  }

  return (
    <>
      <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
        <ErrorAlert>{error}</ErrorAlert>

        <div>
          <label htmlFor="forgot-email" className={labelClass}>
            Email
          </label>
          <input
            id="forgot-email"
            name="email"
            type="email"
            className={inputClass}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@company.com"
            autoComplete="email"
            inputMode="email"
            autoFocus
            required
          />
        </div>

        <button
          type="submit"
          className={primaryButtonClass}
          disabled={loading}
        >
          {loading ? "Sending reset link..." : "Send reset link"}
        </button>
      </form>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        For security, we only send reset links to active accounts with a
        verified email address. If you were invited to a team and haven&apos;t
        set a password yet, use the invite link from your invitation email.
      </p>
    </>
  );
}
