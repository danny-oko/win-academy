"use client"

import { useState } from "react"
import { ExternalLink } from "lucide-react"
import { Button } from "@/components/ui/button"
import { attendanceLabel, attendanceRate, formatDateTimeUB, todayUB, weekdayNames, weekdayOf } from "@/lib/class-utils"
import { attendanceTone, call, field, fmtDate, labelCls, panel, Pill, primary } from "./ui"
import type { Assignment, Submission, ViewProps } from "./types"

export default function StudentView({ data, reload }: ViewProps) {
  const rate = attendanceRate(data.sessions.filter((s) => !s.cancelled).map((s) => s.attendance[0]?.status))
  const next = data.sessions.find((s) => !s.cancelled && s.date >= todayUB())
  const sub = (id: string) => data.submissions.find((s) => s.assignmentId === id)
  const todo = data.assignments.filter((a) => !sub(a._id) || sub(a._id)?.status === "returned").length
  const pay = data.payment

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label="Дараагийн хичээл" value={next ? `${fmtDate(next.date).slice(5)}, ${next.start}` : "—"} hint={next?.topic || (next ? weekdayNames[weekdayOf(next.date)] : "")} />
        <Stat label="Миний ирц" value={rate === null ? "—" : `${rate}%`} />
        <Stat label="Хийх даалгавар" value={String(todo)} />
        {pay && pay.price > 0 && (
          <Stat label="Төлбөрийн үлдэгдэл" value={`${Math.max(0, pay.price - pay.paid).toLocaleString("en-US")}₮`} hint={`Төлсөн: ${pay.paid.toLocaleString("en-US")}₮`} />
        )}
      </div>

      <section>
        <h2 className="text-xl font-bold text-foreground mb-4">Даалгавар</h2>
        {data.assignments.length === 0 && <p className="text-muted-foreground">Одоогоор даалгавар алга.</p>}
        <div className="space-y-4">
          {data.assignments.map((a) => (
            <AssignmentCard key={a._id} a={a} s={sub(a._id)} classId={data.class._id} reload={reload} />
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold text-foreground mb-4">Хичээлийн хуваарь, ирц</h2>
        <div className="rounded-xl border border-border bg-card divide-y divide-border">
          {data.sessions.map((s) => {
            const st = s.attendance[0]?.status
            return (
              <div key={s._id} className="flex items-center gap-3 px-4 py-3 text-sm">
                <div className="w-32 shrink-0">
                  <p className="font-medium text-foreground">{fmtDate(s.date)}</p>
                  <p className="text-xs text-muted-foreground">{weekdayNames[weekdayOf(s.date)]} {s.start}–{s.end}</p>
                </div>
                <p className="flex-1 min-w-0 text-muted-foreground">{s.topic}</p>
                {s.cancelled ? <Pill tone="gray">Цуцалсан</Pill> : st ? <Pill tone={attendanceTone[st]}>{attendanceLabel[st]}</Pill> : null}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg sm:text-xl font-bold text-foreground">{value}</p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

function AssignmentCard({ a, s, classId, reload }: { a: Assignment; s?: Submission; classId: string; reload: () => Promise<void> }) {
  const [link, setLink] = useState(s?.link || "")
  const [note, setNote] = useState(s?.note || "")
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const overdue = Date.now() > Date.parse(a.dueAt)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError("")
    const r = await call(`/api/classes/${classId}/assignments/${a._id}/submission`, "PUT", { link, note })
    if (r.ok) {
      await reload()
      setOpen(false)
    } else setError(r.message)
    setBusy(false)
  }

  return (
    <div className={panel}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-foreground">{a.title}</h3>
          <p className={`text-sm ${overdue && !s ? "text-red-600" : "text-muted-foreground"}`}>Дуусах хугацаа: {formatDateTimeUB(a.dueAt)}</p>
        </div>
        {s?.status === "graded" ? <Pill tone="green">{s.score} / {a.maxScore} оноо</Pill>
          : s?.status === "returned" ? <Pill tone="yellow">Засаад дахин илгээнэ</Pill>
          : s ? <Pill tone="gray">Илгээсэн</Pill>
          : <Pill tone={overdue ? "red" : "yellow"}>{overdue ? "Хугацаа хэтэрсэн" : "Илгээгээгүй"}</Pill>}
      </div>
      {a.description && <p className="mt-3 text-sm text-foreground whitespace-pre-line">{a.description}</p>}
      <div className="mt-2 flex flex-wrap gap-4 text-sm">
        {a.link && <ExtLink href={a.link}>Даалгаврын материал</ExtLink>}
        {s && <ExtLink href={s.link}>Миний илгээсэн ажил</ExtLink>}
      </div>
      {s?.feedback && <p className="mt-3 rounded-lg bg-muted p-3 text-sm whitespace-pre-line"><b>Багшийн сэтгэгдэл:</b> {s.feedback}</p>}
      {s?.status !== "graded" && !open && (
        <Button size="sm" className={`mt-4 ${s ? "" : primary}`} variant={s ? "outline" : "default"} onClick={() => setOpen(true)}>
          {s ? "Засаж илгээх" : "Ажлаа илгээх"}
        </Button>
      )}
      {open && s?.status !== "graded" && (
        <form onSubmit={submit} className="mt-4 space-y-3 border-t border-border pt-4">
          <div>
            <label className={labelCls} htmlFor={`l-${a._id}`}>Ажлын холбоос (Google Drive, Behance)</label>
            <input id={`l-${a._id}`} type="url" required className={field} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://drive.google.com/..." />
            <p className="mt-1 text-xs text-muted-foreground">Drive дээр «Холбоостой хүн бүр үзэх боломжтой» болгоод холбоосоо хуулна.</p>
          </div>
          <div>
            <label className={labelCls} htmlFor={`n-${a._id}`}>Тайлбар (заавал биш)</label>
            <textarea id={`n-${a._id}`} rows={2} className={field} value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" size="sm" disabled={busy} className={primary}>Илгээх</Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setOpen(false)}>Болих</Button>
          </div>
        </form>
      )}
    </div>
  )
}

export function ExtLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#D91F36] dark:text-[#FF6B7C] hover:underline">
      {children} <ExternalLink className="h-3.5 w-3.5" />
    </a>
  )
}
