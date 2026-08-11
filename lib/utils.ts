import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import {Change, InventoryStatus, Polarity, Staff} from "@/types/utils";
import {AttributeDef} from "@/drizzle/schema/product-type-schema";
import {Ban, Clock, UserCheck, X} from "lucide-react";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
export const getPasswordStrength = (password: string = "") => {
  return {
    length: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasSpecial:/[^A-Za-z0-9]/.test(password),
    hasNumber: /[0-9]/.test(password),
  }
}

export const normalizePhoneNumber = (phoneNumber: string) => {
  if (!phoneNumber) return null

  // Strip spaces, hyphens, parentheses and a leading "+"
  const digits = phoneNumber.replace(/[\s\-()]/g, "").replace(/^\+/, "")

  // Already in international format: 255 followed by 9 digits
  if (/^255\d{9}$/.test(digits)) return digits

  // Local format: leading 0 followed by 9 digits -> replace 0 with 255
  if (/^0\d{9}$/.test(digits)) return "255" + digits.slice(1)

  // Bare 9-digit subscriber number (no leading 0 or country code)
  if (/^\d{9}$/.test(digits)) return "255" + digits

  return null
}

/**
 * Validates a phone number and returns it in the local 0XXXXXXXXX format the
 * forms use, or null if it is not a valid Tanzanian number. Because it leans on
 * normalizePhoneNumber, a bare 9-digit number recovers cleanly — which is how a
 * spreadsheet that dropped the leading zero from 0745... still resolves.
 */
export const toLocalPhone = (phoneNumber: string): string | null => {
  const normalized = normalizePhoneNumber(phoneNumber)
  if (!normalized) return null
  // 255712345678 -> 0712345678
  return "0" + normalized.slice(3)
}

/** Whole nights between two dates, floored at zero. */
export const nightsBetween = (checkIn: Date | string, checkOut: Date | string): number => {
  const start = new Date(checkIn).getTime()
  const end = new Date(checkOut).getTime()
  if (Number.isNaN(start) || Number.isNaN(end)) return 0
  return Math.max(0, Math.round((end - start) / (1000 * 60 * 60 * 24)))
}

/**
 * A booking's status derived from where "now" falls relative to its stay window,
 * used by the import so the sheet never carries a Status column. checkOut is
 * assumed to be after checkIn (validated upstream). Boundaries: on the check-in
 * instant the guest is in; on the check-out instant they have left.
 */
export const deriveBookingStatus = (
    checkIn: Date | string,
    checkOut: Date | string,
    now: Date = new Date(),
): "reserved" | "checked-in" | "checked-out" => {
  const start = new Date(checkIn)
  const end = new Date(checkOut)
  if (now < start) return "reserved"
  if (now >= end) return "checked-out"
  return "checked-in"
}

/**
 * The anchor date a lodge item's replacement cycle counts from. Rotation is on
 * exactly when replaceEveryDays is set; a blank lastReplacedAt then starts the
 * cycle today (matching the form's "leave blank to start the cycle today" hint).
 * The reminder query requires this to be non-null, so without the fallback a
 * rotation set up with no date silently never reminds. Rotation off clears it.
 */
export const resolveLastReplaced = (
    replaceEveryDays: number | null | undefined,
    lastReplacedAt: string | Date | null | undefined,
): Date | null => {
  if (replaceEveryDays == null) return null
  return lastReplacedAt ? new Date(lastReplacedAt) : new Date()
}

// A Tanzanian TIN is 9 digits, shown as XXX-XXX-XXX but stored raw (digits only)
// so the hyphens live only in the presentation layer.
export const rawTin = (v: string | null | undefined) => (v ?? "").replace(/\D/g, "").slice(0, 9)

export const formatTin = (v: string | null | undefined) => {
    const d = rawTin(v)
    return [d.slice(0, 3), d.slice(3, 6), d.slice(6, 9)].filter(Boolean).join("-")
}

