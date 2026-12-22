"use client"

import { useState } from "react"
import { attendanceLabel, attendanceRate, weekdayNames, weekdayOf, type AttendanceStatus } from "@/lib/class-utils"
import { field } from "./ui"
import type { Session, Student } from "./types"

const keys = Object.keys(attendanceLabel) as AttendanceStatus[]
const mark: Record<AttendanceStatus, { t: string; c: string }> = {
  present: { t: "И", c: "bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200" },
  late: { t: "Х", c: "bg-yellow-200 text-yellow-900 dark:bg-yellow-900/60 dark:text-yellow-100" },
  absent: { t: "Т", c: "bg-red-700 text-white" },
  excused: { t: "Ч", c: "bg-gray-200 text-gray-800 dark:bg-gray-600 dark:text-white" },
}

/** Ирцийн нэгтгэл: мөрөнд сурагч, баганад ирц бүртгэсэн хичээл. Багш, админ хоёр ашиглана. */
export default function AttendanceSummary({ sessions, students }: { sessions: Session[]; students: Student[] }) {
  const [month, setMonth] = useState("")
  const ids = new Set(students.map((s) => s._id))
  const held = sessions.filter((s) => !s.cancelled && s.attendance.some((r) => ids.has(r.userId)))
  const months = Array.from(new Set(held.map((s) => s.date.slice(0, 7))))
  const cols = held.filter((s) => !month || s.date.startsWith(month))
  const status = (s: Session, id: string) => s.attendance.find((r) => r.userId === id)?.status

  if (!held.length) return <p className="text-muted-foreground">Бүртгэсэн ирц алга.</p>

  const rows = students.map((st) => ({ st, v: cols.map((s) => status(s, st._id)) }))
  const total = attendanceRate(rows.flatMap((r) => r.v))
  const sticky = "sticky left-0 z-10 bg-white dark:bg-gray-900"

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-foreground">
          Ангийн дундаж ирц: <b>{total === null ? "—" : `${total}%`}</b> · {cols.length} хичээл
        </p>
        <select aria-label="Сар сонгох" className={`${field} !w-44`} value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">Бүх хугацаа</option>
          {months.map((m) => <option key={m} value={m}>{m.replace("-", " оны ")}-р сар</option>)}
        </select>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {keys.map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5">
            <span className={`inline-flex h-5 w-5 items-center justify-center rounded font-bold ${mark[k].c}`}>{mark[k].t}</span>{attendanceLabel[k]}
          </span>
        ))}
        <span>– Бүртгээгүй</span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-border bg-white dark:bg-gray-900 text-foreground">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground">
              <th scope="col" className={`${sticky} px-3 py-2 text-left font-medium min-w-32`}>Сурагч</th>
              {cols.map((s) => (
                <th key={s._id} scope="col" title={`${s.date} ${s.start} ${s.topic}`} className="px-1.5 py-2 text-center font-medium whitespace-nowrap">
                  {s.date.slice(5).replace("-", ".")}<br />{weekdayNames[weekdayOf(s.date)].slice(0, 2)}
                </th>
              ))}
              {keys.map((k) => <th key={k} scope="col" className="px-2 py-2 text-center font-medium">{attendanceLabel[k]}</th>)}
              <th scope="col" className="px-3 py-2 text-center font-medium">Хувь</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ st, v }) => {
              const rate = attendanceRate(v)
              return (
                <tr key={st._id} className="border-b border-border">
                  <th scope="row" className={`${sticky} px-3 py-2 text-left font-medium`}>{st.name}</th>
                  {v.map((x, i) => (
                    <td key={cols[i]._id} className="px-1.5 py-2 text-center">
                      {x ? <span aria-label={attendanceLabel[x]} className={`inline-flex h-6 w-6 items-center justify-center rounded text-xs font-bold ${mark[x].c}`}>{mark[x].t}</span>
                        : <span aria-label="Бүртгээгүй" className="text-muted-foreground">–</span>}
                    </td>
                  ))}
                  {keys.map((k) => <td key={k} className="px-2 py-2 text-center tabular-nums">{v.filter((x) => x === k).length}</td>)}
                  <td className={`px-3 py-2 text-center font-semibold tabular-nums ${rate !== null && rate < 80 ? "text-red-600 dark:text-red-400" : ""}`}>{rate === null ? "—" : `${rate}%`}</td>
                </tr>
              )
            })}
          </tbody>
          <tfoot>
            <tr className="text-xs text-muted-foreground">
              <th scope="row" className={`${sticky} px-3 py-2 text-left font-medium`}>Хичээлд суусан</th>
              {cols.map((s, i) => <td key={s._id} className="px-1.5 py-2 text-center tabular-nums">{rows.filter((r) => r.v[i] === "present" || r.v[i] === "late").length}/{students.length}</td>)}
              <td colSpan={5} />
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">Хувь: хоцорсныг суусанд тооцож, чөлөөтэй өдрийг хасаж бодно. 80%-иас доош бол улаанаар харагдана.</p>
    </div>
  )
}
