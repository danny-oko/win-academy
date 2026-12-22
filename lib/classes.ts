import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import dbConnect from "@/lib/mongoose"
import User from "@/lib/models/User"
import ClassGroup from "@/lib/models/ClassGroup"
import ClassEnrollment from "@/lib/models/ClassEnrollment"
import ClassSession from "@/lib/models/ClassSession"
import { requireAdminRequest } from "@/lib/admin-api-auth"
import { buildSchedule } from "@/lib/class-utils"

export const fail = (message: string, status = 400) => NextResponse.json({ message }, { status })
export const plain = <T>(v: T): any => JSON.parse(JSON.stringify(v))
export const isId = (v: unknown): v is string => typeof v === "string" && /^[a-f\d]{24}$/i.test(v)
export const text = (v: unknown, max = 5000) => (typeof v === "string" ? v.trim().slice(0, max) : "")

export const userName = (u: any): string =>
  u?.fullName || `${u?.firstName || ""} ${u?.lastName || ""}`.trim() || u?.email || "Нэргүй"

/**
 * Сурагчдын мэдээлэл агуулдаг тул JWT_SECRET тохируулаагүй үед (код дахь ил анхны утгаар)
 * админ токен хүлээж авахгүй.
 */
export function requireClassAdmin(request: NextRequest) {
  if (!process.env.JWT_SECRET) return fail("Серверт JWT_SECRET тохируулаагүй байна", 503)
  return requireAdminRequest(request)
}

export async function getViewer(): Promise<{ id: string; name: string } | null> {
  const session = await auth()
  const email = session?.user?.email
  if (!email) return null
  await dbConnect()
  const u: any = await User.findOne({ email: email.toLowerCase() }).select("fullName firstName lastName email").lean()
  return u ? { id: String(u._id), name: userName(u) } : null
}

type Access =
  | { error: NextResponse }
  | { error?: undefined; cls: any; viewer: { id: string; name: string }; role: "teacher" | "student" }

/** Эрхийг хүсэлт бүрт өгөгдлийн сангаас шалгана — багш/сурагчийг хасмагц шууд хүчингүй болно. */
export async function getClassAccess(classId: string, need?: "teacher" | "student"): Promise<Access> {
  const viewer = await getViewer()
  if (!viewer) return { error: fail("Нэвтэрнэ үү", 401) }
  if (!isId(classId)) return { error: fail("Анги олдсонгүй", 404) }
  const cls: any = await ClassGroup.findById(classId).lean()
  if (!cls) return { error: fail("Анги олдсонгүй", 404) }

  let role: "teacher" | "student" | null = null
  if ((cls.teacherIds || []).some((t: any) => String(t) === viewer.id)) role = "teacher"
  else if (await ClassEnrollment.exists({ classId, userId: viewer.id, status: "active" })) role = "student"

  if (!role || (need && role !== need)) return { error: fail("Энэ ангид хандах эрхгүй байна", 403) }
  return { cls, viewer, role }
}

/**
 * Хуваарийг хичээлүүдтэй тааруулна. Ирц, сэдэв бүртгэсэн эсвэл гараар нэмсэн хичээлийг
 * хэзээ ч устгахгүй.
 */
export async function syncSessions(cls: any) {
  const wanted = buildSchedule(cls.startDate, cls.endDate, cls.weekly, cls.skipDates)
  const key = (s: any) => `${s.date} ${s.start}`
  const wantedMap = new Map(wanted.map((w) => [key(w), w]))
  const existing: any[] = await ClassSession.find({ classId: cls._id }).lean()

  const stale = existing.filter(
    (s) => !wantedMap.has(key(s)) && !s.extra && !s.topic && !s.cancelled && !s.attendance?.length
  )
  if (stale.length) await ClassSession.deleteMany({ _id: { $in: stale.map((s) => s._id) } })

  const have = new Map(existing.map((s) => [key(s), s]))
  const missing = wanted.filter((w) => !have.has(key(w)))
  if (missing.length) await ClassSession.insertMany(missing.map((m) => ({ ...m, classId: cls._id })))
  for (const w of wanted) {
    const s = have.get(key(w))
    if (s && s.end !== w.end) await ClassSession.updateOne({ _id: s._id }, { $set: { end: w.end } })
  }
}


/** Баталгаажсан сурагчид, нэрээр эрэмбэлсэн. Зөвхөн багш, админд буцаана. */
export async function getClassStudents(classId: string) {
  const enrollments: any[] = await ClassEnrollment.find({ classId, status: "active" }).select("userId").lean()
  const users: any[] = await User.find({ _id: { $in: enrollments.map((e) => e.userId) } })
    .select("fullName firstName lastName email phoneNumber phone")
    .lean()
  return users
    .map((u) => ({ _id: u._id, name: userName(u), email: u.email, phone: u.phoneNumber || u.phone || "" }))
    .sort((x, y) => x.name.localeCompare(y.name, "mn"))
}
