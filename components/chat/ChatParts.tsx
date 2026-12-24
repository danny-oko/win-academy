"use client"

import { MessageCircle, Phone } from "lucide-react"
import { academyContact } from "@/lib/data/in-person-programs"

export type Msg = { role: "user" | "assistant"; text: string; needsHuman?: boolean }
export const messengerUrl = "https://m.me/winacademymn"

/** Зөвхөн манай сайтын зам, утас, газрын зургийг холбоос болгоно. HTML-ийг хэзээ ч ажиллуулахгүй. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/(https:\/\/maps\.app\.goo\.gl\/\w+|(?:https:\/\/(?:www\.)?winacademy\.mn)?\/(?:in-person|consulting|courses|enroll|news|resources|about|register)(?:\/[\w-]+)*|\b\d{4}-\d{4}\b)/g)
  return (
    <>
      {parts.map((p, i) => {
        if (i % 2 === 0) return p
        if (/^\d/.test(p)) return academyContact.phones.includes(p) ? <a key={i} href={`tel:${p.replace("-", "")}`} className="font-semibold underline">{p}</a> : p
        if (p.startsWith("https://maps.")) return p === academyContact.mapUrl ? <a key={i} href={p} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Газрын зураг нээх</a> : p
        const path = p.replace(/^https:\/\/(?:www\.)?winacademy\.mn/, "")
        return <a key={i} href={path} className="break-all font-semibold underline">{path.startsWith("/enroll") ? "Онлайнаар элсэх" : `winacademy.mn${path}`}</a>
      })}
    </>
  )
}

export function Bubbles({ messages, busy }: { messages: Msg[]; busy: boolean }) {
  return (
    <>
      {messages.map((m, i) => (
        <div key={i} className={m.role === "user" ? "flex justify-end" : "flex flex-col items-start gap-2"}>
          <p className={`max-w-[85%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${m.role === "user" ? "bg-[#D81E34] text-white" : "bg-muted text-foreground"}`}>
            {m.role === "user" ? m.text : <RichText text={m.text} />}
          </p>
          {m.needsHuman && (
            <div className="flex flex-wrap gap-2">
              <a href={messengerUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-medium text-foreground hover:bg-muted"><MessageCircle className="h-4 w-4 text-[#FF344A]" aria-hidden />Messenger</a>
              <a href={`tel:${academyContact.phones[0].replace("-", "")}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border px-3 text-sm font-medium text-foreground hover:bg-muted"><Phone className="h-4 w-4 text-[#FF344A]" aria-hidden />{academyContact.phones[0]}</a>
            </div>
          )}
        </div>
      ))}
      {busy && <p className="text-sm text-muted-foreground">Хариулж байна…</p>}
    </>
  )
}
