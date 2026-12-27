import { Icon } from "@/app/components/icons";

const CARD_META = {
  conversations: {
    icon: "message",
    iconWrap: "bg-emerald-50 text-emerald-600",
  },
  leads: {
    icon: "userPlus",
    iconWrap: "bg-sky-50 text-sky-600",
  },
  appointments: {
    icon: "calendarCheck",
    iconWrap: "bg-violet-50 text-violet-600",
  },
  customers: {
    icon: "users",
    iconWrap: "bg-amber-50 text-amber-600",
  },
  conversion: {
    icon: "target",
    iconWrap: "bg-rose-50 text-rose-500",
  },
};

function Delta({ delta }) {
  const direction = delta?.direction || "flat";
  const color =
    direction === "up"
      ? "text-emerald-600"
      : direction === "down"
        ? "text-rose-600"
        : "text-slate-400";

  return (
    <p className={`mt-3 flex items-start gap-1.5 text-[11.5px] leading-snug ${color}`}>
      {direction === "up" ? (
        <Icon name="arrowUp" className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
      ) : direction === "down" ? (
        <Icon name="arrowDown" className="mt-px h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
      ) : null}
      <span className="font-semibold">{delta?.text || ""}</span>
    </p>
  );
}

export default function StatCards({ stats = [] }) {
  return (
    <section
      aria-label="Key statistics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
    >
      {stats.map((stat) => {
        const meta = CARD_META[stat.key] || CARD_META.conversations;
        return (
          <article
            key={stat.key}
            className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)]"
          >
            <div className="flex items-center gap-3">
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${meta.iconWrap}`}
              >
                <Icon name={meta.icon} className="h-5 w-5" />
              </span>
              <h2 className="text-[13px] font-medium leading-snug text-slate-600">
                {stat.label}
              </h2>
            </div>

            <p className="mt-4 text-[28px] font-bold leading-none tracking-tight text-slate-900">
              {stat.displayValue}
            </p>

            <Delta delta={stat.delta} />
          </article>
        );
      })}
    </section>
  );
}
