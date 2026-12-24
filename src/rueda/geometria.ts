import type { Area } from '../data/areas'

const RAD = Math.PI / 180
export const modulo = (a: number, n: number) => ((a % n) + n) % n

export const punto = (r: number, grados: number) => ({ x: r * Math.cos(grados * RAD), y: r * Math.sin(grados * RAD) })
const p = (r: number, g: number) => {
  const { x, y } = punto(r, g)
  return `${x.toFixed(2)} ${y.toFixed(2)}`
}

/** Porción de corona entre dos radios. Los ángulos crecen en sentido horario desde la derecha. */
export const corona = (r1: number, r2: number, a: number, b: number) =>
  `M${p(r1, a)}L${p(r2, a)}A${r2} ${r2} 0 0 1 ${p(r2, b)}L${p(r1, b)}A${r1} ${r1} 0 0 0 ${p(r1, a)}Z`

export const arco = (r: number, a: number, b: number) => `M${p(r, a)}A${r} ${r} 0 0 1 ${p(r, b)}`

export const radioNivel = (nota: number, r0: number, R: number) => r0 + ((R - r0) * nota) / 10

/** Diferencia más corta entre dos posiciones de una rueda de n áreas. */
export const distancia = (desde: number, hasta: number, n: number) => modulo(hasta - desde + n / 2, n) - n / 2

const mezclar = (a: string, b: string, t: number) =>
  '#' +
  [1, 3, 5]
    .map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t))
    .map((c) => c.toString(16).padStart(2, '0'))
    .join('')

/** El color se intensifica con el nivel: del tono 100 al 300 y, desde el 6, hasta el 400. */
export const colorNivel = ({ tonos: [, vacio, medio, intenso] }: Area, nivel: number) =>
  nivel <= 6 ? mezclar(vacio, medio, 0.25 + (0.75 * nivel) / 6) : mezclar(medio, intenso, (nivel - 6) / 4)
