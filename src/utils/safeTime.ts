// src/utils/safeTime.ts
import { parseISO, isValid, formatDistanceToNow } from "date-fns";

function asNumberOrNull(s: string) {
  return /^\d+$/.test(s) ? Number(s) : null;
}

export function toValidDate(input: unknown): Date | null {
  if (input == null) return null;
  if (input instanceof Date) return isValid(input) ? input : null;

  if (typeof input === "number") {
    // epoch seconds → ms
    const ms = input < 2_000_000_000 ? input * 1000 : input;
    const d = new Date(ms);
    return isValid(d) ? d : null;
  }

  if (typeof input === "string") {
    const raw = input.trim();
    if (!raw || raw === "null" || raw === "undefined") return null;

    // numeric string? (epoch seconds/ms)
    const n = asNumberOrNull(raw);
    if (n !== null) {
      const ms = raw.length <= 10 ? n * 1000 : n; // 10=secs, 13=ms
      const d = new Date(ms);
      return isValid(d) ? d : null;
    }

    // ignore placeholder minimums
    if (raw.startsWith("0001-01-01") || raw.startsWith("1970-01-01")) return null;

    // normalize PG style "YYYY-MM-DD HH:mm:ss+00" → ISO
    let s = raw.includes("T") ? raw : raw.replace(" ", "T");
    if (!/[zZ]|[+\-]\d{2}:?\d{2}$/.test(s)) s += "Z"; // assume UTC if tz missing

    const d = parseISO(s);
    return isValid(d) ? d : null;
  }

  return null;
}

/** Safe humanized distance; returns "—" instead of throwing */
export function safeDistanceToNow(value: unknown): string {
  const d = toValidDate(value);
  if (!d) return "—";
  try {
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return "—";
  }
}

// universal time cell helper function
export const getTimeCellValue = (key: "next_run_at"|"last_run_at"|"started_at"|"finished_at", row: any): string => {
  return safeDistanceToNow(row?.original?.[key]);
};
