import Link from "next/link";
import { redirect } from "next/navigation";
import AuthLayout from "@/app/components/AuthLayout";
import VerifyForm from "./VerifyForm";
import { isValidEmail, normalizeEmail } from "@/app/lib/validate";
import { safeNextPath } from "@/app/lib/nav";

export const metadata = {
  title: "Verify your email — ConnectFlow",
  description: "Enter the 6-digit code we emailed you to finish logging in.",
};

export default async function VerifyPage({ searchParams }) {
  const params = await searchParams;
  const email = normalizeEmail(params?.email);
  const nextPath = safeNextPath(
    typeof params?.next === "string" ? params.next : "",
    "/dashboard"
  );

  if (!isValidEmail(email)) {
    redirect("/login");
  }

  return (
    <AuthLayout
      title="Check your email"
      subtitle={
        <span>
          We sent a 6-digit code to{" "}
          <span className="font-semibold text-slate-900">{email}</span>. Enter
          it below to continue.
        </span>
      }
      footer={
        <span>
          Wrong account?{" "}
          <Link
            href="/login"
            className="font-semibold text-emerald-600 hover:text-emerald-700"
          >
            Use a different email
          </Link>
        </span>
      }
    >
      <VerifyForm email={email} nextPath={nextPath} />
    </AuthLayout>
  );
}
