"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ErrorAlert,
  inputErrorClass,
  labelClass,
  primaryButtonClass,
} from "@/app/components/ui";
import PasswordInput from "@/app/components/PasswordInput";
import { FieldStatus, PasswordChecklist } from "@/app/components/PasswordChecks";
import {
  MIN_PASSWORD_LENGTH,
  validatePassword,
} from "@/app/lib/validate";

function makeStatus(error, okMessage) {
  return error
    ? { valid: false, message: error }
    : { valid: true, message: okMessage };
}

export default function ResetPasswordForm({ token, ttlMinutes = 30 }) {
  const router = useRouter();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState({
    password: false,
    confirmPassword: false,
  });
  const [serverErrors, setServerErrors] = useState({});
  const [error, setError] = useState("");
  const [linkProblem, setLinkProblem] = useState(false);
  const [loading, setLoading] = useState(false);

  const localFields = useMemo(() => {
    const confirmError = !confirmPassword
      ? "Please re-enter your password."
      : confirmPassword !== password
        ? "Passwords do not match."
        : "";

    return {
      password: makeStatus(validatePassword(password), "Password is strong."),
      confirmPassword: makeStatus(confirmError, "Passwords match."),
    };
  }, [password, confirmPassword]);

  function statusFor(field, value) {
    if (serverErrors[field]) return serverErrors[field];
    const visible = value.length > 0 || touched[field];
    return visible ? localFields[field] : null;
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
    setLinkProblem(false);

    setTouched({ password: true, confirmPassword: true });
    setServerErrors({});

    const invalid = Object.values(localFields).find((status) => !status.valid);
    if (invalid) {
      setError("Please fix the highlighted fields.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.ok) {
        const mapped = {};
        if (data.errors && typeof data.errors === "object") {
          for (const [key, message] of Object.entries(data.errors)) {
            if (["password", "confirmPassword"].includes(key) && message) {
              mapped[key] = { valid: false, message: String(message) };
            }
          }
        }

        if (Object.keys(mapped).length > 0) {
          setServerErrors(mapped);
          setError("Please fix the highlighted fields.");
        } else {
          setLinkProblem(response.status === 400 || response.status === 403);
          setError(
            data.error ||
              "We could not update your password. Please try again."
          );
        }
        return;
      }

      router.replace("/login?reset=1");
      router.refresh();
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  const passwordStatus = statusFor("password", password);
  const confirmStatus = statusFor("confirmPassword", confirmPassword);

  return (
    <>
      <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
        <ErrorAlert>{error}</ErrorAlert>

        <div>
          <label htmlFor="reset-password" className={labelClass}>
            New password
          </label>
          <PasswordInput
            id="reset-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              clearServerError("password");
              clearServerError("confirmPassword");
            }}
            onBlur={() => markTouched("password")}
            placeholder="Create a new password"
            autoComplete="new-password"
            invalid={Boolean(passwordStatus && !passwordStatus.valid)}
            describedBy="reset-password-guidance"
          />
          <div id="reset-password-guidance">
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
          <label htmlFor="reset-confirm" className={labelClass}>
            Confirm new password
          </label>
          <PasswordInput
            id="reset-confirm"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              clearServerError("confirmPassword");
            }}
            onBlur={() => markTouched("confirmPassword")}
            placeholder="Re-enter your new password"
            autoComplete="new-password"
            invalid={Boolean(confirmStatus && !confirmStatus.valid)}
            describedBy="reset-confirm-status"
          />
          <div id="reset-confirm-status">
            <FieldStatus status={confirmStatus} />
          </div>
        </div>

        <button
          type="submit"
          className={primaryButtonClass}
          disabled={loading}
        >
          {loading ? "Updating password..." : "Update password"}
        </button>

        <p className="text-xs leading-relaxed text-slate-500">
          This one-time link expires in {ttlMinutes} minutes. After updating,
          you&apos;ll log in with your new password.
        </p>
      </form>

      {linkProblem ? (
        <p className="mt-4 text-center text-sm">
          <Link
            href="/forgot-password"
            className="font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Request a new reset link
          </Link>
        </p>
      ) : null}
    </>
  );
}
