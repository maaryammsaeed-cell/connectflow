"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { initialsOf } from "@/app/lib/inbox";
import { avatarStyle } from "@/app/lib/leads";
import {
  ErrorAlert,
  inputClass,
  labelClass,
} from "@/app/components/ui";

const ICON_PATHS = {
  plus: "M12 5v14M5 12h14",
  users:
    "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 7a4 4 0 1 0 0 8 4 4 0 0 0 0-8M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  mail: "M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM22 6l-10 7L2 6",
  refresh:
    "M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
  trash:
    "M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6",
  userX:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M17 8l5 5M22 8l-5 5",
  userCheck:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M16 11l2 2 4-4",
  close: "M18 6L6 18M6 6l12 12",
  check: "M20 6L9 17l-5-5",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2",
  lock: "M7 11V7a5 5 0 0 1 10 0v4M5 11h14a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z",
};

function Icon({ name, className = "h-4 w-4" }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

const STATUS_STYLES = {
  Active: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  Invited: "bg-amber-50 text-amber-700 ring-amber-100",
  Expired: "bg-rose-50 text-rose-700 ring-rose-100",
  Deactivated: "bg-slate-100 text-slate-600 ring-slate-200",
};

function StatusPill({ member }) {
  const key =
    member.status === "Invited" && member.inviteExpired
      ? "Expired"
      : member.status;
  const label = key === "Expired" ? "Invite expired" : member.status;

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ${STATUS_STYLES[key]}`}
    >
      {label}
    </span>
  );
}

function StatCard({ label, value, hint, tone, icon }) {
  const tones = {
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    slate: "bg-slate-100 text-slate-500",
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-slate-500">{label}</p>
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tones[tone]}`}
        >
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-1 text-[26px] font-bold leading-tight text-slate-900">
        {value}
      </p>
      <p className="mt-1 text-[11px] font-medium text-slate-400">{hint}</p>
    </div>
  );
}

