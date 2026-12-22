import { isId, text } from "@/lib/classes"
import { isDate, isTime } from "@/lib/class-utils"
import User from "@/lib/models/User"

export async function readClass(body: any) {
  const name = text(body?.name, 200)
  if (!name) return "Ангийн нэр оруулна уу"
  if (!isDate(body.startDate) || !isDate(body.endDate)) return "Эхлэх, дуусах огноо оруулна уу"
  if (body.endDate < body.startDate) return "Дуусах огноо эхлэх огнооноос өмнө байна"
  const weekly = Array.isArray(body.weekly) ? body.weekly.map((w: any) => ({ weekday: Number(w?.weekday), start: w?.start, end: w?.end })) : []
  if (!weekly.length) return "Хичээллэх өдөр нэмнэ үү"
  for (const w of weekly)
    if (!(Number.isInteger(w.weekday) && w.weekday >= 0 && w.weekday <= 6) || !isTime(w.start) || !isTime(w.end) || w.end <= w.start)
      return "Хичээлийн эхлэх, дуусах цагаа шалгана уу"
  if (new Set(weekly.map((w: any) => `${w.weekday} ${w.start}`)).size !== weekly.length) return "Хуваарьт давхардсан цаг байна"
  const teacherIds = Array.from(new Set((Array.isArray(body.teacherIds) ? body.teacherIds : []).filter(isId))) as string[]
  if ((await User.countDocuments({ _id: { $in: teacherIds } })) !== teacherIds.length) return "Сонгосон багш олдсонгүй"
  return {
    name, program: text(body.program, 200), teacherIds, startDate: body.startDate, endDate: body.endDate, weekly,
    skipDates: (Array.isArray(body.skipDates) ? body.skipDates : []).filter(isDate).slice(0, 200),
    room: text(body.room, 200),
    capacity: Math.max(0, Math.floor(Number(body.capacity) || 0)),
    price: Math.max(0, Number(body.price) || 0),
    enrollmentOpen: body.enrollmentOpen !== false,
    archived: body.archived === true,
  }
}
