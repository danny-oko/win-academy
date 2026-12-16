import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { v2 as cloudinary } from "cloudinary"
import { auth } from "@/auth"
import dbConnect from "@/lib/mongoose"
import Resource from "@/lib/models/Resource"
import ResourceDownload from "@/lib/models/ResourceDownload"

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

export const dynamic = "force-dynamic"

type Ctx = { params: Promise<{ resourceId: string }> }

export async function GET(request: NextRequest, { params }: Ctx) {
  const { resourceId } = await params
  const session = await auth()

  // Нэвтрээгүй бол нэвтрэх хуудас руу, буцаад материалын хуудсанд ирнэ
  if (!session?.user?.email) {
    const login = new URL("/login", request.url)
    login.searchParams.set("callbackUrl", "/resources")
    return NextResponse.redirect(login)
  }

  if (!mongoose.isValidObjectId(resourceId)) {
    return NextResponse.json({ error: "Материал олдсонгүй" }, { status: 404 })
  }

  await dbConnect()
  const resource = await Resource.findOne({ _id: resourceId, published: true })
  if (!resource) {
    return NextResponse.json({ error: "Материал олдсонгүй" }, { status: 404 })
  }

  let target = ""
  if (resource.storage === "cloudinary" && resource.publicId) {
    target = cloudinary.utils.private_download_url(resource.publicId, "", {
      resource_type: "raw",
      type: "private",
      attachment: true,
      expires_at: Math.floor(Date.now() / 1000) + 10 * 60,
    })
  } else if (resource.storage === "url" && /^https?:\/\//.test(resource.externalUrl)) {
    target = resource.externalUrl
  }

  if (!target) {
    return NextResponse.json({ error: "Файл тохируулагдаагүй байна" }, { status: 500 })
  }

  try {
    await Promise.all([
      ResourceDownload.create({
        resourceId: resource._id,
        userId: (session.user as any).id || "",
        email: session.user.email,
        name: session.user.name || "",
      }),
      Resource.updateOne({ _id: resource._id }, { $inc: { downloadCount: 1 } }),
    ])
  } catch (error) {
    // Бүртгэл алдаатай байсан ч татахыг зогсоохгүй
    console.error("Resource download log error:", error)
  }

  return NextResponse.redirect(target, { headers: { "Cache-Control": "no-store" } })
}
