import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { ChevronLeft } from "lucide-react"
import dbConnect from "@/lib/mongoose"
import Post from "@/lib/models/Post"
import { formatPostDate } from "@/lib/post-utils"

export const dynamic = "force-dynamic"

type PostDoc = {
  _id: string
  title: string
  slug: string
  category: "work" | "news"
  excerpt: string
  content: string
  coverImage: string
  gallery: string[]
  author: string
  program: string
  publishedAt: string
}

async function getPost(slug: string): Promise<PostDoc | null> {
  try {
    await dbConnect()
    const doc = await Post.findOne({ slug: slug.toLowerCase(), published: true }).lean()
    return doc ? JSON.parse(JSON.stringify(doc)) : null
  } catch (error) {
    console.error("News detail error:", error)
    return null
  }
}

async function getRelated(post: PostDoc): Promise<PostDoc[]> {
  try {
    const docs = await Post.find({
      published: true,
      category: post.category,
      _id: { $ne: post._id },
      publishedAt: { $lte: new Date() },
    })
      .sort({ publishedAt: -1 })
      .limit(3)
      .select("title slug coverImage publishedAt category")
      .lean()
    return JSON.parse(JSON.stringify(docs))
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const post = await getPost(decodeURIComponent(slug))
  if (!post) return { title: "Нийтлэл олдсонгүй" }
  return {
    title: post.title,
    description: post.excerpt || undefined,
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt || undefined,
      images: post.coverImage ? [post.coverImage] : undefined,
    },
  }
}

export default async function NewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const post = await getPost(decodeURIComponent(slug))
  if (!post) notFound()

  const related = await getRelated(post)
  const paragraphs = post.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)

  return (
    <article className="bg-background">
      <header className="max-w-3xl mx-auto px-4 sm:px-6 pt-12">
        <Link href="/news" className="inline-flex items-center text-sm text-muted-foreground hover:text-[#FF344A]">
          <ChevronLeft className="h-4 w-4 mr-1" /> Бүтээл ба мэдээ
        </Link>
        <p className="mt-6 text-sm font-semibold text-[#FF344A]">
          {post.category === "work" ? "Бүтээл" : "Мэдээ"}
          {post.program && <span className="text-muted-foreground font-normal"> · {post.program}</span>}
        </p>
        <h1 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-extrabold text-foreground leading-tight">{post.title}</h1>
        <p className="mt-4 text-sm text-muted-foreground">
          {formatPostDate(post.publishedAt)}
          {post.author && ` · ${post.author}`}
        </p>
      </header>

      {post.coverImage && (
        <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-8">
          <img src={post.coverImage} alt={post.title} className="w-full rounded-2xl object-cover max-h-[640px]" />
        </div>
      )}

      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        {post.excerpt && <p className="text-xl text-foreground font-medium leading-relaxed mb-8">{post.excerpt}</p>}
        <div className="space-y-5 text-lg text-foreground/90 leading-relaxed">
          {paragraphs.map((p, i) => (
            <p key={i} className="whitespace-pre-line">{p}</p>
          ))}
        </div>
      </div>

      {post.gallery?.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12">
          <h2 className="text-2xl font-bold text-foreground mb-6">Зургийн цомог</h2>
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 [&>*]:mb-4">
            {post.gallery.map((src, i) => (
              <a key={i} href={src} target="_blank" rel="noopener noreferrer" className="block break-inside-avoid">
                <img src={src} alt={`${post.title} — ${i + 1}`} loading="lazy" className="w-full rounded-xl hover:opacity-90 transition-opacity" />
              </a>
            ))}
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="border-t border-border">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
            <h2 className="text-2xl font-bold text-foreground mb-6">Бусад {post.category === "work" ? "бүтээлүүд" : "мэдээ"}</h2>
            <div className="grid sm:grid-cols-3 gap-6">
              {related.map((r) => (
                <Link key={r._id} href={`/news/${r.slug}`} className="group">
                  <div className="aspect-[4/3] rounded-xl overflow-hidden bg-muted">
                    {r.coverImage && <img src={r.coverImage} alt={r.title} loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />}
                  </div>
                  <p className="mt-3 font-semibold text-foreground group-hover:text-[#FF344A] line-clamp-2">{r.title}</p>
                  <p className="text-xs text-muted-foreground mt-1">{formatPostDate(r.publishedAt)}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  )
}
