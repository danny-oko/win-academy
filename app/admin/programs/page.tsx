"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Plus, Pencil, Trash2, ExternalLink, Loader2, Copy, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import AdminImageInput from "@/components/admin/AdminImageInput"
import {
  type InPersonProgram,
  getProgramStatus,
  programStatusLabel,
  formatMnDate,
  formatPrice,
} from "@/lib/data/in-person-programs"

type Form = Omit<InPersonProgram, "_id" | "installment" | "instructor"> & {
  installment: { amount: number; months: number }
  instructor: NonNullable<InPersonProgram["instructor"]>
  toolsText: string
  outcomesText: string
}

const empty = (): Form => ({
  slug: "",
  title: "",
  tagline: "",
  description: "",
  image: "",
  duration: "3 сар",
  startDate: "",
  endDate: "",
  schedule: [{ day: "", time: "" }],
  sessionFormat: "",
  lessonCount: "",
  price: 0,
  fullPrice: 0,
  classId: null,
  installment: { amount: 0, months: 0 },
  tools: [],
  outcomes: [],
  roadmap: [],
  instructor: { name: "", role: "", bio: "", highlights: [] },
  benefits: [],
  published: true,
  order: 0,
  toolsText: "",
  outcomesText: "",
})

const toForm = (p: InPersonProgram): Form => ({
  ...empty(),
  ...p,
  schedule: p.schedule?.length ? p.schedule : [{ day: "", time: "" }],
  installment: p.installment || { amount: 0, months: 0 },
  instructor: { name: "", role: "", bio: "", highlights: [], ...(p.instructor || {}) },
  roadmap: p.roadmap || [],
  benefits: p.benefits || [],
  published: p.published !== false,
  order: p.order || 0,
  toolsText: (p.tools || []).join(", "),
  outcomesText: (p.outcomes || []).join("\n"),
})

const lines = (t: string) => t.split("\n").map((s) => s.trim()).filter(Boolean)

