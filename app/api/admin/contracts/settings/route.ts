import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongoose"
import { fail, requireClassAdmin, text } from "@/lib/classes"
import ContractSettings from "@/lib/models/ContractSettings"
import { getSettings } from "@/lib/contracts"
import { contractFields } from "@/lib/contract-template"
import { qpayReady } from "@/lib/contract-qpay"

export async function GET(request: NextRequest) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    await dbConnect()
    return NextResponse.json({ settings: await getSettings(), qpay: qpayReady() })
  } catch (error) {
    console.error("Contract settings error:", (error as Error).message)
    return fail("Алдаа гарлаа", 500)
  }
}

const required = ["дугаар", "огноо", "овог", "нэр", "регистр", "асран_хамгаалагч", "хөтөлбөр", "төлбөрийн_нөхцөл"]

export async function PUT(request: NextRequest) {
  const denied = requireClassAdmin(request)
  if (denied) return denied
  try {
    const b = await request.json()
    const template = text(b.template, 60000)
    const used = Array.from(template.matchAll(/\{\{\s*([^{}\s]+)\s*\}\}/g), (m) => m[1])
    const unknown = used.find((k) => !(contractFields as readonly string[]).includes(k))
    if (unknown) return fail(`{{${unknown}}} гэсэн талбар байхгүй`)
    const missing = required.find((k) => !used.includes(k))
    if (missing) return fail(`Гэрээнд {{${missing}}} талбар заавал байна`)
    await dbConnect()
    await ContractSettings.updateOne(
      { key: "main" },
      { $set: { enabled: b.enabled === true, vat: b.vat === true, bankInfo: text(b.bankInfo, 500), template } },
      { upsert: true }
    )
    return NextResponse.json({ settings: await getSettings() })
  } catch (error) {
    console.error("Contract settings save error:", (error as Error).message)
    return fail("Хадгалахад алдаа гарлаа", 500)
  }
}
