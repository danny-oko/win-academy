import { NextRequest, NextResponse } from "next/server"
import { fail, requireClassAdmin } from "@/lib/classes"
import { askClaude, buildPrompt, chatKeyReady, getChatSettings, MAX_CHARS, maskPrivate, reserve } from "@/lib/chatbot"

export const maxDuration = 30

/** Зочдод нээхээс өмнө админ туршина. Яриа хадгалагдахгүй. */
export async function POST(request: NextRequest) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  if (!chatKeyReady()) return fail("Эхлээд Vercel дээр ANTHROPIC_API_KEY тохируулна уу", 503)
  try {
    const b = await request.json()
    const messages = (Array.isArray(b.messages) ? b.messages : [])
      .slice(-12)
      .map((m: any) => ({ role: m?.role === "assistant" ? ("assistant" as const) : ("user" as const), text: maskPrivate(String(m?.text || "").slice(0, m?.role === "assistant" ? 4000 : MAX_CHARS)) }))
      .filter((m: any) => m.text)
    if (messages.at(-1)?.role !== "user") return fail("Асуултаа бичнэ үү")
    const s = await getChatSettings()
    if ((await reserve(`admin-${Math.random()}`, s.monthlyLimit)) !== "ok") return fail("Сарын хязгаар дүүрсэн байна", 429)
    const a = await askClaude(await buildPrompt(typeof b.faq === "string" ? b.faq.slice(0, 20000) : s.faq), messages)
    return NextResponse.json({ reply: a.text, needsHuman: a.needsHuman })
  } catch (error) {
    const m = (error as Error).message
    console.error("Chatbot test error:", m)
    // Админд шалтгааныг ойлгомжтой хэлнэ
    if (/ 401 /.test(m)) return fail("API түлхүүр буруу байна. Vercel дээрх ANTHROPIC_API_KEY-г шалгана уу", 502)
    if (/credit|billing/i.test(m)) return fail("Claude Console-ийн кредит дууссан байна. Цэнэглэнэ үү", 502)
    if (/ 429 | 529 /.test(m)) return fail("AI үйлчилгээ ачаалалтай байна. Түр хүлээгээд дахин оролдоно уу", 502)
    return fail("AI хариулсангүй. Дахин оролдоно уу", 502)
  }
}
