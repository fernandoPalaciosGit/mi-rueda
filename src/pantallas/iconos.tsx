const trazo = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const

export const IconoRueda = () => (
  <svg {...trazo}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6 5.6 18.4" strokeWidth={1.5} />
  </svg>
)

export const IconoExportar = () => (
  <svg {...trazo}>
    <path d="M12 15V3M7.5 7.5 12 3l4.5 4.5M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" />
  </svg>
)

export const IconoVolver = () => (
  <svg {...trazo}>
    <path d="M15 5l-7 7 7 7" />
  </svg>
)

/** Una hoja con la rueda dibujada, que gira a la vez que la grande. */
export const IconoHoja = ({ giro }: { giro: number }) => (
  <svg {...trazo} width={30} height={36} viewBox="0 0 30 36">
    <path d="M4 1.5h15l7.5 7.5v23a2.5 2.5 0 0 1-2.5 2.5H4A2.5 2.5 0 0 1 1.5 32V4A2.5 2.5 0 0 1 4 1.5Z" fill="#fff" />
    <path d="M19 1.5V9h7.5" />
    <g transform={`translate(14 21) rotate(${giro.toFixed(1)})`} strokeWidth={1.5}>
      <circle r="7.5" />
      <path d="M0-7.5v15M-7.5 0h15M-5.3-5.3 5.3 5.3M5.3-5.3-5.3 5.3" strokeWidth={1} />
      <path d="M0 0V-7.5A7.5 7.5 0 0 1 5.3-5.3Z" fill="currentColor" stroke="none" />
    </g>
  </svg>
)
