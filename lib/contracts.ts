import crypto from "node:crypto"
import mongoose from "mongoose"
import ContractSettings from "@/lib/models/ContractSettings"
import InPersonProgram from "@/lib/models/InPersonProgram"
import ClassGroup from "@/lib/models/ClassGroup"
import ClassEnrollment from "@/lib/models/ClassEnrollment"
import Contract from "@/lib/models/Contract"
import { defaultContractTemplate } from "@/lib/contract-template"
import { buildPayments, money, parseRegister, REGISTER_MARK, type Plan } from "@/lib/contract-utils"
import { todayUB, weekdayNames } from "@/lib/class-utils"
import { isId, text } from "@/lib/classes"
import { checkInvoicePaid } from "@/lib/contract-qpay"

/* ---------- Регистрийн шифрлэлт (AES-256-GCM) ---------- */

const secrets = () =>
  [process.env.CONTRACT_ENCRYPTION_KEY, process.env.AUTH_SECRET, process.env.NEXTAUTH_SECRET].filter(Boolean) as string[]
const keyOf = (s: string) => crypto.scryptSync(s, "win-academy-contract", 32)

export function encrypt(value: string) {
  const [secret] = secrets()
  if (!secret) throw new Error("Encryption secret missing")
  const iv = crypto.randomBytes(12)
  const c = crypto.createCipheriv("aes-256-gcm", keyOf(secret), iv)
  const data = Buffer.concat([c.update(value, "utf8"), c.final()])
  return [iv, c.getAuthTag(), data].map((b) => b.toString("base64")).join(".")
}

export function decrypt(value: string) {
  const [iv, tag, data] = value.split(".").map((v) => Buffer.from(v, "base64"))
  for (const s of secrets()) {
    try {
      const d = crypto.createDecipheriv("aes-256-gcm", keyOf(s), iv)
      d.setAuthTag(tag)
      return Buffer.concat([d.update(data), d.final()]).toString("utf8")
    } catch {
      // дараагийн түлхүүрээр оролдоно
    }
  }
  return "(тайлах боломжгүй)"
}

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex")

/* ---------- Тохиргоо, хөтөлбөр ---------- */

export async function getSettings() {
  const s: any = await ContractSettings.findOne({ key: "main" }).lean()
  return {
    enabled: s?.enabled === true,
    vat: s?.vat === true,
    bank: { name: s?.bank?.name || "", account: s?.bank?.account || "", iban: s?.bank?.iban || "", holder: s?.bank?.holder || "" },
    template: s?.template || defaultContractTemplate,
  }
}

export type Settings = Awaited<ReturnType<typeof getSettings>>

/** Онлайнаар элсэх боломжтой хөтөлбөр. Боломжгүй бол шалтгааныг текстээр буцаана. */
export async function getEnrollable(slug: string, settings: Settings) {
  const program: any = await InPersonProgram.findOne({ slug: String(slug).toLowerCase(), published: true }).lean()
  if (!program) return "Хөтөлбөр олдсонгүй"
  if (!settings.enabled || !program.classId) return "Энэ хөтөлбөрийн онлайн элсэлт нээгдээгүй байна"
  const cls: any = await ClassGroup.findOne({ _id: program.classId, archived: false }).lean()
  if (!cls || !cls.enrollmentOpen || cls.endDate < todayUB()) return "Энэ ангийн элсэлт хаагдсан байна"
  if (!(program.price > 0)) return "Хөтөлбөрийн үнэ тохируулаагүй байна"
  if (cls.capacity > 0 && (await ClassEnrollment.countDocuments({ classId: cls._id, status: "active" })) >= cls.capacity)
    return "Анги дүүрсэн байна"
  return { program, cls, fullPrice: program.fullPrice > 0 ? program.fullPrice : program.price, installments: program.installment?.months === 3 }
}

/* ---------- Гэрээ бүрдүүлэх ---------- */

export function readApplicant(body: any) {
  const f = {
    lastName: text(body?.lastName, 60), firstName: text(body?.firstName, 60),
    phone: text(body?.phone, 20).replace(/[\s-]/g, ""), address: text(body?.address, 300),
  }
  if (!f.lastName || !f.firstName) return "Овог, нэрээ оруулна уу"
  if (!/^\d{8}$/.test(f.phone)) return "Утасны дугаар 8 оронтой байна"
  if (f.address.length < 5) return "Хаягаа оруулна уу"
  const reg = parseRegister(text(body?.register, 20), todayUB())
  if (!reg) return "Регистрийн дугаараа шалгана уу (ж: УБ99112233)"
  let guardian: { name: string; phone: string; relation: string } | undefined
  if (reg.age < 18) {
    const g = body?.guardian || {}
    guardian = { name: text(g.name, 120), phone: text(g.phone, 20).replace(/[\s-]/g, ""), relation: text(g.relation, 40) }
    if (!guardian.name || !guardian.relation || !/^\d{8}$/.test(guardian.phone))
      return "18 нас хүрээгүй тул асран хамгаалагчийн нэр, утас, хэн болохыг оруулна уу"
  }
  const plan: Plan = body?.plan === "installments" ? "installments" : "full"
  return { ...f, register: reg.register, guardian, plan }
}

export type Applicant = Exclude<ReturnType<typeof readApplicant>, string>

