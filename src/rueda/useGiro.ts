import { useCallback, useEffect, useRef, useState } from 'react'
import { TOTAL } from '../data/areas'
import { distancia, modulo } from './geometria'
import { PX_POR_AREA } from './gesto'

const sinMovimiento = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Muelle algo suelto: la rueda se pasa un poco de la casilla y vuelve, como una ruleta al pararse.
const RIGIDEZ = 170
const FRENO = 17
const IMPULSO_MAX = 14

/**
 * Lleva la rueda al área elegida y anima la onda de cada nota y la lengüeta.
 * `onCasilla` se llama cada vez que una casilla pasa por delante, al arrastrar o al girar sola.
 */
export function useGiro(sel: number, nota: number, onCasilla: () => void) {
  const [cuadro, setCuadro] = useState({ pos: sel, pulso: 0, golpe: 0, nivel: nota })
  const vivo = useRef({ pos: sel, vel: 0, pulso: 0, golpe: 0, nivel: nota, nota, casilla: sel, sel, sujeta: false, raf: 0, t: 0 })
  const avisar = useRef(onCasilla)
  useEffect(() => {
    avisar.current = onCasilla
  })

  const pintar = useCallback(() => {
    const m = vivo.current
    const casilla = modulo(Math.round(m.pos), TOTAL)
    if (casilla !== m.casilla) {
      m.golpe = Math.sign(distancia(m.casilla, casilla, TOTAL))
      m.casilla = casilla
      avisar.current()
    }
    if (sinMovimiento()) m.golpe = 0
    setCuadro({ pos: m.pos, pulso: m.pulso, golpe: m.golpe, nivel: m.nivel })
  }, [])

  const animar = useCallback(() => {
    const m = vivo.current
    cancelAnimationFrame(m.raf)
    m.t = 0
    const paso = (t: number) => {
      const quieto = sinMovimiento()
      const dt = m.t ? Math.min(0.032, (t - m.t) / 1000) : 1 / 60
      m.t = t
      let sigue = false
      if (!m.sujeta) {
        const d = distancia(m.pos, m.sel, TOTAL)
        m.vel += (d * RIGIDEZ - m.vel * FRENO) * dt
        if (quieto || (Math.abs(d) < 0.003 && Math.abs(m.vel) < 0.03)) {
          m.pos = m.sel
          m.vel = 0
        } else {
          m.pos += m.vel * dt
          sigue = true
        }
      }
      const apagar = (v: number, ritmo: number) => (quieto || Math.abs(v) < 0.02 ? 0 : v * Math.exp(-ritmo * dt))
      m.pulso = apagar(m.pulso, 6.3)
      m.golpe = apagar(m.golpe, 14)
      // El color sube y baja como un líquido en vez de saltar de anillo en anillo.
      const falta = m.nota - m.nivel
      if (quieto || Math.abs(falta) < 0.02) m.nivel = m.nota
      else {
        m.nivel += falta * (1 - Math.exp(-16 * dt))
        sigue = true
      }
      pintar()
      if (sigue || m.pulso || m.golpe) m.raf = requestAnimationFrame(paso)
    }
    m.raf = requestAnimationFrame(paso)
  }, [pintar])

  useEffect(() => {
    const m = vivo.current
    // Al cambiar de área se ve su nota tal cual; solo se anima al puntuar.
    if (m.sel !== sel) m.nivel = nota
    m.sel = sel
    m.nota = nota
    animar()
  }, [sel, nota, animar])

  useEffect(() => {
    const m = vivo.current
    return () => cancelAnimationFrame(m.raf)
  }, [])

  const mover = useCallback(
    (pos: number) => {
      const m = vivo.current
      m.sujeta = true
      m.pos = pos
      m.vel = 0
      const antes = m.casilla
      pintar()
      if (m.casilla !== antes) animar()
    },
    [pintar, animar],
  )

  /** Suelta la rueda con el impulso del dedo, en px/ms. */
  const soltar = useCallback(
    (velocidad = 0) => {
      const m = vivo.current
      m.sujeta = false
      m.vel = Math.max(-IMPULSO_MAX, Math.min(IMPULSO_MAX, (-velocidad * 1000) / PX_POR_AREA))
      animar()
    },
    [animar],
  )

  const latir = useCallback(() => {
    vivo.current.pulso = 1
    animar()
  }, [animar])

  return { ...cuadro, mover, soltar, latir }
}
