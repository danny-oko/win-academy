"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Plus, Pencil, Trash2, ExternalLink, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import AdminImageInput from "@/components/admin/AdminImageInput"

interface PostItem {
  _id: string
  title: string
  slug: string
  category: "work" | "news"
  excerpt: string
  content: string
  coverImage: string
  gallery: string[]
  author: string
  program: string
  published: boolean
  publishedAt: string
}

const empty = (): Omit<PostItem, "_id"> => ({
  title: "",
  slug: "",
  category: "news",
  excerpt: "",
  content: "",
  coverImage: "",
  gallery: [],
  author: "",
  program: "",
  published: true,
  publishedAt: new Date().toISOString().slice(0, 10),
})

const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("adminToken") || ""}`,
})

const field = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-white"
const label = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"

export default function AdminPostsPage() {
  const [posts, setPosts] = useState<PostItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null) // "new" | id | null
  const [form, setForm] = useState(empty())
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState("")

  const load = async () => {
    setLoading(true)
    const res = await fetch("/api/admin/posts", { headers: authHeaders() })
    if (res.ok) setPosts((await res.json()).posts)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const startNew = () => {
    setForm(empty())
    setEditingId("new")
    setError("")
  }

  const startEdit = (p: PostItem) => {
    const { _id, ...rest } = p
    setForm({ ...empty(), ...rest, publishedAt: (p.publishedAt || "").slice(0, 10) })
    setEditingId(_id)
    setError("")
  }

  const save = async () => {
    if (!form.title.trim()) return setError("Гарчиг оруулна уу")
    setSaving(true)
    setError("")
    const isNew = editingId === "new"
    const res = await fetch(isNew ? "/api/admin/posts" : `/api/admin/posts/${editingId}`, {
      method: isNew ? "POST" : "PUT",
      headers: authHeaders(),
      body: JSON.stringify(form),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) return setError(data.message || "Алдаа гарлаа")
    setEditingId(null)
    load()
  }

  const remove = async (p: PostItem) => {
    if (!window.confirm(`«${p.title}» нийтлэлийг устгах уу? Буцаах боломжгүй.`)) return
    await fetch(`/api/admin/posts/${p._id}`, { method: "DELETE", headers: authHeaders() })
    load()
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Бүтээл ба мэдээ</h1>
          <p className="text-sm text-gray-500">Сайтын /news хэсэгт харагдах нийтлэлүүд</p>
        </div>
        {editingId === null && (
          <Button onClick={startNew} className="bg-red-600 hover:bg-red-700 text-white">
            <Plus className="h-4 w-4 mr-2" /> Шинэ нийтлэл
          </Button>
        )}
      </div>

      {editingId !== null ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-5">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
            {editingId === "new" ? "Шинэ нийтлэл" : "Нийтлэл засах"}
          </h2>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className={label}>Гарчиг *</label>
              <input className={field} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className={label}>Төрөл</label>
              <select className={field} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as any })}>
                <option value="news">Мэдээ, сургалтын явц</option>
                <option value="work">Суралцагчийн бүтээл</option>
              </select>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className={label}>{form.category === "work" ? "Бүтээлийн зохиогч" : "Нийтлэгч"}</label>
              <input className={field} value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} placeholder="ж: Б. Номин" />
            </div>
            <div>
              <label className={label}>Анги / хөтөлбөр</label>
              <input className={field} value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value })} placeholder="ж: График дизайн + AI мастер" />
            </div>
            <div>
              <label className={label}>Нийтлэх огноо</label>
              <input type="date" className={field} value={form.publishedAt} onChange={(e) => setForm({ ...form, publishedAt: e.target.value })} />
            </div>
          </div>

          <div>
            <label className={label}>Товч тайлбар</label>
            <textarea className={field} rows={2} value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} />
          </div>

          <div>
            <label className={label}>Үндсэн текст</label>
            <textarea className={field} rows={10} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            <p className="text-xs text-gray-500 mt-1">Догол мөрүүдийг хоосон мөрөөр тусгаарлана.</p>
          </div>

          <div>
            <label className={label}>Нүүр зураг</label>
            <AdminImageInput value={form.coverImage ? [form.coverImage] : []} onChange={(u) => setForm({ ...form, coverImage: u[0] || "" })} />
          </div>

          <div>
            <label className={label}>Зургийн цомог (бүтээлүүд, хичээлийн зураг)</label>
            <AdminImageInput multiple value={form.gallery} onChange={(u) => setForm({ ...form, gallery: u })} />
          </div>

          <div className="grid md:grid-cols-2 gap-4 items-end">
            <div>
              <label className={label}>URL (хоосон бол гарчгаас автоматаар)</label>
              <input className={field} value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="ж: gd-ai-angi-ehellee" />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
              Сайтад нийтлэх (сонголтгүй бол ноорог)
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
      ) : loading ? (
        <p className="text-gray-500">Ачаалж байна...</p>
      ) : posts.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-600 dark:text-gray-300">Нийтлэл алга. «Шинэ нийтлэл» дээр дарж эхний бүтээл, мэдээгээ оруулна уу.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
          {posts.map((p) => (
            <div key={p._id} className="flex items-center gap-4 p-4">
              <div className="h-14 w-20 rounded bg-gray-100 dark:bg-gray-700 overflow-hidden shrink-0">
                {p.coverImage && <img src={p.coverImage} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 dark:text-white truncate">{p.title}</p>
                <p className="text-xs text-gray-500">
                  {p.category === "work" ? "Бүтээл" : "Мэдээ"} · {(p.publishedAt || "").slice(0, 10)}
                  {!p.published && <span className="ml-2 rounded bg-yellow-100 text-yellow-800 px-1.5">Ноорог</span>}
                </p>
              </div>
              {p.published && (
                <Link href={`/news/${p.slug}`} target="_blank" className="text-gray-500 hover:text-red-600" title="Сайтад харах">
                  <ExternalLink className="h-4 w-4" />
                </Link>
              )}
              <Button variant="ghost" size="icon" onClick={() => startEdit(p)} title="Засах"><Pencil className="h-4 w-4" /></Button>
              <Button variant="ghost" size="icon" onClick={() => remove(p)} title="Устгах" className="text-red-600"><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
