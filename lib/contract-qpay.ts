/** Гэрээний төлбөрийн QPay v2 холболт. Дүнг үргэлж серверт тооцсон гэрээнээс авна. */
const cfg = () => ({
  base: (process.env.QPAY_BASE_URL || "").replace(/\/$/, ""),
  user: process.env.QPAY_USERNAME || process.env.QPAY_CLIENT_ID || "",
  pass: process.env.QPAY_PASSWORD || process.env.QPAY_CLIENT_SECRET || "",
  code: process.env.QPAY_INVOICE_CODE || "",
})

export const qpayReady = () => Object.values(cfg()).every(Boolean)

let token: { value: string; until: number } | null = null

async function getToken() {
  if (token && token.until > Date.now()) return token.value
  const c = cfg()
  const res = await fetch(`${c.base}/v2/auth/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${Buffer.from(`${c.user}:${c.pass}`).toString("base64")}` },
    signal: AbortSignal.timeout(10000),
  })
  if (!res.ok) throw new Error(`QPay auth ${res.status}`)
  const d = await res.json()
  // QPay expires_in-д хугацаа биш, дуусах агшныг (unix секунд) буцаадаг хувилбар бий тул богино хугацаанд л хадгална
  token = { value: d.access_token, until: Date.now() + 5 * 60 * 1000 }
  return token.value
}

async function post(path: string, body: unknown, retry = true): Promise<any> {
  const res = await fetch(`${cfg().base}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${await getToken()}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10000),
  })
  if (res.status === 401 && retry) {
    token = null
    return post(path, body, false)
  }
  if (!res.ok) throw new Error(`QPay ${path} ${res.status}`)
  return res.json()
}

export async function createInvoice(p: { ref: string; receiver: string; description: string; amount: number; callbackUrl: string }) {
  const d = await post("/v2/invoice", {
    invoice_code: cfg().code,
    sender_invoice_no: p.ref,
    invoice_receiver_code: p.receiver,
    invoice_description: p.description.slice(0, 255),
    amount: p.amount,
    allow_partial: false,
    allow_exceed: false,
    callback_url: p.callbackUrl,
  })
  if (!d.invoice_id) throw new Error("QPay returned no invoice")
  return { id: d.invoice_id, qrText: d.qr_text || "", qrImage: d.qr_image || "", urls: d.urls || [], createdAt: new Date() }
}

/** Төлөгдсөн дүн (төлөгдөөгүй бол 0) */
export async function checkInvoicePaid(invoiceId: string): Promise<number> {
  const d = await post("/v2/payment/check", { object_type: "INVOICE", object_id: invoiceId, offset: { page_number: 1, page_limit: 100 } })
  return (d.rows || []).filter((r: any) => r.payment_status === "PAID").reduce((t: number, r: any) => t + Number(r.payment_amount || 0), 0)
}
