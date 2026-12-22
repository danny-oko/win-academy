"use client"

import { useState } from "react"
import { Copy, Download, Pencil, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  attendanceLabel, attendanceRate, formatDateTimeUB, todayUB, weekdayNames, weekdayOf, type AttendanceStatus,
} from "@/lib/class-utils"
import { call, field, fmtDate, labelCls, panel, Pill, primary } from "./ui"
import { ExtLink } from "./StudentView"
import AttendanceSummary from "./AttendanceSummary"
import type { Assignment, Student, Submission, ViewProps } from "./types"

const tabs = [
  { key: "attendance", label: "Ирц" },
  { key: "assignments", label: "Даалгавар" },
  { key: "students", label: "Сурагчид, дүн" },
] as const

export default function TeacherView(props: ViewProps) {
  const [tab, setTab] = useState<(typeof tabs)[number]["key"]>("attendance")
  return (
    <>
      <div role="tablist" className="flex gap-2 overflow-x-auto border-b border-border mb-6">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px ${
              tab === t.key ? "border-[#FF344A] text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "attendance" && <Attendance {...props} />}
      {tab === "assignments" && <Assignments {...props} />}
      {tab === "students" && <Students {...props} />}
    </>
  )
}

/* ---------------- Ирц ---------------- */

const statusStyle: Record<AttendanceStatus, string> = {
  present: "bg-green-700 text-white border-green-700",
  late: "bg-yellow-400 text-black border-yellow-400",
  absent: "bg-red-700 text-white border-red-700",
  excused: "bg-gray-600 text-white border-gray-600",
}

function Attendance({ data, reload }: ViewProps) {
  const today = todayUB()
  // Өнөөдрийн хичээл, үгүй бол хамгийн сүүлд болсон хичээл
  const initial =
    data.sessions.find((s) => s.date === today && !s.cancelled) ||
    [...data.sessions].reverse().find((s) => s.date < today && !s.cancelled) ||
    data.sessions[0]
  const [id, setId] = useState(initial?._id || "")
  const [adding, setAdding] = useState(false)
  const [summary, setSummary] = useState(false)
  const session = data.sessions.find((s) => s._id === id)

  const toggle = (
    <div role="group" aria-label="Ирцийн харагдац" className="inline-flex rounded-lg border border-border p-1">
      {[false, true].map((v) => (
        <button key={String(v)} type="button" aria-pressed={summary === v} onClick={() => setSummary(v)} className={`rounded-md px-4 py-1.5 text-sm font-medium ${summary === v ? "bg-foreground text-background" : "text-foreground hover:bg-muted"}`}>
          {v ? "Нэгтгэл" : "Бүртгэх"}
        </button>
      ))}
    </div>
  )
  if (summary) return <div className="space-y-5">{toggle}<AttendanceSummary sessions={data.sessions} students={data.students} /></div>

  return (
    <div className="space-y-5">
      {toggle}
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-56 max-w-md">
          <label className={labelCls} htmlFor="session">Хичээл</label>
          <select id="session" className={field} value={id} onChange={(e) => setId(e.target.value)}>
            {data.sessions.map((s) => (
              <option key={s._id} value={s._id}>
                {fmtDate(s.date)} {weekdayNames[weekdayOf(s.date)]} {s.start}
                {s.date === today ? " (өнөөдөр)" : ""}{s.cancelled ? " (цуцалсан)" : s.attendance.length ? " ✓" : ""}
              </option>
            ))}
          </select>
        </div>
        <Button variant="outline" onClick={() => setAdding(!adding)}><Plus className="h-4 w-4 mr-1" /> Нэмэлт хичээл</Button>
      </div>
      {adding && (
        <ExtraSession classId={data.class._id} onDone={async (newId) => { await reload(); if (newId) setId(newId); setAdding(false) }} />
      )}
      {session ? <SessionEditor key={session._id} session={session} data={data} reload={reload} /> : <p className="text-muted-foreground">Хичээл алга.</p>}
    </div>
  )
}

function ExtraSession({ classId, onDone }: { classId: string; onDone: (id?: string) => void }) {
  const [f, setF] = useState({ date: todayUB(), start: "18:30", end: "20:30", topic: "" })
  const [error, setError] = useState("")
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const r = await call(`/api/classes/${classId}/sessions`, "POST", f)
    if (r.ok) onDone(r.data.session._id)
    else setError(r.message)
  }
  return (
    <form onSubmit={save} className={`${panel} grid grid-cols-2 sm:grid-cols-4 gap-3 items-end`}>
      <div className="col-span-2 sm:col-span-1"><label className={labelCls} htmlFor="xd">Огноо</label><input id="xd" type="date" required className={field} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></div>
      <div><label className={labelCls} htmlFor="xs">Эхлэх</label><input id="xs" type="time" required className={field} value={f.start} onChange={(e) => setF({ ...f, start: e.target.value })} /></div>
      <div><label className={labelCls} htmlFor="xe">Дуусах</label><input id="xe" type="time" required className={field} value={f.end} onChange={(e) => setF({ ...f, end: e.target.value })} /></div>
      <Button type="submit" className={`col-span-2 sm:col-span-1 ${primary}`}>Нэмэх</Button>
      {error && <p role="alert" className="col-span-full text-sm text-red-600">{error}</p>}
    </form>
  )
}

