import { NextRequest, NextResponse } from "next/server"
import { fail, getClassAccess, plain, userName } from "@/lib/classes"
import ClassSession from "@/lib/models/ClassSession"
import ClassAssignment from "@/lib/models/ClassAssignment"
import ClassSubmission from "@/lib/models/ClassSubmission"
import ClassEnrollment from "@/lib/models/ClassEnrollment"
import User from "@/lib/models/User"

export const dynamic = "force-dynamic"
type Ctx = { params: Promise<{ classId: string }> }

export async function GET(_req: NextRequest, { params }: Ctx) {
  try {
    const { classId } = await params
    const a = await getClassAccess(classId)
    if (a.error) return a.error
    const { cls, viewer, role } = a

    const [sessions, assignments, teachers] = await Promise.all([
      ClassSession.find({ classId }).sort({ date: 1, start: 1 }).lean(),
      ClassAssignment.find({ classId }).sort({ dueAt: -1 }).lean(),
      User.find({ _id: { $in: cls.teacherIds } }).select("fullName firstName lastName").lean(),
    ])
    const info = {
      _id: cls._id, name: cls.name, program: cls.program, startDate: cls.startDate, endDate: cls.endDate,
      weekly: cls.weekly, room: cls.room, teachers: (teachers as any[]).map(userName),
    }

    if (role === "teacher") {
      const [enrollments, submissions] = await Promise.all([
        ClassEnrollment.find({ classId, status: "active" }).select("userId").lean(),
        ClassSubmission.find({ classId }).lean(),
      ])
      const users: any[] = await User.find({ _id: { $in: (enrollments as any[]).map((e) => e.userId) } })
        .select("fullName firstName lastName email phoneNumber phone")
        .lean()
      const students = users
        .map((u) => ({ _id: u._id, name: userName(u), email: u.email, phone: u.phoneNumber || u.phone || "" }))
        .sort((x, y) => x.name.localeCompare(y.name, "mn"))
      return NextResponse.json(plain({ role, class: info, sessions, assignments, submissions, students }))
    }

    // Сурагчид зөвхөн өөрийнх нь ирц, илгээлт харагдана
    const [submissions, enrollment] = await Promise.all([
      ClassSubmission.find({ classId, userId: viewer.id }).lean(),
      ClassEnrollment.findOne({ classId, userId: viewer.id }).select("paidAmount").lean(),
    ])
    const own = (sessions as any[]).map(({ attendance, ...s }) => ({
      ...s,
      attendance: (attendance || []).filter((r: any) => String(r.userId) === viewer.id),
    }))
    return NextResponse.json(
      plain({
        role, class: info, sessions: own, assignments, submissions, students: [],
        payment: { price: cls.price || 0, paid: (enrollment as any)?.paidAmount || 0 },
      })
    )
  } catch (error) {
    console.error("Class detail error:", error)
    return fail("Мэдээлэл ачаалахад алдаа гарлаа", 500)
  }
}
