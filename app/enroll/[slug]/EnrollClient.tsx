"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import ContractBody from "@/components/contracts/ContractBody"
import SignaturePad from "@/components/contracts/SignaturePad"
import { call, field, fmtDate, labelCls, panel, primary, weeklyText } from "@/components/classes/ui"
import { todayUB, type WeeklySlot } from "@/lib/class-utils"
import { buildPayments, money, parseRegister, type PaymentRow, type Plan } from "@/lib/contract-utils"

type Info = { title: string; duration: string; startDate: string; endDate: string; weekly: WeeklySlot[]; price: number; fullPrice: number; vat: boolean; installments: boolean; contractId: string | null }
type Draft = { body: string; payments: PaymentRow[]; total: number; draftHash: string }

export default function EnrollClient({ slug }: { slug: string }) {
  const router = useRouter()
  const [info, setInfo] = useState<Info | null>(null)
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [plan, setPlan] = useState<Plan>("full")
  const [f, setF] = useState({ lastName: "", firstName: "", register: "", phone: "", address: "" })
  const [guardian, setGuardian] = useState({ name: "", phone: "", relation: "" })
  const [terms, setTerms] = useState(false)
  const [privacy, setPrivacy] = useState(false)
  const [signature, setSignature] = useState("")

  useEffect(() => {
    call(`/api/enroll?slug=${encodeURIComponent(slug)}`).then((r) => {
      if (!r.ok) setError(r.message)
      else if (r.data.contractId) router.replace(`/contracts/${r.data.contractId}`)
      else setInfo(r.data)
    })
  }, [slug, router])

  const today = todayUB()
  const reg = parseRegister(f.register, today)
  const minor = !!reg && reg.age < 18
  const payload = { slug, ...f, guardian: minor ? guardian : undefined, plan }

  const preview = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setBusy(true)
    setError("")
    const r = await call("/api/enroll", "POST", { ...payload, action: "preview" })
    setBusy(false)
    if (!r.ok) return setError(r.message)
    setDraft(r.data)
    setTerms(false)
    setPrivacy(false)
    setSignature("")
    window.scrollTo(0, 0)
  }
  const sign = async () => {
    setBusy(true)
    setError("")
    const r = await call("/api/enroll", "POST", { ...payload, action: "sign", terms, privacy, signature, draftHash: draft!.draftHash })
    if (r.ok) return router.push(`/contracts/${r.data.id}`)
    setBusy(false)
    setError(r.message)
  }

  const input = (k: keyof typeof f, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className={labelCls} htmlFor={k}>{label}</label>
      <input id={k} required className={`${field} !py-2.5 !text-base`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} {...props} />
    </div>
  )

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href={`/in-person/${slug}`} className="text-sm text-muted-foreground hover:text-[#FF344A]">← Хөтөлбөр рүү буцах</Link>
      {!info ? (
        <p className={`mt-6 ${error ? "text-red-600" : "text-muted-foreground"}`} role={error ? "alert" : undefined}>{error || "Ачаалж байна..."}</p>
      ) : (
        <>
          <h1 className="mt-3 text-3xl font-extrabold text-foreground">{info.title}</h1>
          <p className="mt-1 text-muted-foreground">{fmtDate(info.startDate)} – {fmtDate(info.endDate)} · {weeklyText(info.weekly)}</p>
          <p className="mt-4 text-sm font-semibold text-[#D91F36] dark:text-[#FF6B7C]">{draft ? "2/3 · Гэрээтэй танилцаж гарын үсэг зурах" : "1/3 · Мэдээллээ бөглөх"}</p>

          {!draft ? (
            <form onSubmit={preview} className="mt-3 space-y-6">
              <fieldset className="grid gap-3 sm:grid-cols-2">
                <legend className={labelCls}>Төлбөрийн нөхцөл</legend>
                {((info.installments ? ["full", "installments"] : ["full"]) as Plan[]).map((k) => {
                  const rows = buildPayments({ price: info.price, fullPrice: info.fullPrice, startDate: info.startDate, today, vat: info.vat }, k)
                  return (
                    <label key={k} className={`block cursor-pointer rounded-xl border-2 p-4 ${plan === k ? "border-[#FF344A] bg-[#FF344A]/5" : "border-border"}`}>
                      <span className="flex items-center gap-2 font-semibold text-foreground"><input type="radio" name="plan" checked={plan === k} onChange={() => setPlan(k)} /> {k === "full" ? "Бүтэн төлөх" : "3 хувааж төлөх"}</span>
                      <span className="mt-1 block text-2xl font-extrabold text-foreground">{money(rows.reduce((t, r) => t + r.total, 0))}</span>
                      {info.vat && <span className="block text-xs text-muted-foreground">{money(rows.reduce((t, r) => t + r.base, 0))} + НӨАТ 10%</span>}
                      {k === "installments" && (
                        <span className="mt-2 block text-sm text-muted-foreground">
                          {rows.map((r) => <span key={r.n} className="block">{r.n === 1 ? "Элсэхдээ" : fmtDate(r.dueDate)}: {money(r.total)}</span>)}
                        </span>
                      )}
                    </label>
                  )
                })}
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                {input("lastName", "Овог", { autoComplete: "family-name" })}
                {input("firstName", "Нэр", { autoComplete: "given-name" })}
                {input("register", "Регистрийн дугаар", { placeholder: "УБ99112233", autoComplete: "off" })}
                {input("phone", "Утасны дугаар", { type: "tel", inputMode: "numeric", autoComplete: "tel-national" })}
                <div className="sm:col-span-2">{input("address", "Гэрийн хаяг", { placeholder: "Дүүрэг, хороо, байр, тоот" })}</div>
              </div>
              {minor && (
                <fieldset className={`${panel} grid gap-4 sm:grid-cols-3`}>
                  <legend className="px-1 text-sm font-semibold text-foreground">Асран хамгаалагч</legend>
                  <p className="text-sm text-muted-foreground sm:col-span-3">Суралцагч 18 нас хүрээгүй тул гэрээнд асран хамгаалагч нь гарын үсэг зурна.</p>
                  {([["name", "Овог, нэр"], ["phone", "Утас"], ["relation", "Хэн болох (ээж, аав…)"]] as const).map(([k, l]) => (
                    <div key={k}><label className={labelCls} htmlFor={`g-${k}`}>{l}</label><input id={`g-${k}`} required className={field} value={guardian[k]} onChange={(e) => setGuardian({ ...guardian, [k]: e.target.value })} /></div>
                  ))}
                </fieldset>
              )}
              <p className="text-xs text-muted-foreground">Регистрийн дугаарыг шифрлэж хадгалах ба зөвхөн гэрээнд ашиглана. Багш, бусад сурагчид харагдахгүй.</p>
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <Button type="submit" size="lg" disabled={busy} className={`w-full sm:w-auto ${primary}`}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Гэрээг харах</Button>
            </form>
          ) : (
            <div className="mt-3 space-y-6">
              <div tabIndex={0} aria-label="Гэрээний эх" className="max-h-[60vh] overflow-y-auto rounded-xl border border-border bg-white p-5"><ContractBody text={draft.body} /></div>
              <div className="space-y-3 text-sm text-foreground">
                <label className="flex items-start gap-3"><input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={terms} onChange={(e) => setTerms(e.target.checked)} /> Би гэрээг бүрэн уншиж танилцсан, бүх нөхцөлийг хүлээн зөвшөөрч байна.</label>
                <label className="flex items-start gap-3"><input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0" checked={privacy} onChange={(e) => setPrivacy(e.target.checked)} /> Гэрээний 6-р бүлэгт заасан зорилгоор хувийн мэдээллээ ашиглуулахыг зөвшөөрч байна.</label>
              </div>
              <div>
                <p className={labelCls}>{minor ? "Асран хамгаалагчийн гарын үсэг" : "Гарын үсэг"} (хуруугаараа зурна)</p>
                <SignaturePad onChange={setSignature} />
              </div>
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button size="lg" className={primary} disabled={busy || !terms || !privacy || !signature} onClick={sign}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Гэрээ байгуулах</Button>
                <Button size="lg" variant="outline" disabled={busy} onClick={() => { setDraft(null); setError("") }}>Мэдээллээ засах</Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
