import Link from "next/link"
import { ArrowRight, CreditCard, PenLine, UserRound } from "lucide-react"
import { Button } from "@/components/ui/button"

/** Үнийн хэсгийн доорх «Элсэх» хэсэг. open=false үед товчгүй, утсаар бүртгүүлэхийг санал болгоно. */
export default function EnrollBox({
  slug,
  open,
  months,
  hasFullPrice,
  phone,
}: {
  slug: string
  open: boolean
  months?: number
  hasFullPrice: boolean
  phone: string
}) {
  const steps = [
    { icon: UserRound, title: "Мэдээллээ бөглөх", text: "Бүртгэлээрээ нэвтэрч, нэр, регистр, утасны дугаараа оруулна." },
    { icon: PenLine, title: "Гэрээ байгуулах", text: "Сургалтын гэрээтэй танилцаж, утсан дээрээ гарын үсгээ зурна." },
    {
      icon: CreditCard,
      title: "Төлбөрөө төлөх",
      text: months
        ? `${hasFullPrice ? "Бүтнээр (хямдралтай)" : "Бүтнээр"} эсвэл ${months} хувааж, банкны аппаараа төлнө.`
        : "Банкны аппаараа төлнө.",
    },
  ]

  return (
    <section aria-labelledby="enroll-title" className="rounded-2xl border border-border bg-card p-6 shadow-lg">
      <div className="flex items-center justify-between gap-3">
        <h2 id="enroll-title" className="text-2xl font-extrabold text-foreground">Элсэх</h2>
        {!open && (
          <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">Удахгүй нээгдэнэ</span>
        )}
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        Танхимд ирэлгүйгээр гэрээгээ онлайнаар байгуулж, төлбөрөө төлөөд элсээрэй.
      </p>
      <ol className="mt-5 space-y-4">
        {steps.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FF344A]/10">
              <Icon className="h-4 w-4 text-[#FF344A]" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-foreground">{title}</p>
              <p className="text-sm text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      {open ? (
        <Button asChild className="mt-6 w-full bg-[#FF344A] hover:bg-[#E02A3C] text-white py-6 text-base">
          <Link href={`/enroll/${slug}`}>
            Онлайнаар элсэх <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </Button>
      ) : (
        <p className="mt-5 rounded-lg bg-muted px-3 py-2 text-sm text-foreground">
          Онлайн элсэлт нээгдтэл <span className="font-semibold">{phone}</span> дугаараар бүртгүүлээрэй.
        </p>
      )}
    </section>
  )
}
