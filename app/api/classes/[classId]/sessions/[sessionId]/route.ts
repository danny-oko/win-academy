import { NextRequest, NextResponse } from "next/server"
import { fail, getClassAccess, isId, plain, text } from "@/lib/classes"
import { attendanceLabel, todayUB } from "@/lib/class-utils"
import ClassSession from "@/lib/models/ClassSession"
import ClassEnrollment from "@/lib/models/ClassEnrollment"

type Ctx = { params: Promise<{ classId: string; sessionId: string }> }

/** Багш: ирц, сэдэв, хичээл цуцлах */
export async function PUT(request: NextRequest, { params }: Ctx) {
  try {
    const { classId, sessionId } = await params
    const a = await getClassAccess(classId, "teacher")
    if (a.error) return a.error
    if (!isId(sessionId)) return fail("Хичээл олдсонгүй", 404)
    const session: any = await ClassSession.findOne({ _id: sessionId, classId })
    if (!session) return fail("Хичээл олдсонгүй", 404)

    const body = await request.json()
    if (typeof body.topic === "string") session.topic = text(body.topic, 300)
    if (typeof body.cancelled === "boolean") session.cancelled = body.cancelled
    if (Array.isArray(body.attendance)) {
      if (session.date > todayUB()) return fail("Болоогүй хичээлийн ирц бүртгэх боломжгүй")
      if (session.cancelled) return fail("Цуцалсан хичээлийн ирц бүртгэх боломжгүй")
      const active = new Set((await ClassEnrollment.find({ classId, status: "active" }).select("userId").lean()).map((e: any) => String(e.userId)))
      const rows = new Map<string, string>()
      for (const r of body.attendance)
        if (active.has(String(r?.userId)) && Object.hasOwn(attendanceLabel, String(r?.status))) rows.set(String(r.userId), r.status)
      // Ангиас гарсан сурагчийн хуучин ирцийг хадгална
      const kept = session.attendance.filter((r: any) => !active.has(String(r.userId))).map((r: any) => ({ userId: r.userId, status: r.status }))
      session.attendance = [...kept, ...Array.from(rows, ([userId, status]) => ({ userId, status }))]
    }
    await session.save()
    return NextResponse.json(plain({ session }))
  } catch (error) {
    console.error("Update session error:", error)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}
