import { useRef, useState, type PointerEvent } from 'react'
import { decidir } from '../rueda/gesto'

const RECORRIDO = 90

/** Deslizar hacia la derecha para volver. La pantalla acompaña al dedo; en vertical sigue haciendo scroll. */
export function useDeslizarAtras(onVolver: () => void) {
  const gesto = useRef<{ id: number; x: number; y: number; t: number; activo: boolean } | null>(null)
  const [dx, setDx] = useState(0)
  const soltar = (e: PointerEvent) => {
    const g = gesto.current
    if (!g || g.id !== e.pointerId) return
    gesto.current = null
    setDx(0)
    if (!g.activo || e.type === 'pointercancel') return
    const total = e.clientX - g.x
    const rapido = total > 40 && total / (e.timeStamp - g.t) > 0.5
    if (total > RECORRIDO || rapido) onVolver()
  }
  return {
    style: dx ? { transform: `translateX(${dx}px)` } : undefined,
    onPointerDown(e: PointerEvent) {
      if (!e.isPrimary) {
        // Con dos dedos es un pellizco.
        gesto.current = null
        setDx(0)
        return
      }
      if (e.pointerType === 'mouse' || (e.target as Element).closest('textarea, [data-desliza]')) return
      gesto.current = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, activo: false }
    },
    onPointerMove(e: PointerEvent) {
      const g = gesto.current
      if (!g || g.id !== e.pointerId) return
      const avance = e.clientX - g.x
      if (!g.activo) {
        const intencion = decidir(avance, e.clientY - g.y, false)
        if (!intencion) return
        if (intencion !== 'girar' || avance < 0) {
          gesto.current = null
          return
        }
        g.activo = true
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }
      setDx(Math.max(0, avance))
    },
    onPointerUp: soltar,
    onPointerCancel: soltar,
  }
}
