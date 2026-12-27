import Link from "next/link";
import AuthLayout from "@/app/components/AuthLayout";
import { RESET_TTL_MINUTES } from "@/app/lib/passwordReset";
import ForgotPasswordForm from "./ForgotPasswordForm";

export const metadata = {
  title: "Forgot password — ConnectFlow",
  description: "Request a password reset link for your ConnectFlow account.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter the email address linked to your account and we'll send you a link to reset your password."
      footer={
        <span>
          Remembered your password?{" "}
          <Link
            href="/login"
            className="font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Back to log in
          </Link>
        </span>
      }
    >
      <ForgotPasswordForm ttlMinutes={RESET_TTL_MINUTES} />
    </AuthLayout>
  );
}
