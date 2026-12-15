"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ErrorAlert,
  InfoAlert,
  primaryButtonClass,
} from "@/app/components/ui";
import AuthSteps from "@/app/components/AuthSteps";

const LENGTH = 6;

export default function VerifyForm({ email, nextPath = "/dashboard" }) {
  const router = useRouter();

  const [digits, setDigits] = useState(() => Array(LENGTH).fill(""));
  const inputs = useRef([]);

  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(60);

  const code = digits.join("");

  // Resend cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  function handleChange(index, rawValue) {
    const clean = String(rawValue).replace(/\D/g, "");
    setError("");

    if (!clean) {
      setDigits((prev) => {
        const next = [...prev];
        next[index] = "";
        return next;
      });
      return;
    }

    setDigits((prev) => {
      const next = [...prev];
      for (let i = 0; i < clean.length && index + i < LENGTH; i += 1) {
        next[index + i] = clean[i];
      }
      return next;
    });

    inputs.current[Math.min(index + clean.length, LENGTH - 1)]?.focus();
  }

  function handleKeyDown(event, index) {
    if (event.key === "Backspace") {
      event.preventDefault();

      setDigits((prev) => {
        const next = [...prev];
        if (next[index]) {
          next[index] = "";
        } else if (index > 0) {
          next[index - 1] = "";
        }
        return next;
      });

      if (!digits[index] && index > 0) {
        inputs.current[index - 1]?.focus();
      }
      return;
    }

    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputs.current[index - 1]?.focus();
    }

    if (event.key === "ArrowRight" && index < LENGTH - 1) {
      event.preventDefault();
      inputs.current[index + 1]?.focus();
    }
  }

  function handlePaste(event) {
    event.preventDefault();

    const text = (event.clipboardData?.getData("text") || "")
      .replace(/\D/g, "")
      .slice(0, LENGTH);

    if (!text) return;

    const next = Array(LENGTH).fill("");
    text.split("").forEach((char, i) => {
      next[i] = char;
    });

    setDigits(next);
    setError("");
    inputs.current[Math.min(text.length, LENGTH - 1)]?.focus();
  }

  async function verify(event) {
    event.preventDefault();
    setError("");
    setInfo("");

    if (code.length !== LENGTH) {
      setError("Please enter all 6 digits from the email.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, next: nextPath }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        setError(data.error || "Invalid code. Please try again.");
        return;
      }

      router.replace(data.next || nextPath || "/dashboard");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    setError("");
    setInfo("");
    setResending(true);

    try {
      const response = await fetch("/api/auth/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        if (data.retryAfter) setCooldown(data.retryAfter);
        setError(data.error || "Could not send a new code. Please try again.");
        return;
      }

      setInfo(data.message || "A new code has been sent to your email.");
      setCooldown(60);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setResending(false);
    }
  }

  return (
    <>
      <AuthSteps current={2} />

      <form onSubmit={verify} className="mt-7 space-y-4" noValidate>
        <ErrorAlert>{error}</ErrorAlert>
        <InfoAlert>{info}</InfoAlert>

        <div>
          <div className="flex items-center justify-between gap-2">
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(element) => {
                  inputs.current[index] = element;
                }}
                value={digit}
                onChange={(event) => handleChange(index, event.target.value)}
                onKeyDown={(event) => handleKeyDown(event, index)}
                onPaste={handlePaste}
                onFocus={(event) => event.target.select()}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                aria-label={`Digit ${index + 1}`}
                className="h-12 w-full rounded-xl border border-slate-200 bg-white text-center text-lg font-semibold text-slate-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100"
              />
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            The code expires in 10 minutes.
          </p>
        </div>

        <button
          type="submit"
          className={primaryButtonClass}
          disabled={loading}
        >
          {loading ? "Verifying..." : "Verify and continue"}
        </button>
      </form>

      <div className="mt-5 flex items-center justify-between text-sm">
        <span className="text-slate-500">Did not get the code?</span>
        <button
          type="button"
          onClick={resend}
          disabled={resending || cooldown > 0}
          className="font-semibold text-emerald-600 transition hover:text-emerald-700 disabled:cursor-not-allowed disabled:text-slate-400"
        >
          {resending
            ? "Sending..."
            : cooldown > 0
              ? `Resend in ${cooldown}s`
              : "Resend code"}
        </button>
      </div>
    </>
  );
}
