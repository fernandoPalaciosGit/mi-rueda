import type { CSSProperties } from 'react'
import { TOTAL } from '../data/areas'
import { corona } from './geometria'

const MEDIO = 180 / TOTAL

/**
 * Enseña el gesto sobre el quesito de delante: una mano sube y el color la sigue.
 * Es solo un dibujo: no recibe toques ni cambia la nota.
 */
export function Pista({ R, r0, color }: { R: number; r0: number; color: string }) {
  // La yema va en el borde del color. Arriba se para antes de tapar el texto, que en pantallas bajas queda cerca.
  const inicio = Math.max(R * 0.38, r0 + 40)
  const fin = Math.min(R * 0.72, R * 0.86 - 39)
  const recorrido = { '--recorrido': `${inicio - fin}px`, '--desde': inicio / R, '--hasta': fin / R } as CSSProperties
  return (
    <g className="pista" data-testid="pista" style={recorrido}>
      <clipPath id="quesito">
        <path d={corona(r0, R, -90 - MEDIO, -90 + MEDIO)} />
      </clipPath>
      <g clipPath="url(#quesito)">
        <path className="pista-color" d={corona(1, R, -90 - MEDIO, -90 + MEDIO)} fill={color} />
      </g>
      <text textAnchor="middle" y={-R * 0.86}>
        <tspan x={0}>Desliza hacia arriba</tspan>
        <tspan x={0} dy={19} className="pista-escala">
          1 es nada, 10 es mucho
        </tspan>
      </text>
      <g className="pista-mano">
        <g transform={`translate(-19 ${-inicio})`}>
          <circle cx={16} cy={4} r={15} fill="#fff" fillOpacity={0.75} />
          <path
            d="M12 24V4.5a4 4 0 0 1 8 0V17l10 2.2a5 5 0 0 1 4 5.4l-1.2 9A7 7 0 0 1 26 39.5h-6.5a8 8 0 0 1-6.3-3L5.5 27a3.6 3.6 0 0 1 5.3-4.800Z"
            fill="#fff"
            stroke="#1d1b20"
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
        </g>
      </g>
    </g>
  )
}
