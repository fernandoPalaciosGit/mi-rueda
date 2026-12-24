import type { ReactNode } from 'react'
import { AREAS, TOTAL } from '../data/areas'
import type { Notas } from '../domain/valoracion'
import { Quesitos } from '../rueda/Quesitos'
import { usePellizco } from '../rueda/usePellizco'

interface Props {
  notas: Notas
  onVolver: () => void
  onExportar: () => void
  aviso: ReactNode
}

/** La rueda entera, solo para mirarla: ni gira ni puntúa. */
export function Completa({ notas, onVolver, onExportar, aviso }: Props) {
  const pellizcar = usePellizco('separar', onVolver)
  const hechas = AREAS.filter((a) => notas[a.id])
  const resumen = hechas.map((a) => `${a.nombre} ${notas[a.id]}`).join(', ') || 'Ninguna área puntuada'
  return (
    <main className="completa" data-testid="completa" {...pellizcar}>
      <header>
        <h1>Mi rueda de la vida</h1>
        <p>{hechas.length === TOTAL ? 'Todas las áreas puntuadas' : `${hechas.length} de ${TOTAL} áreas puntuadas`}</p>
      </header>
      <div className="lienzo">
        <svg viewBox="-190 -190 380 380" role="img" aria-label={resumen}>
          <Quesitos notas={notas} R={188} r0={26} pos={-0.5} etiquetas="todas" />
        </svg>
      </div>
      <footer>
        {aviso}
        <button className="principal" onClick={onExportar}>
          Exportar
        </button>
        <button className="secundario" onClick={onVolver}>
          Seguir puntuando
        </button>
      </footer>
    </main>
  )
}
