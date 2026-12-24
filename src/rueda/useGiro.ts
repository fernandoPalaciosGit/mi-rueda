import { useCallback, useEffect, useRef, useState } from 'react'
import { TOTAL } from '../data/areas'
import { distancia } from './geometria'

const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Anima la posición de la rueda hacia el área elegida y la onda que deja cada nivel. */
export function useGiro(sel: number) {
  const [cuadro, setCuadro] = useState({ pos: sel, pulso: 0 })
  const vivo = useRef({ pos: sel, pulso: 0, sel, sujeta: false, raf: 0 })

  const animar = useCallback(() => {
    const m = vivo.current
    cancelAnimationFrame(m.raf)
    const paso = () => {
      const quieto = sinMovimiento()
      let sigue = false
      if (!m.sujeta) {
        const d = distancia(m.pos, m.sel, TOTAL)
        if (quieto || Math.abs(d) < 0.002) m.pos = m.sel
        else {
          m.pos += d * 0.2
          sigue = true
        }
      }
      m.pulso = quieto || m.pulso < 0.02 ? 0 : m.pulso * 0.9
      if (m.pulso) sigue = true
      setCuadro({ pos: m.pos, pulso: m.pulso })
      if (sigue) m.raf = requestAnimationFrame(paso)
    }
    m.raf = requestAnimationFrame(paso)
  }, [])

  useEffect(() => {
    vivo.current.sel = sel
    animar()
  }, [sel, animar])

  useEffect(() => {
    const m = vivo.current
    return () => cancelAnimationFrame(m.raf)
  }, [])

  const mover = useCallback((pos: number) => {
    vivo.current.sujeta = true
    vivo.current.pos = pos
    setCuadro((c) => ({ ...c, pos }))
  }, [])

  const soltar = useCallback(() => {
    vivo.current.sujeta = false
    animar()
  }, [animar])

  const latir = useCallback(() => {
    vivo.current.pulso = 1
    animar()
  }, [animar])

  return { ...cuadro, mover, soltar, latir }
}
