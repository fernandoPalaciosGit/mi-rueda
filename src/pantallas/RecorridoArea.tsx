import { AREAS, type AreaId } from '../data/areas'
import { etiquetar, fechaCorta, recorrer } from '../domain/evolucion'
import type { Registro } from '../domain/valoracion'
import { Pagina } from './Pagina'

interface Props {
  id: AreaId
  historial: Registro[]
  onVolver: () => void
}

/** Con más puntos, las fechas se pisan en un móvil estrecho. */
const MAX_PUNTOS = 7

/** El camino de un área a lo largo de las ruedas, con lo que se escribió cada vez. */
export function RecorridoArea({ id, historial, onVolver }: Props) {
  const area = AREAS.find((a) => a.id === id)!
  const fechas = etiquetar(historial)
  const { titular, pregunta } = recorrer(id, historial, fechas)
  const ultimas = historial.slice(-MAX_PUNTOS)
  const x = (i: number) => 42 + (i * 274) / (ultimas.length - 1)
  const y = (n: number) => 150 - n * 13
  const linea = ultimas.map((r, i) => `${x(i).toFixed(1)} ${y(r.notas[id])}`).join('L')
  const escritos = historial.filter((r) => r.motivos?.[id]).reverse()
  return (
    <Pagina id="recorrido" titulo={area.nombre} volverA="Volver a la comparación" onVolver={onVolver}>
      <h1>{titular}</h1>
      <svg className="grafica" viewBox="0 0 342 186" role="img" aria-label={ultimas.map((r) => `${fechas.get(r.id)}: ${r.notas[id]}`).join('; ')}>
        {[2, 4, 6, 8, 10].map((n) => (
          <g key={n}>
            <line x1={26} x2={334} y1={y(n)} y2={y(n)} />
            <text x={0} y={y(n) + 4}>
              {n}
            </text>
          </g>
        ))}
        <path d={`M${x(0)} 150L${linea}L${x(ultimas.length - 1)} 150Z`} fill={area.tonos[1]} opacity={0.55} />
        <path d={`M${linea}`} fill="none" stroke={area.tonos[2]} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        {ultimas.map((r, i) => (
          <g key={r.id} textAnchor="middle">
            <circle cx={x(i)} cy={y(r.notas[id])} r={13} fill={area.tonos[2]} stroke="#fff" strokeWidth={3} />
            <text className="punto" x={x(i)} y={y(r.notas[id]) + 5}>
              {r.notas[id]}
            </text>
            <text x={x(i)} y={180}>
              {fechaCorta(r.fecha)}
            </text>
          </g>
        ))}
      </svg>
      {historial.length > MAX_PUNTOS && <p className="pie">Tus últimas {MAX_PUNTOS} ruedas.</p>}
      <section className="motivos">
        <h2>Lo que escribiste cada vez</h2>
        {escritos.length ? (
          <dl>
            {escritos.map((r) => (
              <div key={r.id} style={{ borderColor: area.tonos[2] }}>
                <dt>
                  {r.notas[id]} <small>· {fechas.get(r.id)}</small>
                </dt>
                <dd>{r.motivos?.[id]}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>Todavía no has anotado ningún porqué en esta área. Cuando lo hagas, lo verás aquí.</p>
        )}
      </section>
      <section className="tarjeta" aria-label="Para llevar al grupo">
        <strong>Para llevar al grupo</strong>
        <p>{pregunta}</p>
      </section>
    </Pagina>
  )
}
