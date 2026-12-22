import { NextRequest, NextResponse } from "next/server"
import { fail, getViewer, plain } from "@/lib/classes"
import { contractView, findOwnContract, getSettings, refreshPayments } from "@/lib/contracts"
import { qpayReady } from "@/lib/contract-qpay"

export const dynamic = "force-dynamic"
type Ctx = { params: Promise<{ id: string }> }

/** ?check=1 үед QPay-ээс төлбөрийг дахин шалгана */
export async function GET(request: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    const viewer = await getViewer()
    if (!viewer) return fail("Нэвтэрнэ үү", 401)
    let contract = await findOwnContract(id, viewer.id)
    if (!contract) return fail("Гэрээ олдсонгүй", 404)
    if (request.nextUrl.searchParams.get("check") && qpayReady()) {
      try {
        await refreshPayments(contract)
        contract = await findOwnContract(id, viewer.id)
      } catch (error) {
        console.error("QPay check error:", (error as Error).message)
      }
    }
    const { bank } = await getSettings()
    return NextResponse.json(plain({ contract: contractView(contract), qpay: qpayReady(), bank: bank.account ? bank : null }), { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    console.error("Contract error:", (error as Error).message)
    return fail("Мэдээлэл ачаалахад алдаа гарлаа", 500)
  }
}
