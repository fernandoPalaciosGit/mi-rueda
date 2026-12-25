import type { ReactNode } from 'react'
import { AREAS, TOTAL } from '../data/areas'
import type { Notas } from '../domain/valoracion'
import { Quesitos } from '../rueda/Quesitos'
import { usePellizco } from '../rueda/usePellizco'
import { EnlaceBorrar } from './Borrar'
import { IconoExportar, IconoVolver } from './iconos'
import { useDeslizarAtras } from './useDeslizarAtras'

interface Props {
  notas: Notas
  /** Ruedas ya cerradas. Para comparar hacen falta dos. */
  guardadas: number
  onEvolucion: () => void
  onVolver: () => void
  onExportar: () => void
  onBorrar: () => void
  aviso: ReactNode
}

/** La rueda entera, solo para mirarla: ni gira ni puntúa. */
export function Completa({ notas, guardadas, onEvolucion, onVolver, onExportar, onBorrar, aviso }: Props) {
  const pellizcar = usePellizco('separar', onVolver)
  const atras = useDeslizarAtras(onVolver)
  const hechas = AREAS.filter((a) => notas[a.id])
  const resumen = hechas.map((a) => `${a.nombre} ${notas[a.id]}`).join(', ') || 'Ninguna área puntuada'
  return (
    <main className="completa" data-testid="completa" {...pellizcar} {...atras}>
      <header>
        <button className="icono" aria-label="Volver a la rueda" onClick={onVolver}>
          <IconoVolver />
        </button>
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
        <button className="boton principal" onClick={onExportar}>
          <IconoExportar />
          Exportar
        </button>
        {guardadas > 1 ? (
          <button className="boton secundario" onClick={onEvolucion}>
            Ver cómo ha ido cambiando
          </button>
        ) : (
          <p className="pie">
            {guardadas ? 'Ya tienes una rueda guardada. Con la siguiente' : 'Cuando termines dos ruedas'}, aquí verás cómo ha ido cambiando.
          </p>
        )}
        {(hechas.length > 0 || guardadas > 0) && <EnlaceBorrar onClick={onBorrar} />}
      </footer>
    </main>
  )
}