function InviteModal({ open, onClose, onInvited }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setEmail("");
    setError("");
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event) {
      if (event.key === "Escape" && !saving) onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose, saving]);

  if (!open) return null;

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      const res = await fetch("/api/team/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Unable to send the invitation.");
      }

      onInvited(data);
    } catch (err) {
      setError(err.message || "Unable to send the invitation.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invite-employee-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2
              id="invite-employee-title"
              className="text-base font-semibold text-slate-900"
            >
              Invite employee
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              We will email a secure invitation link so they can set their own
              password.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-5" noValidate>
          <div className="space-y-4">
            <div>
              <label htmlFor="invite-employee-name" className={labelClass}>
                Full name <span className="text-rose-500">*</span>
              </label>
              <input
                id="invite-employee-name"
                required
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Ayesha Khan"
                className={inputClass}
                autoFocus
              />
            </div>

            <div>
              <label htmlFor="invite-employee-email" className={labelClass}>
                Email address <span className="text-rose-500">*</span>
              </label>
              <input
                id="invite-employee-email"
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="ayesha@example.com"
                className={inputClass}
                inputMode="email"
              />
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-[12px] leading-relaxed text-slate-500">
            <p className="font-semibold text-slate-600">Role: Employee</p>
            <p className="mt-0.5">
              Employees can only view conversations and leads assigned to them.
              Invitation links expire after 72 hours.
            </p>
          </div>

          {error ? (
            <div className="mt-4">
              <ErrorAlert>{error}</ErrorAlert>
            </div>
          ) : null}

          <div className="mt-5 flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <Icon name="mail" className="h-4 w-4" />
              {saving ? "Sending invite..." : "Send invite"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ResetLinkModal({ data, onClose }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!data) return;
    setCopied(false);
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [data, onClose]);

  if (!data) return null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(data.url);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-[1px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-link-title"
    >
      <div className="w-full max-w-md overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2
              id="reset-link-title"
              className="text-base font-semibold text-slate-900"
            >
              Password reset link
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
              Share this one-time link with{" "}
              <span className="font-semibold text-slate-700">
                {data.member.name}
              </span>{" "}
              ({data.member.email}).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-5">
          <label htmlFor="employee-reset-link" className={labelClass}>
            Reset link
          </label>
          <textarea
            id="employee-reset-link"
            readOnly
            rows={3}
            value={data.url}
            onFocus={(event) => event.target.select()}
            className="mt-1.5 w-full resize-none break-all rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-[11px] leading-relaxed text-slate-700 outline-none focus:border-emerald-400"
          />

          <button
            type="button"
            onClick={handleCopy}
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          >
            <Icon name={copied ? "check" : "mail"} className="h-4 w-4" />
            {copied ? "Link copied" : "Copy link"}
          </button>

          <div className="mt-4 rounded-xl border border-amber-100 bg-amber-50 px-3.5 py-3 text-[12px] leading-relaxed text-amber-800">
            <p className="font-semibold">Important</p>
            <p className="mt-0.5">
              Send this link to the employee on WhatsApp and ask them to open
              it. The link expires in {data.expiresInMinutes} minutes and works
              only once. After setting a new password, they can log in at the
              login page with that password. Generating a new link replaces
              any earlier link.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="mt-4 w-full rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TeamView({ members, businessName }) {
  const router = useRouter();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState(null);
  const [resetLink, setResetLink] = useState(null);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  const activeCount = members.filter((m) => m.status === "Active").length;
  const pendingCount = members.filter((m) => m.status === "Invited").length;
  const deactivatedCount = members.filter(
    (m) => m.status === "Deactivated"
  ).length;

  function handleInvited(data) {
    setInviteOpen(false);
    router.refresh();

    setNotice({
      tone: "ok",
      text: `Invitation sent to ${data.employee?.email || "the employee"}.`,
    });
  }

  async function handleResend(member) {
    setBusyId(`${member.id}:resend`);
    try {
      const res = await fetch(`/api/team/${member.id}/resend`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Unable to resend the invitation.");
      }

      setNotice({
        tone: "ok",
        text: `Invitation resent to ${member.email}.`,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        tone: "error",
        text: err.message || "Unable to resend the invitation.",
      });
    } finally {
      setBusyId("");
    }
  }

  async function handleRevoke(member) {
    if (
      !window.confirm(
        `Revoke the pending invitation for "${member.name}"? They will no longer be able to use the invite link.`
      )
    ) {
      return;
    }

    setBusyId(`${member.id}:revoke`);
    try {
      const res = await fetch(`/api/team/${member.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Unable to revoke the invitation.");
      }

      setNotice({ tone: "ok", text: `Invitation revoked for ${member.email}.` });
      router.refresh();
    } catch (err) {
      setNotice({
        tone: "error",
        text: err.message || "Unable to revoke the invitation.",
      });
    } finally {
      setBusyId("");
    }
  }

  async function handleResetLink(member) {
    setBusyId(`${member.id}:reset`);
    try {
      const res = await fetch(`/api/team/${member.id}/reset-link`, {
        method: "POST",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Unable to create a reset link.");
      }

      setResetLink({
        member,
        url: data.resetUrl,
        expiresInMinutes: data.expiresInMinutes || 30,
      });
    } catch (err) {
      setNotice({
        tone: "error",
        text: err.message || "Unable to create a reset link.",
      });
    } finally {
      setBusyId("");
    }
  }

  async function handleToggleActive(member) {
    const activate = member.status === "Deactivated";

    if (
      !activate &&
      !window.confirm(
        `Deactivate "${member.name}"? They will no longer be able to sign in.`
      )
    ) {
      return;
    }

    setBusyId(`${member.id}:toggle`);
    try {
      const res = await fetch(`/api/team/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: activate }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Unable to update employee status.");
      }

      setNotice({
        tone: "ok",
        text: activate
          ? `${member.name} has been activated.`
          : `${member.name} has been deactivated.`,
      });
      router.refresh();
    } catch (err) {
      setNotice({
        tone: "error",
        text: err.message || "Unable to update employee status.",
      });
    } finally {
      setBusyId("");
    }
  }

  const smallButton =
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-[12px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-white">
      <div className="mx-auto max-w-[1200px] px-5 py-7 sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-tight text-slate-900">
              Team
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Invite employees and manage who can access {businessName}.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          >
            <Icon name="plus" className="h-4 w-4" />
            Invite Employee
          </button>
        </div>

        {/* Stats */}
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <StatCard
            label="Active accounts"
            value={activeCount}
            hint="Owner and active employees"
            tone="emerald"
            icon="userCheck"
          />
          <StatCard
            label="Pending invites"
            value={pendingCount}
            hint="Awaiting acceptance"
            tone="amber"
            icon="clock"
          />
          <StatCard
            label="Deactivated"
            value={deactivatedCount}
            hint="Access revoked; history preserved"
            tone="slate"
            icon="userX"
          />
        </div>

        {/* Members table */}
        <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left">
              <thead>
                <tr className="bg-slate-50/80">
                  <th className="w-[34%] px-4 py-3 text-[12px] font-semibold text-slate-500">
                    Member
                  </th>
                  <th className="w-[14%] px-4 py-3 text-[12px] font-semibold text-slate-500">
                    Role
                  </th>
                  <th className="w-[16%] px-4 py-3 text-[12px] font-semibold text-slate-500">
                    Status
                  </th>
                  <th className="w-[16%] px-4 py-3 text-[12px] font-semibold text-slate-500">
                    Timeline
                  </th>
                  <th className="px-4 py-3 text-right text-[12px] font-semibold text-slate-500">
                    Actions
                  </th>
                </tr>
              </thead>

              <tbody>
                {members.map((member) => {
                  const resendBusy = busyId === `${member.id}:resend`;
                  const revokeBusy = busyId === `${member.id}:revoke`;
                  const toggleBusy = busyId === `${member.id}:toggle`;
                  const resetBusy = busyId === `${member.id}:reset`;
                  const anyBusy =
                    resendBusy || revokeBusy || toggleBusy || resetBusy;

                  return (
                    <tr
                      key={member.id}
                      className="border-t border-slate-100 transition hover:bg-slate-50/70"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${avatarStyle(
                              member.name || member.email
                            )}`}
                          >
                            {initialsOf(member.name || member.email)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-slate-900">
                              {member.name}
                              {member.isOwner ? (
                                <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                  You
                                </span>
                              ) : null}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {member.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        {member.isOwner ? (
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-700">
                            <Icon
                              name="shield"
                              className="h-3.5 w-3.5 text-slate-400"
                            />
                            Owner / Admin
                          </span>
                        ) : (
                          <span className="text-[12px] font-medium text-slate-700">
                            Employee
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <StatusPill member={member} />
                      </td>

                      <td className="whitespace-nowrap px-4 py-3 text-[12px] text-slate-500">
                        {member.dateLabel
                          ? `${member.datePrefix} ${member.dateLabel}`
                          : "—"}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {member.isOwner ? (
                            <span className="text-[12px] font-medium text-slate-400">
                              —
                            </span>
                          ) : member.status === "Invited" ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleResend(member)}
                                disabled={anyBusy}
                                className={`${smallButton} border-slate-200 text-slate-700 hover:bg-slate-50`}
                              >
                                <Icon
                                  name="refresh"
                                  className="h-3.5 w-3.5"
                                />
                                {resendBusy ? "Sending..." : "Resend"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRevoke(member)}
                                disabled={anyBusy}
                                className={`${smallButton} border-rose-200 text-rose-600 hover:bg-rose-50`}
                              >
                                <Icon name="trash" className="h-3.5 w-3.5" />
                                {revokeBusy ? "Revoking..." : "Revoke"}
                              </button>
                            </>
                          ) : member.status === "Deactivated" ? (
                            <button
                              type="button"
                              onClick={() => handleToggleActive(member)}
                              disabled={anyBusy}
                              className={`${smallButton} border-emerald-200 text-emerald-700 hover:bg-emerald-50`}
                            >
                              <Icon
                                name="userCheck"
                                className="h-3.5 w-3.5"
                              />
                              {toggleBusy ? "Saving..." : "Activate"}
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleResetLink(member)}
                                disabled={anyBusy}
                                className={`${smallButton} border-emerald-200 text-emerald-700 hover:bg-emerald-50`}
                              >
                                <Icon name="lock" className="h-3.5 w-3.5" />
                                {resetBusy ? "Creating..." : "Reset password"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleActive(member)}
                                disabled={anyBusy}
                                className={`${smallButton} border-slate-200 text-slate-600 hover:bg-slate-50`}
                              >
                                <Icon name="userX" className="h-3.5 w-3.5" />
                                {toggleBusy ? "Saving..." : "Deactivate"}
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {members.length === 1 ? (
                  <tr className="border-t border-slate-100">
                    <td colSpan={5} className="px-4 py-10 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                          <Icon name="users" className="h-6 w-6" />
                        </span>
                        <p className="mt-3 text-sm font-semibold text-slate-900">
                          No employees yet
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-500">
                          Invite your first team member so they can manage their
                          assigned conversations and leads.
                        </p>
                        <button
                          type="button"
                          onClick={() => setInviteOpen(true)}
                          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-emerald-700"
                        >
                          <Icon name="plus" className="h-4 w-4" />
                          Invite employee
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>

        <p className="mt-4 text-[12px] leading-relaxed text-slate-400">
          Invitation links are sent by email and remain valid for 72 hours.
          Employees create their own password during onboarding, so admins
          never need to share credentials. If an employee forgets their
          password, use Reset password to generate a one-time link they can
          open to choose a new one.
        </p>
      </div>

      <InviteModal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        onInvited={handleInvited}
      />

      <ResetLinkModal data={resetLink} onClose={() => setResetLink(null)} />

      {notice ? (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[70] flex max-w-sm items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
            notice.tone === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-700"
          }`}
        >
          <Icon
            name={notice.tone === "error" ? "close" : "check"}
            className="h-4 w-4 shrink-0"
          />
          {notice.text}
        </div>
      ) : null}
    </div>
  );
}