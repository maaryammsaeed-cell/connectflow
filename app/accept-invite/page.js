import Link from "next/link";
import AuthLayout from "@/app/components/AuthLayout";
import AcceptInviteForm from "./AcceptInviteForm";
import { connectDB } from "@/app/lib/db";
import { ensureBusinessForAdmin } from "@/app/lib/business";
import User from "@/app/models/User";
import { hashInviteToken } from "@/app/lib/invites";

export const metadata = {
  title: "Accept invite — ConnectFlow",
  description: "Set your password and activate your staff account.",
};

export default async function AcceptInvitePage({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === "string" ? params.token.trim() : "";

  let state = { status: "invalid" };

  if (token) {
    await connectDB();

    const employee = await User.findOne({
      inviteTokenHash: hashInviteToken(token),
      role: "employee",
    }).lean();

    if (employee) {
      if (
        !employee.inviteExpiresAt ||
        new Date(employee.inviteExpiresAt).getTime() < Date.now()
      ) {
        state = { status: "expired" };
      } else if (employee.active === false) {
        state = { status: "inactive" };
      } else {
        const admin = employee.ownerId
          ? await User.findById(employee.ownerId).lean()
          : null;

        if (!admin || admin.active === false) {
          state = { status: "invalid" };
        } else {
          const business = await ensureBusinessForAdmin(admin);
          state = {
            status: "valid",
            token,
            email: employee.email,
            name: employee.name || "",
            inviterName: admin.name || "Admin",
            businessName: business?.name || "ConnectFlow",
          };
        }
      }
    }
  }

  const footer = (
    <span>
      Already have an account?{" "}
      <Link
        href="/login"
        className="font-semibold text-emerald-600 hover:text-emerald-700"
      >
        Log in
      </Link>
    </span>
  );

  if (state.status === "valid") {
    return (
      <AuthLayout
        title="You're invited"
        subtitle={
          <span>
            <span className="font-semibold text-slate-900">
              {state.inviterName}
            </span>{" "}
            ({state.businessName}) has invited you to join their team on
            ConnectFlow. Set your password to activate your account.
          </span>
        }
        footer={footer}
      >
        <AcceptInviteForm
          token={state.token}
          initialName={state.name}
          email={state.email}
          businessName={state.businessName}
          inviterName={state.inviterName}
        />
      </AuthLayout>
    );
  }

  const copy = {
    expired: {
      title: "Invite link expired",
      text: "This invite link has expired after 72 hours. Ask your admin to send you a new invite.",
    },
    inactive: {
      title: "Account deactivated",
      text: "This account has been deactivated. Please contact your admin.",
    },
    invalid: {
      title: "Invite link invalid",
      text: "This invite link is invalid or has already been used. Ask your admin to send you a new invite.",
    },
  }[state.status];

  return (
    <AuthLayout title={copy.title} subtitle={copy.text} footer={footer}>
      <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">
        Invite links are valid for 72 hours and can only be used once.
      </div>
    </AuthLayout>
  );
}
