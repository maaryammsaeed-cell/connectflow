"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ErrorAlert,
  inputClass,
  inputErrorClass,
  labelClass,
  primaryButtonClass,
} from "@/app/components/ui";
import PasswordInput from "@/app/components/PasswordInput";
import { FieldStatus, PasswordChecklist } from "@/app/components/PasswordChecks";
import {
  MIN_PASSWORD_LENGTH,
  validateName,
  validatePassword,
} from "@/app/lib/validate";

function makeStatus(error, okMessage) {
  return error
    ? { valid: false, message: error }
    : { valid: true, message: okMessage };
}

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
  const [touched, setTouched] = useState({
    name: false,
    password: false,
    confirmPassword: false,
  });
  const [serverErrors, setServerErrors] = useState({});
  const [apiResult, setApiResult] = useState({ key: "", fields: null });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const fieldsKey = JSON.stringify({ name, password, confirmPassword });

  const localFields = useMemo(() => {
    const confirmError = !confirmPassword
      ? "Please re-enter your password."
      : confirmPassword !== password
        ? "Passwords do not match."
        : "";

    return {
      name: makeStatus(validateName(name), "Full name looks good."),
      password: makeStatus(validatePassword(password), "Password is strong."),
      confirmPassword: makeStatus(confirmError, "Passwords match."),
    };
  }, [name, password, confirmPassword]);

  const fields =
    apiResult.key === fieldsKey && apiResult.fields
      ? { ...localFields, ...apiResult.fields }
      : localFields;

  useEffect(() => {
    if (!name && !password && !confirmPassword) {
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
          body: JSON.stringify({ name, password, confirmPassword }),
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
  }, [name, password, confirmPassword, fieldsKey]);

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

    setTouched({ name: true, password: true, confirmPassword: true });
    setServerErrors({});

    const invalid = Object.values(localFields).find((status) => !status.valid);
    if (invalid) {
      setError("Please fix the highlighted fields.");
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
        const mapped = {};
        if (data.errors && typeof data.errors === "object") {
          for (const [key, message] of Object.entries(data.errors)) {
            if (
              ["name", "password", "confirmPassword"].includes(key) &&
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
          setError(
            data.error || "We could not activate your account. Please try again."
          );
        }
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

  const nameStatus = statusFor("name", name);
  const passwordStatus = statusFor("password", password);
  const confirmStatus = statusFor("confirmPassword", confirmPassword);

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
            className={
              nameStatus && !nameStatus.valid ? inputErrorClass : inputClass
            }
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              clearServerError("name");
            }}
            onBlur={() => markTouched("name")}
            placeholder="Ayesha Khan"
            autoComplete="name"
            maxLength={80}
            aria-invalid={Boolean(nameStatus && !nameStatus.valid) || undefined}
            aria-describedby="invite-name-status"
            required
          />
          <div id="invite-name-status">
            <FieldStatus status={nameStatus} />
          </div>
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
            onChange={(event) => {
              setPassword(event.target.value);
              clearServerError("password");
              clearServerError("confirmPassword");
            }}
            onBlur={() => markTouched("password")}
            placeholder="Create a strong password"
            autoComplete="new-password"
            invalid={Boolean(passwordStatus && !passwordStatus.valid)}
            describedBy="invite-password-guidance"
          />
          <div id="invite-password-guidance">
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
          <label htmlFor="invite-confirm" className={labelClass}>
            Confirm password
          </label>
          <PasswordInput
            id="invite-confirm"
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              clearServerError("confirmPassword");
            }}
            onBlur={() => markTouched("confirmPassword")}
            placeholder="Re-enter your password"
            autoComplete="new-password"
            invalid={Boolean(confirmStatus && !confirmStatus.valid)}
            describedBy="invite-confirm-status"
          />
          <div id="invite-confirm-status">
            <FieldStatus status={confirmStatus} />
          </div>
        </div>

        <button
          type="submit"
          className={primaryButtonClass}
          disabled={loading}
        >
          {loading ? "Sending code..." : "Activate account & verify"}
        </button>

        <p className="text-xs leading-relaxed text-slate-500">
          We will email you a 6-digit code to verify your address before
          opening your dashboard.
        </p>
      </form>
    </>
  );
}
