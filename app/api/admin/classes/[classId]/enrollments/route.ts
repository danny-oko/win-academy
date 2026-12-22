import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongoose"
import { fail, isId, plain, requireClassAdmin } from "@/lib/classes"
import { enrollmentLabel } from "@/lib/class-utils"
import ClassGroup from "@/lib/models/ClassGroup"
import ClassEnrollment from "@/lib/models/ClassEnrollment"
import User from "@/lib/models/User"

type Ctx = { params: Promise<{ classId: string }> }

/** Сурагч нэмэх, хүсэлт батлах/татгалзах, төлсөн дүн бүртгэх */
export async function PUT(request: NextRequest, { params }: Ctx) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    const { classId } = await params
    const body = await request.json()
    if (!isId(classId) || !isId(body.userId)) return fail("Мэдээлэл дутуу байна")
    await dbConnect()
    const cls: any = await ClassGroup.findById(classId).lean()
    if (!cls) return fail("Анги олдсонгүй", 404)
    if (!(await User.exists({ _id: body.userId }))) return fail("Хэрэглэгч олдсонгүй", 404)

    const set: Record<string, unknown> = {}
    if (body.status !== undefined) {
      if (!Object.hasOwn(enrollmentLabel, String(body.status))) return fail("Буруу төлөв")
      if (body.status === "active") {
        if (cls.teacherIds.some((t: any) => String(t) === body.userId)) return fail("Энэ хүн тус ангийн багш байна", 409)
        const others = await ClassEnrollment.countDocuments({ classId, status: "active", userId: { $ne: body.userId } })
        if (cls.capacity > 0 && others >= cls.capacity) return fail(`Анги дүүрсэн байна (${cls.capacity} суудал)`, 409)
      }
      set.status = body.status
    }
    if (body.paidAmount !== undefined) {
      const paid = Number(body.paidAmount)
      if (!(paid >= 0)) return fail("Төлсөн дүн буруу байна")
      set.paidAmount = paid
    }
    if (!Object.keys(set).length) return fail("Өөрчлөх зүйл алга")
    const enrollment = await ClassEnrollment.findOneAndUpdate({ classId, userId: body.userId }, { $set: set }, { new: true, upsert: true })
    return NextResponse.json(plain({ enrollment }))
  } catch (error) {
    console.error("Enrollment update error:", error)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}
