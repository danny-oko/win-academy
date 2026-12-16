import { NextRequest, NextResponse } from "next/server"
import jwt from "jsonwebtoken"

/**
 * Admin API хүсэлтийн Bearer токеныг шалгана.
 * Амжилттай бол null, үгүй бол алдааны хариу (NextResponse) буцаана.
 */
export function requireAdminRequest(request: NextRequest): NextResponse | null {
  const authHeader = request.headers.get("authorization")
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 })
  }

  try {
    const decoded = jwt.verify(
      authHeader.substring(7),
      process.env.JWT_SECRET || "your-secret-key"
    ) as any
    if (decoded?.role !== "admin") {
      return NextResponse.json({ message: "Access denied" }, { status: 403 })
    }
  } catch {
    return NextResponse.json({ message: "Invalid token" }, { status: 401 })
  }

  return null
}

/** Гарчгаас URL-д ашиглах slug үүсгэнэ (кирилл үсгийг латинаар). */
const CYR: Record<string, string> = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "yo", ж: "j", з: "z", и: "i",
  й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", ө: "u", п: "p", р: "r", с: "s",
  т: "t", у: "u", ү: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "sh",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya",
}

export function slugify(input: string): string {
  const latin = input
    .toLowerCase()
    .split("")
    .map((ch) => (ch in CYR ? CYR[ch] : ch))
    .join("")
  return (
    latin
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || `post-${Date.now()}`
  )
}
