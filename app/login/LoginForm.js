"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ErrorAlert,
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/app/components/ui";
import PasswordInput from "@/app/components/PasswordInput";
import { isValidEmail } from "@/app/lib/validate";

export default function LoginForm({ nextPath = "/dashboard", notice = "" }) {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");

    if (!isValidEmail(email) || !password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, next: nextPath }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }

      // Sirf pending (unverified) account par OTP screen
      if (data.verifyOnly) {
        router.push(data.next);
        return;
      }

      router.replace(data.next || nextPath);
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
        {notice ? (
          <div
            role="status"
            className="rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm leading-relaxed text-emerald-800"
          >
            {notice}
          </div>
        ) : null}
        <ErrorAlert>{error}</ErrorAlert>

        <div>
          <label htmlFor="email" className={labelClass}>
            Email
          </label>
          <input
            id="email"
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

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-3">
            <label
              htmlFor="password"
              className="block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-semibold text-emerald-600 hover:text-emerald-700"
            >
              Forgot password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
          />
        </div>

        <button
          type="submit"
          className={primaryButtonClass}
          disabled={loading}
        >
          {loading ? "Checking details..." : "Continue"}
        </button>
      </form>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        Log in with the email and password you registered with.
      </p>

      <p className="mt-6 text-sm text-slate-500">
        New to ConnectFlow?{" "}
        <Link
          href="/signup"
          className="font-semibold text-emerald-600 hover:text-emerald-700"
        >
          Create a free account
        </Link>
      </p>
    </>
  );
}