const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("adminToken") || ""}`,
})

const field = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-white"
const label = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
const box = "rounded-lg border border-gray-200 dark:border-gray-700 p-4 space-y-4"
const h3 = "font-semibold text-gray-900 dark:text-white"

export default function AdminProgramsPage() {
  const [items, setItems] = useState<InPersonProgram[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<Form>(empty())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")
  const [classes, setClasses] = useState<{ _id: string; name: string }[]>([])

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }))

  const load = async () => {
    setLoading(true)
    const res = await fetch("/api/admin/programs", { headers: authHeaders() })
    if (res.ok) setItems((await res.json()).programs)
    setLoading(false)
  }

  useEffect(() => {
    load()
    fetch("/api/admin/classes", { headers: authHeaders() }).then(async (r) => {
      if (r.ok) setClasses((await r.json()).classes.filter((c: any) => !c.archived))
    }).catch(() => {})
  }, [])

  const open = (id: string, f: Form) => {
    setForm(f)
    setEditingId(id)
    setError("")
    window.scrollTo(0, 0)
  }

  const save = async () => {
    setSaving(true)
    setError("")
    const { toolsText, outcomesText, ...rest } = form
    const payload = {
      ...rest,
      tools: toolsText.split(",").map((s) => s.trim()).filter(Boolean),
      outcomes: lines(outcomesText),
      installment: form.installment.months > 0 ? { amount: Math.floor(form.price / 3), months: 3 } : { amount: 0, months: 0 },
    }
    const isNew = editingId === "new"
    const res = await fetch(isNew ? "/api/admin/programs" : `/api/admin/programs/${editingId}`, {
      method: isNew ? "POST" : "PUT",
      headers: authHeaders(),
      body: JSON.stringify(payload),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) return setError(data.message || "Алдаа гарлаа")
    setEditingId(null)
    load()
  }

  const remove = async (p: InPersonProgram) => {
    if (!window.confirm(`«${p.title}» хөтөлбөрийг устгах уу? Буцаах боломжгүй. Түр нуух бол «Сайтад харуулах»-ыг болиулаарай.`)) return
    await fetch(`/api/admin/programs/${p._id}`, { method: "DELETE", headers: authHeaders() })
    load()
  }

  if (editingId !== null) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
              {editingId === "new" ? "Шинэ танхимын сургалт" : "Хөтөлбөр засах"}
            </h2>
            <Button variant="ghost" size="icon" onClick={() => setEditingId(null)}><X className="h-4 w-4" /></Button>
          </div>

          {/* Үндсэн */}
          <div className={box}>
            <p className={h3}>Үндсэн мэдээлэл</p>
            <div>
              <label className={label}>Хөтөлбөрийн нэр *</label>
              <input className={field} value={form.title} onChange={(e) => set({ title: e.target.value })} />
            </div>
            <div>
              <label className={label}>Товч уриа</label>
              <input className={field} value={form.tagline} onChange={(e) => set({ tagline: e.target.value })} placeholder="ж: 3 сарын дотор дизайнер болно" />
            </div>
            <div>
              <label className={label}>Сургалтын тухай</label>
              <textarea className={field} rows={4} value={form.description} onChange={(e) => set({ description: e.target.value })} />
            </div>
            <div>
              <label className={label}>Зураг</label>
              <AdminImageInput folder="programs" value={form.image ? [form.image] : []} onChange={(u) => set({ image: u[0] || "" })} />
            </div>
          </div>

          {/* Хуваарь */}
          <div className={box}>
            <p className={h3}>Хугацаа, хуваарь</p>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className={label}>Эхлэх огноо *</label>
                <input type="date" className={field} value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} />
              </div>
              <div>
                <label className={label}>Дуусах огноо *</label>
                <input type="date" className={field} value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} />
              </div>
              <div>
                <label className={label}>Үргэлжлэх хугацаа</label>
                <input className={field} value={form.duration} onChange={(e) => set({ duration: e.target.value })} placeholder="ж: 3 сар" />
              </div>
            </div>
            <div>
              <label className={label}>Хичээллэх өдөр, цаг</label>
              <div className="space-y-2">
                {form.schedule.map((s, i) => (
                  <div key={i} className="flex gap-2">
                    <input className={field} value={s.day} placeholder="Лхагва" onChange={(e) => set({ schedule: form.schedule.map((x, j) => (j === i ? { ...x, day: e.target.value } : x)) })} />
                    <input className={field} value={s.time} placeholder="18:30 – 20:30" onChange={(e) => set({ schedule: form.schedule.map((x, j) => (j === i ? { ...x, time: e.target.value } : x)) })} />
                    <Button type="button" variant="ghost" size="icon" onClick={() => set({ schedule: form.schedule.filter((_, j) => j !== i) })}><X className="h-4 w-4" /></Button>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => set({ schedule: [...form.schedule, { day: "", time: "" }] })}>
                  <Plus className="h-4 w-4 mr-1" /> Өдөр нэмэх
                </Button>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={label}>Хичээлийн хэлбэр</label>
                <input className={field} value={form.sessionFormat} onChange={(e) => set({ sessionFormat: e.target.value })} placeholder="1 цаг онол + 1 цаг практик" />
              </div>
              <div>
                <label className={label}>Хичээлийн тоо</label>
                <input className={field} value={form.lessonCount} onChange={(e) => set({ lessonCount: e.target.value })} placeholder="40 гаруй удаагийн хичээл" />
              </div>
            </div>
          </div>

          {/* Төлбөр */}
          <div className={box}>
            <p className={h3}>Төлбөр</p>
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className={label}>Хувааж төлөх нийт үнэ (₮)</label>
                <input type="number" min={0} className={field} value={form.price || ""} onChange={(e) => set({ price: Number(e.target.value) })} />
              </div>
              <div>
                <label className={label}>Бүтэн урьдчилж төлөх үнэ (₮)</label>
                <input type="number" min={0} className={field} value={form.fullPrice || ""} onChange={(e) => set({ fullPrice: Number(e.target.value) })} placeholder="хоосон бол нийт төлбөртэй ижил" />
              </div>
              <div>
                <label className={label}>Онлайн элсэлтийн анги</label>
                <select className={field} value={form.classId || ""} onChange={(e) => set({ classId: e.target.value || null })}>
                  <option value="">Онлайнаар элсүүлэхгүй</option>
                  {classes.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 sm:col-span-3">
                <input type="checkbox" checked={form.installment.months > 0} onChange={(e) => set({ installment: { amount: 0, months: e.target.checked ? 3 : 0 } })} />
                Тэнцүү 3 хувааж төлж болно{form.installment.months > 0 && form.price > 0 && `: сар бүр ${formatPrice(Math.floor(form.price / 3))}`}
              </label>
            </div>
          </div>

          {/* Агуулга */}
          <div className={box}>
            <p className={h3}>Агуулга</p>
            <div>
              <label className={label}>Програм, хэрэгслүүд (таслалаар)</label>
              <input className={field} value={form.toolsText} onChange={(e) => set({ toolsText: e.target.value })} placeholder="Photoshop, Premiere Pro, Gemini" />
            </div>
            <div>
              <label className={label}>Төгсөхдөө юу чаддаг болох вэ (мөр бүр нэг зүйл)</label>
              <textarea className={field} rows={5} value={form.outcomesText} onChange={(e) => set({ outcomesText: e.target.value })} />
            </div>
            <div>
              <label className={label}>Хөтөлбөр (сар эсвэл үе шат бүрээр)</label>
              <div className="space-y-3">
                {form.roadmap.map((m, i) => {
                  const upd = (patch: Partial<typeof m>) => set({ roadmap: form.roadmap.map((x, j) => (j === i ? { ...x, ...patch } : x)) })
                  return (
                    <div key={i} className="rounded-md bg-gray-50 dark:bg-gray-900 p-3 space-y-2">
                      <div className="flex gap-2">
                        <input className={`${field} max-w-32`} value={m.label} placeholder="1-р сар" onChange={(e) => upd({ label: e.target.value })} />
                        <input className={field} value={m.title} placeholder="Гарчиг" onChange={(e) => upd({ title: e.target.value })} />
                        <Button type="button" variant="ghost" size="icon" onClick={() => set({ roadmap: form.roadmap.filter((_, j) => j !== i) })}><X className="h-4 w-4" /></Button>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-2">
                        <textarea className={field} rows={3} placeholder="Сэдвүүд (мөр бүр нэг)" value={m.topics.join("\n")} onChange={(e) => upd({ topics: e.target.value.split("\n") })} />
                        <textarea className={field} rows={3} placeholder="Гарах бүтээл (мөр бүр нэг)" value={m.deliverables.join("\n")} onChange={(e) => upd({ deliverables: e.target.value.split("\n") })} />
                      </div>
                    </div>
                  )
                })}
                <Button type="button" variant="outline" size="sm" onClick={() => set({ roadmap: [...form.roadmap, { label: `${form.roadmap.length + 1}-р сар`, title: "", topics: [], deliverables: [] }] })}>
                  <Plus className="h-4 w-4 mr-1" /> Үе шат нэмэх
                </Button>
              </div>
            </div>
            <div>
              <label className={label}>Давуу талууд</label>
              <div className="space-y-2">
                {form.benefits.map((b, i) => (
                  <div key={i} className="flex gap-2">
                    <input className={`${field} max-w-60`} value={b.title} placeholder="Гарчиг" onChange={(e) => set({ benefits: form.benefits.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} />
                    <input className={field} value={b.description} placeholder="Тайлбар" onChange={(e) => set({ benefits: form.benefits.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)) })} />
                    <Button type="button" variant="ghost" size="icon" onClick={() => set({ benefits: form.benefits.filter((_, j) => j !== i) })}><X className="h-4 w-4" /></Button>
                  </div>
                ))}
                <Button type="button" variant="outline" size="sm" onClick={() => set({ benefits: [...form.benefits, { title: "", description: "" }] })}>
                  <Plus className="h-4 w-4 mr-1" /> Давуу тал нэмэх
                </Button>
              </div>
            </div>
          </div>

          {/* Багш */}
          <div className={box}>
            <p className={h3}>Сургагч багш <span className="font-normal text-sm text-gray-500">(нэр хоосон бол харагдахгүй)</span></p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={label}>Нэр</label>
                <input className={field} value={form.instructor.name} onChange={(e) => set({ instructor: { ...form.instructor, name: e.target.value } })} />
              </div>
              <div>
                <label className={label}>Албан тушаал</label>
                <input className={field} value={form.instructor.role} onChange={(e) => set({ instructor: { ...form.instructor, role: e.target.value } })} />
              </div>
            </div>
            <div>
              <label className={label}>Танилцуулга</label>
              <textarea className={field} rows={3} value={form.instructor.bio} onChange={(e) => set({ instructor: { ...form.instructor, bio: e.target.value } })} />
            </div>
            <div>
              <label className={label}>Тоон үзүүлэлт</label>
              <div className="space-y-2">
                {form.instructor.highlights.map((h, i) => {
                  const hl = form.instructor.highlights
                  return (
                    <div key={i} className="flex gap-2">
                      <input className={`${field} max-w-32`} value={h.value} placeholder="50+" onChange={(e) => set({ instructor: { ...form.instructor, highlights: hl.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)) } })} />
                      <input className={field} value={h.label} placeholder="сурагч бэлтгэсэн" onChange={(e) => set({ instructor: { ...form.instructor, highlights: hl.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) } })} />
                      <Button type="button" variant="ghost" size="icon" onClick={() => set({ instructor: { ...form.instructor, highlights: hl.filter((_, j) => j !== i) } })}><X className="h-4 w-4" /></Button>
                    </div>
                  )
                })}
                <Button type="button" variant="outline" size="sm" onClick={() => set({ instructor: { ...form.instructor, highlights: [...form.instructor.highlights, { value: "", label: "" }] } })}>
                  <Plus className="h-4 w-4 mr-1" /> Үзүүлэлт нэмэх
                </Button>
              </div>
            </div>
          </div>

          {/* Тохиргоо */}
          <div className="grid sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className={label}>URL (хоосон бол нэрээс)</label>
              <input className={field} value={form.slug} onChange={(e) => set({ slug: e.target.value })} />
            </div>
            <div>
              <label className={label}>Эрэмбэ (бага нь эхэнд)</label>
              <input type="number" className={field} value={form.order || 0} onChange={(e) => set({ order: Number(e.target.value) })} />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 pb-2">
              <input type="checkbox" checked={form.published !== false} onChange={(e) => set({ published: e.target.checked })} />
              Сайтад харуулах
            </label>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-2">
            <Button onClick={save} disabled={saving} className="bg-red-600 hover:bg-red-700 text-white">
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Хадгалах
            </Button>
            <Button variant="outline" onClick={() => setEditingId(null)}>Болих</Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Танхимын сургалт</h1>
          <p className="text-sm text-gray-500">Сайтын /in-person хуудас болон нүүр хуудсанд харагдана</p>
        </div>
        <Button onClick={() => open("new", empty())} className="bg-red-600 hover:bg-red-700 text-white">
          <Plus className="h-4 w-4 mr-2" /> Шинэ хөтөлбөр
        </Button>
      </div>

      {loading ? (
        <p className="text-gray-500">Ачаалж байна...</p>
      ) : items.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-600 dark:text-gray-300">Хөтөлбөр алга. «Шинэ хөтөлбөр» дээр дарж нэмнэ үү.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
          {items.map((p) => {
            const status = getProgramStatus(p)
            return (
              <div key={p._id} className="flex items-center gap-4 p-4">
                <div className="h-14 w-20 rounded bg-gray-100 dark:bg-gray-700 overflow-hidden shrink-0">
                  {p.image && <img src={p.image} alt="" className="h-full w-full object-cover" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate">{p.title}</p>
                  <p className="text-xs text-gray-500">
                    {formatMnDate(p.startDate)} – {formatMnDate(p.endDate)} · {formatPrice(p.price)} ·{" "}
                    <span className={status === "upcoming" ? "text-green-700" : ""}>{programStatusLabel[status]}</span>
                    {p.published === false && <span className="ml-2 rounded bg-yellow-100 text-yellow-800 px-1.5">Нуусан</span>}
                  </p>
                </div>
                {p.published !== false && (
                  <Link href={`/in-person/${p.slug}`} target="_blank" className="text-gray-500 hover:text-red-600" title="Сайтад харах">
                    <ExternalLink className="h-4 w-4" />
                  </Link>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  title="Хуулбарлаж шинэ анги нээх"
                  onClick={() => open("new", { ...toForm(p), slug: "", startDate: "", endDate: "", classId: null, published: false })}
                >
                  <Copy className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => open(p._id!, toForm(p))} title="Засах"><Pencil className="h-4 w-4" /></Button>
                <Button variant="ghost" size="icon" onClick={() => remove(p)} title="Устгах" className="text-red-600"><Trash2 className="h-4 w-4" /></Button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
