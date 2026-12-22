import { getActor, conversationScope } from "@/app/lib/access";
import Conversation from "@/app/models/Conversation";
import AdminSidebar from "@/app/components/AdminSidebar";
import EmployeeHeaderControls from "@/app/components/EmployeeHeaderControls";

export default async function AdminLayout({ children }) {
  const actor = await getActor();
  let user = null;
  let counts = {};

  if (actor) {
    const admin = actor.admin;
    user = {
      name: actor.user.name,
      email: actor.user.email,
      businessName: admin?.business?.name || "",
      role: actor.isAdmin ? "admin" : "employee",
      availability: actor.user.availability || "Available",
    };
    counts = {
      inbox: await Conversation.countDocuments({
        ...conversationScope(actor),
        unreadCount: { $gt: 0 },
      }),
    };
  }

  const isEmployee = user?.role === "employee";

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminSidebar user={user} counts={counts} />
      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-14 items-center bg-emerald-700 px-4">
          {isEmployee ? (
            <div className="flex w-full items-center justify-between gap-3">
              <p className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-white/90">
                Employee Panel (Staff View)
              </p>
              <EmployeeHeaderControls
                availability={user.availability}
                unreadCount={counts.inbox || 0}
                userName={user.name}
              />
            </div>
          ) : (
            <p className="mx-auto text-[11px] font-semibold uppercase tracking-[0.18em] text-white/90">
              Business Admin Panel (Admin View)
            </p>
          )}
        </header>
        <main>{children}</main>
      </div>
    </div>
  );
}
