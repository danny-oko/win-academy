import { NextRequest, NextResponse } from "next/server"
import { fail, getClassAccess, isId, plain, text } from "@/lib/classes"
import ClassAssignment from "@/lib/models/ClassAssignment"
import ClassSubmission from "@/lib/models/ClassSubmission"

type Ctx = { params: Promise<{ classId: string; assignmentId: string }> }

/** Багш: дүн тавих эсвэл засуулахаар буцаах */
export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const { classId, assignmentId } = await params
    const a = await getClassAccess(classId, "teacher")
    if (a.error) return a.error
    const body = await request.json()
    if (!isId(assignmentId) || !isId(body.userId)) return fail("Даалгавар олдсонгүй", 404)
    const assignment: any = await ClassAssignment.findOne({ _id: assignmentId, classId }).lean()
    if (!assignment) return fail("Даалгавар олдсонгүй", 404)

    const feedback = text(body.feedback, 3000)
    let set: Record<string, unknown>
    if (body.returned === true) set = { status: "returned", score: null, feedback }
    else {
      const score = body.score === "" || body.score == null ? NaN : Number(body.score)
      if (!(score >= 0 && score <= assignment.maxScore)) return fail(`Оноо 0–${assignment.maxScore} хооронд байна`)
      set = { status: "graded", score, feedback }
    }
    const submission = await ClassSubmission.findOneAndUpdate({ assignmentId, classId, userId: body.userId }, { $set: set }, { new: true })
    if (!submission) return fail("Сурагч ажлаа илгээгээгүй байна", 404)
    return NextResponse.json(plain({ submission }))
  } catch (error) {
    console.error("Grade error:", error)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}
