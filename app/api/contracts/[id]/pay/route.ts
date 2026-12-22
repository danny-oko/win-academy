import { NextRequest, NextResponse } from "next/server"
import { fail, getViewer, plain } from "@/lib/classes"
import Contract from "@/lib/models/Contract"
import { findOwnContract, refreshPayments } from "@/lib/contracts"
import { createInvoice, qpayReady } from "@/lib/contract-qpay"

type Ctx = { params: Promise<{ id: string }> }

/** Дараагийн төлөгдөөгүй төлбөрийн QPay нэхэмжлэх. Дүнг хэрэглэгчээс авахгүй. */
export async function POST(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    const viewer = await getViewer()
    if (!viewer) return fail("Нэвтэрнэ үү", 401)
    let contract = await findOwnContract(id, viewer.id)
    if (!contract) return fail("Гэрээ олдсонгүй", 404)
    if (contract.status === "cancelled") return fail("Гэрээ цуцлагдсан байна", 409)
    if (!qpayReady()) return fail("QPay тохируулаагүй байна. Академитай утсаар холбогдоно уу", 503)

    await refreshPayments(contract) // давхар төлөхөөс хамгаална
    contract = await findOwnContract(id, viewer.id)
    const due = contract.payments.find((p: any) => p.status === "unpaid")
    if (!due) return fail("Төлбөр бүрэн төлөгдсөн байна", 409)

    if (due.invoice?.id) return NextResponse.json(plain({ n: due.n, total: due.total, invoice: due.invoice }))

    const base = (process.env.NEXTAUTH_URL || process.env.AUTH_URL || "https://winacademy.mn").replace(/\/$/, "")
    const invoice = await createInvoice({
      ref: `${contract.number}-${due.n}-${Date.now().toString(36)}`,
      receiver: viewer.id,
      description: `WIN Academy ${contract.number}, ${due.n}-р төлбөр`,
      amount: due.total,
      callbackUrl: `${base}/api/contracts/${id}/callback`,
    })
    // Хоёр цонхноос зэрэг дарсан ч нэг л нэхэмжлэх үлдэнэ
    const saved = await Contract.updateOne(
      { _id: id, [`payments.${due.n - 1}.status`]: "unpaid", [`payments.${due.n - 1}.invoice.id`]: { $exists: false } },
      { $set: { [`payments.${due.n - 1}.invoice`]: invoice } }
    )
    if (!saved.modifiedCount) {
      contract = await findOwnContract(id, viewer.id)
      const p = contract.payments.find((x: any) => x.n === due.n)
      return NextResponse.json(plain({ n: p.n, total: p.total, invoice: p.invoice }))
    }
    return NextResponse.json(plain({ n: due.n, total: due.total, invoice }))
  } catch (error) {
    console.error("Contract pay error:", (error as Error).message)
    return fail("QPay-тэй холбогдож чадсангүй. Түр хүлээгээд дахин оролдоно уу", 502)
  }
}
