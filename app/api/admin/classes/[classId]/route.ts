import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongoose"
import { fail, getClassStudents, isId, plain, requireClassAdmin, syncSessions } from "@/lib/classes"
import ClassGroup from "@/lib/models/ClassGroup"
import ClassSession from "@/lib/models/ClassSession"
import { readClass } from "../read"

type Ctx = { params: Promise<{ classId: string }> }

/** Ирцийн нэгтгэл (зөвхөн харах) */
export async function GET(request: NextRequest, { params }: Ctx) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    const { classId } = await params
    if (!isId(classId)) return fail("Анги олдсонгүй", 404)
    await dbConnect()
    if (!(await ClassGroup.exists({ _id: classId }))) return fail("Анги олдсонгүй", 404)
    const [sessions, students] = await Promise.all([
      ClassSession.find({ classId }).sort({ date: 1, start: 1 }).lean(),
      getClassStudents(classId),
    ])
    return NextResponse.json(plain({ sessions, students }))
  } catch (error) {
    console.error("Admin attendance error:", error)
    return fail("Мэдээлэл ачаалахад алдаа гарлаа", 500)
  }
}

/** Анги засах. Устгахын оронд «архивлана» — ирц, дүн алдагдахгүй. */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    const { classId } = await params
    if (!isId(classId)) return fail("Анги олдсонгүй", 404)
    await dbConnect()
    const data = await readClass(await request.json())
    if (typeof data === "string") return fail(data)
    const cls = await ClassGroup.findByIdAndUpdate(classId, { $set: data }, { new: true })
    if (!cls) return fail("Анги олдсонгүй", 404)
    await syncSessions(cls.toObject())
    return NextResponse.json(plain({ class: cls }))
  } catch (error) {
    console.error("Update class error:", error)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}
