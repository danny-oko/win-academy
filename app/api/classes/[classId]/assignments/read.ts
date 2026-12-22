import { text } from "@/lib/classes"
import { safeUrl } from "@/lib/class-utils"

/** Багшийн формыг шалгана. Алдаа бол текст буцаана. */
export function readAssignment(body: any) {
  const title = text(body?.title, 200)
  if (!title) return "Даалгаврын нэр оруулна уу"
  const dueAt = new Date(body?.dueAt)
  if (Number.isNaN(dueAt.getTime())) return "Дуусах хугацаа оруулна уу"
  const link = text(body?.link, 2000) ? safeUrl(body.link) : ""
  if (text(body?.link) && !link) return "Холбоос https:// гэж эхэлсэн байх ёстой"
  const maxScore = Number(body?.maxScore)
  if (!(maxScore > 0 && maxScore <= 1000)) return "Дээд оноо 1–1000 хооронд байна"
  return { title, description: text(body?.description), link, dueAt, maxScore }
}
