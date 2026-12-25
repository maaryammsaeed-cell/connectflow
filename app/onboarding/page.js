import { redirect } from "next/navigation";
import { getSession } from "@/app/lib/auth";
import { connectDB } from "@/app/lib/db";
import { ensureBusinessForAdmin } from "@/app/lib/business";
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

// Admin ka business record (tenant) — purana embedded data bhi migrate ho jata hai
  const business = await ensureBusinessForAdmin(user);

  const defaults = {
    name: business?.name || "",
    category: business?.category || "",
    email: business?.email || user.email,
    phone: business?.phone || "",
    website: business?.website || "",
    address: business?.address || "",
    city: business?.city || "",
    country: business?.country || "Pakistan",
    timezone: business?.timezone || "Asia/Karachi",
    businessType: business?.businessType || "",
    employees: business?.employees || "",
    branches: business?.branches || "",
    yearEstablished: business?.yearEstablished || "",
    currency: business?.currency || "PKR - Pakistani Rupee",
    services: business?.services || [],
    otherServices: business?.otherServices || [],
    workingDays: business?.workingDays?.length
      ? business.workingDays
      : ["Mon", "Tue", "Wed", "Thu", "Fri"],
    openTime: business?.openTime || "09:00",
    closeTime: business?.closeTime || "18:00",
    description: business?.description || "",
    whatsappNumber: business?.whatsappNumber || "",
  };

  return <OnboardingForm defaults={defaults} />;
}