import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongoose"
import { isId } from "@/lib/classes"
import Contract from "@/lib/models/Contract"
import { refreshPayments } from "@/lib/contracts"

type Ctx = { params: Promise<{ id: string }> }

/** QPay-ийн дуудлага. Зөвхөн «шалгаарай» гэсэн дохио болгож ашиглана. */
async function handle(_req: NextRequest, { params }: Ctx) {
  try {
    const { id } = await params
    if (isId(id)) {
      await dbConnect()
      const contract = await Contract.findById(id).lean()
      if (contract) await refreshPayments(contract)
    }
    return new NextResponse("SUCCESS")
  } catch (error) {
    console.error("QPay callback error:", (error as Error).message)
    return new NextResponse("ERROR", { status: 500 })
  }
}
export { handle as GET, handle as POST }
