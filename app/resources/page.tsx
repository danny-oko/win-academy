import Link from "next/link"
import type { Metadata } from "next"
import { Download, FileText, Lock } from "lucide-react"
import { auth } from "@/auth"
import dbConnect from "@/lib/mongoose"
import Resource from "@/lib/models/Resource"
import { Button } from "@/components/ui/button"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Үнэгүй материал",
  description: "WIN Academy-ийн үнэгүй сургалтын PDF материалууд. Бүртгүүлээд үнэгүй татаж аваарай.",
}

type ResourceCard = {
  _id: string
  title: string
  description: string
  category: string
  coverImage: string
  fileSize: number
  pageCount: number
}

async function getResources(): Promise<ResourceCard[]> {
  try {
    await dbConnect()
    const docs = await Resource.find({ published: true })
      .sort({ order: 1, createdAt: -1 })
      .select("title description category coverImage fileSize pageCount")
      .lean()
    return JSON.parse(JSON.stringify(docs))
  } catch (error) {
    console.error("Resources list error:", error)
    return []
  }
}

function formatSize(bytes: number) {
  if (!bytes) return ""
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`
}

export default async function ResourcesPage() {
  const [session, resources] = await Promise.all([auth().catch(() => null), getResources()])
  const loggedIn = !!session?.user?.email
  const loginHref = `/login?callbackUrl=${encodeURIComponent("/resources")}`
  const registerHref = `/register?callbackUrl=${encodeURIComponent("/resources")}`

  return (
    <div className="bg-background">
      <section className="bg-[#111111] text-white relative overflow-hidden">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_80%,rgba(255,52,74,0.3),transparent_50%)]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <p className="text-sm font-semibold tracking-[0.2em] text-[#FF344A] uppercase mb-3">Үнэгүй</p>
          <h1 className="text-4xl sm:text-5xl font-extrabold">Сургалтын материал</h1>
          <p className="mt-4 text-lg text-gray-300 max-w-2xl">
            Дизайн, AI, маркетингийн гарын авлага, загваруудыг PDF хэлбэрээр үнэгүй татаж аваарай.
          </p>
          {!loggedIn && (
            <div className="mt-8 inline-flex flex-col sm:flex-row sm:items-center gap-4 rounded-2xl bg-white/10 backdrop-blur p-5">
              <div className="flex items-center gap-3">
                <Lock className="h-5 w-5 text-[#FF344A]" />
                <p className="text-sm">Материал татахын тулд нэвтэрсэн байх шаардлагатай. Бүртгэл үнэгүй.</p>
              </div>
              <div className="flex gap-2">
                <Link href={registerHref}>
                  <Button className="bg-[#FF344A] hover:bg-[#E02A3C] text-white">Бүртгүүлэх</Button>
                </Link>
                <Link href={loginHref}>
                  <Button variant="outline" className="bg-transparent border-white/40 text-white hover:bg-white hover:text-gray-900">Нэвтрэх</Button>
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        {resources.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <p className="text-xl font-semibold text-foreground">Материал удахгүй нэмэгдэнэ</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {resources.map((r) => (
              <article key={r._id} className="rounded-2xl border border-border bg-card overflow-hidden flex flex-col hover:shadow-lg transition-shadow">
                <div className="aspect-[4/3] bg-muted relative">
                  {r.coverImage ? (
                    <img src={r.coverImage} alt={r.title} loading="lazy" className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#FF344A]/15 to-[#FF344A]/5">
                      <FileText className="h-16 w-16 text-[#FF344A]" />
                    </div>
                  )}
                  <span className="absolute top-3 left-3 rounded-md bg-black/75 text-white text-xs font-semibold px-2 py-1">PDF</span>
                </div>
                <div className="p-6 flex flex-col flex-1">
                  {r.category && <p className="text-xs font-semibold text-[#FF344A] uppercase tracking-wider">{r.category}</p>}
                  <h2 className="mt-1 text-xl font-bold text-foreground">{r.title}</h2>
                  {r.description && <p className="mt-2 text-sm text-muted-foreground line-clamp-3">{r.description}</p>}
                  <p className="mt-3 text-xs text-muted-foreground">
                    {[r.pageCount ? `${r.pageCount} хуудас` : "", formatSize(r.fileSize)].filter(Boolean).join(" · ")}
                  </p>
                  <div className="mt-auto pt-5">
                    {loggedIn ? (
                      <a href={`/api/resources/${r._id}/download`}>
                        <Button className="w-full bg-[#FF344A] hover:bg-[#E02A3C] text-white">
                          <Download className="h-4 w-4 mr-2" /> Татах
                        </Button>
                      </a>
                    ) : (
                      <Link href={loginHref}>
                        <Button variant="outline" className="w-full border-[#FF344A] text-[#FF344A] hover:bg-[#FF344A] hover:text-white">
                          <Lock className="h-4 w-4 mr-2" /> Нэвтэрч татах
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
