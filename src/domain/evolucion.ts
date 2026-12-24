import { AREAS, type Area, type AreaId } from '../data/areas'
import type { Notas, NotasCompletas, Registro } from './valoracion'

export interface Cambio {
  area: Area & { id: AreaId }
  antes: number
  ahora: number
}

export interface Comparacion {
  titular: string
  /** Áreas que han cambiado, primero las que más. */
  cambios: Cambio[]
  iguales: Cambio[]
  /** Áreas que han cambiado y no salen en el titular. */
  resto: number
}

const salto = (c: Cambio) => Math.abs(c.ahora - c.antes)

/** Cuenta qué se ha movido entre dos ruedas, sin decir si es para bien o para mal. */
export function comparar(antes: NotasCompletas, ahora: NotasCompletas): Comparacion {
  const todas: Cambio[] = AREAS.map((area) => ({ area, antes: antes[area.id], ahora: ahora[area.id] }))
  const cambios = todas.filter((c) => salto(c) > 0).sort((a, b) => salto(b) - salto(a))
  const iguales = todas.filter((c) => salto(c) === 0)
  if (!cambios.length) return { titular: 'Tu rueda sigue igual', cambios, iguales, resto: 0 }
  const [primera, segunda] = cambios.filter((c) => salto(c) === salto(cambios[0])).map((c) => c.area.nombre)
  const empatadas = cambios.filter((c) => salto(c) === salto(cambios[0])).length
  if (empatadas > 2) return { titular: `Se han movido ${cambios.length} áreas`, cambios, iguales, resto: 0 }
  // La coma separa los nombres que ya llevan una «y», como «Deporte y salud».
  const titular = segunda ? `${primera}${`${primera}${segunda}`.includes(' y ') ? ',' : ''} y ${segunda} se han movido` : `${primera} se ha movido`
  return { titular, cambios, iguales, resto: cambios.length - empatadas }
}

export const notasDe = (cambios: Cambio[]): Notas => Object.fromEntries(cambios.map((c) => [c.area.id, c.antes]))

export interface Recorrido {
  titular: string
  pregunta: string
}

/** Resume el camino de un área y propone una pregunta sobre el tramo en el que más cambió. */
export function recorrer(id: AreaId, historial: Registro[], fechas: Map<string, string>): Recorrido {
  const notas = historial.map((r) => r.notas[id])
  const primera = notas[0]
  const ultima = notas[notas.length - 1]
  if (notas.every((n) => n === primera)) return { titular: `Siempre en ${primera}`, pregunta: '¿Qué hace que esta área siga igual?' }
  let mayor = 1
  for (let i = 2; i < notas.length; i++) if (Math.abs(notas[i] - notas[i - 1]) >= Math.abs(notas[mayor] - notas[mayor - 1])) mayor = i
  return {
    titular: primera === ultima ? `Se movió y ha vuelto al ${ultima}` : `De ${primera} a ${ultima} en ${notas.length} ruedas`,
    pregunta: `¿Qué pasó entre el ${fechas.get(historial[mayor - 1].id)} y el ${fechas.get(historial[mayor].id)}?`,
  }
}

const dia = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' })
const hora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' })

export const fechaCorta = (fecha: string) => dia.format(new Date(fecha))

/** Una etiqueta distinta para cada rueda: añade el año o la hora solo cuando hacen falta. */
export function etiquetar(historial: Registro[], hoy = new Date()): Map<string, string> {
  const base = historial.map((r) => {
    const f = new Date(r.fecha)
    return f.getFullYear() === hoy.getFullYear() ? dia.format(f) : `${dia.format(f)} ${f.getFullYear()}`
  })
  return new Map(historial.map((r, i) => [r.id, base.filter((b) => b === base[i]).length > 1 ? `${base[i]}, ${hora.format(new Date(r.fecha))}` : base[i]]))
}
