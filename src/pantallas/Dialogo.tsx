import { useEffect, useId, useRef, type ReactNode } from 'react'

interface Props {
  titulo: string
  /** Arriba cuando se escribe, para que el teclado no lo tape. */
  lado?: 'abajo' | 'arriba'
  onCerrar: () => void
  children: ReactNode
}

export function Dialogo({ titulo, lado = 'abajo', onCerrar, children }: Props) {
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
      className={`dialogo ${lado}`}
      aria-labelledby={id}
      onCancel={onCerrar}
      onClick={(e) => e.target === e.currentTarget && tocarFuera(e.clientY)}
    >
      <h2 id={id}>{titulo}</h2>
      {children}
    </dialog>
  )
}