function SessionEditor({ session, data, reload }: ViewProps & { session: ViewProps["data"]["sessions"][number] }) {
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>(() =>
    Object.fromEntries(session.attendance.map((r) => [r.userId, r.status]))
  )
  const [topic, setTopic] = useState(session.topic)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const future = session.date > todayUB()
  const unmarked = data.students.filter((s) => !marks[s._id]).length

  const put = async (body: unknown, done: string) => {
    setBusy(true)
    const r = await call(`/api/classes/${data.class._id}/sessions/${session._id}`, "PUT", body)
    if (r.ok) await reload()
    setMsg({ ok: r.ok, text: r.ok ? done : r.message })
    setBusy(false)
  }
  const save = () =>
    put(
      { topic, ...(future || session.cancelled ? {} : { attendance: Object.entries(marks).map(([userId, status]) => ({ userId, status })) }) },
      unmarked && !future && !session.cancelled ? `Хадгаллаа. ${unmarked} сурагч тэмдэглэгдээгүй байна.` : "Хадгаллаа."
    )

  return (
    <div className={panel}>
      <label className={labelCls} htmlFor="topic">Хичээлийн сэдэв (сурагчдад харагдана)</label>
      <input id="topic" className={field} value={topic} onChange={(e) => { setTopic(e.target.value); setMsg(null) }} />

      {session.cancelled ? (
        <p className="mt-5 text-muted-foreground">Энэ хичээлийг цуцалсан.</p>
      ) : future ? (
        <p className="mt-5 text-muted-foreground">Ирцийг хичээлийн өдөр бүртгэнэ.</p>
      ) : data.students.length === 0 ? (
        <p className="mt-5 text-muted-foreground">Ангид баталгаажсан сурагч алга.</p>
      ) : (
        <>
          <div className="mt-5 mb-2 flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">{data.students.length - unmarked} / {data.students.length} тэмдэглэсэн</p>
            {unmarked > 0 && (
              <Button size="sm" variant="outline" onClick={() => { setMsg(null); setMarks({ ...Object.fromEntries(data.students.map((s) => [s._id, "present" as const])), ...marks }) }}>
                Үлдсэнийг «Ирсэн» болгох
              </Button>
            )}
          </div>
          <ul className="divide-y divide-border">
            {data.students.map((s) => (
              <li key={s._id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3">
                <span className="font-medium text-foreground">{s.name}</span>
                <div role="group" aria-label={`${s.name} ирц`} className="grid grid-cols-4 gap-1.5 sm:w-[22rem]">
                  {(Object.keys(attendanceLabel) as AttendanceStatus[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      aria-pressed={marks[s._id] === k}
                      onClick={() => { setMsg(null); setMarks({ ...marks, [s._id]: k }) }}
                      className={`min-h-10 rounded-md border px-1 text-xs font-medium ${marks[s._id] === k ? statusStyle[k] : "border-border text-foreground hover:bg-muted"}`}
                    >
                      {attendanceLabel[k]}
                    </button>
                  ))}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button className={primary} disabled={busy} onClick={save}>Хадгалах</Button>
        <Button
          variant="outline"
          disabled={busy}
          onClick={() => (session.cancelled || window.confirm("Энэ хичээлийг цуцлах уу? Дараа нь сэргээж болно.")) && put({ cancelled: !session.cancelled }, session.cancelled ? "Сэргээлээ." : "Цуцаллаа.")}
        >
          {session.cancelled ? "Хичээлийг сэргээх" : "Хичээл цуцлах"}
        </Button>
        {msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-700 dark:text-green-400" : "text-red-600"}`}>{msg.text}</p>}
      </div>
    </div>
  )
}

/* ---------------- Даалгавар ---------------- */

function Assignments({ data, reload }: ViewProps) {
  const [editing, setEditing] = useState<Assignment | "new" | null>(null)
  const [openId, setOpenId] = useState("")
  const [msg, setMsg] = useState("")

  const remove = async (a: Assignment) => {
    if (!window.confirm(`«${a.title}» даалгаврыг устгах уу? Сурагчдын илгээсэн ажил, дүн хамт устана. Буцаах боломжгүй.`)) return
    const r = await call(`/api/classes/${data.class._id}/assignments/${a._id}`, "DELETE")
    if (r.ok) await reload()
    else setMsg(r.message)
  }
  const copy = async (a: Assignment) => {
    const t = `📌 Шинэ даалгавар: ${a.title}\nДуусах хугацаа: ${formatDateTimeUB(a.dueAt)}\n${window.location.origin}/classes/${data.class._id}`
    try {
      await navigator.clipboard.writeText(t)
      setMsg("Мэдэгдлийн текстийг хууллаа. Ангийнхаа чатад буулгана уу.")
    } catch {
      setMsg("Хуулж чадсангүй.")
    }
  }

  return (
    <div className="space-y-4">
      {editing ? (
        <AssignmentForm classId={data.class._id} a={editing === "new" ? undefined : editing} onClose={() => setEditing(null)} reload={reload} />
      ) : (
        <Button className={primary} onClick={() => setEditing("new")}><Plus className="h-4 w-4 mr-1" /> Шинэ даалгавар</Button>
      )}
      {msg && <p role="status" className="text-sm text-muted-foreground">{msg}</p>}
      {data.assignments.length === 0 && !editing && <p className="text-muted-foreground">Даалгавар алга.</p>}
      {data.assignments.map((a) => {
        const subs = data.submissions.filter((s) => s.assignmentId === a._id)
        const waiting = subs.filter((s) => s.status === "submitted").length
        return (
          <div key={a._id} className={panel}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-bold text-foreground">{a.title}</h3>
                <p className="text-sm text-muted-foreground">Дуусах: {formatDateTimeUB(a.dueAt)} · {a.maxScore} оноо</p>
              </div>
              <div className="flex">
                <Button variant="ghost" size="icon" aria-label="Чатад илгээх текст хуулах" title="Чатад илгээх текст хуулах" onClick={() => copy(a)}><Copy className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" aria-label="Засах" title="Засах" onClick={() => setEditing(a)}><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" aria-label="Устгах" title="Устгах" className="text-red-600" onClick={() => remove(a)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
            {a.description && <p className="mt-2 text-sm whitespace-pre-line text-foreground">{a.description}</p>}
            {a.link && <p className="mt-2 text-sm"><ExtLink href={a.link}>Материал</ExtLink></p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button size="sm" variant="outline" aria-expanded={openId === a._id} onClick={() => setOpenId(openId === a._id ? "" : a._id)}>
                {openId === a._id ? "Хаах" : `Ажлууд (${data.students.filter((s) => subs.some((x) => x.userId === s._id)).length}/${data.students.length})`}
              </Button>
              {waiting > 0 && <Pill tone="yellow">{waiting} ажил шалгах</Pill>}
            </div>
            {openId === a._id && (
              <ul className="mt-4 divide-y divide-border border-t border-border">
                {data.students.map((st) => {
                  const s = subs.find((x) => x.userId === st._id)
                  return <GradeRow key={`${st._id}-${s?.submittedAt}-${s?.status}`} a={a} st={st} s={s} classId={data.class._id} reload={reload} />
                })}
              </ul>
            )}
          </div>
        )
      })}
    </div>
  )
}

function AssignmentForm({ classId, a, onClose, reload }: { classId: string; a?: Assignment; onClose: () => void; reload: () => Promise<void> }) {
  const [f, setF] = useState({
    title: a?.title || "",
    description: a?.description || "",
    link: a?.link || "",
    due: a ? formatDateTimeUB(a.dueAt).replace(/\./g, "-").replace(" ", "T") : "",
    maxScore: String(a?.maxScore || 100),
  })
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const body = { title: f.title, description: f.description, link: f.link, maxScore: Number(f.maxScore), dueAt: `${f.due}:00+08:00` }
    const r = await call(`/api/classes/${classId}/assignments${a ? `/${a._id}` : ""}`, a ? "PUT" : "POST", body)
    if (r.ok) {
      await reload()
      onClose()
    } else setError(r.message)
    setBusy(false)
  }
  return (
    <form onSubmit={save} className={`${panel} space-y-4`}>
      <h3 className="font-bold text-foreground">{a ? "Даалгавар засах" : "Шинэ даалгавар"}</h3>
      <div><label className={labelCls} htmlFor="at">Нэр</label><input id="at" required className={field} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
      <div><label className={labelCls} htmlFor="ad">Тайлбар</label><textarea id="ad" rows={4} className={field} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
      <div><label className={labelCls} htmlFor="al">Материалын холбоос (заавал биш)</label><input id="al" type="url" className={field} value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://" /></div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div><label className={labelCls} htmlFor="au">Дуусах хугацаа</label><input id="au" type="datetime-local" required className={field} value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></div>
        <div><label className={labelCls} htmlFor="am">Дээд оноо</label><input id="am" type="number" min={1} max={1000} required className={field} value={f.maxScore} onChange={(e) => setF({ ...f, maxScore: e.target.value })} /></div>
      </div>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <div className="flex gap-2"><Button type="submit" disabled={busy} className={primary}>Хадгалах</Button><Button type="button" variant="outline" onClick={onClose}>Болих</Button></div>
    </form>
  )
}

function GradeRow({ a, st, s, classId, reload }: { a: Assignment; st: Student; s?: Submission; classId: string; reload: () => Promise<void> }) {
  const [score, setScore] = useState(s?.score == null ? "" : String(s.score))
  const [feedback, setFeedback] = useState(s?.feedback || "")
  const [error, setError] = useState("")
  const send = async (returned: boolean) => {
    const r = await call(`/api/classes/${classId}/assignments/${a._id}/grade`, "PUT", { userId: st._id, score, feedback, returned })
    if (r.ok) {
      setError("")
      await reload()
    } else setError(r.message)
  }
  return (
    <li className="py-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-medium text-foreground">{st.name}</span>
        {!s ? <Pill tone="red">Илгээгээгүй</Pill>
          : s.status === "graded" ? <Pill tone="green">{s.score} / {a.maxScore}</Pill>
          : s.status === "returned" ? <Pill tone="yellow">Засуулахаар буцаасан</Pill>
          : <Pill tone="gray">Шалгах</Pill>}
        {s && Date.parse(s.submittedAt) > Date.parse(a.dueAt) && <Pill tone="yellow">Хоцорч илгээсэн</Pill>}
        {s && <ExtLink href={s.link}>Ажлыг үзэх</ExtLink>}
      </div>
      {s && (
        <>
          <p className="mt-1 text-xs text-muted-foreground">{formatDateTimeUB(s.submittedAt)}{s.note && ` · ${s.note}`}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <input aria-label={`${st.name} оноо`} type="number" min={0} max={a.maxScore} className={`${field} !w-24`} placeholder="Оноо" value={score} onChange={(e) => setScore(e.target.value)} />
            <input aria-label={`${st.name} сэтгэгдэл`} className={`${field} flex-1 min-w-48 !w-auto`} placeholder="Сэтгэгдэл" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
            <Button className={primary} onClick={() => send(false)}>Дүн тавих</Button>
            <Button variant="outline" onClick={() => send(true)}>Засуулах</Button>
          </div>
          {error && <p role="alert" className="mt-1 text-red-600">{error}</p>}
        </>
      )}
    </li>
  )
}

/* ---------------- Сурагчид, дүн ---------------- */

function Students({ data }: ViewProps) {
  const sessions = data.sessions.filter((s) => !s.cancelled)
  const statuses = (id: string) => sessions.map((s) => s.attendance.find((r) => r.userId === id)?.status)
  const sub = (u: string, a: string) => data.submissions.find((s) => s.userId === u && s.assignmentId === a)
  const average = (u: string) => {
    const g = data.assignments.map((a) => ({ a, s: sub(u, a._id) })).filter((x) => x.s?.status === "graded")
    return g.length ? Math.round((g.reduce((t, x) => t + (x.s!.score || 0) / x.a.maxScore, 0) / g.length) * 100) : null
  }

  const exportCsv = () => {
    const held = sessions.filter((s) => s.attendance.length)
    const work = [...data.assignments].reverse()
    const rows = [
      ["Нэр", "И-мэйл", "Утас", "Ирц %", "Дундаж дүн %", ...held.map((s) => `${s.date} ${s.start}`), ...work.map((a) => `${a.title} (/${a.maxScore})`)],
      ...data.students.map((st) => [
        st.name, st.email, st.phone, String(attendanceRate(statuses(st._id)) ?? ""), String(average(st._id) ?? ""),
        ...held.map((s) => { const v = s.attendance.find((r) => r.userId === st._id)?.status; return v ? attendanceLabel[v] : "" }),
        ...work.map((a) => String(sub(st._id, a._id)?.score ?? "")),
      ]),
    ]
    // = + - @ -аар эхэлсэн утгыг Excel томьёо болгон ажиллуулахаас хамгаална
    const cell = (c: string) => `"${(/^[=+\-@\t\r]/.test(c) ? `'${c}` : c).replace(/"/g, '""')}"`
    const url = URL.createObjectURL(new Blob(["\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv;charset=utf-8" }))
    const el = document.createElement("a")
    el.href = url
    el.download = `irts-dun-${todayUB()}.csv`
    el.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3 mb-4">
        <p className="text-sm text-muted-foreground">{data.students.length} сурагч</p>
        <Button variant="outline" disabled={!data.students.length} onClick={exportCsv}><Download className="h-4 w-4 mr-2" /> Excel-д нээх (CSV)</Button>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        <table className="w-full text-sm">
          <thead><tr className="text-left text-muted-foreground border-b border-border">
            {["Сурагч", "Холбоо барих", "Ирц", "Тасалсан", "Илгээсэн ажил", "Дундаж дүн"].map((h) => <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>)}
          </tr></thead>
          <tbody>
            {data.students.map((st) => {
              const v = statuses(st._id)
              const rate = attendanceRate(v)
              const avg = average(st._id)
              return (
                <tr key={st._id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium text-foreground">{st.name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{st.phone && <span className="block">{st.phone}</span>}{st.email}</td>
                  <td className={`px-4 py-3 ${rate !== null && rate < 80 ? "text-red-600 font-semibold" : ""}`}>{rate === null ? "—" : `${rate}%`}</td>
                  <td className="px-4 py-3">{v.filter((x) => x === "absent").length}</td>
                  <td className="px-4 py-3">{data.assignments.filter((a) => sub(st._id, a._id)).length} / {data.assignments.length}</td>
                  <td className="px-4 py-3">{avg === null ? "—" : `${avg}%`}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {!data.students.length && <p className="p-6 text-center text-muted-foreground">Баталгаажсан сурагч алга.</p>}
      </div>
    </div>
  )
}
