import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import {InventoryStatus} from "@/types/utils";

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
  return "255" + phoneNumber.slice(1)
}

export const formatCurrency = (value: { amount: string }[] | string | number) => {
  const total = Array.isArray(value)
      ? value.reduce((sum, item) => sum + Number(item.amount), 0)
      : Number(value);

  if (isNaN(total)) return "TSh 0"

  if (total >= 100_000_000) {
    const millions = Math.round(total / 1_000_000)
    return `TSh ${millions} Mil`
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

export const generateSku = (category: string, name: string) => {
  const clean = (s: string, len: number) =>
      s.toUpperCase()
          .replace(/[^A-Z0-9]/g, "")
          .slice(0, len)

  const cat = clean(category, 4)
  const nm = clean(name, 4)

  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
  const rand = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join("")

  return `${cat}-${nm}-${rand}`
}

export const LOW_STOCK_THRESHOLD = 10
export const getStockStatus = (units: number, threshold = LOW_STOCK_THRESHOLD): InventoryStatus => {
  if (units <= 0) return "out-of-stock"
  if (units <= threshold) return "low-stock"
  return "in-stock"
}