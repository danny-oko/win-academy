import { NextRequest, NextResponse } from "next/server"
import { fail, getClassAccess, isId, plain } from "@/lib/classes"
import ClassAssignment from "@/lib/models/ClassAssignment"
import ClassSubmission from "@/lib/models/ClassSubmission"
import { readAssignment } from "../read"

type Ctx = { params: Promise<{ classId: string; assignmentId: string }> }

export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const { classId, assignmentId } = await params
    const a = await getClassAccess(classId, "teacher")
    if (a.error) return a.error
    if (!isId(assignmentId)) return fail("Даалгавар олдсонгүй", 404)
    const data = readAssignment(await request.json())
    if (typeof data === "string") return fail(data)
    if (await ClassSubmission.exists({ assignmentId, classId, score: { $gt: data.maxScore } }))
      return fail("Үүнээс өндөр оноо авсан сурагч байгаа тул дээд оноог бууруулах боломжгүй")
    const assignment = await ClassAssignment.findOneAndUpdate({ _id: assignmentId, classId }, { $set: data }, { new: true })
    if (!assignment) return fail("Даалгавар олдсонгүй", 404)
    return NextResponse.json(plain({ assignment }))
  } catch (error) {
    console.error("Update assignment error:", error)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}

export async function DELETE(_req: NextRequest, { params }: Ctx) {
  try {
    const { classId, assignmentId } = await params
    const a = await getClassAccess(classId, "teacher")
    if (a.error) return a.error
    if (!isId(assignmentId)) return fail("Даалгавар олдсонгүй", 404)
    const deleted = await ClassAssignment.findOneAndDelete({ _id: assignmentId, classId })
    if (!deleted) return fail("Даалгавар олдсонгүй", 404)
    await ClassSubmission.deleteMany({ assignmentId, classId })
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Delete assignment error:", error)
    return fail("Устгахад алдаа гарлаа", 500)
  }
}
