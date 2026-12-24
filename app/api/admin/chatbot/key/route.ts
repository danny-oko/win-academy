import { NextRequest, NextResponse } from "next/server"
import { fail, requireClassAdmin } from "@/lib/classes"
import ChatSettings from "@/lib/models/ChatSettings"
import { API_BASE, getChatSettings } from "@/lib/chatbot"
import { encrypt } from "@/lib/contracts"

/** Түлхүүрийг шалгаад шифрлэж хадгална. Түлхүүрийг хариу болон логт хэзээ ч гаргахгүй. */
export async function PUT(request: NextRequest) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  const body = await request.json().catch(() => ({}))
  const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : ""
  if (!/^sk-ant-[\w-]{20,300}$/.test(apiKey)) return fail("Түлхүүр «sk-ant-»-ээр эхэлсэн байх ёстой. Бүтнээр нь хуулсан эсэхээ шалгана уу")
  if (apiKey.startsWith("sk-ant-admin")) return fail("Энэ нь админ түлхүүр байна. API Keys хэсгээс энгийн түлхүүр үүсгэнэ үү")
  try {
    const res = await fetch(`${API_BASE()}/v1/models?limit=1`, {
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
      signal: AbortSignal.timeout(15_000),
      cache: "no-store",
    })
    if (res.status === 401 || res.status === 403) return fail("Claude энэ түлхүүрийг хүлээж авсангүй. Шинээр үүсгээд дахин оруулна уу")
    if (!res.ok) return fail("Claude-тэй холбогдож чадсангүй. Түр хүлээгээд дахин оролдоно уу", 502)
  } catch {
    return fail("Claude-тэй холбогдож чадсангүй. Түр хүлээгээд дахин оролдоно уу", 502)
  }
  try {
    await getChatSettings() // холболт
    await ChatSettings.updateOne({ key: "main" }, { $set: { apiKeyEnc: encrypt(apiKey), apiKeyHint: apiKey.slice(-4) } }, { upsert: true })
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("Chatbot key save error:", (error as Error).name)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}

export async function DELETE(request: NextRequest) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    await getChatSettings()
    await ChatSettings.updateOne({ key: "main" }, { $set: { apiKeyEnc: "", apiKeyHint: "", enabled: false } })
    return NextResponse.json({ ok: true })
  } catch {
    return fail("Устгахад алдаа гарлаа", 500)
  }
}
