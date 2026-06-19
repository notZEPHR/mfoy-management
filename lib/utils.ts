import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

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

export const formatMonthYear = (input: string) => {
  const date = new Date(input);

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