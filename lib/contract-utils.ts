/** Сервер, хөтөч хоёрт хоёуланд нь ашиглах гэрээний тооцоо. */
export type Plan = "full" | "installments"
export type PaymentRow = { n: number; dueDate: string; base: number; vat: number; total: number }

export const money = (n: number) => `${Math.round(n).toLocaleString("en-US")}₮`

/** Огнооны өдрийг хадгалж сар нэмнэ (1.31 + 1 сар = 2.28). */
export function addMonths(date: string, months: number) {
  const [y, m, d] = date.split("-").map(Number)
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10)
}

/** Бүтэн төлбөр эсвэл тэнцүү 3 хуваасан хуваарь. Бутархай үлдэгдэл сүүлийн төлбөрт орно. */
export function buildPayments(p: { price: number; fullPrice: number; startDate: string; today: string; vat: boolean }, plan: Plan): PaymentRow[] {
  const vatOf = (b: number) => (p.vat ? Math.round(b * 0.1) : 0)
  const row = (n: number, dueDate: string, base: number) => ({ n, dueDate, base, vat: vatOf(base), total: base + vatOf(base) })
  if (plan === "full") return [row(1, p.today, p.fullPrice)]
  const part = Math.floor(p.price / 3)
  return [0, 1, 2].map((i) => row(i + 1, addMonths(p.startDate, i), i === 2 ? p.price - part * 2 : part))
}

/**
 * Монгол регистрийн дугаар: 2 кирилл үсэг + 8 цифр (ООССӨӨ..). 2000 оноос хойш төрсөн бол сар дээр 20 нэмэгдсэн байдаг.
 */
export function parseRegister(input: string, today: string): { register: string; age: number } | null {
  const register = (input || "").replace(/\s/g, "").toUpperCase()
  const m = /^[А-ЯЁӨҮ]{2}(\d{2})(\d{2})(\d{2})\d{2}$/.exec(register)
  if (!m) return null
  const [yy, mm, dd] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const year = (mm > 20 ? 2000 : 1900) + yy
  const month = mm > 20 ? mm - 20 : mm
  const born = new Date(Date.UTC(year, month - 1, dd))
  if (month < 1 || month > 12 || born.getUTCDate() !== dd || born.getUTCMonth() !== month - 1) return null
  const iso = born.toISOString().slice(0, 10)
  if (iso > today) return null
  const age = Number(today.slice(0, 4)) - year - (today.slice(5) < iso.slice(5) ? 1 : 0)
  return age <= 110 ? { register, age } : null
}

export const REGISTER_MARK = "[[РЕГИСТР]]"
