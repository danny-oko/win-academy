"use client"

import { useEffect, useRef, useState } from "react"
import { usePathname } from "next/navigation"
import { MessageCircle, RotateCcw, Send, X } from "lucide-react"
import { call } from "@/components/classes/ui"
import { Bubbles, type Msg } from "@/components/chat/ChatParts"

const STORE = "win-chat"
const hello: Msg = { role: "assistant", text: "Сайн байна уу! Би WIN Academy-ийн AI туслах. Сургалт, үнэ, хуваарь, элсэлтийн талаар асуугаарай." }
const starters = ["Ямар сургалтууд байгаа вэ?", "Үнэ, төлбөрийн нөхцөл", "Яаж элсэх вэ?"]
// Анхаарал сарниулахгүйн тулд эдгээр хуудсанд харагдахгүй
const hidden = /^\/(admin|learn|checkout|payment|enroll|contracts|classes)(\/|$)/

export default function ChatWidget() {
  const pathname = usePathname() || "/"
  const [on, setOn] = useState(false)
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<Msg[]>([hello])
  const [key, setKey] = useState("")
  const [input, setInput] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")
  const [ended, setEnded] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const openerRef = useRef<HTMLButtonElement>(null)
  const show = on && !hidden.test(pathname)

  useEffect(() => {
    call("/api/chat").then((r) => setOn(r.ok && r.data.on === true))
    try {
      const s = JSON.parse(sessionStorage.getItem(STORE) || "null")
      if (s?.key && Array.isArray(s.messages)) { setKey(s.key); setMessages(s.messages) }
    } catch {}
  }, [])
  useEffect(() => {
    if (key) try { sessionStorage.setItem(STORE, JSON.stringify({ key, messages })) } catch {}
  }, [key, messages])
  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight }) }, [messages, busy, open, error])
  useEffect(() => { if (open) inputRef.current?.focus() }, [open])

  if (!show) return null

  const close = () => { setOpen(false); setTimeout(() => openerRef.current?.focus(), 0) }
  const reset = () => {
    setKey(""); setMessages([hello]); setError(""); setEnded(false)
    try { sessionStorage.removeItem(STORE) } catch {}
    inputRef.current?.focus()
  }
  const send = async (q: string) => {
    const message = q.trim()
    if (!message || busy || ended) return
    setMessages((m) => [...m, { role: "user", text: message }])
    setInput(""); setError(""); setBusy(true)
    const r = await call("/api/chat", "POST", { message, key, page: pathname })
    setBusy(false)
    if (!r.ok) {
      setMessages((m) => m.slice(0, -1)); setInput(message)
      return setError(r.message)
    }
    if (r.data.key) setKey(r.data.key)
    if (r.data.end) setEnded(true)
    setMessages((m) => [...m, { role: "assistant", text: r.data.reply, needsHuman: r.data.needsHuman }])
  }

  if (!open)
    return (
      <button ref={openerRef} onClick={() => setOpen(true)} className="fixed bottom-4 right-4 z-[60] inline-flex h-14 items-center gap-2 rounded-full bg-[#D81E34] px-5 text-sm font-semibold text-white shadow-lg hover:bg-[#B9172B] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D81E34] print:hidden">
        <MessageCircle className="h-5 w-5" aria-hidden />Асуух
      </button>
    )

  return (
    <section
      role="dialog" aria-label="WIN Academy AI туслах"
      onKeyDown={(e) => { if (e.key === "Escape") close() }}
      className="fixed inset-x-0 bottom-0 z-[80] flex h-[85dvh] flex-col overflow-hidden rounded-t-2xl border border-border bg-background shadow-2xl sm:inset-x-auto sm:bottom-4 sm:right-4 sm:h-[600px] sm:max-h-[calc(100dvh-6rem)] sm:w-[380px] sm:rounded-2xl print:hidden"
    >
      <header className="flex items-center justify-between gap-2 bg-[#111111] px-4 py-3 text-white">
        <div><p className="font-bold">WIN Academy</p><p className="text-xs text-gray-300">AI туслах</p></div>
        <div className="flex">
          <button onClick={reset} disabled={busy} aria-label="Шинэ яриа эхлүүлэх" title="Шинэ яриа" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10 disabled:opacity-50"><RotateCcw className="h-4 w-4" /></button>
          <button onClick={close} aria-label="Чатыг хаах" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-white/10"><X className="h-5 w-5" /></button>
        </div>
      </header>
      <div ref={listRef} role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto overscroll-contain p-4">
        <Bubbles messages={messages} busy={busy} />
        {messages.length === 1 && !busy && (
          <div className="flex flex-wrap gap-2">
            {starters.map((s) => <button key={s} onClick={() => send(s)} className="min-h-10 rounded-full border border-[#FF344A] px-3 text-sm text-foreground hover:bg-[#FF344A]/10">{s}</button>)}
          </div>
        )}
        {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input) }} className="border-t border-border p-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef} rows={1} maxLength={500} value={input} disabled={ended} aria-label="Асуултаа бичих"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(input) } }}
            placeholder={ended ? "Шинэ яриа эхлүүлнэ үү" : "Асуултаа бичнэ үү"}
            className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-input bg-background px-3 py-2.5 text-base text-foreground sm:text-sm"
          />
          <button type="submit" disabled={busy || ended || !input.trim()} aria-label="Илгээх" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#D81E34] text-white hover:bg-[#B9172B] disabled:opacity-40"><Send className="h-4 w-4" /></button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">AI алдаж болно. Регистр, картын мэдээллээ бүү бичээрэй. Яриа 90 хоног хадгалагдана.</p>
      </form>
    </section>
  )
}
