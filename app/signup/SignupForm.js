"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ErrorAlert,
  inputClass,
  inputErrorClass,
  labelClass,
  primaryButtonClass,
} from "@/app/components/ui";
import PasswordInput from "@/app/components/PasswordInput";
import AuthSteps from "@/app/components/AuthSteps";
import { FieldStatus, PasswordChecklist } from "@/app/components/PasswordChecks";
import {
  MIN_PASSWORD_LENGTH,
  validateEmail,
  validateName,
  validatePassword,
} from "@/app/lib/validate";

function makeStatus(error, okMessage) {
  return error
    ? { valid: false, message: error }
    : { valid: true, message: okMessage };
}

export default function SignupForm() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState({
    name: false,
    email: false,
    password: false,
    confirmPassword: false,
  });
  const [serverErrors, setServerErrors] = useState({});
  const [apiResult, setApiResult] = useState({ key: "", fields: null });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fieldsKey = JSON.stringify({ name, email, password, confirmPassword });

  const localFields = useMemo(() => {
    const confirmError = !confirmPassword
      ? "Please re-enter your password."
      : confirmPassword !== password
        ? "Passwords do not match."
        : "";

    return {
      name: makeStatus(validateName(name), "Full name looks good."),
      email: makeStatus(validateEmail(email), "Email address looks valid."),
      password: makeStatus(validatePassword(password), "Password is strong."),
      confirmPassword: makeStatus(confirmError, "Passwords match."),
    };
  }, [name, email, password, confirmPassword]);

  const fields =
    apiResult.key === fieldsKey && apiResult.fields
      ? { ...localFields, ...apiResult.fields }
      : localFields;

  // Live field validation via API (debounced)
  useEffect(() => {
    if (!name && !email && !password && !confirmPassword) {
      setApiResult({ key: "", fields: null });
      return;
    }

    const controller = new AbortController();
    const snapshotKey = fieldsKey;

    const timer = setTimeout(async () => {
      try {
        const response = await fetch("/api/auth/validate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password, confirmPassword }),
          signal: controller.signal,
        });
        const data = await response.json().catch(() => null);
        if (response.ok && data?.ok && data.fields) {
          setApiResult({ key: snapshotKey, fields: data.fields });
        }
      } catch (err) {
        if (err?.name !== "AbortError") {
          // Local validation remains active if API is unreachable.
        }
      }
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [name, email, password, confirmPassword, fieldsKey]);

  function statusFor(field, value) {
    if (serverErrors[field]) return serverErrors[field];
    const visible = value.length > 0 || touched[field];
    return visible ? fields[field] : null;
  }

  function clearServerError(field) {
    setServerErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function markTouched(field) {
    setTouched((current) =>
      current[field] ? current : { ...current, [field]: true }
    );
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");

    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
    });
    setServerErrors({});

    const invalid = Object.values(localFields).find((status) => !status.valid);
    if (invalid) {
      setError("Please fix the highlighted fields.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password, confirmPassword }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        const mapped = {};
        if (data.errors && typeof data.errors === "object") {
          for (const [key, message] of Object.entries(data.errors)) {
            if (
              ["name", "email", "password", "confirmPassword"].includes(key) &&
              message
            ) {
              mapped[key] = { valid: false, message: String(message) };
            }
          }
        }

        if (Object.keys(mapped).length > 0) {
          setServerErrors(mapped);
          setError("Please fix the highlighted fields.");
        } else {
          setError(data.error || "Something went wrong. Please try again.");
        }
        return;
      }

      router.push(data.next || `/verify?email=${encodeURIComponent(email)}`);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const nameStatus = statusFor("name", name);
  const emailStatus = statusFor("email", email);
  const passwordStatus = statusFor("password", password);
  const confirmStatus = statusFor("confirmPassword", confirmPassword);

  return (
    <>
      <AuthSteps current={1} />

      <form onSubmit={onSubmit} className="mt-7 space-y-4" noValidate>
        <ErrorAlert>{error}</ErrorAlert>

        <div>
          <label htmlFor="name" className={labelClass}>
            Full name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            className={
              nameStatus && !nameStatus.valid ? inputErrorClass : inputClass
            }
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              clearServerError("name");
            }}
            onBlur={() => markTouched("name")}
            placeholder="Ali Raza"
            autoComplete="name"
            aria-invalid={Boolean(nameStatus && !nameStatus.valid) || undefined}
            aria-describedby="name-status"
            required
          />
          <div id="name-status">
            <FieldStatus status={nameStatus} />
          </div>
        </div>

        <div>
          <label htmlFor="email" className={labelClass}>
            Work email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className={
              emailStatus && !emailStatus.valid ? inputErrorClass : inputClass
            }
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              clearServerError("email");
            }}
            onBlur={() => markTouched("email")}
            placeholder="you@company.com"
            autoComplete="email"
            inputMode="email"
            aria-invalid={
              Boolean(emailStatus && !emailStatus.valid) || undefined
            }
            aria-describedby="email-status"
            required
          />
          <div id="email-status">
            <FieldStatus status={emailStatus} />
          </div>
        </div>

        <div>
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <PasswordInput
            id="password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              clearServerError("password");
              clearServerError("confirmPassword");
            }}
            onBlur={() => markTouched("password")}
            placeholder="Create a strong password"
            autoComplete="new-password"
            invalid={Boolean(passwordStatus && !passwordStatus.valid)}
            describedBy="password-guidance"
          />
          <div id="password-guidance">
            {password.length > 0 || touched.password ? (
              <>
                {password.length > 0 ? (
                  <PasswordChecklist password={password} />
                ) : null}
                <FieldStatus status={passwordStatus} />
              </>
            ) : (
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                Use at least {MIN_PASSWORD_LENGTH} characters with uppercase,
                lowercase, a number, and a special character.
              </p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="confirmPassword" className={labelClass}>
            Confirm password
          </label>
          <PasswordInput
            id="confirmPassword"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              clearServerError("confirmPassword");
            }}
            onBlur={() => markTouched("confirmPassword")}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            invalid={Boolean(confirmStatus && !confirmStatus.valid)}
            describedBy="confirm-password-status"
          />
          <div id="confirm-password-status">
            <FieldStatus status={confirmStatus} />
          </div>
        </div>

        <button
          type="submit"
          className={primaryButtonClass}
          disabled={loading}
        >
          {loading ? "Creating account..." : "Create account"}
        </button>
      </form>

      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        We will email you a 6-digit code to verify your address. Every login is
        protected with this two-step check.
      </p>

      <p className="mt-6 text-sm text-slate-500">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-emerald-600 hover:text-emerald-700"
        >
          Log in
        </Link>
      </p>
    </>
  );
}
