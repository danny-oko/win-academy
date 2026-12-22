"use client"

import { useEffect, useState } from "react"
import { ClipboardCheck, Pencil, Plus, Users, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { buildSchedule, enrollmentLabel, weekdayNames, type WeeklySlot } from "@/lib/class-utils"
import { call, field, fmtDate, labelCls, Pill, primary, weeklyText } from "@/components/classes/ui"
import AttendanceSummary from "@/components/classes/AttendanceSummary"
import type { Session, Student } from "@/components/classes/types"

type Cls = {
  _id: string; name: string; program: string; teacherIds: string[]; startDate: string; endDate: string; weekly: WeeklySlot[]
  skipDates: string[]; room: string; capacity: number; price: number; enrollmentOpen: boolean; archived: boolean
}
type Enr = { _id: string; classId: string; userId: string; status: string; paidAmount: number }
type Usr = { _id: string; name: string; email: string; phone: string }
type Form = Omit<Cls, "_id">

const empty: Form = {
  name: "", program: "", teacherIds: [], startDate: "", endDate: "", weekly: [{ weekday: 3, start: "18:30", end: "20:30" }],
  skipDates: [], room: "Pearl Tower Б корпус, 1101 тоот", capacity: 0, price: 0, enrollmentOpen: true, archived: false,
}
const card = "bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
const api = (url: string, method = "GET", body?: unknown) =>
  call(url, method, body, { Authorization: `Bearer ${localStorage.getItem("adminToken") || ""}` })

export default function AdminClassesPage() {
  const [data, setData] = useState<{ classes: Cls[]; enrollments: Enr[]; users: Usr[] } | null>(null)
  const [error, setError] = useState("")
  const [editing, setEditing] = useState<Cls | "new" | null>(null)
  const [openId, setOpenId] = useState("")
  const [summaryId, setSummaryId] = useState("")

  const load = async () => {
    const r = await api("/api/admin/classes")
    if (r.ok) { setData(r.data); setError("") } else setError(r.message)
  }
  useEffect(() => { load() }, [])

  const name = (id: string) => data?.users.find((u) => u._id === id)?.name || "—"

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Анги, элсэлт</h1>
          <p className="text-sm text-gray-600 dark:text-gray-300">Багш, сурагчид winacademy.mn/classes хаягаар орно</p>
        </div>
        {!editing && data && <Button className={primary} onClick={() => setEditing("new")}><Plus className="h-4 w-4 mr-2" /> Шинэ анги</Button>}
      </div>
      {error && <p role="alert" className="mb-4 text-red-600">{error}</p>}
      {!data ? !error && <p className="text-gray-600">Ачаалж байна...</p> : editing ? (
        <ClassForm cls={editing === "new" ? undefined : editing} users={data.users} onClose={() => setEditing(null)} reload={load} />
      ) : data.classes.length === 0 ? (
        <p className={`${card} p-10 text-center text-gray-600 dark:text-gray-300`}>Анги алга. «Шинэ анги» дээр дарж үүсгэнэ үү.</p>
      ) : (
        <div className="space-y-4">
          {data.classes.map((c) => {
            const enr = data.enrollments.filter((e) => e.classId === c._id)
            const pending = enr.filter((e) => e.status === "pending").length
            const active = enr.filter((e) => e.status === "active").length
            return (
              <div key={c._id} className={`${card} p-4 sm:p-5 ${c.archived ? "opacity-70" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{c.name} {c.archived && <Pill tone="gray">Архив</Pill>} {pending > 0 && <Pill tone="yellow">{pending} хүсэлт</Pill>}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{fmtDate(c.startDate)} – {fmtDate(c.endDate)} · {weeklyText(c.weekly)}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-300">Багш: {c.teacherIds.map(name).join(", ") || "оноогоогүй"} · {active}{c.capacity ? `/${c.capacity}` : ""} сурагч</p>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" aria-expanded={openId === c._id} onClick={() => { setOpenId(openId === c._id ? "" : c._id); setSummaryId("") }}><Users className="h-4 w-4 mr-1" /> Сурагчид</Button>
                    <Button size="sm" variant="outline" aria-expanded={summaryId === c._id} onClick={() => { setSummaryId(summaryId === c._id ? "" : c._id); setOpenId("") }}><ClipboardCheck className="h-4 w-4 mr-1" /> Ирц</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditing(c)}><Pencil className="h-4 w-4 mr-1" /> Засах</Button>
                  </div>
                </div>
                {summaryId === c._id && <ClassAttendance classId={c._id} />}
                {openId === c._id && <Enrollments cls={c} enr={enr} users={data.users} reload={load} />}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function ClassAttendance({ classId }: { classId: string }) {
  const [data, setData] = useState<{ sessions: Session[]; students: Student[] } | null>(null)
  const [error, setError] = useState("")
  useEffect(() => {
    api(`/api/admin/classes/${classId}`).then((r) => (r.ok ? setData(r.data) : setError(r.message)))
  }, [classId])
  return (
    <div className="mt-4 border-t border-gray-200 dark:border-gray-700 pt-4">
      {error ? <p role="alert" className="text-sm text-red-600">{error}</p> : data ? <AttendanceSummary {...data} /> : <p className="text-sm text-gray-600 dark:text-gray-300">Ачаалж байна...</p>}
    </div>
  )
}

function UserPicker({ users, exclude, onPick, label }: { users: Usr[]; exclude: string[]; onPick: (id: string) => void; label: string }) {
  const [q, setQ] = useState("")
  const t = q.trim().toLowerCase()
  const hits = t.length < 2 ? [] : users.filter((u) => !exclude.includes(u._id) && `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(t)).slice(0, 6)
  return (
    <div>
      <input aria-label={label} className={field} placeholder={label} value={q} onChange={(e) => setQ(e.target.value)} />
      {hits.length > 0 && (
        <div className="mt-1 rounded-md border border-gray-200 dark:border-gray-600 divide-y divide-gray-200 dark:divide-gray-600">
          {hits.map((u) => (
            <button key={u._id} type="button" className="block w-full px-3 py-2 text-left text-sm text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-700" onClick={() => { onPick(u._id); setQ("") }}>
              {u.name} <span className="text-gray-600 dark:text-gray-300">· {u.email}{u.phone && ` · ${u.phone}`}</span>
            </button>
          ))}
        </div>
      )}
      {t.length >= 2 && !hits.length && <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Олдсонгүй. Эхлээд сайтад бүртгүүлсэн байх шаардлагатай.</p>}
    </div>
  )
}

function Enrollments({ cls, enr, users, reload }: { cls: Cls; enr: Enr[]; users: Usr[]; reload: () => Promise<void> }) {
  const [error, setError] = useState("")
  const put = async (body: { userId: string; status?: string; paidAmount?: number }) => {
    const r = await api(`/api/admin/classes/${cls._id}/enrollments`, "PUT", body)
    setError(r.ok ? "" : r.message)
    await reload()
  }
  const rank: Record<string, number> = { pending: 0, active: 1, left: 2, rejected: 3 }
  const rows = enr.map((e) => ({ e, u: users.find((u) => u._id === e.userId) })).filter((r) => r.u).sort((a, b) => rank[a.e.status] - rank[b.e.status])
  return (
    <div className="mt-4 border-t border-gray-200 dark:border-gray-700 pt-4 space-y-3">
      <UserPicker users={users} exclude={[...cls.teacherIds, ...enr.filter((e) => e.status === "active").map((e) => e.userId)]} label="Сурагч нэмэх: нэр, и-мэйл, утсаар хайх" onPick={(id) => put({ userId: id, status: "active" })} />
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <ul className="divide-y divide-gray-200 dark:divide-gray-700">
        {rows.map(({ e, u }) => (
          <li key={e._id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
            <div className="flex-1 min-w-48">
              <p className="font-medium text-gray-900 dark:text-white">{u!.name}</p>
              <p className="text-gray-600 dark:text-gray-300">{u!.email}{u!.phone && ` · ${u!.phone}`}</p>
            </div>
            <Pill tone={e.status === "active" ? "green" : e.status === "pending" ? "yellow" : "gray"}>{enrollmentLabel[e.status]}</Pill>
            <Paid key={e.paidAmount} e={e} price={cls.price} save={(v) => put({ userId: e.userId, paidAmount: v })} />
            {e.status !== "active" && <Button size="sm" className={primary} onClick={() => put({ userId: e.userId, status: "active" })}>Батлах</Button>}
            {e.status === "pending" && <Button size="sm" variant="outline" onClick={() => put({ userId: e.userId, status: "rejected" })}>Татгалзах</Button>}
            {e.status === "active" && <Button size="sm" variant="outline" onClick={() => window.confirm(`${u!.name}-г ангиас гаргах уу? Ирц, дүн нь хадгалагдана.`) && put({ userId: e.userId, status: "left" })}>Гаргах</Button>}
          </li>
        ))}
        {!rows.length && <li className="py-3 text-sm text-gray-600 dark:text-gray-300">Сурагч алга.</li>}
      </ul>
    </div>
  )
}

function Paid({ e, price, save }: { e: Enr; price: number; save: (v: number) => void }) {
  const [v, setV] = useState(String(e.paidAmount || ""))
  const changed = Number(v || 0) !== (e.paidAmount || 0)
  return (
    <div className="flex items-center gap-2">
      <label className="text-gray-600 dark:text-gray-300">Төлсөн <input type="number" min={0} className={`${field} !w-32 ml-1`} value={v} onChange={(x) => setV(x.target.value)} /></label>
      {price > 0 && <span className="text-gray-600 dark:text-gray-300">/ {price.toLocaleString("en-US")}₮</span>}
      {changed && <Button size="sm" variant="outline" onClick={() => save(Number(v || 0))}>Хадгалах</Button>}
    </div>
  )
}

function ClassForm({ cls, users, onClose, reload }: { cls?: Cls; users: Usr[]; onClose: () => void; reload: () => Promise<void> }) {
  const [f, setF] = useState<Form>(cls ? { ...cls } : empty)
  const [skip, setSkip] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const set = (p: Partial<Form>) => setF((x) => ({ ...x, ...p }))
  const setSlot = (i: number, p: Partial<WeeklySlot>) => set({ weekly: f.weekly.map((w, j) => (j === i ? { ...w, ...p } : w)) })
  const count = f.startDate && f.endDate ? buildSchedule(f.startDate, f.endDate, f.weekly, f.skipDates).length : 0

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const r = await api(`/api/admin/classes${cls ? `/${cls._id}` : ""}`, cls ? "PUT" : "POST", f)
    if (r.ok) { await reload(); onClose() } else setError(r.message)
    setBusy(false)
  }

  return (
    <form onSubmit={save} className={`${card} p-5 space-y-5`}>
      <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{cls ? "Анги засах" : "Шинэ анги"}</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label className={labelCls} htmlFor="n">Ангийн нэр</label><input id="n" required className={field} value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder="ж: GD + AI мастер, 2026-12 анги" /></div>
        <div><label className={labelCls} htmlFor="p">Хөтөлбөр</label><input id="p" className={field} value={f.program} onChange={(e) => set({ program: e.target.value })} /></div>
        <div><label className={labelCls} htmlFor="s">Эхлэх огноо</label><input id="s" type="date" required className={field} value={f.startDate} onChange={(e) => set({ startDate: e.target.value })} /></div>
        <div><label className={labelCls} htmlFor="e">Дуусах огноо</label><input id="e" type="date" required className={field} value={f.endDate} onChange={(e) => set({ endDate: e.target.value })} /></div>
      </div>
      <fieldset className="space-y-2">
        <legend className={labelCls}>Хичээллэх өдрүүд</legend>
        {f.weekly.map((w, i) => (
          <div key={i} className="flex flex-wrap gap-2">
            <select aria-label="Гараг" className={`${field} !w-32`} value={w.weekday} onChange={(e) => setSlot(i, { weekday: Number(e.target.value) })}>
              {[1, 2, 3, 4, 5, 6, 0].map((d) => <option key={d} value={d}>{weekdayNames[d]}</option>)}
            </select>
            <input aria-label="Эхлэх цаг" type="time" required className={`${field} !w-32`} value={w.start} onChange={(e) => setSlot(i, { start: e.target.value })} />
            <input aria-label="Дуусах цаг" type="time" required className={`${field} !w-32`} value={w.end} onChange={(e) => setSlot(i, { end: e.target.value })} />
            <Button type="button" variant="ghost" size="icon" aria-label="Өдөр хасах" onClick={() => set({ weekly: f.weekly.filter((_, j) => j !== i) })}><X className="h-4 w-4" /></Button>
          </div>
        ))}
        <Button type="button" size="sm" variant="outline" onClick={() => set({ weekly: [...f.weekly, { weekday: 6, start: "11:30", end: "13:00" }] })}><Plus className="h-4 w-4 mr-1" /> Өдөр нэмэх</Button>
      </fieldset>
      <div>
        <label className={labelCls} htmlFor="k">Амрах өдрүүд (баяр г.м)</label>
        <div className="flex flex-wrap items-center gap-2">
          <input id="k" type="date" className={`${field} !w-44`} value={skip} onChange={(e) => setSkip(e.target.value)} />
          <Button type="button" size="sm" variant="outline" disabled={!skip} onClick={() => { set({ skipDates: Array.from(new Set([...f.skipDates, skip])).sort() }); setSkip("") }}>Нэмэх</Button>
          {f.skipDates.map((d) => (
            <button key={d} type="button" aria-label={`${d} амралтыг хасах`} className="inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-1 text-xs" onClick={() => set({ skipDates: f.skipDates.filter((x) => x !== d) })}>{fmtDate(d)} <X className="h-3 w-3" /></button>
          ))}
        </div>
        {count > 0 && <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">Нийт {count} хичээл автоматаар үүснэ.</p>}
      </div>
      <div>
        <p className={labelCls}>Багш нар</p>
        <div className="flex flex-wrap gap-2 mb-2">
          {f.teacherIds.map((id) => (
            <span key={id} className="inline-flex items-center gap-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white px-3 py-1 text-sm">
              {users.find((u) => u._id === id)?.name || "—"}
              <button type="button" aria-label="Багшийг хасах" onClick={() => set({ teacherIds: f.teacherIds.filter((x) => x !== id) })}><X className="h-3.5 w-3.5" /></button>
            </span>
          ))}
        </div>
        <UserPicker users={users} exclude={f.teacherIds} label="Багш нэмэх: нэр, и-мэйл, утсаар хайх" onPick={(id) => set({ teacherIds: [...f.teacherIds, id] })} />
      </div>
      <div className="grid sm:grid-cols-3 gap-4">
        <div><label className={labelCls} htmlFor="r">Танхим</label><input id="r" className={field} value={f.room} onChange={(e) => set({ room: e.target.value })} /></div>
        <div><label className={labelCls} htmlFor="c">Суудал (0 = хязгааргүй)</label><input id="c" type="number" min={0} className={field} value={f.capacity} onChange={(e) => set({ capacity: Number(e.target.value) })} /></div>
        <div><label className={labelCls} htmlFor="t">Төлбөр (₮)</label><input id="t" type="number" min={0} className={field} value={f.price} onChange={(e) => set({ price: Number(e.target.value) })} /></div>
      </div>
      <div className="flex flex-wrap gap-6 text-sm text-gray-900 dark:text-white">
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.enrollmentOpen} onChange={(e) => set({ enrollmentOpen: e.target.checked })} /> Элсэлт нээлттэй</label>
        <label className="flex items-center gap-2"><input type="checkbox" checked={f.archived} onChange={(e) => set({ archived: e.target.checked })} /> Архивлах (дууссан анги)</label>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2"><Button type="submit" disabled={busy} className={primary}>Хадгалах</Button><Button type="button" variant="outline" onClick={onClose}>Болих</Button></div>
    </form>
  )
}
