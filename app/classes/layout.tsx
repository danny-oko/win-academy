import type { Metadata } from "next"
import { auth } from "@/auth"
import { redirect } from "next/navigation"

export const metadata: Metadata = { title: "Миний анги", robots: { index: false, follow: false } }

export default async function ClassesLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user?.email) redirect("/login?callbackUrl=/classes")
  return <div className="min-h-[70vh] bg-background">{children}</div>
}
