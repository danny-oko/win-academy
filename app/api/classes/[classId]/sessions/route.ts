import { NextRequest, NextResponse } from "next/server"
import { fail, getClassAccess, plain, text } from "@/lib/classes"
import { isDate, isTime } from "@/lib/class-utils"
import ClassSession from "@/lib/models/ClassSession"

type Ctx = { params: Promise<{ classId: string }> }

/** Багш нэмэлт хичээл оруулах */
export async function POST(request: NextRequest, { params }: Ctx) {
  try {
    const { classId } = await params
    const a = await getClassAccess(classId, "teacher")
    if (a.error) return a.error
    const body = await request.json()
    if (!isDate(body.date) || !isTime(body.start) || !isTime(body.end) || body.end <= body.start)
      return fail("Огноо, цагаа зөв оруулна уу")
    if (await ClassSession.exists({ classId, date: body.date, start: body.start })) return fail("Энэ цагт хичээл бүртгэлтэй байна", 409)
    const session = await ClassSession.create({
      classId, date: body.date, start: body.start, end: body.end, topic: text(body.topic, 300), extra: true,
    })
    return NextResponse.json(plain({ session }), { status: 201 })
  } catch (error) {
    console.error("Create session error:", error)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}
