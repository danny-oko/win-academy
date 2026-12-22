"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { ChevronLeft } from "lucide-react"
import { call, fmtDate, weeklyText } from "@/components/classes/ui"
import TeacherView from "@/components/classes/TeacherView"
import StudentView from "@/components/classes/StudentView"
import type { ClassData } from "@/components/classes/types"

export default function ClassPage() {
  const { classId } = useParams<{ classId: string }>()
  const [data, setData] = useState<ClassData | null>(null)
  const [error, setError] = useState("")

  const load = useCallback(async () => {
    const r = await call(`/api/classes/${classId}`)
    if (r.ok) {
      setData(r.data)
      setError("")
    } else setError(r.message)
  }, [classId])
  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
      <Link href="/classes" className="flex w-fit items-center text-sm text-muted-foreground hover:text-[#FF344A]">
        <ChevronLeft className="h-4 w-4 mr-1" /> Миний анги
      </Link>
      {error && <p role="alert" className="mt-6 text-red-600">{error}</p>}
      {!data && !error && <p className="mt-6 text-muted-foreground">Ачаалж байна...</p>}
      {data && (
        <>
          <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold text-foreground">{data.class.name}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {fmtDate(data.class.startDate)} – {fmtDate(data.class.endDate)} · {weeklyText(data.class.weekly)}
            {data.class.room && ` · ${data.class.room}`}
          </p>
          {data.class.teachers.length > 0 && <p className="mt-1 text-sm text-muted-foreground">Багш: {data.class.teachers.join(", ")}</p>}
          <div className="mt-6">
            {data.role === "teacher" ? <TeacherView data={data} reload={load} /> : <StudentView data={data} reload={load} />}
          </div>
        </>
      )}
    </div>
  )
}
