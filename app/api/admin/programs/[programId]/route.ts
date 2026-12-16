import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import dbConnect from "@/lib/mongoose"
import InPersonProgram from "@/lib/models/InPersonProgram"
import { requireAdminRequest } from "@/lib/admin-api-auth"
import { normalizeProgram } from "../normalize"

type Ctx = { params: Promise<{ programId: string }> }

export async function PUT(request: NextRequest, { params }: Ctx) {
  const denied = requireAdminRequest(request)
  if (denied) return denied
  const { programId } = await params
  if (!mongoose.isValidObjectId(programId)) return NextResponse.json({ message: "Буруу ID" }, { status: 400 })

  try {
    const data = normalizeProgram(await request.json())
    if (typeof data === "string") return NextResponse.json({ message: data }, { status: 400 })

    await dbConnect()
    if (await InPersonProgram.exists({ slug: data.slug, _id: { $ne: programId } })) {
      return NextResponse.json({ message: "Энэ URL өөр хөтөлбөрт ашиглагдсан байна" }, { status: 409 })
    }

    // Хоосон болсон багш/хувааж төлөх мэдээллийг бүрэн арилгах
    const unset: Record<string, 1> = {}
    if (!data.instructor) { delete data.instructor; unset.instructor = 1 }
    if (!data.installment) { delete data.installment; unset.installment = 1 }

    const program = await InPersonProgram.findByIdAndUpdate(
      programId,
      { $set: data, ...(Object.keys(unset).length ? { $unset: unset } : {}) },
      { new: true }
    )
    if (!program) return NextResponse.json({ message: "Олдсонгүй" }, { status: 404 })
    return NextResponse.json({ program })
  } catch (error) {
    console.error("Update program error:", error)
    return NextResponse.json({ message: "Хадгалах үед алдаа гарлаа" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const denied = requireAdminRequest(request)
  if (denied) return denied
  const { programId } = await params
  if (!mongoose.isValidObjectId(programId)) return NextResponse.json({ message: "Буруу ID" }, { status: 400 })

  await dbConnect()
  await InPersonProgram.findByIdAndDelete(programId)
  return NextResponse.json({ success: true })
}
