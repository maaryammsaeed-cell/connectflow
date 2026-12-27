import Link from "next/link";
import AuthLayout from "@/app/components/AuthLayout";
import { connectDB } from "@/app/lib/db";
import { RESET_TTL_MINUTES, hashResetToken } from "@/app/lib/passwordReset";
import { primaryButtonClass } from "@/app/components/ui";
import User from "@/app/models/User";
import ResetPasswordForm from "./ResetPasswordForm";

export const metadata = {
  title: "Reset password — ConnectFlow",
  description: "Choose a new password for your ConnectFlow account.",
};

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage({ searchParams }) {
  const params = await searchParams;
  const token = typeof params?.token === "string" ? params.token.trim() : "";

  let state = { status: "invalid" };

  if (token) {
    await connectDB();

    const user = await User.findOne({
      resetTokenHash: hashResetToken(token),
    }).lean();

    if (user) {
      if (
        !user.resetExpiresAt ||
        new Date(user.resetExpiresAt).getTime() < Date.now()
      ) {
        state = { status: "expired" };
      } else if (user.active === false) {
        state = { status: "inactive" };
      } else if (!user.emailVerified || !user.passwordHash) {
        state = { status: "invalid" };
      } else {
        state = { status: "valid", token, email: user.email };
      }
    }
  }

  const footer = (
    <span>
      Remembered your password?{" "}
      <Link
        href="/login"
        className="font-semibold text-emerald-600 hover:text-emerald-700"
      >
        Back to log in
      </Link>
    </span>
  );

  if (state.status === "valid") {
    return (
      <AuthLayout
        title="Choose a new password"
        subtitle={
          <span>
            Set a new password for{" "}
            <span className="font-semibold text-slate-900">{state.email}</span>.
          </span>
        }
        footer={footer}
      >
        <ResetPasswordForm
          token={state.token}
          ttlMinutes={RESET_TTL_MINUTES}
        />
      </AuthLayout>
    );
  }

  const copy = {
    expired: {
      title: "Reset link expired",
      text: "This password reset link has expired. Request a new one to continue.",
    },
    inactive: {
      title: "Account deactivated",
      text: "This account has been deactivated. Please contact your admin.",
    },
    invalid: {
      title: "Reset link invalid",
      text: "This password reset link is invalid or has already been used. Request a new one to continue.",
    },
  }[state.status];

  return (
    <AuthLayout title={copy.title} subtitle={copy.text} footer={footer}>
      <Link href="/forgot-password" className={`${primaryButtonClass} mt-6`}>
        Request a new link
      </Link>
    </AuthLayout>
  );
}