export function composeContract(a: Applicant, e: Exclude<Awaited<ReturnType<typeof getEnrollable>>, string>, s: Settings, number: string) {
  const { program, cls } = e
  const today = todayUB()
  const payments = buildPayments({ price: program.price, fullPrice: e.fullPrice, startDate: cls.startDate, today, vat: s.vat }, a.plan)
  const total = payments.reduce((t, p) => t + p.total, 0)
  const vatNote = s.vat ? " (НӨАТ 10% орсон дүн)" : ""
  const dot = (d: string) => d.replace(/-/g, ".")
  const terms =
    a.plan === "full"
      ? `Суралцагч сургалтын төлбөр ${money(total)}${vatNote}-ийг бүтнээр нь урьдчилан төлнө.`
      : `Суралцагч сургалтын төлбөр ${money(total)}${vatNote}-ийг 3 хувааж төлнө: ` +
        payments.map((p) => `${p.n}-р төлбөр ${money(p.total)}, ${p.n === 1 ? `элсэх үед буюу ${dot(p.dueDate)}-ны дотор` : `${dot(p.dueDate)}-ны дотор`}`).join("; ") + "."
  const values: Record<string, string> = {
    дугаар: number, огноо: dot(today), овог: a.lastName, нэр: a.firstName, регистр: REGISTER_MARK, утас: a.phone, хаяг: a.address,
    асран_хамгаалагч: a.guardian ? `Суралцагч 18 нас хүрээгүй тул асран хамгаалагч ${a.guardian.name} (${a.guardian.relation}, утас: ${a.guardian.phone}) төлөөлж гэрээг байгуулав.` : "",
    хөтөлбөр: program.title, хугацаа: program.duration || "—", долоо_хоногт: String(cls.weekly.length),
    хуваарь: cls.weekly.map((w: any) => `${weekdayNames[w.weekday]} ${w.start}–${w.end}`).join(", "),
    эхлэх: dot(cls.startDate), дуусах: dot(cls.endDate), төлбөрийн_нөхцөл: terms,
  }
  const body = s.template.replace(/\{\{\s*([^{}\s]+)\s*\}\}/g, (m: string, k: string) => (Object.hasOwn(values, k) ? values[k] : m))
  return { body, payments, total }
}

export async function nextContractNumber() {
  const yy = todayUB().slice(2, 4)
  const c = await mongoose.connection.db!
    .collection<{ _id: string; seq: number }>("counters")
    .findOneAndUpdate({ _id: `contract-${yy}` }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" })
  // «W» — вэбийн гэрээ; цаасан гэрээний дугаартай давхцахгүй
  return `W${yy}-${String(c!.seq).padStart(3, "0")}`
}

/* ---------- Төлбөр ---------- */

/** Төлбөрийг нэг л удаа бүртгэж, эхний төлбөрөөр ангид элсүүлнэ. */
export async function settlePayment(contractId: string, n: number, method: "qpay" | "manual") {
  const at = `payments.${n - 1}` // төлбөрүүд 1, 2, 3 дарааллаараа хадгалагдана
  const updated: any = await Contract.findOneAndUpdate(
    { _id: contractId, [`${at}.status`]: "unpaid" },
    { $set: { [`${at}.status`]: "paid", [`${at}.paidAt`]: new Date(), [`${at}.method`]: method } },
    { new: true }
  ).lean()
  if (!updated) return
  if (updated.status === "cancelled") {
    await Contract.updateOne({ _id: contractId }, { $set: { enrollNote: "Цуцалсан гэрээнд төлбөр орсон" } })
    return
  }
  await syncEnrollment(updated)
}

/** Гэрээний төлөв, ангийн элсэлт, төлсөн дүнг төлөгдсөн төлбөрүүдээс дахин тооцоолно. */
export async function syncEnrollment(contract: any) {
  const paid = contract.payments.filter((p: any) => p.status === "paid")
  if (!paid.length || contract.status === "cancelled") return
  let status = "active"
  let note = ""
  const key = { classId: contract.classId, userId: contract.userId }
  const cls: any = await ClassGroup.findById(contract.classId).lean()
  const current: any = await ClassEnrollment.findOne(key).lean()
  if (!cls) note = "Анги олдсонгүй. Гараар элсүүлнэ үү"
  else {
    // Багш/админ ангиас гаргасан сурагчийг дараагийн төлбөр нь буцааж идэвхжүүлэхгүй
    if (current && paid.length > 1) status = current.status
    else if (current?.status !== "active" && cls.capacity > 0 && (await ClassEnrollment.countDocuments({ classId: cls._id, status: "active" })) >= cls.capacity) {
      status = "pending"
      note = "Төлбөр орсон боловч анги дүүрсэн"
    }
    await ClassEnrollment.updateOne(key, { $set: { status, paidAmount: paid.reduce((t: number, p: any) => t + p.base, 0) } }, { upsert: true })
  }
  await Contract.updateOne({ _id: contract._id }, { $set: { status: "active", enrollNote: note } })
}

/** QPay-ээс өөрөөс нь асууж баталгаажуулна. Гаднаас ирсэн callback-ийн агуулгад итгэхгүй. */
export async function refreshPayments(contract: any) {
  for (const p of contract.payments) {
    if (p.status === "unpaid" && p.invoice?.id && (await checkInvoicePaid(p.invoice.id)) >= p.total)
      await settlePayment(String(contract._id), p.n, "qpay")
  }
}

export const findOwnContract = async (id: string, userId: string): Promise<any> => (isId(id) ? Contract.findOne({ _id: id, userId }).lean() : null)

/** Хэрэглэгч, админд буцаах хэлбэр. */
export function contractView(c: any) {
  const { registerEnc, consent, ...rest } = c
  return { ...rest, body: c.body.split(REGISTER_MARK).join(decrypt(registerEnc)), signedAt: consent?.at }
}
