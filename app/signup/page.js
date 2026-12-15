import AuthLayout from "@/app/components/AuthLayout";
import SignupForm from "./SignupForm";

export const metadata = {
  title: "Create your account — ConnectFlow",
  description: "Create your free ConnectFlow account in 2 minutes.",
};

export default function SignupPage() {
  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start managing your WhatsApp customers, leads and follow-ups in one place."
    >
      <SignupForm />
    </AuthLayout>
  );
}