export const formatCurrency = (value: { amount: string }[] | string | number) => {
  const total = Array.isArray(value)
      ? value.reduce((sum, item) => sum + Number(item.amount), 0)
      : Number(value);

  if (isNaN(total)) return "TSh 0"

  if (Math.abs(total) >= 100_000_000) {
    // Build from the magnitude and prepend the sign, so a loss reads "-TSh 150 Mil"
    // like the locale's "-TSh 250,000" rather than putting the minus after "TSh".
    const millions = Math.round(Math.abs(total) / 1_000_000)
    return `${total < 0 ? "-" : ""}TSh ${millions} Mil`
  }

  return total.toLocaleString("sw-TZ", {
    style: "currency",
    currency: "TZS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

type FormatDateOptions = {
  timeStyle?: Intl.DateTimeFormatOptions["timeStyle"];
}
export const formatDate = (date: Date | null, options?: FormatDateOptions) => {
  if (!date) return "-";

  const {timeStyle} = options ?? {};
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    ...(timeStyle && {timeStyle}),
  }).format(new Date(date));
}

export const formatMonthYear = (input: string | Date) => {
  const date = typeof input === "string" ? new Date(input) : input;

  return date.toLocaleString("en-US", {
    month: "short",
    year: "numeric"
  })
}

export const getMonthName = (month: number) => {
  switch (month) {
    case 0:
      return "January";
    case 1:
      return "February";
    case 2:
      return "March";
    case 3:
      return "April";
    case 4:
      return "May";
    case 5:
      return "June";
    case 6:
      return "July";
    case 7:
      return "August";
    case 8:
      return "September";
    case 9:
      return "October";
    case 10:
      return "November";
    case 11:
      return "December";
    default:
      return "Unknown";
  }
}

export const getAvatarFallback = (name: string) => {
  if (!name) return "";

  return name
      .replace(/^(mr|mrs|ms|dr|prof)\.?\s+/i, "")
      .replace(/^parent\s*-\s*/i, "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join("");
}

export const getOrgAvatar = (name: string): string => {
  return name
      .split(" ")
      .slice(0, 2)
      .map(word => word[0]?.toUpperCase() ?? "")
      .join("")
}

export const roomGradientColor = (status: string) => {
  if (status === "available") return "#1D9E75";
  if (status === "occupied")   return "#C4A84C";
  if (status === "maintenance") return "#D85A30";
  return "#888780";
};

export const formatTimeAgo = (timestamp?: string | Date) => {
  if (!timestamp) return "";
  const now = new Date();
  const messageTime = new Date(timestamp);
  if (isNaN(messageTime.getTime())) {
    return typeof timestamp === "string" ? timestamp : "";
  }
  const diff = Math.floor(
      (now.getTime() - messageTime.getTime()) / 1000
  );
  if (diff < 60) return "Just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} hr ago`;
  if (diff < 2592000) {
    const days = Math.floor(diff / 86400);
    return `${days} day${days > 1 ? "s" : ""} ago`;
  }
  if (diff < 31536000) {
    const months = Math.floor(diff / 2592000);
    return `${months} month${months > 1 ? "s" : ""} ago`;
  }
  const years = Math.floor(diff / 31536000);
  return `${years} year${years > 1 ? "s" : ""} ago`;
};

export const capitalizeFirstLetter = (str?: string) => {
  return str ? str.replace(/\b\w/g, char => char.toUpperCase()) : "";
}

export const toDateInputValue = (date: Date | string | null | undefined) => {
  if (!date) return ""
  const d = typeof date === "string" ? new Date(date) : date
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Dar_es_Salaam",
  }).format(d)
}

