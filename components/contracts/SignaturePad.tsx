"use client"

import { useEffect, useRef } from "react"

/** Хуруу эсвэл хулганаар гарын үсэг зурах талбар. Хоосон бол "" буцаана. */
export default function SignaturePad({ onChange }: { onChange: (png: string) => void }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const last = useRef<{ x: number; y: number } | null>(null)
  const length = useRef(0)

  useEffect(() => {
    const c = ref.current!
    const r = c.getBoundingClientRect()
    c.width = 600
    c.height = Math.round((600 * r.height) / r.width)
  }, [])

  const at = (e: React.PointerEvent) => {
    const c = ref.current!
    const r = c.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * c.width) / r.width, y: ((e.clientY - r.top) * c.height) / r.height }
  }
  const move = (e: React.PointerEvent) => {
    if (!last.current) return
    const p = at(e)
    const g = ref.current!.getContext("2d")!
    g.strokeStyle = "#111"
    g.lineWidth = 4
    g.lineCap = "round"
    g.beginPath()
    g.moveTo(last.current.x, last.current.y)
    g.lineTo(p.x, p.y)
    g.stroke()
    length.current += Math.hypot(p.x - last.current.x, p.y - last.current.y)
    last.current = p
  }
  const end = () => {
    if (!last.current) return
    last.current = null
    onChange(length.current > 120 ? ref.current!.toDataURL("image/png") : "")
  }
  const clear = () => {
    const c = ref.current!
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height)
    length.current = 0
    onChange("")
  }

  return (
    <div>
      <canvas
        ref={ref}
        aria-label="Гарын үсэг зурах талбар"
        className="h-40 w-full max-w-lg touch-none rounded-lg border-2 border-dashed border-gray-400 bg-white"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); last.current = at(e) }}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={end}
      />
      <button type="button" onClick={clear} className="mt-2 min-h-10 text-sm text-muted-foreground underline">Арилгаад дахин зурах</button>
    </div>
  )
}
