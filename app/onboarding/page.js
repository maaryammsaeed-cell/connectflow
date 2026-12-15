import { redirect } from "next/navigation";
import { getSession } from "@/app/lib/auth";
import { connectDB } from "@/app/lib/db";
import User from "@/app/models/User";
import OnboardingForm from "./OnboardingForm";

export const metadata = {
  title: "Business Setup — ConnectFlow",
};

export default async function OnboardingPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login?next=/onboarding");
  }

  await connectDB();
  const user = await User.findById(session.id).lean();
  if (!user) {
    redirect("/login");
  }

  if (user.onboardingComplete) {
    redirect("/dashboard");
  }

  const defaults = {
    name: user.business?.name || "",
    category: user.business?.category || "",
    email: user.business?.email || user.email,
    phone: user.business?.phone || "",
    website: user.business?.website || "",
    address: user.business?.address || "",
    city: user.business?.city || "",
    country: user.business?.country || "Pakistan",
    timezone: user.business?.timezone || "Asia/Karachi",
    businessType: user.business?.businessType || "",
    employees: user.business?.employees || "",
    branches: user.business?.branches || "",
    yearEstablished: user.business?.yearEstablished || "",
    currency: user.business?.currency || "PKR - Pakistani Rupee",
    services: user.business?.services || [],
    otherServices: user.business?.otherServices || [],
    workingDays: user.business?.workingDays?.length
      ? user.business.workingDays
      : ["Mon", "Tue", "Wed", "Thu", "Fri"],
    openTime: user.business?.openTime || "09:00",
    closeTime: user.business?.closeTime || "18:00",
    description: user.business?.description || "",
    whatsappNumber: user.business?.whatsappNumber || "",
  };

  return <OnboardingForm defaults={defaults} />;
}