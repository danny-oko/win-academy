import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongoose"
import { fail, plain, requireClassAdmin } from "@/lib/classes"
import Contract from "@/lib/models/Contract"

export async function GET(request: NextRequest) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    await dbConnect()
    const contracts = await Contract.find({}).select("-body -signature -registerEnc -consent -payments.invoice").sort({ createdAt: -1 }).limit(1000).lean()
    return NextResponse.json(plain({ contracts }))
  } catch (error) {
    console.error("Admin contracts error:", (error as Error).message)
    return fail("Мэдээлэл ачаалахад алдаа гарлаа", 500)
  }
}
