import { NextRequest, NextResponse } from "next/server"
import { fail, getClassAccess, isId, plain, text } from "@/lib/classes"
import { safeUrl } from "@/lib/class-utils"
import ClassAssignment from "@/lib/models/ClassAssignment"
import ClassSubmission from "@/lib/models/ClassSubmission"

type Ctx = { params: Promise<{ classId: string; assignmentId: string }> }

/** Сурагч: холбоосоор илгээх, дүн тавигдтал засах */
export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const { classId, assignmentId } = await params
    const a = await getClassAccess(classId, "student")
    if (a.error) return a.error
    if (!isId(assignmentId) || !(await ClassAssignment.exists({ _id: assignmentId, classId }))) return fail("Даалгавар олдсонгүй", 404)
    const body = await request.json()
    const link = safeUrl(body.link)
    if (!link) return fail("Ажлынхаа https:// холбоосыг оруулна уу")

    const key = { assignmentId, classId, userId: a.viewer.id }
    const set = { link, note: text(body.note, 2000), submittedAt: new Date(), status: "submitted" }
    const existing: any = await ClassSubmission.findOne(key).lean()
    if (existing?.status === "graded") return fail("Дүн тавигдсан тул засах боломжгүй", 409)
    const submission = existing
      ? await ClassSubmission.findOneAndUpdate({ ...key, status: { $ne: "graded" } }, { $set: set }, { new: true })
      : await ClassSubmission.create({ ...key, ...set })
    if (!submission) return fail("Дүн тавигдсан тул засах боломжгүй", 409)
    return NextResponse.json(plain({ submission }))
  } catch (error: any) {
    if (error?.code === 11000) return fail("Дахин оролдоно уу", 409)
    console.error("Submit error:", error)
    return fail("Илгээхэд алдаа гарлаа", 500)
  }
}
