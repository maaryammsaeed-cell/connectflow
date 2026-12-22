import { redirect } from "next/navigation";
import { getActor } from "@/app/lib/access";
import { initialsOf } from "@/app/lib/inbox";
import { avatarStyle } from "@/app/lib/leads";

export const metadata = {
  title: "My Profile — ConnectFlow",
};

const DOT_STYLES = {
  Available: "bg-emerald-500",
  Away: "bg-amber-500",
  Busy: "bg-rose-500",
};

export default async function ProfilePage() {
  const actor = await getActor();
  if (!actor) {
    redirect("/login?next=/profile");
  }

  const { user, admin, isAdmin } = actor;
  const businessName = admin?.business?.name || "Your business";
  const roleLabel = isAdmin ? "Owner / Admin" : "Employee";

  const joined = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  const availability = user.availability || "Available";

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-white">
      <div className="mx-auto max-w-[900px] px-5 py-7 sm:px-6">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-slate-900">
            My Profile
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Your account details and workspace access.
          </p>
        </div>

        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-center gap-4 border-b border-slate-100 px-6 py-6">
            <span
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-full text-lg font-bold ${avatarStyle(
                user.name || user.email
              )}`}
            >
              {initialsOf(user.name || user.email)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate text-lg font-bold text-slate-900">
                  {user.name}
                </h2>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-100">
                  {roleLabel}
                </span>
              </div>
              <p className="mt-0.5 truncate text-sm text-slate-500">
                {user.email}
              </p>
            </div>
          </div>

          <dl className="divide-y divide-slate-100 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
              <dt className="text-slate-500">Business</dt>
              <dd className="font-medium text-slate-900">{businessName}</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
              <dt className="text-slate-500">Role</dt>
              <dd className="font-medium text-slate-900">{roleLabel}</dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
              <dt className="text-slate-500">Availability</dt>
              <dd className="inline-flex items-center gap-2 font-medium text-slate-900">
                <span
                  className={`h-2 w-2 rounded-full ${
                    DOT_STYLES[availability] || DOT_STYLES.Available
                  }`}
                />
                {availability}
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
              <dt className="text-slate-500">Email status</dt>
              <dd className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Verified
              </dd>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4">
              <dt className="text-slate-500">Member since</dt>
              <dd className="font-medium text-slate-900">{joined}</dd>
            </div>
          </dl>
        </div>

        {!isAdmin ? (
          <p className="mt-4 text-[12px] leading-relaxed text-slate-400">
            You can change your availability status from the header dropdown.
            You can only view your assigned conversations and leads.
          </p>
        ) : null}
      </div>
    </div>
  );
}