export const getMonthBoundaries = () => {
  const tz = "Africa/Dar_es_Salaam"
  const now = new Date()

  // current year/month as seen in Dar es Salaam
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz,
    year: "numeric",
    month: "numeric",
  }).formatToParts(now)

  const year = Number(parts.find((p) => p.type === "year")!.value)
  const month = Number(parts.find((p) => p.type === "month")!.value) // 1-12

  // start of a given year/month (month is 1-based here) as a UTC instant.
  // Dar es Salaam is UTC+3 with no DST, so subtract 3h from the naive midnight.
  const startOf = (y: number, m: number) => {
    const naiveMidnightUTC = Date.UTC(y, m - 1, 1, 0, 0, 0)
    return new Date(naiveMidnightUTC - 3 * 60 * 60 * 1000)
  }

  const startOfThisMonth = startOf(year, month)
  const startOfNextMonth = startOf(month === 12 ? year + 1 : year, month === 12 ? 1 : month + 1)
  const startOfLastMonth = startOf(month === 1 ? year - 1 : year, month === 1 ? 12 : month - 1)

  return { startOfLastMonth, startOfThisMonth, startOfNextMonth }
}

export const buildWeekWindow = () => {
  const tz = "Africa/Dar_es_Salaam"
  const now = new Date()

  // today's date parts in Dar es Salaam
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now)
  const y = Number(parts.find((p) => p.type === "year")!.value)
  const m = Number(parts.find((p) => p.type === "month")!.value)
  const d = Number(parts.find((p) => p.type === "day")!.value)

  // midnight Dar es Salaam (UTC+3) for "today", as a UTC instant
  const todayStartUTC = new Date(Date.UTC(y, m - 1, d) - 3 * 60 * 60 * 1000)

  const out: { key: string; label: string; date: Date }[] = []
  for (let i = 6; i >= 0; i--) {
    const date = new Date(todayStartUTC)
    date.setUTCDate(date.getUTCDate() - i)
    // key as YYYY-MM-DD in Dar es Salaam
    const key = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    }).format(date)
    const label = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short" }).format(date)
    out.push({ key, label, date })
  }
  return out
}

export const keyFromUrl = (url: string)=> {
  const endpoint = process.env.CLOUDFLARE_PUBLIC_BUCKET_ENDPOINT!
  return url.replace(`${endpoint}/`, "")
}

export const LOW_STOCK_THRESHOLD = 10
export const getStockStatus = (units: number, threshold = LOW_STOCK_THRESHOLD): InventoryStatus => {
  if (units <= 0) return "out-of-stock"
  if (units <= threshold) return "low-stock"
  return "in-stock"
}

export const getExpiryStatus = (expiresAt: Date) => {
  const ms = new Date(expiresAt).getTime() - Date.now();

  if (ms <= 0) return { expired: true as const };

  const hours = ms / (1000 * 60 * 60);
  const days = Math.floor(hours / 24);

  if (days >= 1) {
    return { expired: false as const, urgent: false, label: `Expires in ${days} day${days > 1 ? "s" : ""}` };
  }
  if (hours >= 1) {
    const h = Math.floor(hours);
    return { expired: false as const, urgent: true, label: `Expires in ${h} hour${h > 1 ? "s" : ""}` };
  }
  const mins = Math.max(1, Math.floor(ms / (1000 * 60)));
  return { expired: false as const, urgent: true, label: `Expires in ${mins} minute${mins > 1 ? "s" : ""}` };
}

export const deriveKey = (label: string) => {
  return label
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
}

export const buildAttributesKey = (
    defs: AttributeDef[],
    values: Record<string, string>,
    name: string,
) => {
  const attrs = defs.map((def) => {
    const raw = (values[def.key] ?? "").trim().toLowerCase();
    return `${def.key}=${raw}`;
  });
  // The name is part of a product's identity: two items of the same type with
  // identical attributes are still different products when named differently
  // (e.g. two cement brands, both 50kg / 42.5N). Without it, the uniqueness on
  // (type, attributesKey) would reject the second brand as a duplicate.
  return [`name=${name.trim().toLowerCase()}`, ...attrs].join("|");
}

const abbreviateValue = (value: string) => {
  return value
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 6);
}

const abbreviateWord = (word: string, len: number) => {
  return word
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, len);
}

