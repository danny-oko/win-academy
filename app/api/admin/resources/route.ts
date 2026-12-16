import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongoose"
import Resource from "@/lib/models/Resource"
import { requireAdminRequest } from "@/lib/admin-api-auth"

export async function GET(request: NextRequest) {
  const denied = requireAdminRequest(request)
  if (denied) return denied

  await dbConnect()
  const resources = await Resource.find({}).sort({ order: 1, createdAt: -1 }).lean()
  return NextResponse.json({ resources })
}

export async function POST(request: NextRequest) {
  const denied = requireAdminRequest(request)
  if (denied) return denied

  try {
    const body = await request.json()
    if (!body.title?.trim()) {
      return NextResponse.json({ message: "Гарчиг оруулна уу" }, { status: 400 })
    }
    const storage = body.storage === "url" ? "url" : "cloudinary"
    if (storage === "cloudinary" && !body.publicId) {
      return NextResponse.json({ message: "PDF файлаа хуулна уу" }, { status: 400 })
    }
    if (storage === "url" && !/^https?:\/\//.test(body.externalUrl || "")) {
      return NextResponse.json({ message: "Файлын зөв холбоос оруулна уу" }, { status: 400 })
    }

    await dbConnect()
    const resource = await Resource.create({
      title: body.title,
      description: body.description || "",
      category: body.category || "",
      coverImage: body.coverImage || "",
      storage,
      publicId: storage === "cloudinary" ? body.publicId : "",
      externalUrl: storage === "url" ? body.externalUrl : "",
      fileName: body.fileName || "",
      fileSize: Number(body.fileSize) || 0,
      pageCount: Number(body.pageCount) || 0,
      published: body.published !== false,
      order: Number(body.order) || 0,
    })
    return NextResponse.json({ resource }, { status: 201 })
  } catch (error) {
    console.error("Create resource error:", error)
    return NextResponse.json({ message: "Хадгалах үед алдаа гарлаа" }, { status: 500 })
  }
}
