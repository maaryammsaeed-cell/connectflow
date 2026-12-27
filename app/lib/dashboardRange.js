// Shared date-range helpers for the admin dashboard.
// No mongoose/DB imports here so client components can reuse labels too.

export const RANGE_PRESETS = [
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "90d", label: "Last 90 days" },
  { key: "month", label: "This month" },
  { key: "today", label: "Today" },
];

export const DEFAULT_RANGE_KEY = "7d";
export const MAX_CUSTOM_RANGE_DAYS = 366;
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

function pad(value) {
  return String(value).padStart(2, "0");
}

export function isValidTimeZone(value) {
  if (!value || typeof value !== "string") return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function getZonedParts(date, timeZone) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const map = {};
  for (const part of formatter.formatToParts(date)) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour: Number(map.hour),
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

export function dateKeyInTimeZone(date, timeZone) {
  const parts = getZonedParts(date, timeZone);
  return `${parts.year}-${pad(parts.month)}-${pad(parts.day)}`;
}

export function parseDateKey(value) {
  if (typeof value !== "string" || !DATE_KEY_RE.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return { year, month, day };
}

export function addDaysToKey(key, days) {
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(
    date.getUTCDate()
  )}`;
}

export function daysBetweenKeys(fromKey, toKey) {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  if (!a || !b) return 0;
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) -
      Date.UTC(a.year, a.month - 1, a.day)) /
      DAY_MS
  );
}

// Converts a wall-clock midnight in the business timezone to a UTC Date.
export function zonedMidnightToUtc(key, timeZone) {
  const parsed = parseDateKey(key);
  if (!parsed) return new Date(NaN);
  const utcGuess = Date.UTC(parsed.year, parsed.month - 1, parsed.day);
  let guess = utcGuess;

  // Two passes handle offset changes (DST) around the target instant.
  for (let index = 0; index < 2; index += 1) {
    const parts = getZonedParts(new Date(guess), timeZone);
    const asUtc = Date.UTC(
      parts.year,
      parts.month - 1,
      parts.day,
      parts.hour,
      parts.minute,
      parts.second
    );
    guess = utcGuess - (asUtc - guess);
  }

  return new Date(guess);
}

export function getDayBounds(key, timeZone) {
  return {
    start: zonedMidnightToUtc(key, timeZone),
    end: zonedMidnightToUtc(addDaysToKey(key, 1), timeZone),
  };
}

const dateLabelFormatterCache = new Map();

function dateLabelFormatter(options) {
  const cacheKey = JSON.stringify(options);
  if (!dateLabelFormatterCache.has(cacheKey)) {
    dateLabelFormatterCache.set(
      cacheKey,
      new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" })
    );
  }
  return dateLabelFormatterCache.get(cacheKey);
}

function noonUtc(key) {
  return new Date(`${key}T12:00:00.000Z`);
}

export function shortDateLabel(key) {
  return dateLabelFormatter({ day: "numeric", month: "short" }).format(
    noonUtc(key)
  );
}

export function weekdayLabel(key) {
  return dateLabelFormatter({ weekday: "short" }).format(noonUtc(key));
}

export function fullDayLabel(key) {
  return dateLabelFormatter({
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(noonUtc(key));
}

function customRangeLabel(fromKey, toKey) {
  const from = parseDateKey(fromKey);
  const to = parseDateKey(toKey);
  if (!from || !to) return "Custom range";

  if (fromKey === toKey) {
    return dateLabelFormatter({
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(noonUtc(fromKey));
  }

  if (from.year === to.year) {
    if (from.month === to.month) {
      return `${from.day}–${dateLabelFormatter({
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(noonUtc(toKey))}`;
    }
    return `${shortDateLabel(fromKey)} – ${dateLabelFormatter({
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(noonUtc(toKey))}`;
  }

  return `${dateLabelFormatter({
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(noonUtc(fromKey))} – ${dateLabelFormatter({
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(noonUtc(toKey))}`;
}

function timeLabel(date, timeZone) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour: "numeric",
    hour12: true,
  }).format(date);
}

function buildBuckets({ key, fromKey, toKey, days, start, end, timeZone }) {
  if (key === "today") {
    const hourBounds = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [9, 10, 11],
      [12, 13, 14],
      [15, 16, 17],
      [18, 19, 20],
      [21, 22, 23],
    ];
    return {
      bucketUnit: "hour3",
      buckets: hourBounds.map((hours, index) => {
        const bucketStart = new Date(start.getTime() + index * 3 * 60 * 60 * 1000);
        const bucketEnd = new Date(
          Math.min(bucketStart.getTime() + 3 * 60 * 60 * 1000, end.getTime())
        );
        const label = timeLabel(bucketStart, timeZone);
        return {
          start: bucketStart.toISOString(),
          end: bucketEnd.toISOString(),
          label,
          fullLabel: `${label} – ${timeLabel(bucketEnd, timeZone)}`,
          keys: hours,
        };
      }),
    };
  }

  const bucketDays = days <= 31 ? 1 : days <= 120 ? 7 : Math.ceil(days / 12);
  const buckets = [];
  let cursor = fromKey;

  while (cursor <= toKey) {
    const bucketEndKey =
      addDaysToKey(cursor, bucketDays - 1) < toKey
        ? addDaysToKey(cursor, bucketDays - 1)
        : toKey;
    const bounds = getDayBounds(cursor, timeZone);
    const endBounds = getDayBounds(bucketEndKey, timeZone);
    const keys = [];
    let dayCursor = cursor;

    while (dayCursor <= bucketEndKey) {
      keys.push(dayCursor);
      dayCursor = addDaysToKey(dayCursor, 1);
    }

    let label;
    if (days === 7 && cursor === bucketEndKey) {
      label = weekdayLabel(cursor);
    } else if (cursor === bucketEndKey) {
      label = shortDateLabel(cursor);
    } else if (days <= 14) {
      label = weekdayLabel(cursor);
    } else {
      label = shortDateLabel(cursor);
    }

    const fullLabel =
      cursor === bucketEndKey
        ? fullDayLabel(cursor)
        : `${shortDateLabel(cursor)} – ${shortDateLabel(bucketEndKey)}`;

    buckets.push({
      start: bounds.start.toISOString(),
      end: endBounds.end.toISOString(),
      label,
      fullLabel,
      keys,
    });

    cursor = addDaysToKey(bucketEndKey, 1);
  }

  return { bucketUnit: "day", buckets };
}

function readParam(searchParams, name) {
  const value = searchParams?.[name];
  if (Array.isArray(value)) return value[0] ?? "";
  return typeof value === "string" ? value : "";
}

function comparisonLabelFor(key) {
  if (key === "7d") return "vs previous 7 days";
  if (key === "30d") return "vs previous 30 days";
  if (key === "90d") return "vs previous 90 days";
  if (key === "today") return "vs yesterday";
  return "vs previous period";
}

export function resolveDashboardRange(searchParams, timeZoneInput, now = new Date()) {
  const timeZone = isValidTimeZone(timeZoneInput) ? timeZoneInput : "Asia/Karachi";
  const todayKey = dateKeyInTimeZone(now, timeZone);
  const requested = readParam(searchParams, "range");
  const allowedPresetKeys = new Set(RANGE_PRESETS.map((item) => item.key));

  let key = allowedPresetKeys.has(requested)
    ? requested
    : requested === "custom"
      ? "custom"
      : DEFAULT_RANGE_KEY;
  let fromKey = todayKey;
  let toKey = todayKey;

  if (key === "7d") {
    fromKey = addDaysToKey(todayKey, -6);
  } else if (key === "30d") {
    fromKey = addDaysToKey(todayKey, -29);
  } else if (key === "90d") {
    fromKey = addDaysToKey(todayKey, -89);
  } else if (key === "month") {
    fromKey = `${todayKey.slice(0, 7)}-01`;
  } else if (key === "custom") {
    const rawFrom = readParam(searchParams, "from");
    const rawTo = readParam(searchParams, "to");
    const from = parseDateKey(rawFrom);
    const to = parseDateKey(rawTo);
    const span = from && to ? daysBetweenKeys(rawFrom, rawTo) + 1 : 0;

    if (from && to && span >= 1 && span <= MAX_CUSTOM_RANGE_DAYS) {
      fromKey = rawFrom;
      toKey = rawTo;
    } else {
      key = DEFAULT_RANGE_KEY;
      fromKey = addDaysToKey(todayKey, -6);
    }
  }

  if (daysBetweenKeys(fromKey, toKey) < 0) {
    key = DEFAULT_RANGE_KEY;
    fromKey = addDaysToKey(todayKey, -6);
    toKey = todayKey;
  }

  const days = daysBetweenKeys(fromKey, toKey) + 1;
  const start = getDayBounds(fromKey, timeZone).start;
  const end = getDayBounds(toKey, timeZone).end;
  const durationMs = end.getTime() - start.getTime();
  const prevEnd = start;
  const prevStart = new Date(start.getTime() - durationMs);

  const presetLabel = RANGE_PRESETS.find((item) => item.key === key)?.label;
  const label =
    key === "custom" ? customRangeLabel(fromKey, toKey) : presetLabel || "Last 7 days";

  const { bucketUnit, buckets } = buildBuckets({
    key,
    fromKey,
    toKey,
    days,
    start,
    end,
    timeZone,
  });

  return {
    key,
    label,
    fromKey,
    toKey,
    start: start.toISOString(),
    end: end.toISOString(),
    prevStart: prevStart.toISOString(),
    prevEnd: prevEnd.toISOString(),
    days,
    comparisonLabel: comparisonLabelFor(key),
    timeZone,
    todayKey,
    bucketUnit,
    buckets,
  };
}

export function formatClockInTimeZone(value, timeZone) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: isValidTimeZone(timeZone) ? timeZone : "Asia/Karachi",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  }
}
