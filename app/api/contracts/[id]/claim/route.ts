import { NextRequest, NextResponse } from "next/server"
import { fail, getViewer } from "@/lib/classes"
import Contract from "@/lib/models/Contract"
import { findOwnContract } from "@/lib/contracts"

type Ctx = { params: Promise<{ id: string }> }

/** «Би шилжүүлсэн» — админд мэдэгдэнэ. Төлбөрийг өөрөө баталгаажуулахгүй. */
export async function POST(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    const viewer = await getViewer()
    if (!viewer) return fail("Нэвтэрнэ үү", 401)
    const c = await findOwnContract(id, viewer.id)
    if (!c) return fail("Гэрээ олдсонгүй", 404)
    const due = c.payments.find((p: any) => p.status === "unpaid")
    if (!due || c.status === "cancelled") return fail("Төлөх төлбөр алга", 409)
    if (!due.claimedAt)
      await Contract.updateOne({ _id: id, [`payments.${due.n - 1}.status`]: "unpaid" }, { $set: { [`payments.${due.n - 1}.claimedAt`]: new Date() } })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Claim error:", (error as Error).message)
    return fail("Алдаа гарлаа. Дахин оролдоно уу", 500)
  }
}
