import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { auth } from "@/auth"

export const metadata: Metadata = { title: "Гэрээ, төлбөр", robots: { index: false, follow: false } }

export default async function ContractsLayout({ children }: { children: React.ReactNode }) {
  const session = await auth()
  if (!session?.user?.email) redirect("/login?callbackUrl=/classes")
  return <div className="min-h-[70vh] bg-background">{children}</div>
}
