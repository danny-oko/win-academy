import type { Metadata } from "next"
import { ArrowDown, Check, MapPin, Phone } from "lucide-react"
import { aiTraining, consultingPhone, marketingConsulting, type ConsultingArea } from "@/lib/data/consulting"

const description =
  "Маркетингийн менежментийн зөвлөх үйлчилгээ ба AI байгууллагын сургалт. Байгууллагын онцлогт тохируулна. Утас: 8811-8029."

export const metadata: Metadata = {
  title: "Консалтинг",
  description,
  alternates: { canonical: "https://winacademy.mn/consulting" },
  openGraph: {
    title: "Консалтинг | WIN Academy",
    description,
    url: "https://winacademy.mn/consulting",
    images: [{ url: "https://winacademy.mn/images/consulting/ai-organization-training.jpg", width: 1280, height: 720 }],
  },
}

const wrap = "max-w-7xl mx-auto px-4 sm:px-6 lg:px-8"

function CallButton({ label }: { label: string }) {
  return (
    <a
      href={`tel:${consultingPhone.replace("-", "")}`}
      className="inline-flex items-center gap-2 rounded-md bg-[#FF344A] hover:bg-[#E02A3C] text-white font-semibold px-6 py-3 transition-colors"
    >
      <Phone className="h-4 w-4 shrink-0" />
      <span>{label} <span className="whitespace-nowrap">{consultingPhone}</span></span>
    </a>
  )
}

function Intro({ s, flip }: { s: typeof marketingConsulting | typeof aiTraining; flip?: boolean }) {
  return (
    <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-start">
      <div className={flip ? "lg:order-2" : ""}>
        <h2 className="text-3xl lg:text-4xl font-bold text-foreground text-balance">{s.title}</h2>
        <p className="mt-4 text-xl font-semibold text-[#FF344A]">{s.lead}</p>
        <div className="mt-6 space-y-4 text-muted-foreground leading-relaxed">
          {s.intro.map((p) => <p key={p}>{p}</p>)}
        </div>
      </div>
      <img src={s.image} alt={s.imageAlt} className="w-full aspect-[4/3] object-cover rounded-2xl" />
    </div>
  )
}

