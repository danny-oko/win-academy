import ContractBody from "./ContractBody"
import { formatDateTimeUB } from "@/lib/class-utils"

export type ContractData = {
  _id: string; number: string; programTitle: string; classId: string | null; status: "signed" | "active" | "cancelled"; plan: string; enrollNote: string
  lastName: string; firstName: string; phone: string; guardian?: { name: string; phone: string; relation: string }
  payments: { n: number; dueDate: string; base: number; vat: number; total: number; status: "paid" | "unpaid"; paidAt?: string; claimedAt?: string; method?: string }[]
  body: string; signature: string; hash: string; signedAt: string
}

/** Гэрээний эх + цахим гарын үсгийн хэсэг. Дэлгэц, хэвлэлд хоёуланд нь. */
export default function ContractPrint({ c }: { c: ContractData }) {
  return (
    <>
      <ContractBody text={c.body} />
      <div className="mt-8 grid grid-cols-2 gap-8 text-sm text-gray-900 print:break-inside-avoid">
        <div><p className="font-bold">АКАДЕМИ</p><p className="mt-2">Вин энтерпрайс ХХК</p><p>Сургалтын менежер Б.Баасанмядаг</p></div>
        <div>
          <p className="font-bold">СУРАЛЦАГЧ{c.guardian?.name ? " (асран хамгаалагч)" : ""}</p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={c.signature} alt="Цахим гарын үсэг" className="h-20 max-w-full object-contain object-left" />
          <p>{c.guardian?.name || `${c.lastName} ${c.firstName}`}</p>
        </div>
      </div>
      <p className="mt-6 break-all text-xs text-gray-600">Цахимаар гарын үсэг зурсан: {formatDateTimeUB(c.signedAt)} (Улаанбаатар). Баталгаажуулах код: {c.hash.slice(0, 24)}</p>
    </>
  )
}
