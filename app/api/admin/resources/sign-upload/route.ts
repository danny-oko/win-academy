import { NextRequest, NextResponse } from "next/server"
import { v2 as cloudinary } from "cloudinary"
import { requireAdminRequest } from "@/lib/admin-api-auth"

/**
 * PDF-ийг хөтчөөс шууд Cloudinary руу (private) хуулахад шаардлагатай гарын үсэг өгнө.
 * Файл манай серверээр дамжихгүй тул Vercel-ийн 4.5MB хязгаарт баригдахгүй.
 */
export async function POST(request: NextRequest) {
  const denied = requireAdminRequest(request)
  if (denied) return denied

  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME
  const apiKey = process.env.CLOUDINARY_API_KEY
  const apiSecret = process.env.CLOUDINARY_API_SECRET
  if (!cloudName || !apiKey || !apiSecret) {
    return NextResponse.json({ message: "Cloudinary тохируулагдаагүй байна" }, { status: 500 })
  }

  const params = {
    folder: "free-resources",
    type: "private",
    timestamp: Math.floor(Date.now() / 1000),
  }
  const signature = cloudinary.utils.api_sign_request(params, apiSecret)

  return NextResponse.json({
    ...params,
    signature,
    apiKey,
    uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/raw/upload`,
  })
}
