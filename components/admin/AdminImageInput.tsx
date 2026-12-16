"use client"

import { useRef, useState } from "react"
import { Loader2, Upload, X } from "lucide-react"
import { Button } from "@/components/ui/button"

async function uploadImage(file: File, folder: string): Promise<string> {
  const formData = new FormData()
  formData.append("file", file)
  formData.append("folder", folder)
  formData.append("preserve", "true")
  const res = await fetch("/api/cloudinary/upload", {
    method: "POST",
    headers: { Authorization: `Bearer ${localStorage.getItem("adminToken") || ""}` },
    body: formData,
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data?.data?.secure_url) {
    throw new Error(data?.error || "Зураг хуулахад алдаа гарлаа")
  }
  return data.data.secure_url as string
}

interface Props {
  value: string[]
  onChange: (urls: string[]) => void
  multiple?: boolean
  folder?: string
}

/** Нэг (cover) эсвэл олон (gallery) зураг хуулах, URL-аар нэмэх талбар. */
export default function AdminImageInput({ value, onChange, multiple = false, folder = "posts" }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [url, setUrl] = useState("")

  const handleFiles = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    setError("")
    try {
      const list = multiple ? Array.from(files) : [files[0]]
      const uploaded: string[] = []
      for (const f of list) uploaded.push(await uploadImage(f, folder))
      onChange(multiple ? [...value, ...uploaded] : uploaded)
    } catch (e: any) {
      setError(e.message)
    } finally {
      setBusy(false)
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  const addUrl = () => {
    const u = url.trim()
    if (!/^https?:\/\//.test(u)) return setError("Зөв URL оруулна уу (https://...)")
    onChange(multiple ? [...value, u] : [u])
    setUrl("")
    setError("")
  }

  return (
    <div className="space-y-3">
      {value.length > 0 && (
        <div className={multiple ? "grid grid-cols-3 sm:grid-cols-4 gap-2" : ""}>
          {value.map((src, i) => (
            <div key={src + i} className="relative group">
              <img src={src} alt="" className={`rounded-md object-cover w-full ${multiple ? "h-24" : "h-44"}`} />
              <button
                type="button"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                className="absolute top-1 right-1 rounded-full bg-black/70 p-1 text-white opacity-80 hover:opacity-100"
                aria-label="Устгах"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple={multiple}
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current?.click()}>
          {busy ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
          {multiple ? "Зургууд хуулах" : value.length ? "Зураг солих" : "Зураг хуулах"}
        </Button>
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="эсвэл зургийн URL"
          className="flex-1 min-w-40 rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:bg-gray-800 dark:border-gray-600"
        />
        <Button type="button" variant="outline" size="sm" onClick={addUrl}>Нэмэх</Button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}
