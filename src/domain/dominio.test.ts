import { describe, expect, it } from 'vitest'
import { AREAS } from '../data/areas'
import { hojaEnBlanco, hojaRellena } from '../servicios/hoja'
import { patron } from '../servicios/vibracion'
import { concluir } from './conclusiones'
import { anotar, cerrar, MAX_MOTIVO, elegirPaso, leerDatos, nueva, puntuar, registroAnterior, siguienteVacia, VACIO, type Datos, type NotasCompletas } from './valoracion'

const notas = (...n: number[]) => Object.fromEntries(AREAS.map((a, i) => [a.id, n[i] ?? n[0]])) as NotasCompletas
const con = (n: NotasCompletas): Datos => ({ ...VACIO, borrador: n })
const nombres = (xs: { area: { nombre: string } }[]) => xs.map((x) => x.area.nombre)

describe('valoración', () => {
  it('mantiene la nota entre 1 y 10', () => {
    expect(puntuar(VACIO, 'ocio', 0).borrador.ocio).toBe(1)
    expect(puntuar(VACIO, 'ocio', 14).borrador.ocio).toBe(10)
  })
  it('no cierra una rueda incompleta', () => {
    expect(cerrar(puntuar(VACIO, 'ocio', 4), 'a', '2026-01-01').historial).toEqual([])
  })
  it('al corregir una rueda cerrada actualiza su registro y conserva el paso', () => {
    let d = elegirPaso(cerrar(con(notas(5)), 'a', '2026-01-01'), 'Algo')
    d = cerrar(puntuar(d, 'ocio', 9), 'b', '2026-01-02')
    expect(d.historial).toHaveLength(1)
    expect(d.historial[0]).toMatchObject({ id: 'a', fecha: '2026-01-01', paso: 'Algo', notas: { ocio: 9 } })
  })
  it('una rueda nueva se compara con la anterior', () => {
    const d1 = nueva(cerrar(con(notas(5)), 'a', '2026-01-01'))
    const d2 = cerrar({ ...d1, borrador: notas(6) }, 'b', '2026-02-01')
    expect(registroAnterior(d2)?.id).toBe('a')
  })
  it('guarda los porqués con la rueda y los vacía al empezar otra', () => {
    const d = cerrar(anotar(con(notas(5)), 'ocio', 'x'.repeat(200)), 'a', '2026-01-01')
    expect(d.historial[0].motivos?.ocio).toHaveLength(MAX_MOTIVO)
    expect(leerDatos(JSON.stringify(d))).toEqual(d)
    expect(nueva(d).motivos).toEqual({})
  })
  it('lee las ruedas guardadas antes de que hubiera porqués', () => {
    const vieja = { v: 1, borrador: notas(5), actual: 'a', historial: [{ id: 'a', fecha: '2026-01-01', notas: notas(5) }] }
    expect(leerDatos(JSON.stringify(vieja)).historial).toHaveLength(1)
  })
  it('salta a la siguiente área sin puntuar dando la vuelta', () => {
    expect(siguienteVacia({ dinero: 3, familia: 4 }, 6)).toBe(1)
  })
  it('descarta datos guardados que no encajan', () => {
    expect(leerDatos('{mal')).toEqual(VACIO)
    expect(leerDatos('null')).toEqual(VACIO)
    const raro = { v: 1, borrador: { ocio: 99, familia: 3, otra: 2 }, actual: 'x', historial: [null, { id: 'x', fecha: 'no', notas: notas(5) }] }
    expect(leerDatos(JSON.stringify(raro))).toEqual({ v: 1, borrador: { familia: 3 }, motivos: {}, actual: null, historial: [] })
  })
})

describe('conclusiones', () => {
  it('señala el desnivel y los extremos, con empates', () => {
    const c = concluir(notas(9, 5, 5, 5, 9, 5, 2, 2))
    expect(c.titular).toMatch(/se quedan atrás/)
    expect(nombres(c.sostienen)).toEqual(['Familia', 'Deporte y salud'])
    expect(nombres(c.piden).sort()).toEqual(['Dinero', 'Móvil y redes'])
    expect(c.foco.nombre).toBe('Móvil y redes')
  })
  it('no inventa áreas mejores ni peores si todas están igual', () => {
    const c = concluir(notas(6))
    expect([c.sostienen, c.piden]).toEqual([[], []])
  })
  it('nunca pone un área en las dos listas', () => {
    for (const n of [notas(8, 3, 3, 3, 3, 3, 3, 3), notas(3, 8, 8, 8, 8, 8, 8, 8), notas(7, 6, 6, 6, 6, 6, 6, 5)]) {
      const c = concluir(n)
      expect(c.sostienen.length).toBeGreaterThan(0)
      expect(c.piden.length).toBeGreaterThan(0)
      expect(nombres(c.sostienen).filter((x) => nombres(c.piden).includes(x))).toEqual([])
    }
  })
  it('distingue rueda alta y rueda baja', () => {
    expect(concluir(notas(8)).titular).toBe('Tu rueda gira bien')
    expect(concluir(notas(3)).titular).toBe('Tu rueda pide cuidado')
  })
})

it('la vibración crece con cada punto y nunca se sale de rango', () => {
  const p = Array.from({ length: 10 }, (_, i) => patron(i + 1))
  for (let i = 1; i < 10; i++) {
    expect(p[i].intensity).toBeGreaterThan(p[i - 1].intensity)
    expect(p[i].duration).toBeGreaterThan(p[i - 1].duration)
  }
  expect(p[9].intensity).toBe(1)
})

it('las hojas caben en una sola página', () => {
  const r = { id: 'a', fecha: '2026-01-01T10:00:00Z', notas: notas(9, 5, 5, 5, 9, 5, 2, 2), paso: AREAS[6].pasos[2] }
  expect(hojaEnBlanco().getNumberOfPages()).toBe(1)
  expect(hojaRellena(r, r).getNumberOfPages()).toBe(1)
})
