export function formatPostDate(d: string | Date) {
  const date = new Date(d)
  return date.toLocaleDateString("en-CA", { timeZone: "Asia/Ulaanbaatar" }).replace(/-/g, ".")
}
