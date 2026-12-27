import { Icon } from "@/app/components/icons";

const SLICE_COLORS = ["#b9dcfb", "#b7e4c7", "#f9dfa0", "#f4b4b8"];
const TOP_WIDTHS = [208, 156, 112, 72];
const BOTTOM_WIDTHS = [156, 112, 72, 42];

function funnelPath(index) {
  const center = 110;
  const y = 4 + index * 58;
  const height = 56;
  const topWidth = TOP_WIDTHS[index];
  const bottomWidth = BOTTOM_WIDTHS[index];
  const topLeft = center - topWidth / 2;
  const topRight = center + topWidth / 2;
  const bottomLeft = center - bottomWidth / 2;
  const bottomRight = center + bottomWidth / 2;

  return `M ${topLeft} ${y} L ${topRight} ${y} L ${bottomRight} ${
    y + height
  } L ${bottomLeft} ${y + height} Z`;
}

export default function ConversionFunnel({ data = [] }) {
  const stages = Array.isArray(data) ? data : [];
  const topCount = stages[0]?.count || 0;

  return (
    <section className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
          Conversion Funnel
        </h2>
      </div>

      {topCount === 0 ? (
        <div className="mt-4 flex min-h-[252px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
            <Icon name="target" className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] font-semibold text-slate-700">
            No leads in this period
          </p>
          <p className="mt-1 max-w-[230px] text-[12px] leading-relaxed text-slate-500">
            New leads and their journey through the pipeline will appear here.
          </p>
        </div>
      ) : (
        <div className="mt-5 flex flex-1 items-center gap-2">
          <div className="w-[40%] max-w-[190px] shrink-0">
            <svg
              viewBox="0 0 220 236"
              className="h-auto w-full"
              role="img"
              aria-label={`Conversion funnel: ${stages
                .map((stage) => `${stage.label} ${stage.count}`)
                .join(", ")}.`}
            >
              {stages.map((stage, index) => (
                <path
                  key={stage.key}
                  d={funnelPath(index)}
                  fill={SLICE_COLORS[index % SLICE_COLORS.length]}
                  stroke={SLICE_COLORS[index % SLICE_COLORS.length]}
                  strokeWidth="5"
                  strokeLinejoin="round"
                  opacity={stage.count > 0 ? 1 : 0.45}
                />
              ))}
            </svg>
          </div>

          <div className="min-w-0 flex-1">
            {stages.map((stage) => (
              <div
                key={stage.key}
                className="flex h-[54px] items-center justify-between gap-1.5"
              >
                <span className="min-w-0 truncate text-[12px] font-medium leading-tight text-slate-700">
                  {stage.label}
                </span>
                <span className="flex shrink-0 items-baseline gap-2 tabular-nums">
                  <span className="text-[12.5px] font-bold leading-none text-slate-900">
                    {stage.displayCount}
                  </span>
                  <span className="w-8 text-right text-[11px] font-medium leading-none text-slate-500">
                    {stage.percent}%
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