function Areas({ title, areas }: { title: string; areas: ConsultingArea[] }) {
  return (
    <div className="mt-16">
      <h3 className="text-2xl font-bold text-foreground mb-6">{title}</h3>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {areas.map((a, i) => (
          <div key={a.title} className="rounded-2xl border border-border bg-card p-6">
            <span className="text-3xl font-extrabold italic text-[#FF344A]">0{i + 1}</span>
            <h4 className="mt-2 text-lg font-bold text-foreground">{a.title}</h4>
            <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
              {a.items.map((t) => (
                <li key={t} className="flex gap-3">
                  <Check className="h-4 w-4 mt-0.5 text-[#FF344A] shrink-0" />
                  {t}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}

function Points({ title, items }: { title: string; items: { title: string; text: string }[] }) {
  return (
    <div>
      <h3 className="text-2xl font-bold text-foreground mb-6">{title}</h3>
      <dl className="grid sm:grid-cols-2 gap-x-10 gap-y-6">
        {items.map((w) => (
          <div key={w.title} className="border-t border-border pt-4">
            <dt className="font-semibold text-foreground">{w.title}</dt>
            <dd className="mt-1 text-sm text-muted-foreground leading-relaxed">{w.text}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

function Closing({ title, text, motto, cta }: { title: string; text: string; motto: string; cta: string }) {
  return (
    <div className="mt-16 rounded-2xl bg-[#111111] text-white p-8 lg:p-10 grid lg:grid-cols-[1fr_auto] gap-6 lg:gap-12 items-center">
      <div>
        <h3 className="text-2xl font-bold">{title}</h3>
        <p className="mt-3 text-gray-300 leading-relaxed max-w-3xl">{text}</p>
        <p className="mt-4 font-semibold max-w-3xl">{motto}</p>
      </div>
      <div><CallButton label={cta} /></div>
    </div>
  )
}

export default function ConsultingPage() {
  return (
    <div className="bg-background">
      <section className="relative overflow-hidden bg-[#111111] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_20%,rgba(255,52,74,0.35),transparent_55%)]" />
        <div className={`relative ${wrap} py-16 lg:py-20`}>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight">Консалтинг</h1>
          <p className="mt-4 text-lg text-gray-300 max-w-2xl">
            Байгууллагад зориулсан маркетингийн зөвлөх үйлчилгээ ба AI сургалт.
          </p>
          <div className="mt-8"><CallButton label="Зөвлөгөө авах:" /></div>

          <div className="mt-12 grid md:grid-cols-2 gap-6">
            {[marketingConsulting, aiTraining].map((s) => (
              <a
                key={s.id}
                href={`#${s.id}`}
                className="group flex items-start justify-between gap-4 rounded-2xl border border-white/15 bg-white/5 hover:border-[#FF344A] p-6 transition-colors"
              >
                <span>
                  <span className="block text-xl font-bold">{s.title}</span>
                  <span className="block mt-2 text-gray-300">{s.lead}</span>
                </span>
                <ArrowDown className="h-5 w-5 mt-1 text-[#FF344A] shrink-0" />
              </a>
            ))}
          </div>
        </div>
      </section>

      <section id={marketingConsulting.id} className="scroll-mt-14 py-16 lg:py-20">
        <div className={wrap}>
          <Intro s={marketingConsulting} />
          <Areas title="Бидний санал болгох шийдлүүд" areas={marketingConsulting.areas} />
          <div className="mt-16 grid lg:grid-cols-3 gap-10 lg:gap-14">
            <div>
              <h3 className="text-2xl font-bold text-foreground mb-6">Бидний арга барил</h3>
              <p className="text-muted-foreground leading-relaxed">{marketingConsulting.approach}</p>
            </div>
            <div className="lg:col-span-2">
              <Points title="Яагаад WIN Academy гэж?" items={marketingConsulting.why} />
            </div>
          </div>
          <Closing title="Хамтран ажиллах" text={marketingConsulting.closing} motto={marketingConsulting.motto} cta="Холбогдох:" />
        </div>
      </section>

      <section id={aiTraining.id} className="scroll-mt-14 py-16 lg:py-20 bg-muted/50">
        <div className={wrap}>
          <Intro s={aiTraining} flip />
          <Areas title="Сургалтын үндсэн чиглэлүүд" areas={aiTraining.areas} />
          <div className="mt-16 grid lg:grid-cols-3 gap-10 lg:gap-14">
            <div>
              <h3 className="text-2xl font-bold text-foreground mb-6">Хэнд зориулагдсан бэ?</h3>
              <ul className="space-y-3 text-muted-foreground">
                {aiTraining.audience.map((t) => (
                  <li key={t} className="flex gap-3">
                    <Check className="h-4 w-4 mt-1 text-[#FF344A] shrink-0" />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:col-span-2">
              <Points title="Сургалтын онцлог" items={aiTraining.why} />
            </div>
          </div>
          <div className="mt-16 flex gap-5 rounded-2xl border border-border bg-card p-6 lg:p-8">
            <MapPin className="h-6 w-6 text-[#FF344A] shrink-0 mt-1" />
            <div>
              <h3 className="text-xl font-bold text-foreground">{aiTraining.onsite.title}</h3>
              <p className="mt-2 text-muted-foreground leading-relaxed max-w-4xl">{aiTraining.onsite.text}</p>
            </div>
          </div>
          <Closing title="Хамтдаа ажиллах шинэ арга барилыг бүтээе" text={aiTraining.closing} motto={aiTraining.motto} cta="Сургалт захиалах:" />
        </div>
      </section>
    </div>
  )
}
