"use client"

import { weekdayNames, type WeeklySlot } from "@/lib/class-utils"

export const field =
  "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:bg-gray-800 dark:border-gray-600 dark:text-white"
export const labelCls = "block text-sm font-medium text-foreground mb-1"
export const panel = "rounded-xl border border-border bg-card p-4 sm:p-6"
export const primary = "bg-[#FF344A] hover:bg-[#E02A3C] text-white"

export async function call(url: string, method = "GET", body?: unknown, headers: Record<string, string> = {}) {
  try {
    const res = await fetch(url, {
      method,
      cache: "no-store",
      headers: { ...(body !== undefined ? { "Content-Type": "application/json" } : {}), ...headers },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
    const data = await res.json().catch(() => ({}))
    return { ok: res.ok, status: res.status, data, message: (data.message as string) || "Алдаа гарлаа. Дахин оролдоно уу." }
  } catch {
    return { ok: false, status: 0, data: {} as any, message: "Интернэт холболтоо шалгаад дахин оролдоно уу." }
  }
}

export const fmtDate = (d: string) => d.replace(/-/g, ".")
export const weeklyText = (w: WeeklySlot[]) => w.map((s) => `${weekdayNames[s.weekday]} ${s.start}–${s.end}`).join(", ")

export function Pill({ tone, children }: { tone: "green" | "yellow" | "red" | "gray"; children: React.ReactNode }) {
  const c = {
    green: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200",
    yellow: "bg-yellow-100 text-yellow-900 dark:bg-yellow-900/40 dark:text-yellow-100",
    red: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-200",
    gray: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-200",
  }[tone]
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${c}`}>{children}</span>
}

export const attendanceTone = { present: "green", late: "yellow", absent: "red", excused: "gray" } as const
