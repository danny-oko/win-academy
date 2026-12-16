"use client"

import { useEffect, useRef, useState } from "react"
import { Plus, Pencil, Trash2, Users, Loader2, FileUp, Download, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import AdminImageInput from "@/components/admin/AdminImageInput"

interface ResourceItem {
  _id: string
  title: string
  description: string
  category: string
  coverImage: string
  storage: "cloudinary" | "url"
  publicId: string
  externalUrl: string
  fileName: string
  fileSize: number
  pageCount: number
  published: boolean
  order: number
  downloadCount: number
}

interface DownloadItem {
  _id: string
  email: string
  name: string
  createdAt: string
}

const empty = (): Omit<ResourceItem, "_id" | "downloadCount"> => ({
  title: "",
  description: "",
  category: "",
  coverImage: "",
  storage: "cloudinary",
  publicId: "",
  externalUrl: "",
  fileName: "",
  fileSize: 0,
  pageCount: 0,
  published: true,
  order: 0,
})

const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("adminToken") || ""}`,
})

const field = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:bg-gray-800 dark:border-gray-600 dark:text-white"
const label = "block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1"
const MAX_MB = 10

export default function AdminResourcesPage() {
  const [items, setItems] = useState<ResourceItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState(empty())
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState("")
  const [downloads, setDownloads] = useState<{ title: string; list: DownloadItem[] } | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    setLoading(true)
    const res = await fetch("/api/admin/resources", { headers: authHeaders() })
    if (res.ok) setItems((await res.json()).resources)
    setLoading(false)
  }

  useEffect(() => {
    load()
  }, [])

  const uploadPdf = async (file: File | undefined) => {
    if (!file) return
    if (file.type !== "application/pdf") return setError("Зөвхөн PDF файл хуулна")
    if (file.size > MAX_MB * 1024 * 1024) {
      return setError(`Файл ${MAX_MB}MB-аас том байна. Google Drive-д байршуулаад «Холбоос» сонголтыг ашиглана уу.`)
    }
    setUploading(true)
    setError("")
    try {
      const signRes = await fetch("/api/admin/resources/sign-upload", { method: "POST", headers: authHeaders() })
      const sign = await signRes.json()
      if (!signRes.ok) throw new Error(sign.message || "Гарын үсэг авахад алдаа гарлаа")

      const fd = new FormData()
      fd.append("file", file)
      fd.append("api_key", sign.apiKey)
      fd.append("timestamp", String(sign.timestamp))
      fd.append("signature", sign.signature)
      fd.append("folder", sign.folder)
      fd.append("type", sign.type)
      const up = await fetch(sign.uploadUrl, { method: "POST", body: fd })
      const data = await up.json()
      if (!up.ok) throw new Error(data?.error?.message || "Cloudinary руу хуулахад алдаа гарлаа")

      setForm((f) => ({
        ...f,
        storage: "cloudinary",
        publicId: data.public_id,
        fileName: file.name,
        fileSize: data.bytes || file.size,
        title: f.title || file.name.replace(/\.pdf$/i, ""),
      }))
    } catch (e: any) {
      setError(e.message)
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ""
    }
  }

  const save = async () => {
    if (!form.title.trim()) return setError("Гарчиг оруулна уу")
    setSaving(true)
    setError("")
    const isNew = editingId === "new"
    const res = await fetch(isNew ? "/api/admin/resources" : `/api/admin/resources/${editingId}`, {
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

  const remove = async (r: ResourceItem) => {
    if (!window.confirm(`«${r.title}» материалыг устгах уу? Файл болон татсан түүх хамт устана. Буцаах боломжгүй.`)) return
    await fetch(`/api/admin/resources/${r._id}`, { method: "DELETE", headers: authHeaders() })
    load()
  }

  const showDownloads = async (r: ResourceItem) => {
    const res = await fetch(`/api/admin/resources/${r._id}`, { headers: authHeaders() })
    if (res.ok) setDownloads({ title: r.title, list: (await res.json()).downloads })
  }

  const exportCsv = () => {
    if (!downloads) return
    const rows = [["Нэр", "И-мэйл", "Огноо"], ...downloads.list.map((d) => [d.name, d.email, d.createdAt.slice(0, 16).replace("T", " ")])]
    const csv = "﻿" + rows.map((r) => r.map((c) => `"${(c || "").replace(/"/g, '""')}"`).join(",")).join("\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    a.download = `tatsan-hereglegchid.csv`
    a.click()
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Үнэгүй материал (PDF)</h1>
          <p className="text-sm text-gray-500">Сайтын /resources хэсэгт. Зөвхөн нэвтэрсэн хэрэглэгч татна.</p>
        </div>
        {editingId === null && (
          <Button onClick={() => { setForm(empty()); setEditingId("new"); setError("") }} className="bg-red-600 hover:bg-red-700 text-white">
            <Plus className="h-4 w-4 mr-2" /> Шинэ материал
          </Button>
        )}
      </div>

      {editingId !== null ? (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6 space-y-5">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">{editingId === "new" ? "Шинэ материал" : "Материал засах"}</h2>

          <div>
            <label className={label}>Файл *</label>
            <div className="flex gap-4 mb-3 text-sm">
              <label className="flex items-center gap-2">
                <input type="radio" checked={form.storage === "cloudinary"} onChange={() => setForm({ ...form, storage: "cloudinary" })} />
                PDF хуулах (≤ {MAX_MB}MB)
              </label>
              <label className="flex items-center gap-2">
                <input type="radio" checked={form.storage === "url"} onChange={() => setForm({ ...form, storage: "url" })} />
                Холбоос (Google Drive г.м)
              </label>
            </div>
            {form.storage === "cloudinary" ? (
              <div className="flex items-center gap-3">
                <input ref={fileRef} type="file" accept="application/pdf" className="hidden" onChange={(e) => uploadPdf(e.target.files?.[0])} />
                <Button type="button" variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()}>
                  {uploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <FileUp className="h-4 w-4 mr-2" />}
                  {form.publicId ? "PDF солих" : "PDF сонгох"}
                </Button>
                {form.publicId && (
                  <span className="text-sm text-green-700">✓ {form.fileName || form.publicId} ({Math.round(form.fileSize / 1024)} KB)</span>
                )}
              </div>
            ) : (
              <input className={field} value={form.externalUrl} onChange={(e) => setForm({ ...form, externalUrl: e.target.value })} placeholder="https://drive.google.com/..." />
            )}
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className={label}>Гарчиг *</label>
              <input className={field} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className={label}>Ангилал</label>
              <input className={field} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="ж: Photoshop, AI" />
            </div>
          </div>

          <div>
            <label className={label}>Тайлбар</label>
            <textarea className={field} rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label className={label}>Хуудасны тоо</label>
              <input type="number" min={0} className={field} value={form.pageCount || ""} onChange={(e) => setForm({ ...form, pageCount: Number(e.target.value) })} />
            </div>
            <div>
              <label className={label}>Эрэмбэ (бага нь эхэнд)</label>
              <input type="number" className={field} value={form.order} onChange={(e) => setForm({ ...form, order: Number(e.target.value) })} />
            </div>
            <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 mt-6">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} />
              Сайтад харуулах
            </label>
          </div>

          <div>
            <label className={label}>Нүүр зураг (заавал биш)</label>
            <AdminImageInput folder="resource-covers" value={form.coverImage ? [form.coverImage] : []} onChange={(u) => setForm({ ...form, coverImage: u[0] || "" })} />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-2">
            <Button onClick={save} disabled={saving || uploading} className="bg-red-600 hover:bg-red-700 text-white">
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />} Хадгалах
            </Button>
            <Button variant="outline" onClick={() => setEditingId(null)}>Болих</Button>
          </div>
        </div>
      ) : loading ? (
        <p className="text-gray-500">Ачаалж байна...</p>
      ) : items.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-gray-800 rounded-lg border border-dashed border-gray-300">
          <p className="text-gray-600 dark:text-gray-300">Материал алга. «Шинэ материал» дээр дарж эхний PDF-ээ нэмнэ үү.</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700">
          {items.map((r) => (
            <div key={r._id} className="flex items-center gap-4 p-4">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900 dark:text-white truncate">{r.title}</p>
                <p className="text-xs text-gray-500">
                  {r.storage === "cloudinary" ? "PDF файл" : "Холбоос"}
                  {r.category && ` · ${r.category}`}
                  {!r.published && <span className="ml-2 rounded bg-yellow-100 text-yellow-800 px-1.5">Нуусан</span>}
                </p>
              </div>
              <button onClick={() => showDownloads(r)} className="text-sm text-gray-600 dark:text-gray-300 hover:text-red-600 flex items-center gap-1" title="Татсан хүмүүс">
                <Users className="h-4 w-4" /> {r.downloadCount}
              </button>
              <Button variant="ghost" size="icon" onClick={() => { const { _id, downloadCount, ...rest } = r; setForm({ ...empty(), ...rest }); setEditingId(_id); setError("") }} title="Засах">
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" onClick={() => remove(r)} title="Устгах" className="text-red-600"><Trash2 className="h-4 w-4" /></Button>
            </div>
          ))}
        </div>
      )}

      {downloads && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4" onClick={() => setDownloads(null)}>
          <div className="bg-white dark:bg-gray-800 rounded-lg w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">Татсан хэрэглэгчид</p>
                <p className="text-xs text-gray-500">{downloads.title} · {downloads.list.length} удаа</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={exportCsv} disabled={!downloads.list.length}>
                  <Download className="h-4 w-4 mr-1" /> CSV
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setDownloads(null)}><X className="h-4 w-4" /></Button>
              </div>
            </div>
            <div className="overflow-y-auto divide-y divide-gray-100 dark:divide-gray-700">
              {downloads.list.length === 0 ? (
                <p className="p-6 text-center text-gray-500">Одоогоор хэн ч татаагүй байна.</p>
              ) : (
                downloads.list.map((d) => (
                  <div key={d._id} className="flex justify-between gap-4 px-4 py-2.5 text-sm">
                    <span className="text-gray-900 dark:text-white">{d.name || "—"}</span>
                    <span className="text-gray-600 dark:text-gray-300 flex-1 truncate">{d.email}</span>
                    <span className="text-gray-400 shrink-0">{d.createdAt.slice(0, 10)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
