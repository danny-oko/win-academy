"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Loader2, Printer } from "lucide-react"
import { Button } from "@/components/ui/button"
import { QRCodeDisplay } from "@/components/QRCodeDisplay"
import ContractPrint, { type ContractData } from "@/components/contracts/ContractPrint"
import { call, fmtDate, panel, Pill, primary } from "@/components/classes/ui"
import { formatDateTimeUB, todayUB } from "@/lib/class-utils"
import { money } from "@/lib/contract-utils"

type Invoice = { qrText: string; qrImage: string; urls: { name: string; description: string; link: string }[] }

export default function ContractPage() {
  const { id } = useParams<{ id: string }>()
  const [data, setData] = useState<{ contract: ContractData; qpay: boolean; bankInfo: string } | null>(null)
  const [pay, setPay] = useState<{ n: number; total: number; invoice: Invoice } | null>(null)
  const [error, setError] = useState("")
  const [msg, setMsg] = useState("")
  const [busy, setBusy] = useState(false)

  const load = useCallback(async (check = false) => {
    const r = await call(`/api/contracts/${id}${check ? "?check=1" : ""}`)
    if (r.ok) setData(r.data)
    else if (!check) setError(r.message)
    return r.ok ? (r.data.contract as ContractData) : null
  }, [id])
  useEffect(() => { load(true) }, [load])

  // Банкны аппаас буцаж ирэхэд болон нээлттэй байх хугацаанд төлбөрийг шалгана (10 минут)
  useEffect(() => {
    if (!pay) return
    let busyCheck = false
    const started = Date.now()
    const check = async () => {
      if (busyCheck || document.hidden) return
      busyCheck = true
      const c = await load(true)
      busyCheck = false
      if (c?.payments.find((p) => p.n === pay.n)?.status === "paid") {
        setPay(null)
        setMsg(`${pay.n}-р төлбөр амжилттай төлөгдлөө.`)
      } else if (Date.now() - started > 10 * 60 * 1000) clearInterval(t)
    }
    const t = setInterval(check, 5000)
    document.addEventListener("visibilitychange", check)
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", check) }
  }, [pay, load])

  if (!data) return <p className={`mx-auto max-w-3xl px-4 py-10 ${error ? "text-red-600" : "text-muted-foreground"}`}>{error || "Ачаалж байна..."}</p>
  const c = data.contract
  const due = c.payments.find((p) => p.status === "unpaid")
  const today = todayUB()

  const start = async () => {
    setBusy(true)
    setError("")
    setMsg("")
    const r = await call(`/api/contracts/${id}/pay`, "POST")
    if (r.ok) setPay(r.data)
    else { setError(r.message); await load() }
    setBusy(false)
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 print:max-w-none print:p-0">
      <div className="space-y-6 print:hidden">
        <div>
          <p className="text-sm text-muted-foreground">Гэрээ {c.number} · {formatDateTimeUB(c.signedAt)}</p>
          <h1 className="mt-1 text-3xl font-extrabold text-foreground">{c.programTitle}</h1>
          <div className="mt-2">
            {c.status === "active" ? <Pill tone="green">Элссэн</Pill> : c.status === "cancelled" ? <Pill tone="gray">Цуцлагдсан</Pill> : <Pill tone="yellow">Гэрээ байгуулагдсан, эхний төлбөр хүлээгдэж байна</Pill>}
          </div>
          {c.enrollNote && <p className="mt-2 text-sm text-foreground">Төлбөр тань бүртгэгдсэн. Ангийн суудлыг академи тантай холбогдож баталгаажуулна.</p>}
        </div>
        {msg && <p role="status" className="rounded-lg bg-green-100 p-3 text-green-900">{msg}</p>}

        <section className={panel}>
          <h2 className="font-bold text-foreground">Төлбөр</h2>
          <ul className="mt-3 divide-y divide-border">
            {c.payments.map((p) => (
              <li key={p.n} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <span className="text-foreground">{c.payments.length > 1 ? `${p.n}-р төлбөр` : "Бүтэн төлбөр"} <span className="text-muted-foreground">· {p.n === 1 ? "элсэхдээ" : `${fmtDate(p.dueDate)} хүртэл`}</span></span>
                <span className="flex items-center gap-3"><b className="text-foreground">{money(p.total)}</b>
                  {p.status === "paid" ? <Pill tone="green">Төлсөн</Pill> : c.status !== "cancelled" && p.n > 1 && p.dueDate < today ? <Pill tone="red">Хугацаа хэтэрсэн</Pill> : <Pill tone="gray">Төлөөгүй</Pill>}
                </span>
              </li>
            ))}
          </ul>
          {c.payments.some((p) => p.vat > 0) && <p className="text-xs text-muted-foreground">НӨАТ 10% орсон дүн.</p>}

          {due && c.status !== "cancelled" && !pay && (
            <div className="mt-4 space-y-3">
              {data.qpay && <Button size="lg" className={`w-full sm:w-auto ${primary}`} disabled={busy} onClick={start}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}QPay-ээр {money(due.total)} төлөх</Button>}
              {data.bankInfo && (
                <div className="rounded-lg bg-muted p-3 text-sm text-foreground">
                  <p className="font-semibold">{data.qpay ? "Эсвэл байгууллагын дансаар" : "Байгууллагын дансаар төлөх"}</p>
                  <p className="whitespace-pre-line">{data.bankInfo}</p>
                  <p className="mt-1">Гүйлгээний утга: <b>{c.number}-{due.n}</b>. Орсны дараа академи баталгаажуулна.</p>
                </div>
              )}
              {!data.qpay && !data.bankInfo && <p className="text-sm text-foreground">Төлбөр төлөхийн тулд академитай холбогдоно уу: 9016-6060, 9098-6060, 8811-8029.</p>}
            </div>
          )}
          {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}

          {pay && (
            <div className="mt-4 border-t border-border pt-4">
              <p className="font-semibold text-foreground">{money(pay.total)} · Банкны аппаа сонгоно уу</p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:hidden">
                {pay.invoice.urls.map((u) => <a key={u.link} href={u.link} className="flex min-h-12 items-center justify-center rounded-lg border border-border px-2 text-center text-sm font-medium text-foreground">{u.description || u.name}</a>)}
              </div>
              <div className="mt-4 text-center sm:text-left">
                <p className="mb-2 text-sm text-muted-foreground">Эсвэл QR кодыг банкны аппаараа уншуулна.</p>
                <QRCodeDisplay qrText={pay.invoice.qrText} qrImage={pay.invoice.qrImage} size={200} />
              </div>
              <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Төлсний дараа энэ хуудас өөрөө шинэчлэгдэнэ.</p>
              <Button variant="outline" size="sm" className="mt-3" onClick={() => setPay(null)}>Хаах</Button>
            </div>
          )}
        </section>

        <div className="flex flex-wrap gap-3">
          {c.status === "active" && !c.enrollNote && c.classId && <Button asChild className={primary}><Link href={`/classes/${c.classId}`}>Анги руу орох</Link></Button>}
          <Button variant="outline" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" /> Гэрээг PDF-ээр хадгалах / хэвлэх</Button>
        </div>
      </div>
      <div className="mt-8 rounded-xl border border-border bg-white p-6 print:m-0 print:border-0 print:p-0"><ContractPrint c={c} /></div>
    </div>
  )
}
