import { NextResponse } from "next/server"
import { fail, getViewer, plain } from "@/lib/classes"
import Contract from "@/lib/models/Contract"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const viewer = await getViewer()
    if (!viewer) return fail("Нэвтэрнэ үү", 401)
    const contracts = await Contract.find({ userId: viewer.id })
      .select("number programTitle status payments.n payments.total payments.status payments.dueDate createdAt").sort({ createdAt: -1 }).lean()
    return NextResponse.json(plain({ contracts }))
  } catch (error) {
    console.error("Contracts error:", (error as Error).message)
    return fail("Мэдээлэл ачаалахад алдаа гарлаа", 500)
  }
}
