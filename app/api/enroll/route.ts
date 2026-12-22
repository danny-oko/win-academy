import { NextRequest, NextResponse } from "next/server"
import { fail, getViewer, plain } from "@/lib/classes"
import Contract from "@/lib/models/Contract"
import { composeContract, encrypt, getEnrollable, getSettings, nextContractNumber, readApplicant, sha256 } from "@/lib/contracts"
import { REGISTER_MARK } from "@/lib/contract-utils"

export const dynamic = "force-dynamic"
const DRAFT = "(гарын үсэг зурахад олгоно)"

/** Хөтөлбөрийн элсэлтийн мэдээлэл */
export async function GET(request: NextRequest) {
  try {
    const viewer = await getViewer()
    if (!viewer) return fail("Нэвтэрнэ үү", 401)
    const settings = await getSettings()
    const e = await getEnrollable(request.nextUrl.searchParams.get("slug") || "", settings)
    if (typeof e === "string") return fail(e, 409)
    const existing: any = await Contract.findOne({ userId: viewer.id, programId: e.program._id, status: { $ne: "cancelled" } }).select("_id").lean()
    return NextResponse.json(
      plain({
        title: e.program.title, duration: e.program.duration, startDate: e.cls.startDate, endDate: e.cls.endDate, weekly: e.cls.weekly,
        price: e.program.price, fullPrice: e.fullPrice, vat: settings.vat, installments: e.installments, contractId: existing?._id || null,
      })
    )
  } catch (error) {
    console.error("Enroll info error:", (error as Error).message)
    return fail("Мэдээлэл ачаалахад алдаа гарлаа", 500)
  }
}

/** action=preview: гэрээг бөглөж харуулна. action=sign: яг тэр харсан гэрээнд гарын үсэг зурна. */
export async function POST(request: NextRequest) {
  try {
    const viewer = await getViewer()
    if (!viewer) return fail("Нэвтэрнэ үү", 401)
    const body = await request.json()
    const settings = await getSettings()
    const e = await getEnrollable(String(body.slug || ""), settings)
    if (typeof e === "string") return fail(e, 409)
    const a = readApplicant(body)
    if (typeof a === "string") return fail(a)
    if (a.plan === "installments" && !e.installments) return fail("Энэ хөтөлбөрийг хувааж төлөх боломжгүй")

    const draft = composeContract(a, e, settings, DRAFT)
    const draftHash = sha256(draft.body + a.register)
    if (body.action === "preview")
      return NextResponse.json({ body: draft.body.split(REGISTER_MARK).join(a.register), payments: draft.payments, total: draft.total, draftHash })

    if (body.action !== "sign") return fail("Буруу хүсэлт")
    if (body.terms !== true || body.privacy !== true) return fail("Гэрээний нөхцөл болон хувийн мэдээллийн зөвшөөрлийг хоёуланг нь чагтална уу")
    if (body.draftHash !== draftHash) return fail("Гэрээний нөхцөл шинэчлэгдсэн байна. Дахин уншиж танилцана уу", 409)
    const signature = String(body.signature || "")
    if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(signature) || signature.length < 1500 || signature.length > 200_000) return fail("Гарын үсгээ зурна уу")

    const existing: any = await Contract.findOne({ userId: viewer.id, programId: e.program._id, status: { $ne: "cancelled" } }).select("_id").lean()
    if (existing) return NextResponse.json({ id: String(existing._id) })

    const number = await nextContractNumber()
    const final = composeContract(a, e, settings, number)
    const at = new Date()
    const contract = await Contract.create({
      number, openKey: `${viewer.id}-${e.program._id}`, userId: viewer.id, programId: e.program._id, classId: e.cls._id, programTitle: e.program.title,
      lastName: a.lastName, firstName: a.firstName, phone: a.phone, registerEnc: encrypt(a.register), guardian: a.guardian,
      plan: a.plan, payments: final.payments, body: final.body, signature,
      hash: sha256([final.body, a.register, signature, at.toISOString()].join("\n")),
      consent: {
        terms: true, privacy: true, at,
        ip: (request.headers.get("x-forwarded-for") || "").split(",")[0].trim().slice(0, 60),
        userAgent: (request.headers.get("user-agent") || "").slice(0, 300),
      },
    })
    return NextResponse.json({ id: String(contract._id) }, { status: 201 })
  } catch (error) {
    if ((error as any)?.code === 11000) return fail("Энэ хөтөлбөрт гэрээ байгуулсан байна. Хуудсаа дахин ачаална уу", 409)
    console.error("Enroll error:", (error as Error).message)
    return fail("Гэрээ байгуулахад алдаа гарлаа. Дахин оролдоно уу", 500)
  }
}
