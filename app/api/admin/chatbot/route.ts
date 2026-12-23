import { NextRequest, NextResponse } from "next/server"
import { fail, plain, requireClassAdmin } from "@/lib/classes"
import ChatConversation from "@/lib/models/ChatConversation"
import ChatSettings from "@/lib/models/ChatSettings"
import { chatKeyReady, getChatSettings, getMonthUsage } from "@/lib/chatbot"

export async function GET(request: NextRequest) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    const settings = await getChatSettings()
    const [usage, chats] = await Promise.all([
      getMonthUsage(),
      ChatConversation.find({}).sort({ updatedAt: -1 }).limit(200).select("-key").lean(),
    ])
    return NextResponse.json(plain({ settings, usage, chats, ready: chatKeyReady() }))
  } catch (error) {
    console.error("Chatbot admin error:", (error as Error).message)
    return fail("Алдаа гарлаа", 500)
  }
}

export async function PUT(request: NextRequest) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    const b = await request.json()
    const faq = typeof b.faq === "string" ? b.faq.trim() : ""
    if (faq.length > 20000) return fail("Асуулт, хариулт 20,000 тэмдэгтээс хэтэрсэн байна")
    const monthlyLimit = Math.floor(Number(b.monthlyLimit))
    if (!(monthlyLimit >= 1 && monthlyLimit <= 50000)) return fail("Сарын хязгаар 1–50,000 хооронд байна")
    if (b.enabled === true && !chatKeyReady()) return fail("Эхлээд Vercel дээр ANTHROPIC_API_KEY тохируулна уу")
    await getChatSettings() // холболт
    await ChatSettings.updateOne({ key: "main" }, { $set: { enabled: b.enabled === true, faq, monthlyLimit } }, { upsert: true })
    return NextResponse.json({ settings: await getChatSettings() })
  } catch (error) {
    console.error("Chatbot settings error:", (error as Error).message)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}
