import { useEffect, useMemo, useRef } from 'react'

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const azar = (n: number) => {
  const s = Math.sin(n * 91.7) * 9301.13
  return s - Math.floor(s)
}

type Props = { qr: readonly string[]; tinta: string; colores: readonly string[]; listo: boolean; nombre: string }

/** El QR. Los cuadros esperan sueltos, como confeti, y se ordenan al abrir. */
export function Codigo({ qr, tinta, colores, listo, nombre }: Props) {
  const lienzo = useRef<HTMLCanvasElement>(null)
  const modulos = useMemo(
    () => qr.flatMap((fila, j) => [...fila].flatMap((c, i) => (c === '#' ? [{ i, j }] : []))).map((m, k) => ({ ...m, a: azar(k + 1) * 6.283, e: Math.sqrt(azar(k + 900)), r: azar(k + 1800), c: rgb(colores[k % colores.length]) })),
    [qr, colores],
  )
  useEffect(() => {
    const TINTA = rgb(tinta)
    const cv = lienzo.current
    const x = cv?.getContext('2d')
    if (!cv || !x) return
    // Cada cuadro mide píxeles enteros: sin rendijas, la cámara lo lee mejor.
    const u = 8
    const margen = 5
    cv.width = cv.height = (qr.length + margen * 2) * u
    const pintar = (t: number) => {
      x.clearRect(0, 0, cv.width, cv.height)
      for (const m of modulos) {
        const v = Math.min(1, Math.max(0, t * 1.5 - m.r * 0.5))
        const q = v * v * (3 - 2 * v)
        const b = Math.sin(q * Math.PI) * 5 * u
        const medio = cv.width / 2
        const de = [medio + Math.cos(m.a) * m.e * medio * 0.94, medio + Math.sin(m.a) * m.e * medio * 0.94]
        const a = [(margen + m.i + 0.5) * u, (margen + m.j + 0.5) * u]
        const k = Math.max(0, (q - 0.6) / 0.4)
        x.fillStyle = `rgb(${m.c.map((c, i) => Math.round(c + (TINTA[i] - c) * k)).join()})`
        if (q >= 1) x.fillRect(a[0] - u / 2, a[1] - u / 2, u, u)
        else {
          x.beginPath()
          x.roundRect(de[0] + (a[0] - de[0]) * q + Math.cos(m.a * 3) * b - u / 2, de[1] + (a[1] - de[1]) * q + Math.sin(m.a * 3) * b - u / 2, u, u, u * 0.45 * (1 - k))
          x.fill()
        }
      }
    }
    if (!listo) return pintar(0)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return pintar(1)
    let raf = 0
    let cero = 0
    const paso = (ahora: number) => {
      cero ||= ahora
      const t = Math.min(1, (ahora - cero) / 1300)
      pintar(t)
      if (t < 1) raf = requestAnimationFrame(paso)
    }
    raf = requestAnimationFrame(paso)
    return () => cancelAnimationFrame(raf)
  }, [listo, modulos, qr, tinta])
  return <canvas ref={lienzo} className="cp-codigo" role="img" aria-label={nombre} />
}
