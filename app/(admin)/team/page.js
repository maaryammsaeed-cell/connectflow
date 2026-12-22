import { redirect } from "next/navigation";
import { getActor } from "@/app/lib/access";
import User from "@/app/models/User";
import TeamView from "./TeamView";

export const metadata = {
  title: "Team — ConnectFlow",
};

function dateLabel(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default async function TeamPage() {
  const actor = await getActor();
  if (!actor) {
    redirect("/login?next=/team");
  }
  if (!actor.isAdmin) {
    redirect("/inbox");
  }
  if (!actor.user.onboardingComplete) {
    redirect("/onboarding");
  }

  const admin = actor.user;

  const employees = await User.find({
    ownerId: admin._id,
    role: "employee",
  })
    .sort({ createdAt: 1 })
    .lean();

  const now = Date.now();

  const members = [
    {
      id: String(admin._id),
      name: admin.name,
      email: admin.email,
      isOwner: true,
      status: "Active",
      dateLabel: dateLabel(
        admin.onboardingCompletedAt || admin.createdAt
      ),
      datePrefix: "Owner since",
      inviteExpired: false,
    },
    ...employees.map((doc) => {
      const invited = Boolean(doc.inviteTokenHash);
      let status = "Active";
      if (invited) status = "Invited";
      else if (doc.active === false) status = "Deactivated";

      const inviteExpired =
        invited &&
        (!doc.inviteExpiresAt ||
          new Date(doc.inviteExpiresAt).getTime() < now);

      return {
        id: String(doc._id),
        name: doc.name,
        email: doc.email,
        isOwner: false,
        status,
        inviteExpired,
        dateLabel: invited
          ? dateLabel(doc.invitedAt || doc.createdAt)
          : dateLabel(doc.onboardingCompletedAt || doc.createdAt),
        datePrefix: invited ? "Invited" : "Joined",
      };
    }),
  ];

  return (
    <TeamView
      members={members}
      businessName={admin.business?.name || "Your business"}
    />
  );
}
