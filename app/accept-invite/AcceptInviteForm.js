"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ErrorAlert,
  inputClass,
  labelClass,
  primaryButtonClass,
} from "@/app/components/ui";
import PasswordInput from "@/app/components/PasswordInput";
import { MIN_PASSWORD_LENGTH } from "@/app/lib/validate";

export default function AcceptInviteForm({
  token,
  initialName = "",
  email,
  businessName,
  inviterName,
}) {
  const router = useRouter();

  const [name, setName] = useState(initialName);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(event) {
    event.preventDefault();
    setError("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(
        `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`
      );
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/invite/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, name, password, confirmPassword }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        setError(
          data.error || "We could not activate your account. Please try again."
        );
        return;
      }

      router.replace(data.next || "/inbox");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="mt-6 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
        <p className="font-semibold">{businessName}</p>
        <p className="mt-0.5 text-[13px] text-emerald-700">
          Invited by {inviterName} · Staff account
        </p>
      </div>

      <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
        <ErrorAlert>{error}</ErrorAlert>

        <div>
          <label htmlFor="invite-name" className={labelClass}>
            Full name
          </label>
          <input
            id="invite-name"
            name="name"
            type="text"
            className={inputClass}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ayesha Khan"
            autoComplete="name"
            maxLength={80}
            required
          />
        </div>

        <div>
          <label className={labelClass}>Email</label>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500">
            {email}
          </div>
        </div>

        <div>
          <label htmlFor="invite-password" className={labelClass}>
            Create password
          </label>
          <PasswordInput
            id="invite-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
          />
        </div>

        <div>
          <label htmlFor="invite-confirm" className={labelClass}>
            Confirm password
          </label>
          <PasswordInput
            id="invite-confirm"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            minLength={MIN_PASSWORD_LENGTH}
          />
        </div>

        <button
          type="submit"
          className={primaryButtonClass}
          disabled={loading}
        >
          {loading ? "Activating account..." : "Activate account & continue"}
        </button>
      </form>
    </>
  );
}
