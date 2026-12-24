import { AREAS, type AreaId } from '../data/areas'

export type Notas = Partial<Record<AreaId, number>>
export type NotasCompletas = Record<AreaId, number>

export interface Registro {
  id: string
  /** Fecha ISO del momento en que se cerró la rueda por primera vez. */
  fecha: string
  notas: NotasCompletas
  paso?: string
}

export interface Datos {
  v: 1
  borrador: Notas
  /** Registro que se está editando, si la rueda ya se había cerrado. */
  actual: string | null
  historial: Registro[]
}

export const VACIO: Datos = { v: 1, borrador: {}, actual: null, historial: [] }

export const acotar = (n: number) => Math.max(1, Math.min(10, Math.round(n)))

export const estaCompleta = (n: Notas): n is NotasCompletas => AREAS.every((a) => n[a.id] !== undefined)

export const puntuar = (d: Datos, id: AreaId, nota: number): Datos => ({
  ...d,
  borrador: { ...d.borrador, [id]: acotar(nota) },
})

/** Guarda la rueda. Si se vuelve a cerrar la misma, actualiza su registro en vez de duplicarlo. */
export function cerrar(d: Datos, id: string, fecha: string): Datos {
  const notas = d.borrador
  if (!estaCompleta(notas)) return d
  if (d.actual) return { ...d, historial: d.historial.map((r) => (r.id === d.actual ? { ...r, notas } : r)) }
  return { ...d, actual: id, historial: [...d.historial, { id, fecha, notas }] }
}

export const nueva = (d: Datos): Datos => ({ ...d, borrador: {}, actual: null })

export const elegirPaso = (d: Datos, paso: string): Datos => ({
  ...d,
  historial: d.historial.map((r) => (r.id === d.actual ? { ...r, paso } : r)),
})

export const registroActual = (d: Datos) => d.historial.find((r) => r.id === d.actual)

export function registroAnterior(d: Datos): Registro | undefined {
  const i = d.historial.findIndex((r) => r.id === d.actual)
  return i > 0 ? d.historial[i - 1] : undefined
}

/** Siguiente área sin puntuar a partir de la actual, dando la vuelta. */
export function siguienteVacia(n: Notas, desde: number): number {
  for (let j = 1; j <= AREAS.length; j++) {
    const i = (desde + j) % AREAS.length
    if (n[AREAS[i].id] === undefined) return i
  }
  return (desde + 1) % AREAS.length
}

const esNota = (x: unknown): x is number => typeof x === 'number' && Number.isInteger(x) && x >= 1 && x <= 10
const limpiar = (x: unknown): Notas => {
  const o = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>
  return Object.fromEntries(AREAS.filter((a) => esNota(o[a.id])).map((a) => [a.id, o[a.id]])) as Notas
}

/** Lee lo guardado sin fiarse de su forma: lo que no encaja se descarta. */
export function leerDatos(texto: string | null): Datos {
  if (!texto) return VACIO
  try {
    const o = JSON.parse(texto) as Record<string, unknown> | null
    if (!o || o.v !== 1) return VACIO
    const historial = (Array.isArray(o.historial) ? o.historial : []).flatMap((r: Record<string, unknown> | null): Registro[] => {
      const notas = limpiar(r?.notas)
      if (!r || typeof r.id !== 'string' || typeof r.fecha !== 'string' || Number.isNaN(Date.parse(r.fecha)) || !estaCompleta(notas)) return []
      return [{ id: r.id, fecha: r.fecha, notas, ...(typeof r.paso === 'string' ? { paso: r.paso } : {}) }]
    })
    const actual = historial.some((r) => r.id === o.actual) ? (o.actual as string) : null
    return { v: 1, borrador: limpiar(o.borrador), actual, historial }
  } catch {
    return VACIO
  }
}
