import Link from "next/link"
import type { Metadata } from "next"
import { CalendarDays, Clock, MapPin, Phone, Users, Sparkles, ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getPublishedPrograms } from "@/lib/in-person"
import {
  academyContact,
  getProgramStatus,
  programStatusLabel,
  formatMnDate,
  formatPrice,
} from "@/lib/data/in-person-programs"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Танхимын сургалт",
  description:
    "WIN Academy-ийн танхимын сургалтууд: хичээл эхлэх хуваарь, хөтөлбөр, төлбөр. Pearl Tower-т багштай нүүр тулан суралцаарай.",
}

const whyInPerson = [
  { icon: Users, title: "Багштай нүүр тулан", text: "Асуултаа шууд асууж, бүтээлдээ тэр дор нь шүүмж авна." },
  { icon: Sparkles, title: "Практик даалгавар", text: "Хичээл бүрийн хагас нь гар дээрх бодит ажил." },
  { icon: Clock, title: "Ажилтайгаа зэрэгцэн", text: "Орой болон амралтын өдөр хичээллэдэг хуваарь." },
]

export default async function InPersonPage() {
  const programs = (await getPublishedPrograms()).sort((a, b) => {
    // Дууссан ангиуд хамгийн сүүлд
    const fa = getProgramStatus(a) === "finished" ? 1 : 0
    const fb = getProgramStatus(b) === "finished" ? 1 : 0
    return fa - fb || a.startDate.localeCompare(b.startDate)
  })

  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#111111] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,52,74,0.35),transparent_55%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <p className="text-sm font-semibold tracking-[0.2em] text-[#FF344A] uppercase mb-4">Танхимын сургалт</p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight max-w-3xl">
            Багштайгаа хамт, <span className="italic text-[#FF344A]">танхимд</span> суралц.
          </h1>
          <p className="mt-6 text-lg text-gray-300 max-w-2xl">
            Улаанбаатар хотын төвд байрлах манай сургалтын танхимд онол, практикийг хослуулан, бодит бүтээлтэй
            төгсөөрэй.
          </p>
          <div className="mt-8 flex flex-wrap gap-4 text-sm text-gray-300">
            <span className="flex items-center gap-2"><MapPin className="h-4 w-4 text-[#FF344A]" />{academyContact.addressShort}</span>
            <span className="flex items-center gap-2"><Phone className="h-4 w-4 text-[#FF344A]" />{academyContact.phones.join(", ")}</span>
          </div>
        </div>
      </section>

      {/* Upcoming schedule */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-10">
            <h2 className="text-3xl lg:text-4xl font-bold text-foreground">Хичээл эхлэх хуваарь</h2>
            <p className="mt-2 text-muted-foreground">Удахгүй эхлэх болон явагдаж буй ангиуд</p>
          </div>

          {programs.length === 0 ? (
            <p className="text-muted-foreground">Одоогоор нээлттэй анги алга. Удахгүй шинэ анги зарлана.</p>
          ) : (
            <div className="grid gap-8">
              {programs.map((p) => {
                const status = getProgramStatus(p)
                return (
                  <article
                    key={p.slug}
                    className="grid lg:grid-cols-5 rounded-2xl border border-border overflow-hidden bg-card shadow-sm hover:shadow-lg transition-shadow"
                  >
                    <div className="lg:col-span-2 relative min-h-56">
                      <img src={p.image} alt={p.title} className="absolute inset-0 w-full h-full object-cover" />
                      <span
                        className={`absolute top-4 left-4 rounded-full px-3 py-1 text-xs font-semibold ${
                          status === "upcoming"
                            ? "bg-[#FF344A] text-white"
                            : status === "running"
                              ? "bg-white text-gray-900"
                              : "bg-gray-700 text-white"
                        }`}
                      >
                        {programStatusLabel[status]}
                      </span>
                    </div>
                    <div className="lg:col-span-3 p-6 lg:p-8 flex flex-col">
                      <h3 className="text-2xl lg:text-3xl font-bold text-foreground">{p.title}</h3>
                      <p className="mt-2 text-muted-foreground">{p.tagline}</p>

                      <dl className="mt-6 grid sm:grid-cols-2 gap-4 text-sm">
                        <div className="flex gap-3">
                          <CalendarDays className="h-5 w-5 text-[#FF344A] shrink-0" />
                          <div>
                            <dt className="font-semibold text-foreground">Хугацаа</dt>
                            <dd className="text-muted-foreground">
                              {formatMnDate(p.startDate)} – {formatMnDate(p.endDate)} ({p.duration})
                            </dd>
                          </div>
                        </div>
                        <div className="flex gap-3">
                          <Clock className="h-5 w-5 text-[#FF344A] shrink-0" />
                          <div>
                            <dt className="font-semibold text-foreground">Хичээллэх өдөр</dt>
                            <dd className="text-muted-foreground">
                              {p.schedule.map((s) => (
                                <span key={s.day} className="block">{s.day} {s.time}</span>
                              ))}
                            </dd>
                          </div>
                        </div>
                      </dl>

                      <div className="mt-6 flex flex-wrap gap-2">
                        {p.tools.map((t) => (
                          <span key={t} className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">{t}</span>
                        ))}
                      </div>

                      <div className="mt-auto pt-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div>
                          <p className="text-sm text-muted-foreground">Сургалтын төлбөр</p>
                          <p className="text-3xl font-extrabold text-[#FF344A]">{formatPrice(p.price)}</p>
                          {p.installment && (
                            <p className="text-sm text-muted-foreground">
                              Сар бүр {formatPrice(p.installment.amount)} хувааж төлөх боломжтой
                            </p>
                          )}
                        </div>
                        <Link href={`/in-person/${p.slug}`}>
                          <Button className="bg-[#FF344A] hover:bg-[#E02A3C] text-white px-6">
                            Хөтөлбөр харах <ArrowRight className="ml-2 h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Why in-person */}
      <section className="py-16 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold text-foreground mb-10">Яагаад танхимд?</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {whyInPerson.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl bg-card border border-border p-6">
                <div className="h-11 w-11 rounded-xl bg-[#FF344A]/10 flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5 text-[#FF344A]" />
                </div>
                <h3 className="font-semibold text-lg text-foreground">{title}</h3>
                <p className="mt-2 text-muted-foreground text-sm">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Location */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Сургалтын танхим</h2>
            <p className="mt-4 text-muted-foreground">{academyContact.address}</p>
            <div className="mt-6 space-y-2 text-foreground">
              {academyContact.phones.map((ph) => (
                <a key={ph} href={`tel:${ph.replace(/-/g, "")}`} className="flex items-center gap-2 hover:text-[#FF344A]">
                  <Phone className="h-4 w-4 text-[#FF344A]" /> {ph}
                </a>
              ))}
            </div>
          </div>
          <iframe
            src={academyContact.mapEmbed}
            className="w-full h-72 rounded-2xl border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            title="WIN Academy байршил"
          />
        </div>
      </section>
    </div>
  )
}
