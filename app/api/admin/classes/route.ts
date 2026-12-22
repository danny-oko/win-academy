import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongoose"
import { fail, plain, requireClassAdmin, syncSessions, userName } from "@/lib/classes"
import ClassGroup from "@/lib/models/ClassGroup"
import ClassEnrollment from "@/lib/models/ClassEnrollment"
import User from "@/lib/models/User"
import { readClass } from "./read"

/** Бүх анги, элсэлт, сонгох хэрэглэгчид */
export async function GET(request: NextRequest) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    await dbConnect()
    const [classes, enrollments, users] = await Promise.all([
      ClassGroup.find({}).sort({ archived: 1, startDate: -1 }).lean(),
      ClassEnrollment.find({}).sort({ createdAt: 1 }).lean(),
      User.find({}).select("fullName firstName lastName email phoneNumber phone").lean(),
    ])
    return NextResponse.json(
      plain({
        classes, enrollments,
        users: (users as any[]).map((u) => ({ _id: u._id, name: userName(u), email: u.email, phone: u.phoneNumber || u.phone || "" })),
      })
    )
  } catch (error) {
    console.error("Admin classes error:", error)
    return fail("Мэдээлэл ачаалахад алдаа гарлаа", 500)
  }
}

export async function POST(request: NextRequest) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    await dbConnect()
    const data = await readClass(await request.json())
    if (typeof data === "string") return fail(data)
    const cls = await ClassGroup.create(data)
    await syncSessions(cls.toObject())
    return NextResponse.json(plain({ class: cls }), { status: 201 })
  } catch (error) {
    console.error("Create class error:", error)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}
