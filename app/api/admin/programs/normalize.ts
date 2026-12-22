import { slugify } from "@/lib/admin-api-auth"

const str = (v: unknown) => (typeof v === "string" ? v.trim() : "")
const strList = (v: unknown) => (Array.isArray(v) ? v.map(str).filter(Boolean) : [])
const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v)

/** Админ формоос ирсэн өгөгдлийг шалгаж, хадгалах хэлбэрт оруулна. Алдаа бол string буцаана. */
export function normalizeProgram(body: any): Record<string, unknown> | string {
  const title = str(body.title)
  if (!title) return "Хөтөлбөрийн нэр оруулна уу"
  const startDate = str(body.startDate)
  const endDate = str(body.endDate)
  if (!isDate(startDate) || !isDate(endDate)) return "Эхлэх, дуусах огноог оруулна уу"
  if (endDate < startDate) return "Дуусах огноо эхлэх огнооноос өмнө байна"

  const installmentAmount = Number(body.installment?.amount) || 0
  const installmentMonths = Number(body.installment?.months) || 0

  const instructorName = str(body.instructor?.name)

  return {
    title,
    slug: slugify(str(body.slug) || title),
    tagline: str(body.tagline),
    description: str(body.description),
    image: str(body.image),
    duration: str(body.duration),
    startDate,
    endDate,
    schedule: (Array.isArray(body.schedule) ? body.schedule : [])
      .map((s: any) => ({ day: str(s?.day), time: str(s?.time) }))
      .filter((s: any) => s.day || s.time),
    sessionFormat: str(body.sessionFormat),
    lessonCount: str(body.lessonCount),
    price: Math.max(0, Math.round(Number(body.price) || 0)),
    fullPrice: Math.max(0, Math.round(Number(body.fullPrice) || 0)),
    classId: /^[a-f\d]{24}$/i.test(str(body.classId)) ? str(body.classId) : null,
    installment: installmentAmount > 0 && installmentMonths > 0 ? { amount: installmentAmount, months: installmentMonths } : undefined,
    tools: strList(body.tools),
    outcomes: strList(body.outcomes),
    roadmap: (Array.isArray(body.roadmap) ? body.roadmap : [])
      .map((m: any) => ({
        label: str(m?.label),
        title: str(m?.title),
        topics: strList(m?.topics),
        deliverables: strList(m?.deliverables),
      }))
      .filter((m: any) => m.title || m.topics.length),
    instructor: instructorName
      ? {
          name: instructorName,
          role: str(body.instructor?.role),
          bio: str(body.instructor?.bio),
          highlights: (Array.isArray(body.instructor?.highlights) ? body.instructor.highlights : [])
            .map((h: any) => ({ value: str(h?.value), label: str(h?.label) }))
            .filter((h: any) => h.value),
        }
      : undefined,
    benefits: (Array.isArray(body.benefits) ? body.benefits : [])
      .map((b: any) => ({ title: str(b?.title), description: str(b?.description) }))
      .filter((b: any) => b.title),
    published: body.published !== false,
    order: Number(body.order) || 0,
  }
}
