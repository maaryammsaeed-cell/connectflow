"use client";

import { useEffect, useRef, useState } from "react";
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

  // Browser ke saved credentials page load par auto-fill hote hain.
  // Inputs ko pehle read-only rakhte hain aur autofilled values clear karte
  // hain, taake login page hamesha khali dikhe.
  const [fieldsLocked, setFieldsLocked] = useState(true);
  const interactedRef = useRef(false);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  function unlockFields() {
    if (interactedRef.current) return;
    interactedRef.current = true;

    // Koi autofilled value pehle hi aa chuki ho to hata do
    if (emailRef.current && !email) emailRef.current.value = "";
    if (passwordRef.current && !password) passwordRef.current.value = "";

    setFieldsLocked(false);
  }

  useEffect(() => {
    function clearAutofill() {
      if (interactedRef.current) return;
      if (emailRef.current && emailRef.current.value) {
        emailRef.current.value = "";
      }
      if (passwordRef.current && passwordRef.current.value) {
        passwordRef.current.value = "";
      }
    }

    clearAutofill();
    const timer = setInterval(clearAutofill, 200);
    const stop = setTimeout(() => clearInterval(timer), 3000);

    return () => {
      clearInterval(timer);
      clearTimeout(stop);
    };
  }, []);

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
      <form
        onSubmit={onSubmit}
        className="mt-8 space-y-4"
        autoComplete="off"
        noValidate
      >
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
            ref={emailRef}
            id="email"
            name="email"
            type="email"
            className={inputClass}
            value={email}
            onChange={(event) => {
              interactedRef.current = true;
              setEmail(event.target.value);
            }}
            onFocus={unlockFields}
            onPointerDown={unlockFields}
            placeholder="you@company.com"
            autoComplete="off"
            inputMode="email"
            readOnly={fieldsLocked}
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
            inputRef={passwordRef}
            value={password}
            onChange={(event) => {
              interactedRef.current = true;
              setPassword(event.target.value);
            }}
            onFocus={unlockFields}
            onPointerDown={unlockFields}
            readOnly={fieldsLocked}
            autoComplete={fieldsLocked ? "off" : "current-password"}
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
