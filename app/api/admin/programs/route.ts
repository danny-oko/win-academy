import { NextRequest, NextResponse } from "next/server"
import InPersonProgram from "@/lib/models/InPersonProgram"
import { getAllProgramsForAdmin } from "@/lib/in-person"
import { requireAdminRequest } from "@/lib/admin-api-auth"
import { normalizeProgram } from "./normalize"

export async function GET(request: NextRequest) {
  const denied = requireAdminRequest(request)
  if (denied) return denied
  const programs = await getAllProgramsForAdmin()
  return NextResponse.json({ programs })
}

export async function POST(request: NextRequest) {
  const denied = requireAdminRequest(request)
  if (denied) return denied

  try {
    const data = normalizeProgram(await request.json())
    if (typeof data === "string") return NextResponse.json({ message: data }, { status: 400 })

    await getAllProgramsForAdmin() // холболт + seed
    if (await InPersonProgram.exists({ slug: data.slug })) {
      data.slug = `${data.slug}-${Date.now().toString(36)}`
    }
    const program = await InPersonProgram.create(data)
    return NextResponse.json({ program }, { status: 201 })
  } catch (error) {
    console.error("Create program error:", error)
    return NextResponse.json({ message: "Хадгалах үед алдаа гарлаа" }, { status: 500 })
  }
}
