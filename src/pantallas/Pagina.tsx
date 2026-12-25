import type { ReactNode } from 'react'
import { IconoVolver } from './iconos'
import { useDeslizarAtras } from './useDeslizarAtras'

interface Props {
  titulo: string
  volverA: string
  onVolver: () => void
  id: string
  children: ReactNode
}

/** Pantalla con scroll, cabecera fija y vuelta con el icono o deslizando a la derecha. */
export function Pagina({ titulo, volverA, onVolver, id, children }: Props) {
  const atras = useDeslizarAtras(onVolver)
  return (
    <main className="resultado" data-testid={id} {...atras}>
      <header>
        <button className="icono" aria-label={volverA} onClick={onVolver}>
          <IconoVolver />
        </button>
        <span>{titulo}</span>
      </header>
      {children}
    </main>
  )
}
