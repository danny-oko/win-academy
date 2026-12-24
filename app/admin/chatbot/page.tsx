"use client"

import { useEffect, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { Bubbles, type Msg } from "@/components/chat/ChatParts"
import { call, field, labelCls, Pill, primary } from "@/components/classes/ui"
import { formatDateTimeUB } from "@/lib/class-utils"

type Settings = { enabled: boolean; faq: string; monthlyLimit: number; keyHint: string }
type Chat = { _id: string; messages: { role: "user" | "assistant"; text: string }[]; needsHuman: boolean; page: string; updatedAt: string }
type Data = { settings: Settings; usage: { messages: number; usd: number }; chats: Chat[]; ready: boolean }
const card = "bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
const muted = "text-sm text-gray-600 dark:text-gray-300"
const api = (url: string, method = "GET", body?: unknown) => call(url, method, body, { Authorization: `Bearer ${localStorage.getItem("adminToken") || ""}` })

export default function AdminChatbotPage() {
  const [tab, setTab] = useState<"settings" | "chats">("settings")
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState("")
  const load = async () => {
    const r = await api("/api/admin/chatbot")
    if (r.ok) setData(r.data as Data)
    else setError(r.message)
  }
  useEffect(() => { load() }, [])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Чатбот</h1>
      <div role="tablist" className="mb-6 mt-4 flex gap-2">
        {([["settings", "Тохиргоо, туршилт"], ["chats", "Хүмүүсийн асуулт"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => { setTab(k); load() }} className={`rounded-md px-4 py-2 text-sm font-medium ${tab === k ? "bg-gray-900 text-white dark:bg-white dark:text-gray-900" : "text-gray-700 hover:bg-gray-200 dark:text-gray-200"}`}>{l}</button>
        ))}
      </div>
      {error && <p role="alert" className="mb-4 text-red-600">{error}</p>}
      {!data ? !error && <p className={muted}>Ачаалж байна...</p> : tab === "settings" ? <SettingsTab data={data} reload={load} /> : <Chats chats={data.chats} />}
    </div>
  )
}

function SettingsTab({ data, reload }: { data: Data; reload: () => Promise<void> }) {
  const [s, setS] = useState(data.settings)
  useEffect(() => { if (!data.settings.enabled) setS((v) => ({ ...v, enabled: false })) }, [data.settings.enabled])
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const save = async () => {
    setSaving(true)
    const r = await api("/api/admin/chatbot", "PUT", s)
    setSaving(false)
    setMsg({ ok: r.ok, t: r.ok ? (s.enabled ? "Хадгаллаа. Чатбот сайтад харагдаж байна." : "Хадгаллаа. Чатбот сайтад харагдахгүй байна.") : r.message })
  }
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[3fr_2fr]">
      <div className={`${card} min-w-0 space-y-6 p-5 text-gray-900 dark:text-white`}>
        <KeyForm ready={data.ready} hint={data.settings.keyHint} reload={reload} />
        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-1" checked={s.enabled} disabled={!data.ready && !s.enabled} onChange={(e) => setS({ ...s, enabled: e.target.checked })} />
          <span><b>Чатботыг сайтад харуулах</b><br />Эхлээд хажуугийн хэсэгт туршаад, дараа нь чагтлаарай.</span>
        </label>
        <div>
          <label className={labelCls} htmlFor="lim">Сард хариулах мессежийн дээд тоо</label>
          <input id="lim" type="number" min={1} max={50000} className={`${field} max-w-40`} value={s.monthlyLimit || ""} onChange={(e) => setS({ ...s, monthlyLimit: Number(e.target.value) })} />
          <p className={`mt-1 ${muted}`}>Энэ сард: {data.usage.messages} мессеж, ойролцоогоор ${data.usage.usd.toFixed(2)}. Хязгаарт хүрвэл чатбот Messenger, утас руу чиглүүлнэ.</p>
        </div>
        <div>
          <label className={labelCls} htmlFor="faq">Асуулт, хариулт</label>
          <p className={`mb-2 ${muted}`}>Хөтөлбөр, курс, үнэ, хуваарь, утас, хаягийг сайтаас автоматаар уншдаг тул энд бичих хэрэггүй. «#»-ээр эхэлсэн мөрийг чатбот уншихгүй.</p>
          <textarea id="faq" rows={24} className={field} value={s.faq} onChange={(e) => setS({ ...s, faq: e.target.value })} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button className={primary} onClick={save} disabled={saving}>Хадгалах</Button>
          {msg && <p role="status" className={`text-sm ${msg.ok ? "text-green-700 dark:text-green-400" : "text-red-600"}`}>{msg.t}</p>}
        </div>
      </div>
      <TestChat faq={s.faq} ready={data.ready} />
    </div>
  )
}

