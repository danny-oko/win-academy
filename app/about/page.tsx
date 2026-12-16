import Link from "next/link"
import type { Metadata } from "next"
import { Target, Layers, Palette, Bot, Phone, Mail, MapPin } from "lucide-react"
import { Button } from "@/components/ui/button"
import { academyContact } from "@/lib/data/in-person-programs"

export const metadata: Metadata = {
  title: "Бидний тухай",
  description:
    "WIN Academy — график дизайн, дижитал маркетинг, хиймэл оюуны практик сургалт явуулдаг Монголын сургалтын төв.",
}

const values = [
  {
    icon: Target,
    title: "Ажилд бэлэн ур чадвар",
    text: "Хөтөлбөр бүр бодит ажлын байрны хэрэгцээнээс эхэлдэг. Суралцагч төгсөхдөө портфолиотой гарна.",
  },
  {
    icon: Layers,
    title: "Онол + практик",
    text: "Ойлголтоо эхлээд суурьтай болгоод, дараа нь программ дээр гараараа хийж бататгана.",
  },
  {
    icon: Palette,
    title: "Монгол өнгө аяс",
    text: "Монгол урлаг, хээ угалз, типографийг дизайны бүтээлдээ ашиглаж сурна.",
  },
  {
    icon: Bot,
    title: "AI-тай хамт",
    text: "Шинэ үеийн AI хэрэгслүүдийг ажлын өдөр тутмын хэрэгсэл болгон эзэмшинэ.",
  },
]

const directions = [
  { title: "График дизайн", text: "Photoshop, Illustrator, InDesign, брэнд, постер, сошиал дизайн" },
  { title: "Видео ба хөдөлгөөнт график", text: "Premiere Pro, After Effects, CapCut, рийл бичлэг" },
  { title: "Хиймэл оюун (AI)", text: "AI зураг, видео, контент, судалгаа" },
  { title: "Дижитал маркетинг", text: "Сошиал медиа маркетинг, борлуулалт, контент стратеги" },
]

export default function AboutPage() {
  return (
    <div className="bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <p className="text-sm font-semibold tracking-[0.2em] text-[#FF344A] uppercase mb-4">Бидний тухай</p>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight text-foreground">
              Суралц. <span className="italic text-[#FF344A]">Бүтээ.</span> Ажилд ор.
            </h1>
            <p className="mt-6 text-lg text-muted-foreground leading-relaxed">
              WIN Academy бол график дизайн, дижитал маркетинг, хиймэл оюуны чиглэлээр практикт суурилсан сургалт
              явуулдаг сургалтын төв. Бид Shillington, General Assembly зэрэг олон улсын дизайны сургуулиудын жишгийг
              Монгол суралцагчдад тохируулан, онлайн болон танхимын хэлбэрээр заадаг.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/in-person">
                <Button className="bg-[#FF344A] hover:bg-[#E02A3C] text-white px-6">Танхимын сургалт</Button>
              </Link>
              <Link href="/courses">
                <Button variant="outline" className="border-[#FF344A] text-[#FF344A] hover:bg-[#FF344A] hover:text-white px-6">
                  Онлайн сургалтууд
                </Button>
              </Link>
            </div>
          </div>
          <div className="relative">
            <img
              src="/images/student-learning.jpeg"
              alt="WIN Academy-д суралцаж буй суралцагчид"
              className="w-full h-[420px] object-cover rounded-3xl shadow-2xl"
            />
            <div className="absolute -bottom-6 -left-6 rounded-2xl bg-[#FF344A] text-white p-6 shadow-xl">
              <p className="text-4xl font-extrabold">120+</p>
              <p className="text-sm opacity-90">ажилд орсон суралцагч</p>
            </div>
          </div>
        </div>
      </section>

      {/* Mission */}
      <section className="py-16 bg-[#111111] text-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <p className="text-sm font-semibold tracking-[0.2em] text-[#FF344A] uppercase mb-4">Эрхэм зорилго</p>
          <p className="text-2xl sm:text-3xl font-bold leading-snug">
            Монгол залуу бүрийг дижитал эдийн засагт өрсөлдөх чадвартай, бүтээлч мэргэжилтэн болгох.
          </p>
        </div>
      </section>

      {/* Values */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-10">Бидний сургах арга</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {values.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-2xl border border-border p-6 bg-card">
                <div className="h-11 w-11 rounded-xl bg-[#FF344A]/10 flex items-center justify-center mb-4">
                  <Icon className="h-5 w-5 text-[#FF344A]" />
                </div>
                <h3 className="font-semibold text-lg text-foreground">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Directions */}
      <section className="py-16 bg-muted/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl lg:text-4xl font-bold text-foreground mb-10">Сургалтын чиглэлүүд</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {directions.map((d, i) => (
              <div key={d.title} className="flex gap-5 items-start rounded-2xl bg-card border border-border p-6">
                <span className="text-3xl font-extrabold italic text-[#FF344A]">0{i + 1}</span>
                <div>
                  <h3 className="font-bold text-lg text-foreground">{d.title}</h3>
                  <p className="text-muted-foreground text-sm mt-1">{d.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="text-3xl font-bold text-foreground">Холбоо барих</h2>
            <ul className="mt-6 space-y-4 text-foreground">
              <li className="flex gap-3"><MapPin className="h-5 w-5 text-[#FF344A] shrink-0" />{academyContact.address}</li>
              <li className="flex gap-3"><Phone className="h-5 w-5 text-[#FF344A] shrink-0" />{academyContact.phones.join(", ")}</li>
              <li className="flex gap-3"><Mail className="h-5 w-5 text-[#FF344A] shrink-0" />{academyContact.email}</li>
            </ul>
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
