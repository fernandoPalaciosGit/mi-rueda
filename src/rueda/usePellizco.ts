import { useRef, type PointerEvent } from 'react'
import { pellizco } from './gesto'

type Sentido = NonNullable<ReturnType<typeof pellizco>>

/**
 * Reconoce el pellizco en la fase de captura, antes que los gestos de un dedo.
 * `onSegundoDedo` avisa para que se anulen: con dos dedos ya no se gira ni se puntúa.
 */
export function usePellizco(sentido: Sentido, onPellizco: () => void, onSegundoDedo?: () => void) {
  const dedos = useRef(new Map<number, { x: number; y: number }>())
  const inicial = useRef(0)
  const separacion = () => {
    const [a, b] = [...dedos.current.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }
  const quitar = (e: PointerEvent) => {
    dedos.current.delete(e.pointerId)
    inicial.current = 0
  }
  return {
    onPointerDownCapture(e: PointerEvent) {
      // El primer dedo de un gesto nuevo limpia los que se levantaron fuera de la zona.
      if (e.isPrimary) dedos.current.clear()
      dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (dedos.current.size !== 2) return
      inicial.current = separacion()
      onSegundoDedo?.()
    },
    onPointerMoveCapture(e: PointerEvent) {
      if (!dedos.current.has(e.pointerId)) return
      dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (dedos.current.size !== 2 || !inicial.current) return
      if (pellizco(inicial.current, separacion()) !== sentido) return
      inicial.current = 0
      onPellizco()
    },
    onPointerUpCapture: quitar,
    onPointerCancelCapture: quitar,
  }
}
