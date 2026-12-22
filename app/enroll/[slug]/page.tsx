import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { auth } from "@/auth"
import EnrollClient from "./EnrollClient"

export const metadata: Metadata = { title: "Хөтөлбөрт элсэх", robots: { index: false, follow: false } }

export default async function EnrollPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const session = await auth()
  if (!session?.user?.email) redirect(`/login?callbackUrl=${encodeURIComponent(`/enroll/${slug}`)}`)
  return <EnrollClient slug={slug} />
}
