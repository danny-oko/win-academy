import { NextRequest, NextResponse } from "next/server"
import { fail, getViewer, isId } from "@/lib/classes"
import { todayUB } from "@/lib/class-utils"
import ClassGroup from "@/lib/models/ClassGroup"
import ClassEnrollment from "@/lib/models/ClassEnrollment"

type Ctx = { params: Promise<{ classId: string }> }

/** Элсэх хүсэлт. Админ баталтал ангийн мэдээлэл харагдахгүй. */
export async function POST(_req: NextRequest, { params }: Ctx) {
  try {
    const { classId } = await params
    const viewer = await getViewer()
    if (!viewer) return fail("Нэвтэрнэ үү", 401)
    if (!isId(classId)) return fail("Анги олдсонгүй", 404)
    const cls: any = await ClassGroup.findOne({ _id: classId, archived: false, enrollmentOpen: true, endDate: { $gte: todayUB() } }).lean()
    if (!cls) return fail("Энэ ангийн элсэлт хаагдсан байна", 409)
    if (cls.teacherIds.some((t: any) => String(t) === viewer.id)) return fail("Та энэ ангийн багш байна", 409)
    if (await ClassEnrollment.exists({ classId, userId: viewer.id })) return fail("Та хүсэлтээ аль хэдийн илгээсэн байна", 409)
    await ClassEnrollment.create({ classId, userId: viewer.id, status: "pending" })
    return NextResponse.json({ status: "pending" }, { status: 201 })
  } catch (error: any) {
    if (error?.code === 11000) return fail("Та хүсэлтээ аль хэдийн илгээсэн байна", 409)
    console.error("Enroll error:", error)
    return fail("Хүсэлт илгээхэд алдаа гарлаа", 500)
  }
}
