"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/app/components/icons";

const CHART_HEIGHT = 252;
const PADDING = { top: 16, right: 18, bottom: 30, left: 40 };

function useElementWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;

    const update = () => {
      const next = Math.round(element.getBoundingClientRect().width);
      setWidth((current) => (current === next ? current : next));
    };

    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }

    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}

function niceScale(maxValue) {
  const safe = Math.max(4, Number(maxValue) || 0);
  const roughStep = safe / 4;
  const power = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const fraction = roughStep / power;
  const niceFraction =
    fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  const step = niceFraction * power;
  const max = Math.ceil(safe / step) * step;
  const ticks = [];
  for (let value = 0; value <= max + step / 2; value += step) {
    ticks.push(Math.round(value * 100) / 100);
  }
  return { max, ticks };
}

function smoothPath(points, minY, maxY) {
  if (!points.length) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  const clampY = (value) => Math.min(maxY, Math.max(minY, value));
  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] || points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] || p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clampY(p1.y + (p2.y - p0.y) / 6);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clampY(p2.y - (p3.y - p1.y) / 6);

    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  return path;
}

function LegendItem({ color, label, total }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-600">
      <span
        className="h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: color }}
        aria-hidden="true"
      />
      {label}
      <span className="font-normal text-slate-400">({total.toLocaleString("en-US")})</span>
    </span>
  );
}

