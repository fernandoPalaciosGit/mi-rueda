import { acotar } from '../domain/valoracion'
import { modulo } from './geometria'

/** Recorrido en px antes de decidir qué quiere hacer el dedo. */
export const UMBRAL = 10
/** Px de arrastre horizontal que equivalen a pasar un área. */
export const PX_POR_AREA = 120

export interface Medidas {
  /** Centro de la rueda respecto a la zona táctil. */
  cx: number
  cy: number
  R: number
  r0: number
}

export type Intencion = 'girar' | 'puntuar' | 'nada'

/** Coordenadas polares del dedo: radio y cuántas áreas se aleja de la de delante. */
export function polar(x: number, y: number, { cx, cy }: Medidas, areas: number) {
  const dx = x - cx
  const dy = y - cy
  const angulo = modulo((Math.atan2(dy, dx) * 180) / Math.PI + 90 + 180, 360) - 180
  return { r: Math.hypot(dx, dy), salto: Math.round(angulo / (360 / areas)) }
}

export const dentro = (r: number, m: Medidas) => r > m.r0 && r <= m.R

/**
 * Decide una sola vez por gesto. Horizontal gira desde cualquier punto de la zona;
 * vertical puntúa solo si empezó en el quesito de delante.
 */
export function decidir(dx: number, dy: number, enQuesito: boolean): Intencion | null {
  if (Math.hypot(dx, dy) < UMBRAL) return null
  if (Math.abs(dx) > Math.abs(dy)) return 'girar'
  return enQuesito ? 'puntuar' : 'nada'
}

export const nivelEn = (r: number, { r0, R }: Medidas) => acotar(Math.ceil(((r - r0) / (R - r0)) * 10))

/** Áreas que avanza la rueda al soltar. Un gesto corto pero rápido también pasa una. */
export function pasosAlSoltar(dx: number, velocidad: number): number {
  const pasos = Math.round(-dx / PX_POR_AREA)
  if (pasos === 0 && Math.abs(velocidad) > 0.35 && Math.abs(dx) > 18) return dx < 0 ? 1 : -1
  return pasos || 0
}

/** Cuánto deben cambiar los dedos de separación para contar como pellizco. */
export const FACTOR_PELLIZCO = 1.2

/** Juntar los dedos aleja la vista (rueda completa); separarlos la acerca (selección). */
export function pellizco(inicial: number, actual: number): 'juntar' | 'separar' | null {
  if (actual * FACTOR_PELLIZCO <= inicial) return 'juntar'
  if (actual >= inicial * FACTOR_PELLIZCO) return 'separar'
  return null
}
