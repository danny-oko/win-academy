import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongoose"
import { fail, isId, plain, requireClassAdmin } from "@/lib/classes"
import Contract from "@/lib/models/Contract"
import { contractView, settlePayment } from "@/lib/contracts"

type Ctx = { params: Promise<{ id: string }> }

export async function GET(request: NextRequest, { params }: Ctx) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    const { id } = await params
    await dbConnect()
    const c: any = isId(id) ? await Contract.findById(id).lean() : null
    if (!c) return fail("Гэрээ олдсонгүй", 404)
    return NextResponse.json(plain({ contract: { ...contractView(c), consent: c.consent } }), { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("Admin contract error:", (error as Error).message)
    return fail("Алдаа гарлаа", 500)
  }
}

/** Байгууллагын дансаар орсон төлбөрийг бүртгэх, төлөгдөөгүй гэрээг цуцлах */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    const { id } = await params
    const body = await request.json()
    await dbConnect()
    const c: any = isId(id) ? await Contract.findById(id).lean() : null
    if (!c) return fail("Гэрээ олдсонгүй", 404)
    if (body.action === "paid") {
      if (c.status === "cancelled") return fail("Гэрээ цуцлагдсан байна", 409)
      const next = c.payments.find((p: any) => p.status === "unpaid")
      if (!next || next.n !== body.n) return fail("Төлбөрийг дарааллаар нь бүртгэнэ", 409)
      await settlePayment(id, next.n, "manual")
    } else if (body.action === "cancel") {
      if (c.payments.some((p: any) => p.status === "paid")) return fail("Төлбөр орсон гэрээг эндээс цуцлах боломжгүй", 409)
      await Contract.updateOne({ _id: id, status: "signed" }, { $set: { status: "cancelled" }, $unset: { openKey: 1 } })
    } else return fail("Буруу үйлдэл")
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Admin contract update error:", (error as Error).message)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}