export default function MessagesVolumeChart({ data }) {
  const [chartRef, width] = useElementWidth();
  const [activeIndex, setActiveIndex] = useState(null);
  const rawSeries = data?.series;
  const series = useMemo(
    () => (Array.isArray(rawSeries) ? rawSeries : []),
    [rawSeries]
  );
  const totals = data?.totals || { received: 0, sent: 0 };
  const totalMessages = (totals.received || 0) + (totals.sent || 0);
  const svgWidth = width || 640;

  const scale = useMemo(() => {
    const maxValue = series.reduce(
      (highest, point) => Math.max(highest, point.received, point.sent),
      0
    );
    return niceScale(maxValue);
  }, [series]);

  const geometry = useMemo(() => {
    const innerWidth = Math.max(svgWidth - PADDING.left - PADDING.right, 10);
    const innerHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom;
    const baseline = PADDING.top + innerHeight;

    const xFor = (index) =>
      series.length <= 1
        ? PADDING.left + innerWidth / 2
        : PADDING.left + (index / (series.length - 1)) * innerWidth;
    const yFor = (value) =>
      PADDING.top + innerHeight - (Math.max(0, value) / scale.max) * innerHeight;

    const receivedPoints = series.map((point, index) => ({
      x: xFor(index),
      y: yFor(point.received),
      value: point.received,
    }));
    const sentPoints = series.map((point, index) => ({
      x: xFor(index),
      y: yFor(point.sent),
      value: point.sent,
    }));

    const receivedLine = smoothPath(receivedPoints, PADDING.top, baseline);
    const sentLine = smoothPath(sentPoints, PADDING.top, baseline);
    const receivedArea =
      receivedPoints.length > 0
        ? `${receivedLine} L ${receivedPoints[receivedPoints.length - 1].x} ${baseline} L ${receivedPoints[0].x} ${baseline} Z`
        : "";
    const sentArea =
      sentPoints.length > 0
        ? `${sentLine} L ${sentPoints[sentPoints.length - 1].x} ${baseline} L ${sentPoints[0].x} ${baseline} Z`
        : "";

    return {
      innerWidth,
      innerHeight,
      baseline,
      receivedPoints,
      sentPoints,
      receivedLine,
      sentLine,
      receivedArea,
      sentArea,
    };
  }, [scale.max, series, svgWidth]);

  const labelStep = Math.max(
    1,
    Math.ceil(series.length / Math.max(2, Math.floor(geometry.innerWidth / 52)))
  );

  function handlePointerMove(event) {
    if (!chartRef.current || series.length === 0) return;
    const rect = chartRef.current.getBoundingClientRect();
    if (!rect.width) return;
    const scaleFactor = svgWidth / rect.width;
    const chartX = (event.clientX - rect.left) * scaleFactor;
    const innerWidth = Math.max(svgWidth - PADDING.left - PADDING.right, 10);
    const ratio = Math.min(1, Math.max(0, (chartX - PADDING.left) / innerWidth));
    const index = Math.round(ratio * Math.max(0, series.length - 1));
    setActiveIndex(index);
  }

  const activePoint =
    activeIndex !== null && series[activeIndex]
      ? {
          ...series[activeIndex],
          x: geometry.receivedPoints[activeIndex]?.x ?? PADDING.left,
          y: Math.min(
            geometry.receivedPoints[activeIndex]?.y ?? 0,
            geometry.sentPoints[activeIndex]?.y ?? 0
          ),
        }
      : null;

  return (
    <section className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <h2 className="text-[15px] font-semibold tracking-tight text-slate-900">
            Messages Volume
          </h2>
          <span
            title="Messages sent and received in the selected date range."
            className="text-slate-400"
          >
            <Icon name="info" className="h-4 w-4" />
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5">
        <LegendItem color="#22c55e" label="Received" total={totals.received || 0} />
        <LegendItem color="#3b82f6" label="Sent" total={totals.sent || 0} />
      </div>

      {totalMessages === 0 ? (
        <div className="flex min-h-[252px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/40 px-4 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-sm">
            <Icon name="message" className="h-5 w-5" />
          </span>
          <p className="mt-3 text-[13px] font-semibold text-slate-700">
            No messages in this period
          </p>
          <p className="mt-1 max-w-xs text-[12px] leading-relaxed text-slate-500">
            Sent and received WhatsApp messages will appear here once activity
            starts.
          </p>
        </div>
      ) : (
        <div
          ref={chartRef}
          className="relative mt-1 min-h-[252px] w-full flex-1"
          onPointerMove={handlePointerMove}
          onPointerLeave={() => setActiveIndex(null)}
          onPointerCancel={() => setActiveIndex(null)}
        >
          {activePoint ? (
            <div
              className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg bg-slate-900 px-3 py-2 text-[11px] text-white shadow-lg"
              style={{
                left: `${Math.min(
                  82,
                  Math.max(18, (activePoint.x / svgWidth) * 100)
                )}%`,
              }}
              role="status"
            >
              <p className="whitespace-nowrap font-semibold">{activePoint.fullLabel}</p>
              <p className="mt-1 flex items-center gap-2 whitespace-nowrap text-slate-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                Received: <span className="font-semibold text-white">{activePoint.received}</span>
              </p>
              <p className="mt-0.5 flex items-center gap-2 whitespace-nowrap text-slate-200">
                <span className="h-2 w-2 rounded-full bg-blue-400" />
                Sent: <span className="font-semibold text-white">{activePoint.sent}</span>
              </p>
            </div>
          ) : null}

          <svg
            viewBox={`0 0 ${svgWidth} ${CHART_HEIGHT}`}
            width="100%"
            height={CHART_HEIGHT}
            role="img"
            aria-label={`Messages volume chart. Received ${totals.received || 0}, sent ${totals.sent || 0}.`}
            className="block select-none touch-pan-y"
          >
            <defs>
              <linearGradient id="messages-received-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22c55e" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#22c55e" stopOpacity="0.01" />
              </linearGradient>
              <linearGradient id="messages-sent-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {scale.ticks.map((tick) => {
              const y =
                PADDING.top +
                geometry.innerHeight -
                (tick / scale.max) * geometry.innerHeight;
              return (
                <g key={tick}>
                  <line
                    x1={PADDING.left}
                    x2={svgWidth - PADDING.right}
                    y1={y}
                    y2={y}
                    stroke="#eef2f6"
                    strokeWidth="1"
                  />
                  <text
                    x={PADDING.left - 9}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#94a3b8"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {series.map((point, index) => {
              if (index !== 0 && index !== series.length - 1 && index % labelStep !== 0) {
                return null;
              }
              const x = geometry.receivedPoints[index]?.x ?? PADDING.left;
              const anchor =
                series.length === 1
                  ? "middle"
                  : index === 0
                    ? "start"
                    : index === series.length - 1
                      ? "end"
                      : "middle";
              return (
                <text
                  key={`${point.label}-${index}`}
                  x={x}
                  y={CHART_HEIGHT - 8}
                  textAnchor={anchor}
                  fontSize="11"
                  fill="#94a3b8"
                >
                  {point.label}
                </text>
              );
            })}

            <path d={geometry.receivedArea} fill="url(#messages-received-fill)" />
            <path d={geometry.sentArea} fill="url(#messages-sent-fill)" />
            <path
              d={geometry.receivedLine}
              fill="none"
              stroke="#22c55e"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={geometry.sentLine}
              fill="none"
              stroke="#3b82f6"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {geometry.receivedPoints.map((point, index) => (
              <circle
                key={`received-${index}`}
                cx={point.x}
                cy={point.y}
                r={activeIndex === index ? 4.6 : 3.2}
                fill="#ffffff"
                stroke="#22c55e"
                strokeWidth="2.2"
              />
            ))}
            {geometry.sentPoints.map((point, index) => (
              <circle
                key={`sent-${index}`}
                cx={point.x}
                cy={point.y}
                r={activeIndex === index ? 4.6 : 3.2}
                fill="#ffffff"
                stroke="#3b82f6"
                strokeWidth="2.2"
              />
            ))}

            {activeIndex !== null && geometry.receivedPoints[activeIndex] ? (
              <line
                x1={geometry.receivedPoints[activeIndex].x}
                x2={geometry.receivedPoints[activeIndex].x}
                y1={PADDING.top}
                y2={geometry.baseline}
                stroke="#cbd5e1"
                strokeWidth="1"
                strokeDasharray="4 4"
              />
            ) : null}
          </svg>

          <ul className="sr-only">
            {series.map((point, index) => (
              <li key={`${point.fullLabel}-${index}`}>
                {point.fullLabel}: received {point.received}, sent {point.sent}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
