import { NextRequest, NextResponse } from "next/server"
import { fail, getClassAccess, plain } from "@/lib/classes"
import ClassAssignment from "@/lib/models/ClassAssignment"
import { readAssignment } from "./read"

type Ctx = { params: Promise<{ classId: string }> }

export async function POST(request: NextRequest, { params }: Ctx) {
  try {
    const { classId } = await params
    const a = await getClassAccess(classId, "teacher")
    if (a.error) return a.error
    const data = readAssignment(await request.json())
    if (typeof data === "string") return fail(data)
    const assignment = await ClassAssignment.create({ ...data, classId, createdBy: a.viewer.id })
    return NextResponse.json(plain({ assignment }), { status: 201 })
  } catch (error) {
    console.error("Create assignment error:", error)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}
