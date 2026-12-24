import { randomBytes } from "crypto"
import { NextRequest, NextResponse } from "next/server"
import { fail, text } from "@/lib/classes"
import ChatConversation from "@/lib/models/ChatConversation"
import { askClaude, buildPrompt, chatKeyReady, getChatSettings, MAX_CHARS, MAX_TURNS, maskPrivate, reserve } from "@/lib/chatbot"

export const dynamic = "force-dynamic"
export const maxDuration = 30

/** Чатбот зочдод харагдах эсэх */
export async function GET() {
  try {
    return NextResponse.json({ on: (await getChatSettings()).enabled && (await chatKeyReady()) })
  } catch {
    return NextResponse.json({ on: false })
  }
}

const handoff = (reply: string, key?: string, end = false) => NextResponse.json({ reply, needsHuman: true, key, end })

export async function POST(request: NextRequest) {
  // Өөр сайтаас манай эрхээр ашиглахаас хамгаална
  const site = request.headers.get("sec-fetch-site")
  if (site && site !== "same-origin") return fail("Буруу хүсэлт", 403)
  try {
    if (!(await chatKeyReady())) return fail("Чатбот идэвхгүй байна", 503)
    const settings = await getChatSettings()
    if (!settings.enabled) return fail("Чатбот идэвхгүй байна", 503)

    const body = await request.json().catch(() => ({}))
    const raw = typeof body.message === "string" ? body.message.trim() : ""
    if (!raw) return fail("Асуултаа бичнэ үү")
    if (raw.length > MAX_CHARS) return fail(`Асуултаа ${MAX_CHARS} тэмдэгтэд багтаана уу`)
    const message = maskPrivate(raw)

    // Яриаг серверт хадгална: зочин чатботын өмнөх хариултыг хуурамчаар оруулах боломжгүй
    const given = typeof body.key === "string" && /^[a-f\d]{48}$/.test(body.key) ? body.key : ""
    const found: any = given ? await ChatConversation.findOne({ key: given }).lean() : null
    const key: string = found ? given : randomBytes(24).toString("hex")
    const history: any[] = found?.messages || []
    if (history.filter((m) => m.role === "user").length >= MAX_TURNS)
      return handoff("Энэ яриа нэлээд урт боллоо. Дэлгэрэнгүйг манай ажилтнаас шууд асуугаарай, эсвэл шинэ яриа эхлүүлнэ үү.", key, true)

    const ip = (request.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "unknown"
    const slot = await reserve(ip, settings.monthlyLimit)
    if (slot === "visitor") return handoff("Та өнөөдөр олон асуулт асуулаа. Үргэлжлүүлэх бол манай ажилтантай холбогдоорой.", key)
    if (slot === "month") return handoff("Чатбот түр завсарлаж байна. Манай ажилтан танд туслахад бэлэн.", key)

    const asked = { role: "user" as const, text: message, at: new Date() }
    let answer: { text: string; needsHuman: boolean }
    let failed = false
    try {
      answer = await askClaude(await buildPrompt(settings.faq), [...history, asked])
    } catch (error) {
      console.error("Chatbot error:", (error as Error).message)
      failed = true
      answer = { text: "Уучлаарай, яг одоо хариулж чадсангүй. Дахин оролдох эсвэл манай ажилтантай холбогдоорой.", needsHuman: true }
    }
    await ChatConversation.updateOne(
      { key },
      {
        // Алдааны хариуг AI-ийн дараагийн түүхэнд оруулахгүй ч хоёр «user» дараалбал API нэгтгэж уншина
        $push: { messages: { $each: failed ? [asked] : [asked, { role: "assistant", text: answer.text, at: new Date() }] } },
        ...(answer.needsHuman ? { $set: { needsHuman: true } } : {}),
        $setOnInsert: { page: text(body.page, 200) },
      },
      { upsert: true }
    )
    return NextResponse.json({ reply: answer.text, needsHuman: answer.needsHuman, key })
  } catch (error) {
    console.error("Chat route error:", (error as Error).message)
    return fail("Алдаа гарлаа. Дахин оролдоно уу", 500)
  }
}
