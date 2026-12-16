import Link from "next/link"
import type { Metadata } from "next"
import dbConnect from "@/lib/mongoose"
import Post from "@/lib/models/Post"
import { formatPostDate } from "@/lib/post-utils"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Бүтээл ба мэдээ",
  description: "WIN Academy-ийн суралцагчдын бүтээл, сургалтын явцын мэдээ мэдээлэл.",
}

const tabs = [
  { key: "all", label: "Бүгд" },
  { key: "work", label: "Бүтээлүүд" },
  { key: "news", label: "Мэдээ, явц" },
] as const

type PostCard = {
  _id: string
  title: string
  slug: string
  category: "work" | "news"
  excerpt: string
  coverImage: string
  author: string
  publishedAt: string
}

async function getPosts(type: string): Promise<PostCard[]> {
  try {
    await dbConnect()
    const filter: Record<string, unknown> = { published: true, publishedAt: { $lte: new Date() } }
    if (type === "work" || type === "news") filter.category = type
    const docs = await Post.find(filter)
      .sort({ publishedAt: -1 })
      .limit(60)
      .select("title slug category excerpt coverImage author publishedAt")
      .lean()
    return JSON.parse(JSON.stringify(docs))
  } catch (error) {
    console.error("News list error:", error)
    return []
  }
}

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type = "all" } = await searchParams
  const posts = await getPosts(type)
  const [featured, ...rest] = posts

  return (
    <div className="bg-background">
      <section className="border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-8">
          <p className="text-sm font-semibold tracking-[0.2em] text-[#FF344A] uppercase mb-3">Блог</p>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-foreground">Бүтээл ба мэдээ</h1>
          <p className="mt-3 text-lg text-muted-foreground max-w-2xl">
            Суралцагчдын хийсэн бүтээлүүд, анги бүрийн сургалтын явц, үзэсгэлэн, хамгаалалтын мэдээ.
          </p>
          <nav className="mt-8 flex gap-2 overflow-x-auto">
            {tabs.map((t) => {
              const active = type === t.key || (t.key === "all" && !["work", "news"].includes(type))
              return (
                <Link
                  key={t.key}
                  href={t.key === "all" ? "/news" : `/news?type=${t.key}`}
                  className={`rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                    active ? "bg-[#FF344A] text-white" : "bg-muted text-foreground hover:bg-[#FF344A]/10"
                  }`}
                >
                  {t.label}
                </Link>
              )
            })}
          </nav>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {posts.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-xl font-semibold text-foreground">Нийтлэл удахгүй орно</p>
            <p className="mt-2 text-muted-foreground">Суралцагчдын бүтээл, сургалтын мэдээг энд тогтмол хүргэнэ.</p>
          </div>
        ) : (
          <>
            {featured && (
              <Link href={`/news/${featured.slug}`} className="group grid lg:grid-cols-2 gap-8 items-center mb-14">
                <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-muted">
                  {featured.coverImage && (
                    <img
                      src={featured.coverImage}
                      alt={featured.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  )}
                </div>
                <div>
                  <CategoryTag category={featured.category} />
                  <h2 className="mt-3 text-3xl lg:text-4xl font-bold text-foreground group-hover:text-[#FF344A] transition-colors">
                    {featured.title}
                  </h2>
                  {featured.excerpt && <p className="mt-4 text-lg text-muted-foreground line-clamp-3">{featured.excerpt}</p>}
                  <p className="mt-4 text-sm text-muted-foreground">
                    {formatPostDate(featured.publishedAt)}
                    {featured.author && ` · ${featured.author}`}
                  </p>
                </div>
              </Link>
            )}

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {rest.map((p) => (
                <Link key={p._id} href={`/news/${p.slug}`} className="group">
                  <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-muted">
                    {p.coverImage && (
                      <img
                        src={p.coverImage}
                        alt={p.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                  </div>
                  <div className="mt-4">
                    <CategoryTag category={p.category} />
                    <h3 className="mt-2 text-xl font-bold text-foreground group-hover:text-[#FF344A] transition-colors line-clamp-2">
                      {p.title}
                    </h3>
                    {p.excerpt && <p className="mt-2 text-muted-foreground text-sm line-clamp-2">{p.excerpt}</p>}
                    <p className="mt-2 text-xs text-muted-foreground">
                      {formatPostDate(p.publishedAt)}
                      {p.author && ` · ${p.author}`}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  )
}

function CategoryTag({ category }: { category: "work" | "news" }) {
  return (
    <span
      className={`inline-block rounded-md px-2.5 py-1 text-xs font-semibold ${
        category === "work" ? "bg-[#FF344A]/10 text-[#FF344A]" : "bg-foreground/10 text-foreground"
      }`}
    >
      {category === "work" ? "Бүтээл" : "Мэдээ"}
    </span>
  )
}