function KeyForm({ ready, hint, reload }: { ready: boolean; hint: string; reload: () => Promise<void> }) {
  const [value, setValue] = useState("")
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null)
  const run = async (method: "PUT" | "DELETE") => {
    if (method === "DELETE" && !window.confirm("Түлхүүрийг устгавал чатбот унтарна. Устгах уу?")) return
    setBusy(true)
    const r = await api("/api/admin/chatbot/key", method, method === "PUT" ? { apiKey: value.trim() } : undefined)
    setBusy(false)
    if (r.ok) { setValue(""); await reload() }
    setMsg({ ok: r.ok, t: r.ok ? (method === "PUT" ? "Түлхүүр зөв, хадгаллаа." : "Түлхүүрийг устгалаа.") : r.message })
  }
  return (
    <form onSubmit={(e) => { e.preventDefault(); run("PUT") }} className="rounded-lg border border-gray-200 p-4 dark:border-gray-700">
      <label className={labelCls} htmlFor="apikey">Claude API түлхүүр {ready ? <Pill tone="green">{hint ? `Тохируулсан …${hint}` : "Тохируулсан"}</Pill> : <Pill tone="yellow">Оруулаагүй</Pill>}</label>
      <div className="flex gap-2">
        <input id="apikey" type="password" autoComplete="new-password" spellCheck={false} data-1p-ignore className={field} placeholder={ready ? "Солих бол шинэ түлхүүрээ буулгана" : "sk-ant-… түлхүүрээ буулгана"} value={value} onChange={(e) => setValue(e.target.value)} />
        <Button type="submit" className={primary} disabled={busy || !value.trim()}>{busy ? "Шалгаж байна" : "Хадгалах"}</Button>
        {hint && <Button type="button" variant="outline" disabled={busy} onClick={() => run("DELETE")}>Устгах</Button>}
      </div>
      <p className={`mt-2 ${muted}`}>Шифрлэж хадгална. Хадгалсны дараа хэн ч, та ч дахин харах боломжгүй.</p>
      {msg && <p role="status" className={`mt-1 text-sm ${msg.ok ? "text-green-700 dark:text-green-400" : "text-red-600"}`}>{msg.t}</p>}
    </form>
  )
}

function TestChat({ faq, ready }: { faq: string; ready: boolean }) {
  const [messages, setMessages] = useState<Msg[]>([])
  const listRef = useRef<HTMLDivElement>(null)
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight }) }, [messages])
  const [input, setInput] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || busy) return
    const next: Msg[] = [...messages, { role: "user", text: input.trim() }]
    setMessages(next); setInput(""); setBusy(true); setError("")
    const r = await api("/api/admin/chatbot/test", "POST", { messages: next, faq })
    setBusy(false)
    if (r.ok) return setMessages([...next, { role: "assistant", text: r.data.reply, needsHuman: r.data.needsHuman }])
    setMessages(messages); setInput(input); setError(r.message)
  }
  return (
    <div className={`${card} min-w-0 p-5`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold text-gray-900 dark:text-white">Туршиж үзэх</h2>
        {messages.length > 0 && <Button size="sm" variant="outline" onClick={() => setMessages([])}>Цэвэрлэх</Button>}
      </div>
      <p className={`mt-1 ${muted}`}>{ready ? "Зөвхөн танд харагдана. Хадгалаагүй асуулт, хариултаа ч туршина." : "API түлхүүр тохируулсны дараа туршина."}</p>
      <div ref={listRef} className="my-4 max-h-[420px] space-y-3 overflow-y-auto"><Bubbles messages={messages} busy={busy} /></div>
      {error && <p role="alert" className="mb-2 text-sm text-red-600">{error}</p>}
      <form onSubmit={send} className="flex gap-2">
        <input className={field} aria-label="Туршилтын асуулт" maxLength={500} disabled={!ready} value={input} onChange={(e) => setInput(e.target.value)} placeholder="ж: Дизайны сургалт хэзээ эхлэх вэ?" />
        <Button type="submit" className={primary} disabled={!ready || busy || !input.trim()}>Асуух</Button>
      </form>
    </div>
  )
}

function Chats({ chats }: { chats: Chat[] }) {
  const [only, setOnly] = useState(false)
  const rows = only ? chats.filter((c) => c.needsHuman) : chats
  return (
    <div className="space-y-3">
      <label className="flex items-center gap-2 text-sm text-gray-900 dark:text-white"><input type="checkbox" checked={only} onChange={(e) => setOnly(e.target.checked)} />Зөвхөн чатбот хариулж чадаагүй</label>
      <p className={muted}>Сүүлийн 200 яриа. 90 хоногийн дараа автоматаар устана.</p>
      {rows.length === 0 && <p className={`${card} p-8 text-center ${muted}`}>Одоогоор яриа алга.</p>}
      {rows.map((c) => (
        <details key={c._id} className={`${card} p-4`}>
          <summary className="cursor-pointer text-sm text-gray-900 dark:text-white">
            <span className="font-medium">{c.messages[0]?.text.slice(0, 120)}</span>
            <span className={`ml-2 ${muted}`}>{formatDateTimeUB(c.updatedAt)}</span>
            {c.needsHuman && <span className="ml-2"><Pill tone="yellow">Хариулж чадаагүй</Pill></span>}
          </summary>
          <div className="mt-4 space-y-3"><Bubbles messages={c.messages} busy={false} /></div>
        </details>
      ))}
    </div>
  )
}
