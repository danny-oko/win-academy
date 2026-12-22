import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { CalendarDays, Clock, MapPin, Phone, CheckCircle2, BookOpen, ChevronLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import EnrollBox from "./EnrollBox"
import { getPublishedProgram, getEnrollmentState } from "@/lib/in-person"
import {
  academyContact,
  getProgramStatus,
  programStatusLabel,
  formatMnDate,
  formatPrice,
} from "@/lib/data/in-person-programs"

export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const p = await getPublishedProgram(slug)
  if (!p) return { title: "Хөтөлбөр олдсонгүй" }
  return {
    title: `${p.title} — Танхимын сургалт`,
    description: p.tagline,
    openGraph: { title: p.title, description: p.tagline, images: [p.image] },
  }
}

export default async function InPersonProgramPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const p = await getPublishedProgram(slug)
  if (!p) notFound()

  const status = getProgramStatus(p)
  const enrollment = await getEnrollmentState(p)
  const firstPhone = academyContact.phones[0]

  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="relative bg-[#111111] text-white overflow-hidden">
        {p.image && <img src={p.image} alt="" className="absolute inset-0 w-full h-full object-cover opacity-25" />}
        <div className="absolute inset-0 bg-gradient-to-r from-[#111111] via-[#111111]/85 to-transparent" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <Link href="/in-person" className="flex w-fit items-center text-sm text-gray-300 hover:text-white mb-6">
            <ChevronLeft className="h-4 w-4 mr-1" /> Танхимын сургалтууд
          </Link>
          <span className="inline-block rounded-full bg-[#FF344A] px-3 py-1 text-xs font-semibold mb-4">
            {programStatusLabel[status]}
          </span>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight max-w-3xl">{p.title}</h1>
          <p className="mt-4 text-xl text-gray-300 max-w-2xl">{p.tagline}</p>
          <div className="mt-8 grid sm:grid-cols-3 gap-4 max-w-3xl text-sm">
            <div className="rounded-xl bg-white/10 backdrop-blur p-4">
              <CalendarDays className="h-5 w-5 text-[#FF344A] mb-2" />
              <p className="font-semibold">{formatMnDate(p.startDate)} эхэлнэ</p>
              <p className="text-gray-300">{formatMnDate(p.endDate)} хүртэл · {p.duration}</p>
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur p-4">
              <Clock className="h-5 w-5 text-[#FF344A] mb-2" />
              {p.schedule.map((s) => (
                <p key={s.day}><span className="font-semibold">{s.day}</span> <span className="text-gray-300">{s.time}</span></p>
              ))}
            </div>
            <div className="rounded-xl bg-white/10 backdrop-blur p-4">
              <MapPin className="h-5 w-5 text-[#FF344A] mb-2" />
              <p className="font-semibold">Танхим</p>
              <p className="text-gray-300">{academyContact.addressShort}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid lg:grid-cols-3 gap-12">
        <div className="lg:col-span-2 space-y-16">
          {/* Intro */}
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-4">Сургалтын тухай</h2>
            <p className="text-lg text-muted-foreground leading-relaxed">{p.description}</p>
            <div className="mt-6 flex flex-wrap gap-2">
              {p.tools.map((t) => (
                <span key={t} className="rounded-full border border-[#FF344A]/30 bg-[#FF344A]/5 px-3 py-1 text-sm font-medium text-foreground">{t}</span>
              ))}
            </div>
          </section>

          {/* Outcomes */}
          {p.outcomes?.length > 0 && (
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">Төгсөхдөө юу хийж чаддаг болох вэ</h2>
            <ul className="grid sm:grid-cols-2 gap-4">
              {p.outcomes.map((o) => (
                <li key={o} className="flex gap-3 rounded-xl bg-muted/60 p-4">
                  <CheckCircle2 className="h-5 w-5 text-[#FF344A] shrink-0 mt-0.5" />
                  <span className="text-foreground">{o}</span>
                </li>
              ))}
            </ul>
          </section>
          )}

          {/* Roadmap */}
          {p.roadmap?.length > 0 && (
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-2">Хөтөлбөр</h2>
            <p className="text-muted-foreground mb-8">{[p.sessionFormat, p.lessonCount].filter(Boolean).join(" · ")}</p>
            <ol className="relative border-l-2 border-[#FF344A]/30 ml-3 space-y-10">
              {p.roadmap.map((m) => (
                <li key={m.label} className="pl-8 relative">
                  <span className="absolute -left-[11px] top-1 h-5 w-5 rounded-full bg-[#FF344A] ring-4 ring-background" />
                  <p className="text-sm font-bold italic text-[#FF344A] uppercase tracking-wider">{m.label}</p>
                  <h3 className="text-xl font-bold text-foreground mt-1">{m.title}</h3>
                  <ul className="mt-3 space-y-1.5 text-muted-foreground">
                    {m.topics.map((t) => (
                      <li key={t} className="flex gap-2"><span className="text-[#FF344A]">•</span>{t}</li>
                    ))}
                  </ul>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {m.deliverables.map((d) => (
                      <span key={d} className="inline-flex items-center gap-1.5 rounded-md bg-foreground text-background px-2.5 py-1 text-xs font-medium">
                        <BookOpen className="h-3.5 w-3.5" />{d}
                      </span>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </section>
          )}

          {/* Benefits */}
          {p.benefits?.length > 0 && (
          <section>
            <h2 className="text-3xl font-bold text-foreground mb-6">Давуу талууд</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {p.benefits.map((b, i) => (
                <div key={b.title} className="rounded-2xl border border-border p-6">
                  <p className="text-3xl font-extrabold italic text-[#FF344A]">0{i + 1}</p>
                  <h3 className="mt-2 font-bold text-lg text-foreground">{b.title}</h3>
                  <p className="mt-1 text-muted-foreground">{b.description}</p>
                </div>
              ))}
            </div>
          </section>
          )}

          {/* Instructor */}
          {p.instructor?.name && (
            <section>
              <h2 className="text-3xl font-bold text-foreground mb-6">Сургагч багш</h2>
              <div className="rounded-2xl bg-muted/60 p-6 lg:p-8">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 rounded-full bg-[#FF344A] text-white flex items-center justify-center text-xl font-bold">
                    {p.instructor.name.replace(/^.*?\.\s*/, "").charAt(0)}
                  </div>
                  <div>
                    <p className="text-xl font-bold text-foreground">{p.instructor.name}</p>
                    <p className="text-muted-foreground">{p.instructor.role}</p>
                  </div>
                </div>
                <p className="mt-4 text-muted-foreground leading-relaxed">{p.instructor.bio}</p>
                <div className="mt-6 grid grid-cols-3 gap-4">
                  {(p.instructor.highlights || []).map((h) => (
                    <div key={h.label}>
                      <p className="text-2xl lg:text-3xl font-extrabold text-foreground">{h.value}</p>
                      <p className="text-xs lg:text-sm text-muted-foreground">{h.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>

        {/* Sticky enrol card */}
        <aside className="lg:col-span-1">
          <div className="space-y-6 [@media(min-width:1024px)_and_(min-height:1040px)]:sticky [@media(min-width:1024px)_and_(min-height:1040px)]:top-24">
          <div className="rounded-2xl border-2 border-[#FF344A] p-6 bg-card shadow-lg">
            <p className="text-sm text-muted-foreground">Сургалтын төлбөр</p>
            <p className="text-4xl font-extrabold text-foreground mt-1">{formatPrice(p.price)}</p>
            {!!p.fullPrice && p.fullPrice < p.price && (
              <p className="mt-3 rounded-lg border-2 border-[#22C55E] px-3 py-2.5 text-sm font-medium text-foreground">
                Бүтнээр урьдчилж төлбөл <span className="text-lg font-extrabold whitespace-nowrap text-[#15803D] dark:text-[#4ADE80]">{formatPrice(p.fullPrice)}</span>
              </p>
            )}
            {p.installment && (
              <p className="mt-2 text-sm text-muted-foreground">
                эсвэл сар бүр <span className="font-semibold text-foreground">{formatPrice(p.installment.amount)}</span> ×{" "}
                {p.installment.months} сар хувааж төлнө
              </p>
            )}
            <hr className="my-6 border-border" />
            <ul className="space-y-3 text-sm">
              <li className="flex justify-between"><span className="text-muted-foreground">Эхлэх</span><span className="font-semibold">{formatMnDate(p.startDate)}</span></li>
              <li className="flex justify-between"><span className="text-muted-foreground">Дуусах</span><span className="font-semibold">{formatMnDate(p.endDate)}</span></li>
              <li className="flex justify-between"><span className="text-muted-foreground">Хэлбэр</span><span className="font-semibold">Танхим</span></li>
            </ul>
            {enrollment.vat && <p className="mt-2 text-xs text-muted-foreground">Үнэ дээр НӨАТ 10% нэмэгдэнэ.</p>}
            {status !== "finished" ? (
              <a href={`tel:${firstPhone.replace(/-/g, "")}`} className="block mt-6">
                <Button
                  variant={enrollment.open ? "outline" : "default"}
                  className={`w-full py-6 text-base ${enrollment.open ? "" : "bg-[#FF344A] hover:bg-[#E02A3C] text-white"}`}
                >
                  <Phone className="mr-2 h-4 w-4" /> Бүртгүүлэх: {firstPhone}
                </Button>
              </a>
            ) : (
              <p className="mt-6 text-center text-sm text-muted-foreground">Энэ анги дууссан. Дараагийн ангийн талаар утсаар лавлана уу.</p>
            )}
            <p className="mt-4 text-xs text-center text-muted-foreground">
              Бусад утас: {academyContact.phones.slice(1).join(", ")}
            </p>
          </div>
          {status !== "finished" && (
            <EnrollBox
              slug={p.slug}
              open={enrollment.open}
              months={p.installment?.months}
              hasFullPrice={!!p.fullPrice && p.fullPrice < p.price}
              phone={firstPhone}
            />
          )}
          </div>
        </aside>
      </div>
    </div>
  )
}
