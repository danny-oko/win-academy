import { NextResponse } from "next/server"
import { fail, getViewer, plain, userName } from "@/lib/classes"
import { todayUB } from "@/lib/class-utils"
import ClassGroup from "@/lib/models/ClassGroup"
import ClassEnrollment from "@/lib/models/ClassEnrollment"
import User from "@/lib/models/User"

export const dynamic = "force-dynamic"

/** Миний заадаг, суралцдаг болон элсэлт нээлттэй ангиуд */
export async function GET() {
  try {
    const viewer = await getViewer()
    if (!viewer) return fail("Нэвтэрнэ үү", 401)

    const [teaching, enrollments, open] = await Promise.all([
      ClassGroup.find({ teacherIds: viewer.id, archived: false }).sort({ startDate: -1 }).lean(),
      ClassEnrollment.find({ userId: viewer.id }).lean(),
      ClassGroup.find({ archived: false, enrollmentOpen: true, endDate: { $gte: todayUB() } }).sort({ startDate: 1 }).lean(),
    ])
    const mine: any[] = await ClassGroup.find({ _id: { $in: enrollments.map((e: any) => e.classId) } }).lean()
    const byId = new Map(mine.map((c) => [String(c._id), c]))

    const all = [...teaching, ...mine, ...open] as any[]
    const teachers: any[] = await User.find({ _id: { $in: all.flatMap((c) => c.teacherIds) } })
      .select("fullName firstName lastName")
      .lean()
    const names = new Map(teachers.map((t) => [String(t._id), userName(t)]))
    const card = (c: any) => ({
      _id: c._id, name: c.name, program: c.program, startDate: c.startDate, endDate: c.endDate,
      weekly: c.weekly, room: c.room, price: c.price,
      teachers: c.teacherIds.map((t: any) => names.get(String(t))).filter(Boolean),
    })

    const related = new Set([...teaching.map((c: any) => String(c._id)), ...enrollments.map((e: any) => String(e.classId))])
    return NextResponse.json(
      plain({
        teaching: teaching.map(card),
        enrolled: (enrollments as any[])
          .filter((e) => byId.has(String(e.classId)))
          .map((e) => ({ ...card(byId.get(String(e.classId))), status: e.status })),
        open: (open as any[]).filter((c) => !related.has(String(c._id))).map(card),
      })
    )
  } catch (error) {
    console.error("Classes list error:", error)
    return fail("Мэдээлэл ачаалахад алдаа гарлаа", 500)
  }
}
