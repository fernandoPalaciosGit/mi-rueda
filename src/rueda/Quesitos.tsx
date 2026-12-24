import { AREAS, TOTAL } from '../data/areas'
import type { Notas } from '../domain/valoracion'
import { arco, colorNivel, corona, distancia, punto, radioNivel } from './geometria'

interface Props {
  notas: Notas
  R: number
  r0: number
  /** Área que queda arriba. Admite decimales mientras la rueda gira. */
  pos: number
  activa?: number
  /** Altura del color del área activa mientras sube o baja. */
  nivel?: number
  /** De 1 a 0: fuerza de la onda tras cambiar de nivel. */
  pulso?: number
  etiquetas?: 'vecinas' | 'todas'
  anterior?: Notas
}

const PASO = 360 / TOTAL

export function Quesitos({ notas, R, r0, pos, activa, nivel, pulso = 0, etiquetas, anterior }: Props) {
  const todas = etiquetas === 'todas'
  const quesitos = AREAS.map((area, i) => {
    const centro = -90 + distancia(pos, i, TOTAL) * PASO
    return { area, i, centro, a: centro - PASO / 2, b: centro + PASO / 2, nota: notas[area.id] ?? 0, activo: i === activa }
  })
  return (
    <>
      {quesitos.map(({ area, a, b, nota, activo, centro }) => {
        const alto = activo ? (nivel ?? nota) : nota
        const temblor = activo ? punto(Math.sin(pulso * 18) * pulso * (0.6 + nota * 0.24), centro) : { x: 0, y: 0 }
        return (
          <g key={area.id} transform={`translate(${temblor.x.toFixed(2)} ${temblor.y.toFixed(2)})`}>
            <path d={corona(r0, R, a, b)} fill={area.tonos[1]} />
            {Array.from({ length: Math.ceil(alto) }, (_, j) => (
              <path key={j} d={corona(radioNivel(j, r0, R), radioNivel(Math.min(j + 1, alto), r0, R) + 0.4, a, b)} fill={colorNivel(area, j + 1)} />
            ))}
            {activo &&
              Array.from({ length: 9 }, (_, j) => (
                <path key={j} d={arco(radioNivel(j + 1, r0, R), a + 1, b - 1)} fill="none" stroke="#fff" strokeWidth={1.5} strokeOpacity={0.55} strokeLinecap="round" strokeDasharray="1 7" />
              ))}
            {activo && nota > 0 && pulso > 0 && (
              <path
                d={arco(radioNivel(nota, r0, R), a, b)}
                fill="none"
                stroke={area.tonos[3]}
                strokeWidth={6 + (10 + nota * 3.5) * (1 - pulso)}
                strokeOpacity={pulso * (0.3 + nota * 0.06)}
                style={{ filter: 'blur(5px)' }}
              />
            )}
            <path d={corona(r0, R, a, b)} fill="none" stroke="#fff" strokeWidth={4} strokeLinejoin="round" />
          </g>
        )
      })}
      {anterior &&
        quesitos.filter(({ area }) => anterior[area.id]).map(({ area, a, b }) => (
          <path
            key={area.id}
            d={arco(radioNivel(anterior[area.id] ?? 0, r0, R), a + 2, b - 2)}
            fill="none"
            stroke="#1d1b20"
            strokeWidth={2.5}
            strokeDasharray="2 6"
            strokeLinecap="round"
          />
        ))}
      {etiquetas &&
        quesitos
          .filter((q) => todas || (!q.activo && Math.abs(q.centro + 90) < 70))
          .map(({ area, centro, nota }) => {
            const t = punto(todas ? R * 0.72 : R * 0.35, centro)
            return (
              <text key={area.id} x={t.x} y={t.y - (area.lineas.length - 1) * 8} textAnchor="middle" className="etiqueta">
                {area.lineas.map((l, j) => (
                  <tspan key={l} x={t.x} dy={j ? 16 : 0}>
                    {l}
                  </tspan>
                ))}
                {todas && (
                  <tspan x={t.x} dy={20} className="etiqueta-nota">
                    {nota || '–'}
                  </tspan>
                )}
              </text>
            )
          })}
    </>
  )
}
