import { useEffect, useId, useRef, type ReactNode } from 'react'
import { IconoCerrar } from './iconos'

interface Props {
  titulo: string
  /** Arriba cuando se escribe, para que el teclado no lo tape. */
  lado?: 'abajo' | 'arriba'
  /** Con una X arriba a la derecha, si no hay otro botón que cierre. */
  conX?: boolean
  onCerrar: () => void
  children: ReactNode
}

export function Dialogo({ titulo, lado = 'abajo', conX = false, onCerrar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  const tocarFuera = (y: number) => {
    const { top, bottom } = ref.current!.getBoundingClientRect()
    if (y < top || y > bottom) onCerrar()
  }
  return (
    <dialog
      ref={ref}
      className={`dialogo ${lado}${conX ? ' con-x' : ''}`}
      aria-labelledby={id}
      onCancel={onCerrar}
      onClick={(e) => e.target === e.currentTarget && tocarFuera(e.clientY)}
    >
      <h2 id={id}>{titulo}</h2>
      {children}
      {/* Al final, para que el foco empiece en la acción principal. */}
      {conX && (
        <button className="icono cerrar" aria-label="Cerrar" onClick={onCerrar}>
          <IconoCerrar />
        </button>
      )}
    </dialog>
  )
}