export const generateSku = (
    category: string,
    name: string,
    defs: AttributeDef[] = [],
    values: Record<string, string> = {},
) => {
  const parts: string[] = [
    abbreviateWord(category, 4),
    abbreviateWord(name, 5),
  ];

  for (const def of defs) {
    const v = values[def.key];
    if (v && v.trim()) parts.push(abbreviateValue(v));
  }

  return parts.filter(Boolean).join("-");
}

export const composeItemName = (
    name: string,
    defs: AttributeDef[] = [],
    values: Record<string, string> = {},
) => {
  const specs = defs
      .map((def) => values[def.key])
      .filter((v): v is string => !!v && v.trim().length > 0);
  return [name, ...specs].join(" ");
}

const sentimentFor = (direction: "up" | "down" | "flat", polarity: Polarity): "good" | "bad" | "neutral" => {
  if (direction === "flat") return "neutral";
  const good =
      (polarity === "higher-is-good" && direction === "up") ||
      (polarity === "higher-is-bad" && direction === "down");
  return good ? "good" : "bad";
}

export const computeChange = (current: number, previous: number, polarity: Polarity): Change => {
  // 1) no baseline — percentage is meaningless, describe it instead
  if (previous === 0) {
    if (current === 0) {
      return { pct: 0, direction: "flat", sentiment: "neutral" };
    }
    const direction = current > 0 ? "up" : "down";
    const sentiment = sentimentFor(direction, polarity);
    return { pct: null, direction, sentiment, note: "New this month" };
  }

  // 2) sign flip (profit -> loss or loss -> profit) — ratio is nonsense
  if ((previous < 0 && current > 0) || (previous > 0 && current < 0)) {
    const direction = current > previous ? "up" : "down";
    const sentiment = sentimentFor(direction, polarity);
    return {
      pct: null,
      direction,
      sentiment,
      note: current < 0 ? "Swung to a loss" : "Swung to a profit",
    };
  }

  // 3) normal case — both same sign, real baseline
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  const direction = pct > 0 ? "up" : pct < 0 ? "down" : "flat";
  return { pct, direction, sentiment: sentimentFor(direction, polarity) };
}

export const getStaffStatusBadge = (member: Staff) => {
  const invited = !member.userId && !!member.email

  if (invited && member.invitationStatus) {
    switch (member.invitationStatus) {
      case "pending":
        return { label: "Invitation pending", Icon: Clock, className: "bg-amber-500/20 text-amber-600" }
      case "rejected":
        return { label: "Invitation declined", Icon: X, className: "bg-red-500/15 text-red-600" }
      case "canceled":
        return { label: "Invitation cancelled", Icon: Ban, className: "bg-muted text-muted-foreground" }
      case "expired":
        return { label: "Invitation expired", Icon: Clock, className: "bg-amber-500/15 text-amber-600" }
    }
  }

  if (invited) {
    return { label: "Invitation pending", Icon: Clock, className: "bg-amber-500/20 text-amber-600" }
  }

  return member.status === "active"
      ? { label: "Active", Icon: UserCheck, className: "bg-emerald-500/10 text-emerald-600" }
      : { label: "On leave", Icon: Clock, className: "bg-amber-500/20 text-amber-600" }
}

export const readBeemBody = (body: unknown) => {
  if (typeof body !== "object" || body === null) return {}
  const b = body as Record<string, unknown>
  return {
    requestId: typeof b.request_id === "string" || typeof b.request_id === "number" ? b.request_id : undefined,
    code: typeof b.code === "number" ? b.code : undefined,
    successful: typeof b.successful === "boolean" ? b.successful : undefined,
    message: typeof b.message === "string" ? b.message : undefined,
  }
}

export const toGsmSafe = (message: string) =>
    message
        .normalize("NFKD")
        .replace(/[‘’‚‛]/g, "'")
        .replace(/[“”„‟]/g, '"')
        .replace(/[‐‑‒–—―−]/g, "-")
        .replace(/…/g, "...")
        .replace(/[^\x20-\x7E\r\n]/g, "")

export const emptyStringToNull = (value: string | null | undefined) => {
  return typeof value === 'string' && value.trim() === '' ? null : value
}