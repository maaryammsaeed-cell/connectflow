import AuthLayout from "@/app/components/AuthLayout";
import LoginForm from "./LoginForm";
import { safeNextPath } from "@/app/lib/nav";

export const metadata = {
  title: "Log in — ConnectFlow",
  description: "Log in to your ConnectFlow dashboard.",
};

export default async function LoginPage({ searchParams }) {
  const params = await searchParams;
  const nextPath = safeNextPath(
    typeof params?.next === "string" ? params.next : "",
    "/dashboard"
  );

  const notice =
    params?.reset === "1"
      ? "Your password has been updated. Please log in with your new password."
      : "";

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to your dashboard with your email and password."
    >
      <LoginForm nextPath={nextPath} notice={notice} />
    </AuthLayout>
  );
}
