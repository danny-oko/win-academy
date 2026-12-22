import mongoose from "mongoose"
import { auth } from "@/auth"
import dbConnect from "@/lib/mongoose"
import CourseAccess from "@/lib/models/CourseAccess"
import User from "@/lib/models/User"

/**
 * Нэвтэрсэн хэрэглэгч тухайн онлайн курсийг үзэх эрхтэй эсэх.
 * /learn хуудасны шалгалттай ижил дүрэм (хуучин бүртгэлд userId нь имэйл байж болно).
 */
export async function viewerHasCourse(courseId: string): Promise<boolean> {
  if (!mongoose.Types.ObjectId.isValid(courseId)) return false
  const session = await auth()
  if (!session?.user?.email) return false

  await dbConnect()
  const user = await User.findOne({ email: session.user.email }).select("_id email").lean<any>()
  if (!user) return false

  const access = await CourseAccess.findOne({
    userId: { $in: [user._id.toString(), user.email] },
    courseId: new mongoose.Types.ObjectId(courseId),
    hasAccess: true,
  })
    .select("_id")
    .lean()
  return !!access
}

/** Курсийн нээлттэй мэдээлэл: видео холбоос, хичээлийн материал, даалгаврыг хасна. */
export function publicCourse(course: any) {
  return {
    ...course,
    modules: (course.modules || []).map((m: any) => ({
      ...m,
      topics: (m.topics || []).map(({ videoUrl, materials, assignments, ...topic }: any) => topic),
    })),
  }
}

/** Хичээлийн жагсаалтад нээлттэй харуулах талбарууд. Видео, материал, агуулга ОРОХГҮЙ. */
export function publicLesson(lesson: any) {
  return {
    _id: String(lesson._id),
    courseId: String(lesson.courseId),
    subcourseId: String(lesson.subcourseId),
    title: lesson.title,
    titleMn: lesson.titleMn,
    slug: lesson.slug,
    type: lesson.type,
    description: lesson.description,
    descriptionMn: lesson.descriptionMn,
    order: lesson.order,
    duration: lesson.video?.duration || lesson.durationSec || 0,
    videoStatus: lesson.videoUrl ? "ready" : lesson.video?.status || "processing",
    videoUrl: null,
  }
}
