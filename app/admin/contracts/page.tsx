"use client"

import { useEffect, useState } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import ContractPrint, { type ContractData } from "@/components/contracts/ContractPrint"
import { call, field, fmtDate, labelCls, Pill, primary } from "@/components/classes/ui"
import { formatDateTimeUB, todayUB } from "@/lib/class-utils"
import { money } from "@/lib/contract-utils"
import { contractFields } from "@/lib/contract-template"

type Row = Omit<ContractData, "body" | "signature"> & { createdAt: string }
type Settings = { enabled: boolean; vat: boolean; bank: { name: string; account: string; iban: string; holder: string }; template: string }
const card = "bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
const api = (url: string, method = "GET", body?: unknown) => call(url, method, body, { Authorization: `Bearer ${localStorage.getItem("adminToken") || ""}` })

export default function AdminContractsPage() {
  const [tab, setTab] = useState<"list" | "settings">("list")
  const [rows, setRows] = useState<Row[] | null>(null)
  const [error, setError] = useState("")
  const [open, setOpen] = useState<(ContractData & { consent: { ip: string } }) | null>(null)
  const today = todayUB()

  const load = async () => {
    const r = await api("/api/admin/contracts")
    if (r.ok) setRows(r.data.contracts)
    else setError(r.message)
  }
  useEffect(() => { load() }, [])
  const view = async (id: string) => {
    const r = await api(`/api/admin/contracts/${id}`)
    if (r.ok) { setOpen(r.data.contract); setError("") } else setError(r.message)
  }
  const act = async (body: object, question: string) => {
    if (!open || !window.confirm(question)) return
    const r = await api(`/api/admin/contracts/${open._id}`, "PUT", body)
    if (!r.ok) setError(r.message)
    await Promise.all([load(), view(open._id)])
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Гэрээ, төлбөр</h1>
      <div role="tablist" className="mb-6 mt-4 flex gap-2">
        {([["list", "Гэрээнүүд"], ["settings", "Тохиргоо"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); setOpen(null) }} className={`rounded-md px-4 py-2 text-sm font-medium ${tab === k ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-700 hover:bg-gray-200 dark:text-gray-200"}`}>{l}</button>
        ))}
      </div>
      {error && <p role="alert" className="mb-4 text-red-600">{error}</p>}
      {tab === "settings" ? <SettingsForm /> : open ? (
        <div className={`${card} p-5`}>
          <div className="flex items-start justify-between gap-3">
            <div className="text-sm text-gray-700 dark:text-gray-200">
              <p className="text-lg font-semibold text-gray-900 dark:text-white">{open.number} · {open.lastName} {open.firstName}</p>
              <p>{open.programTitle} · {open.phone}{open.guardian?.name && ` · Асран хамгаалагч: ${open.guardian.name}, ${open.guardian.phone}`}</p>
              <p>Гарын үсэг: {formatDateTimeUB(open.signedAt)} · IP {open.consent?.ip || "—"}</p>
              {open.enrollNote && <p className="mt-1 font-semibold text-red-600">{open.enrollNote}</p>}
            </div>
            <Button variant="ghost" size="icon" aria-label="Хаах" onClick={() => setOpen(null)}><X className="h-4 w-4" /></Button>
          </div>
          <ul className="my-4 divide-y divide-gray-200 dark:divide-gray-700">
            {open.payments.map((p) => (
              <li key={p.n} className="flex flex-wrap items-center gap-3 py-2 text-sm text-gray-900 dark:text-white">
                <span className="w-44">{p.n}-р төлбөр, {fmtDate(p.dueDate)}</span><b>{money(p.total)}</b>{p.vat > 0 && <span className="text-gray-600 dark:text-gray-300">({money(p.base)} + НӨАТ {money(p.vat)})</span>}
                {p.status === "unpaid" && p.claimedAt && <Pill tone="yellow">Шилжүүлсэн гэсэн: {formatDateTimeUB(p.claimedAt)}</Pill>}
                {p.status === "paid" ? <Pill tone="green">{p.method === "manual" ? "Дансаар" : "QPay"} {p.paidAt && formatDateTimeUB(p.paidAt)}</Pill>
                  : open.status !== "cancelled" && open.payments.find((x) => x.status === "unpaid")?.n === p.n && <Button size="sm" variant="outline" onClick={() => act({ action: "paid", n: p.n }, `${money(p.total)} байгууллагын дансанд орсныг шалгасан уу? Бүртгэсний дараа буцаах боломжгүй.`)}>Дансаар орсныг бүртгэх</Button>}
              </li>
            ))}
          </ul>
          {open.status === "signed" && <Button size="sm" variant="outline" className="mb-4 text-red-600" onClick={() => act({ action: "cancel" }, "Төлбөр ороогүй энэ гэрээг цуцлах уу?")}>Гэрээг цуцлах</Button>}
          <div className="rounded-lg border border-gray-200 bg-white p-5"><ContractPrint c={open} /></div>
        </div>
      ) : !rows ? !error && <p className="text-gray-600">Ачаалж байна...</p> : !rows.length ? (
        <p className={`${card} p-10 text-center text-gray-600 dark:text-gray-300`}>Гэрээ алга.</p>
      ) : (
        <div className={`${card} overflow-x-auto`}>
          <table className="w-full text-sm text-gray-900 dark:text-white">
            <thead><tr className="border-b border-gray-200 text-left text-gray-600 dark:border-gray-700 dark:text-gray-300">{["Дугаар", "Суралцагч", "Хөтөлбөр", "Төлсөн", "Дараагийн төлбөр", ""].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((c) => {
                const sum = (l: Row["payments"]) => l.reduce((t, p) => t + p.total, 0)
                const next = c.status === "cancelled" ? undefined : c.payments.find((p) => p.status === "unpaid")
                return (
                  <tr key={c._id} className="border-b border-gray-200 last:border-0 dark:border-gray-700">
                    <td className="whitespace-nowrap px-4 py-3">{c.number}</td>
                    <td className="px-4 py-3">{c.lastName} {c.firstName}<span className="block text-gray-600 dark:text-gray-300">{c.phone}</span></td>
                    <td className="px-4 py-3">{c.programTitle}{c.enrollNote && <span className="block"><Pill tone="red">Анхаарах</Pill></span>}</td>
                    <td className="whitespace-nowrap px-4 py-3">{money(sum(c.payments.filter((p) => p.status === "paid")))}<span className="block text-gray-600 dark:text-gray-300">/ {money(sum(c.payments))}</span></td>
                    <td className="whitespace-nowrap px-4 py-3">{c.status === "cancelled" ? <Pill tone="gray">Цуцалсан</Pill> : !next ? <Pill tone="green">Бүрэн төлсөн</Pill> : <Pill tone={next.dueDate < today ? "red" : c.status === "signed" ? "yellow" : "gray"}>{next.n}-р: {fmtDate(next.dueDate)}</Pill>}{next?.claimedAt && <span className="mt-1 block"><Pill tone="yellow">Дансаа шалгах</Pill></span>}</td>
                    <td className="px-4 py-3"><Button size="sm" variant="outline" onClick={() => view(c._id)}>Харах</Button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function SettingsForm() {
  const [s, setS] = useState<Settings | null>(null)
  const [qpay, setQpay] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  useEffect(() => {
    api("/api/admin/contracts/settings").then((r) => { if (r.ok) { setS(r.data.settings); setQpay(r.data.qpay) } else setMsg({ ok: false, t: r.message }) })
  }, [])
  if (!s) return <p className="text-gray-600">{msg?.t || "Ачаалж байна..."}</p>
  const save = async () => {
    const r = await api("/api/admin/contracts/settings", "PUT", s)
    setMsg({ ok: r.ok, t: r.ok ? "Хадгаллаа. Шинээр байгуулах гэрээнд үйлчилнэ." : r.message })
  }
  return (
    <div className={`${card} space-y-6 p-5 text-gray-900 dark:text-white`}>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1" checked={s.enabled} onChange={(e) => setS({ ...s, enabled: e.target.checked })} /><span><b>Онлайн элсэлт нээлттэй</b><br />Хөтөлбөрт анги холбосон үед л «Элсэх» товч сайтад харагдана.</span></label>
      <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-1" checked={s.vat} onChange={(e) => setS({ ...s, vat: e.target.checked })} /><span><b>Академи НӨАТ суутган төлөгч</b><br />Чагттай бол үнэ дээр 10% нэмнэ. Татварын албанд НӨАТ төлөгчөөр бүртгэлгүй бол чагтыг авна.</span></label>
      <p className="text-sm">QPay: {qpay ? <Pill tone="green">Холбогдсон тохиргоотой</Pill> : <Pill tone="yellow">Vercel дээр тохируулаагүй</Pill>}</p>
      <div>
        <p className={labelCls}>Байгууллагын данс (хоосон бол дансаар төлөх хэсэг харагдахгүй)</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {([["name", "Банк", "ж: Хаан банк"], ["account", "Дансны дугаар", ""], ["iban", "IBAN (заавал биш)", "ж: MN..."], ["holder", "Хүлээн авагч", "Вин энтерпрайс ХХК"]] as const).map(([k, l, ph]) => (
            <div key={k}><label className="mb-1 block text-xs" htmlFor={`b-${k}`}>{l}</label><input id={`b-${k}`} className={field} placeholder={ph} value={s.bank[k]} onChange={(e) => setS({ ...s, bank: { ...s.bank, [k]: e.target.value } })} /></div>
          ))}
        </div>
        <p className="mt-1 text-xs text-gray-600 dark:text-gray-300">Гэрээ байгуулж буй компанийн нэр дээрх дансыг оруулна.</p>
      </div>
      <div>
        <label className={labelCls} htmlFor="tpl">Гэрээний загвар</label>
        <p className="mb-2 text-sm text-gray-600 dark:text-gray-300">Автомат талбарууд: {contractFields.map((k) => `{{${k}}}`).join(" ")}. «# » гарчиг, «## » бүлэг.</p>
        <textarea id="tpl" rows={24} className={`${field} font-mono`} value={s.template} onChange={(e) => setS({ ...s, template: e.target.value })} />
      </div>
      <div className="flex items-center gap-3"><Button className={primary} onClick={save}>Хадгалах</Button>{msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-700 dark:text-green-400" : "text-red-600"}`}>{msg.t}</p>}</div>
    </div>
  )
}
