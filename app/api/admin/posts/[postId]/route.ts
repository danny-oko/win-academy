import { NextRequest, NextResponse } from "next/server"
import mongoose from "mongoose"
import dbConnect from "@/lib/mongoose"
import Post from "@/lib/models/Post"
import { requireAdminRequest, slugify } from "@/lib/admin-api-auth"

type Ctx = { params: Promise<{ postId: string }> }

export async function PUT(request: NextRequest, { params }: Ctx) {
  const denied = requireAdminRequest(request)
  if (denied) return denied

  const { postId } = await params
  if (!mongoose.isValidObjectId(postId)) {
    return NextResponse.json({ message: "Буруу ID" }, { status: 400 })
  }

  try {
    const body = await request.json()
    await dbConnect()

    const update: Record<string, unknown> = {}
    for (const key of ["title", "excerpt", "content", "coverImage", "author", "program"]) {
      if (typeof body[key] === "string") update[key] = body[key]
    }
    if (body.category === "work" || body.category === "news") update.category = body.category
    if (typeof body.published === "boolean") update.published = body.published
    if (body.publishedAt) update.publishedAt = new Date(body.publishedAt)
    if (Array.isArray(body.gallery)) update.gallery = body.gallery.filter(Boolean)
    if (typeof body.slug === "string" && body.slug.trim()) {
      const slug = slugify(body.slug)
      const clash = await Post.exists({ slug, _id: { $ne: postId } })
      if (clash) return NextResponse.json({ message: "Энэ URL өөр нийтлэлд ашиглагдсан байна" }, { status: 409 })
      update.slug = slug
    }

    const post = await Post.findByIdAndUpdate(postId, update, { new: true })
    if (!post) return NextResponse.json({ message: "Олдсонгүй" }, { status: 404 })
    return NextResponse.json({ post })
  } catch (error) {
    console.error("Update post error:", error)
    return NextResponse.json({ message: "Хадгалах үед алдаа гарлаа" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: Ctx) {
  const denied = requireAdminRequest(request)
  if (denied) return denied

  const { postId } = await params
  if (!mongoose.isValidObjectId(postId)) {
    return NextResponse.json({ message: "Буруу ID" }, { status: 400 })
  }

  await dbConnect()
  await Post.findByIdAndDelete(postId)
  return NextResponse.json({ success: true })
}
