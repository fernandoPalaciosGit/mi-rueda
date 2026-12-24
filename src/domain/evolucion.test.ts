import { describe, expect, it } from 'vitest'
import { AREAS } from '../data/areas'
import { comparar, etiquetar, recorrer } from './evolucion'
import { leerDatos, responderPaso, VACIO, type NotasCompletas, type Registro } from './valoracion'

const base = Object.fromEntries(AREAS.map((a) => [a.id, 5])) as NotasCompletas
const con = (n: Partial<NotasCompletas>): NotasCompletas => ({ ...base, ...n })
const reg = (id: string, fecha: string, n: Partial<NotasCompletas> = {}): Registro => ({ id, fecha, notas: con(n) })

describe('comparar', () => {
  it('nombra lo que más se mueve, suba o baje, y cuenta el resto', () => {
    const c = comparar(base, con({ ocio: 2, familia: 6 }))
    expect(c).toMatchObject({ titular: 'Ocio se ha movido', resto: 1 })
    expect(c.cambios.map((x) => [x.area.id, x.antes, x.ahora])).toEqual([['ocio', 5, 2], ['familia', 5, 6]])
    expect(c.iguales).toHaveLength(6)
  })
  it('se lee bien con empates y sin cambios', () => {
    expect(comparar(base, con({ salud: 7, ocio: 3 })).titular).toBe('Deporte y salud, y Ocio se han movido')
    expect(comparar(base, con({ familia: 7, ocio: 3 })).titular).toBe('Familia y Ocio se han movido')
    expect(comparar(base, con({ familia: 6, ocio: 6, dinero: 4 })).titular).toBe('Se han movido 3 áreas')
    expect(comparar(base, base)).toMatchObject({ titular: 'Tu rueda sigue igual', cambios: [] })
  })
})

describe('recorrer', () => {
  const h = [reg('a', '2026-11-26T12:00', { ocio: 3 }), reg('b', '2026-12-05T12:00', { ocio: 3 }), reg('c', '2026-12-14T12:00', { ocio: 7 }), reg('d', '2026-12-24T12:00', { ocio: 6 })]
  const f = etiquetar(h, new Date('2026-12-24'))
  it('pregunta por el tramo en el que más cambió', () => {
    expect(recorrer('ocio', h, f)).toEqual({ titular: 'De 3 a 6 en 4 ruedas', pregunta: '¿Qué pasó entre el 5 dic y el 14 dic?' })
  })
  it('distingue no moverse de volver al mismo sitio', () => {
    expect(recorrer('dinero', h, f).titular).toBe('Siempre en 5')
    expect(recorrer('ocio', h.slice(0, 3).concat(reg('e', '2026-12-25T12:00', { ocio: 3 })), f).titular).toBe('Se movió y ha vuelto al 3')
  })
})

it('las fechas repetidas llevan hora y las de otro año, el año', () => {
  const h = [reg('a', '2025-12-24T10:00'), reg('b', '2026-12-24T10:00'), reg('c', '2026-12-24T18:30')]
  expect([...etiquetar(h, new Date('2026-12-24')).values()]).toEqual(['24 dic 2025', '24 dic, 10:00', '24 dic, 18:30'])
})

it('guarda cómo fue el paso, lo quita al repetir y descarta valores raros', () => {
  const d = { ...VACIO, historial: [reg('a', '2026-01-01')] }
  const si = responderPaso(d, 'a', 'si')
  expect(leerDatos(JSON.stringify(si)).historial[0].comoFue).toBe('si')
  expect(responderPaso(si, 'a', 'si').historial[0].comoFue).toBeUndefined()
  expect(leerDatos(JSON.stringify(si).replace('"si"', '"otro"')).historial[0].comoFue).toBeUndefined()
})
