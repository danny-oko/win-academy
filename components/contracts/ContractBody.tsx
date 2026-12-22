/** Гэрээний текстийг харуулна: «# » гарчиг, «## » бүлэг. */
export default function ContractBody({ text }: { text: string }) {
  return (
    <div className="space-y-2 text-sm leading-relaxed text-gray-900 print:text-[11pt]">
      {text.split("\n").map((l) => l.trim()).filter(Boolean).map((l, i) =>
        l.startsWith("## ") ? <h3 key={i} className="pt-3 font-bold print:break-after-avoid">{l.slice(3)}</h3>
          : l.startsWith("# ") ? <h2 key={i} className="text-center text-lg font-extrabold">{l.slice(2)}</h2>
          : <p key={i}>{l}</p>
      )}
    </div>
  )
}
