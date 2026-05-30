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

  return total.toLocaleString("sw-TZ", {
    style: "currency",
    currency: "TZS",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}