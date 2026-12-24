import { AREAS } from '../data/areas'
import type { Notas } from '../domain/valoracion'
import { corona } from './geometria'

/** La rueda en pequeño, sin textos ni niveles. Es un adorno: el nombre lo pone quien la usa. */
export function Miniatura({ notas }: { notas: Notas }) {
  return (
    <svg className="miniatura" viewBox="-51 -51 102 102" aria-hidden="true">
      {AREAS.map((a, i) => {
        const desde = -90 + (i * 360) / AREAS.length
        const hasta = desde + 360 / AREAS.length
        const nota = notas[a.id]
        return (
          <g key={a.id}>
            <path d={corona(0, 50, desde, hasta)} fill={a.tonos[1]} stroke="#fff" />
            {nota && <path d={corona(0, nota * 5, desde, hasta)} fill={a.tonos[2]} />}
          </g>
        )
      })}
    </svg>
  )
}
