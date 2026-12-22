"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { ArrowRight, CalendarDays, MapPin, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { enrollmentLabel, type WeeklySlot } from "@/lib/class-utils"
import { call, fmtDate, panel, Pill, primary, weeklyText } from "@/components/classes/ui"

type Card = {
  _id: string; name: string; program: string; startDate: string; endDate: string
  weekly: WeeklySlot[]; room: string; price: number; teachers: string[]; status?: string
}

export default function MyClassesPage() {
  const [data, setData] = useState<{ teaching: Card[]; enrolled: Card[]; open: Card[] } | null>(null)
  const [error, setError] = useState("")
  const [contracts, setContracts] = useState<{ _id: string; number: string; programTitle: string; status: string; payments: { n: number; total: number; status: string; dueDate: string }[] }[]>([])
  const [busy, setBusy] = useState("")

  const load = async () => {
    const r = await call("/api/classes")
    if (r.ok) setData(r.data)
    else setError(r.message)
  }
  useEffect(() => {
    load()
    call("/api/contracts").then((r) => r.ok && setContracts(r.data.contracts))
  }, [])

  const enroll = async (id: string) => {
    setBusy(id)
    setError("")
    const r = await call(`/api/classes/${id}/enroll`, "POST")
    if (!r.ok) setError(r.message)
    await load()
    setBusy("")
  }

  const card = (c: Card, action: React.ReactNode) => (
    <div key={c._id} className={`${panel} flex flex-col gap-3`}>
      <div>
        <h3 className="text-lg font-bold text-foreground">{c.name}</h3>
        {c.program && c.program !== c.name && <p className="text-sm text-muted-foreground">{c.program}</p>}
      </div>
      <div className="space-y-1.5 text-sm text-muted-foreground">
        <p className="flex gap-2"><CalendarDays className="h-4 w-4 mt-0.5 shrink-0 text-[#FF344A]" /><span>{fmtDate(c.startDate)} – {fmtDate(c.endDate)}<br />{weeklyText(c.weekly)}</span></p>
        {c.room && <p className="flex gap-2"><MapPin className="h-4 w-4 mt-0.5 shrink-0 text-[#FF344A]" />{c.room}</p>}
        {c.teachers.length > 0 && <p className="flex gap-2"><User className="h-4 w-4 mt-0.5 shrink-0 text-[#FF344A]" />{c.teachers.join(", ")}</p>}
      </div>
      <div className="mt-auto pt-2">{action}</div>
    </div>
  )
  const openButton = (c: Card) => (
    <Button asChild className={primary}><Link href={`/classes/${c._id}`}>Анги руу орох <ArrowRight className="h-4 w-4 ml-2" /></Link></Button>
  )
  const section = (title: string, cards: React.ReactNode[]) =>
    cards.length > 0 && (
      <section className="mt-10">
        <h2 className="text-xl font-bold text-foreground mb-4">{title}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{cards}</div>
      </section>
    )

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="text-3xl font-extrabold text-foreground">Миний анги</h1>
      {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
      {!data ? (
        !error && <p className="mt-6 text-muted-foreground">Ачаалж байна...</p>
      ) : (
        <>
          {contracts.filter((c) => c.status !== "cancelled").map((c) => {
            const next = c.payments.find((p) => p.status === "unpaid")
            return (
              <Link key={c._id} href={`/contracts/${c._id}`} className={`${panel} mt-6 flex flex-wrap items-center justify-between gap-2 hover:border-[#FF344A]`}>
                <span className="text-foreground"><b>{c.programTitle}</b> · гэрээ {c.number}</span>
                {next ? <Pill tone="yellow">{next.n === 1 ? "Эхний төлбөр" : `${fmtDate(next.dueDate)} хүртэл`}: {next.total.toLocaleString("en-US")}₮</Pill> : <Pill tone="green">Бүрэн төлсөн</Pill>}
              </Link>
            )
          })}
          {section("Миний заадаг ангиуд", data.teaching.map((c) => card(c, openButton(c))))}
          {section(
            "Миний суралцдаг ангиуд",
            data.enrolled.map((c) =>
              card(c, c.status === "active" ? openButton(c) : (
                <div className="space-y-2">
                  <Pill tone={c.status === "pending" ? "yellow" : "gray"}>{enrollmentLabel[c.status || ""]}</Pill>
                  {c.status === "pending" && <p className="text-sm text-muted-foreground">Төлбөрөө төлж, админ баталсны дараа анги нээгдэнэ.</p>}
                </div>
              ))
            )
          )}
          {section(
            "Элсэлт нээлттэй",
            data.open.map((c) =>
              card(c, (
                <div className="flex items-center justify-between gap-3">
                  <span className="font-bold text-foreground">{c.price > 0 ? `${c.price.toLocaleString("en-US")}₮` : ""}</span>
                  <Button className={primary} disabled={busy === c._id} onClick={() => enroll(c._id)}>Элсэх хүсэлт илгээх</Button>
                </div>
              ))
            )
          )}
          {!data.teaching.length && !data.enrolled.length && !data.open.length && (
            <p className="mt-6 text-muted-foreground">Одоогоор элсэлт нээлттэй анги алга.</p>
          )}
        </>
      )}
    </div>
  )
}
