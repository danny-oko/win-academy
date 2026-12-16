import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import { v2 as cloudinary } from "cloudinary"
import dbConnect from "@/lib/mongoose"
import Resource from "@/lib/models/Resource"
import ResourceDownload from "@/lib/models/ResourceDownload"
import { requireAdminRequest } from "@/lib/admin-api-auth"

cloudinary.config({
  cloud_name: process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
})

type Ctx = { params: Promise<{ resourceId: string }> }

/** Тухайн материалыг татсан хэрэглэгчдийн жагсаалт */
export async function GET(request: NextRequest, { params }: Ctx) {
  const denied = requireAdminRequest(request)
  if (denied) return denied
  const { resourceId } = await params
  if (!mongoose.isValidObjectId(resourceId)) return NextResponse.json({ message: "Буруу ID" }, { status: 400 })

  await dbConnect()
  const downloads = await ResourceDownload.find({ resourceId }).sort({ createdAt: -1 }).limit(1000).lean()
  return NextResponse.json({ downloads })
}

export async function PUT(request: NextRequest, { params }: Ctx) {
  const denied = requireAdminRequest(request)
  if (denied) return denied
  const { resourceId } = await params
  if (!mongoose.isValidObjectId(resourceId)) return NextResponse.json({ message: "Буруу ID" }, { status: 400 })

  try {
    const body = await request.json()
    await dbConnect()

    const update: Record<string, unknown> = {}
    for (const key of ["title", "description", "category", "coverImage", "fileName"]) {
      if (typeof body[key] === "string") update[key] = body[key]
    }
    for (const key of ["fileSize", "pageCount", "order"]) {
      if (body[key] !== undefined) update[key] = Number(body[key]) || 0
    }
    if (typeof body.published === "boolean") update.published = body.published
    if (body.storage === "cloudinary" && body.publicId) {
      update.storage = "cloudinary"
      update.publicId = body.publicId
      update.externalUrl = ""
    } else if (body.storage === "url" && /^https?:\/\//.test(body.externalUrl || "")) {
      update.storage = "url"
      update.externalUrl = body.externalUrl
      update.publicId = ""
    }

    const resource = await Resource.findByIdAndUpdate(resourceId, update, { new: true })
    if (!resource) return NextResponse.json({ message: "Олдсонгүй" }, { status: 404 })
    return NextResponse.json({ resource })
  } catch (error) {
    console.error("Update resource error:", error)
    return NextResponse.json({ message: "Хадгалах үед алдаа гарлаа" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const denied = requireAdminRequest(request)
  if (denied) return denied
  const { resourceId } = await params
  if (!mongoose.isValidObjectId(resourceId)) return NextResponse.json({ message: "Буруу ID" }, { status: 400 })

  await dbConnect()
  const resource = await Resource.findByIdAndDelete(resourceId)
  if (resource?.storage === "cloudinary" && resource.publicId) {
    try {
      await cloudinary.uploader.destroy(resource.publicId, { resource_type: "raw", type: "private" })
    } catch (error) {
      console.error("Cloudinary delete error:", error)
    }
  }
  await ResourceDownload.deleteMany({ resourceId })
  return NextResponse.json({ success: true })
}
