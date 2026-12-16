import { NextRequest, NextResponse } from "next/server"
import dbConnect from "@/lib/mongoose"
import Post from "@/lib/models/Post"
import { requireAdminRequest, slugify } from "@/lib/admin-api-auth"

export async function GET(request: NextRequest) {
  const denied = requireAdminRequest(request)
  if (denied) return denied

  await dbConnect()
  const posts = await Post.find({}).sort({ publishedAt: -1 }).lean()
  return NextResponse.json({ posts })
}

export async function POST(request: NextRequest) {
  const denied = requireAdminRequest(request)
  if (denied) return denied

  try {
    const body = await request.json()
    if (!body.title?.trim()) {
      return NextResponse.json({ message: "Гарчиг оруулна уу" }, { status: 400 })
    }

    await dbConnect()

    let slug = slugify(body.slug?.trim() || body.title)
    if (await Post.exists({ slug })) slug = `${slug}-${Date.now().toString(36)}`

    const post = await Post.create({
      title: body.title,
      slug,
      category: body.category === "work" ? "work" : "news",
      excerpt: body.excerpt || "",
      content: body.content || "",
      coverImage: body.coverImage || "",
      gallery: Array.isArray(body.gallery) ? body.gallery.filter(Boolean) : [],
      author: body.author || "",
      program: body.program || "",
      published: body.published !== false,
      publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
    })

    return NextResponse.json({ post }, { status: 201 })
  } catch (error) {
    console.error("Create post error:", error)
    return NextResponse.json({ message: "Хадгалах үед алдаа гарлаа" }, { status: 500 })
  }
}
