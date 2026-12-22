/** Сервер, хөтөч хоёрт хоёуланд нь ашиглах туслах зүйлс (өгөгдлийн сангүй). */
export type AttendanceStatus = "present" | "late" | "absent" | "excused"
export type WeeklySlot = { weekday: number; start: string; end: string }

export const weekdayNames = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"]
export const attendanceLabel: Record<AttendanceStatus, string> = {
  present: "Ирсэн",
  late: "Хоцорсон",
  absent: "Тасалсан",
  excused: "Чөлөөтэй",
}
export const enrollmentLabel: Record<string, string> = {
  pending: "Хүлээгдэж буй",
  active: "Элссэн",
  rejected: "Татгалзсан",
  left: "Гарсан",
}

export const isDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`))
export const isTime = (v: unknown): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v)

/** Зөвхөн http(s) холбоос зөвшөөрнө (javascript: зэргийг хаана). */
export function safeUrl(v: unknown): string {
  if (typeof v !== "string" || v.length > 2000) return ""
  try {
    const u = new URL(v.trim())
    return u.protocol === "https:" || u.protocol === "http:" ? u.toString() : ""
  } catch {
    return ""
  }
}

export const weekdayOf = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay()

export function todayUB(now = new Date()) {
  return now.toLocaleDateString("en-CA", { timeZone: "Asia/Ulaanbaatar" })
}

export function formatDateTimeUB(iso: string | Date) {
  const s = new Date(iso).toLocaleString("sv-SE", { timeZone: "Asia/Ulaanbaatar" })
  return s.slice(0, 16).replace(/-/g, ".")
}

/** Долоо хоногийн хуваариас бүх хичээлийн огноог гаргана. */
export function buildSchedule(startDate: string, endDate: string, weekly: WeeklySlot[], skipDates: string[]) {
  const out: { date: string; start: string; end: string }[] = []
  const skip = new Set(skipDates)
  const last = Date.parse(`${endDate}T00:00:00Z`)
  for (let t = Date.parse(`${startDate}T00:00:00Z`); t <= last && out.length < 500; t += 86400000) {
    const date = new Date(t).toISOString().slice(0, 10)
    if (skip.has(date)) continue
    for (const w of weekly) if (w.weekday === weekdayOf(date)) out.push({ date, start: w.start, end: w.end })
  }
  return out
}

/** Ирцийн хувь: ирсэн + хоцорсон / (чөлөөтэйг хасаад) бүртгэсэн хичээл. Бүртгэлгүй бол null. */
export function attendanceRate(statuses: (AttendanceStatus | undefined)[]) {
  const counted = statuses.filter((s) => s && s !== "excused")
  if (!counted.length) return null
  return Math.round((counted.filter((s) => s === "present" || s === "late").length / counted.length) * 100)
}
