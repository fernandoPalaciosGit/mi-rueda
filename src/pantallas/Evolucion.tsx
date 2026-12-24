import { useEffect, useRef, useState } from 'react'
import { AREAS, type AreaId } from '../data/areas'
import { comparar, etiquetar, notasDe, type Cambio } from '../domain/evolucion'
import { COMO_FUE, type ComoFue, type NotasCompletas, type Registro } from '../domain/valoracion'
import { corona } from '../rueda/geometria'
import { Quesitos } from '../rueda/Quesitos'
import { Pagina } from './Pagina'

interface Props {
  historial: Registro[]
  onArea: (id: AreaId) => void
  onComoFue: (id: string, valor: ComoFue) => void
  onVolver: () => void
}

const RESPUESTAS: Record<ComoFue, { texto: string; eco: string }> = {
  si: { texto: 'Lo hice', eco: '¿Qué te ayudó a hacerlo? Puede servirte para el siguiente.' },
  medias: { texto: 'A medias', eco: 'Algo has empezado. ¿Qué haría falta para el resto?' },
  no: { texto: 'No salió', eco: 'A veces el paso era demasiado grande. ¿Cuál sería uno más pequeño?' },
}

function Miniatura({ notas }: { notas: NotasCompletas }) {
  return (
    <svg viewBox="-51 -51 102 102" aria-hidden="true">
      {AREAS.map((a, i) => {
        const desde = -90 + i * 45
        return (
          <g key={a.id}>
            <path d={corona(0, 50, desde, desde + 45)} fill={a.tonos[1]} stroke="#fff" />
            <path d={corona(0, notas[a.id] * 5, desde, desde + 45)} fill={a.tonos[2]} />
          </g>
        )
      })}
    </svg>
  )
}

function Fila({ cambio: { area, antes, ahora }, onArea }: { cambio: Cambio; onArea: (id: AreaId) => void }) {
  const x = (n: number) => ((n - 1) / 9) * 100
  return (
    <li>
      <button aria-label={`${area.nombre}, de ${antes} a ${ahora}`} onClick={() => onArea(area.id)}>
        <span>{area.nombre}</span>
        <span className="carril" style={{ color: area.tonos[2] }}>
          <i className="tramo" style={{ left: `${x(Math.min(antes, ahora))}%`, width: `${Math.abs(x(ahora) - x(antes))}%` }} />
          <i className="antes" style={{ left: `${x(antes)}%` }} />
          <b style={{ left: `${x(ahora)}%` }}>{ahora}</b>
        </span>
      </button>
    </li>
  )
}

/** Compara dos ruedas guardadas. Necesita al menos dos. */
export function Evolucion({ historial, onArea, onComoFue, onVolver }: Props) {
  // En orden de elección: al tocar una tercera, sale la que lleva más tiempo elegida.
  const [elegidas, setElegidas] = useState(() => historial.slice(-2).map((r) => r.id))
  const [antes, ahora] = historial.filter((r) => elegidas.includes(r.id))
  const fechas = etiquetar(historial)
  const c = comparar(antes.notas, ahora.notas)
  const tira = useRef<HTMLUListElement>(null)
  useEffect(() => {
    if (tira.current) tira.current.scrollLeft = tira.current.scrollWidth
  }, [])
  return (
    <Pagina id="evolucion" titulo="Cómo ha ido cambiando" volverA="Volver al resumen" onVolver={onVolver}>
      <h1>{c.titular}</h1>
      <p>
        Del {fechas.get(antes.id)} al {fechas.get(ahora.id)}.
        {c.resto > 0 && (c.resto === 1 ? ' También ha cambiado un área más.' : ` También han cambiado ${c.resto} áreas más.`)}
      </p>
      <ul className="tira" ref={tira} data-desliza aria-label="Tus ruedas">
        {historial.map((r) => (
          <li key={r.id}>
            <button aria-pressed={elegidas.includes(r.id)} onClick={() => setElegidas((e) => (e.includes(r.id) ? e : [e[1], r.id]))}>
              <Miniatura notas={r.notas} />
              {fechas.get(r.id)}
            </button>
          </li>
        ))}
      </ul>
      {historial.length > 2 && <p className="pie">Toca otra rueda para compararla.</p>}
      <svg viewBox="-190 -190 380 380" role="img" aria-label={`Tu rueda del ${fechas.get(ahora.id)}`}>
        <Quesitos notas={ahora.notas} R={188} r0={26} pos={-0.5} etiquetas="todas" anterior={notasDe(c.cambios)} />
      </svg>
      {c.cambios.length > 0 && (
        <>
          <p className="pie">La línea de puntos es la del {fechas.get(antes.id)}.</p>
          <section className="cambios">
            <h2>Lo que se ha movido</h2>
            <ul>
              {c.cambios.map((x) => (
                <Fila key={x.area.id} cambio={x} onArea={onArea} />
              ))}
            </ul>
          </section>
        </>
      )}
      {c.iguales.length > 0 && (
        <section className="iguales">
          <h2>Siguen igual</h2>
          <ul>
            {c.iguales.map(({ area, ahora: n }) => (
              <li key={area.id}>
                <button style={{ background: area.tonos[1] }} onClick={() => onArea(area.id)}>
                  {area.nombre} {n}
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="pie">Toca un área para ver su recorrido.</p>
      {antes.paso && (
        <section className="tarjeta" aria-label="Tu paso anterior">
          <p>Tu paso del {fechas.get(antes.id)}</p>
          <strong>{antes.paso}</strong>
          <div role="group" aria-label="¿Cómo fue?">
            {COMO_FUE.map((v) => (
              <button key={v} aria-pressed={antes.comoFue === v} onClick={() => onComoFue(antes.id, v)}>
                {RESPUESTAS[v].texto}
              </button>
            ))}
          </div>
          <p role="status">{antes.comoFue && RESPUESTAS[antes.comoFue].eco}</p>
        </section>
      )}
    </Pagina>
  )
}
