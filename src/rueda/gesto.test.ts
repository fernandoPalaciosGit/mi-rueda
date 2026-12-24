import { describe, expect, it } from 'vitest'
import { decidir, dentro, nivelEn, pasosAlSoltar, pellizco, polar } from './gesto'
import { distancia } from './geometria'

const m = { cx: 200, cy: 500, R: 400, r0: 50 }

describe('gestos de la rueda', () => {
  it('localiza el quesito tocado', () => {
    expect(polar(200, 300, m, 8)).toEqual({ r: 200, salto: 0 })
    expect(polar(400, 300, m, 8).salto).toBe(1)
    expect(polar(0, 300, m, 8).salto).toBe(-1)
  })
  it('el centro y lo de fuera no puntúan', () => {
    expect([40, 200, 410].map((r) => dentro(r, m))).toEqual([false, true, false])
  })
  it('traduce el radio a nota', () => {
    expect([51, 85, 86, 400, 450, 0].map((r) => nivelEn(r, m))).toEqual([1, 1, 2, 10, 10, 1])
  })
  it('espera al umbral y separa girar de puntuar', () => {
    expect(decidir(5, 5, true)).toBeNull()
    expect(decidir(14, 6, true)).toBe('girar')
    expect(decidir(14, 6, false)).toBe('girar')
    expect(decidir(4, 14, true)).toBe('puntuar')
    expect(decidir(4, 14, false)).toBe('nada')
  })
  it('al soltar avanza por distancia o por rapidez', () => {
    expect(pasosAlSoltar(-80, 0)).toBe(1)
    expect(pasosAlSoltar(80, 0)).toBe(-1)
    expect(pasosAlSoltar(-250, 0)).toBe(2)
    expect(pasosAlSoltar(-30, 0)).toBe(0)
    expect(pasosAlSoltar(-30, -0.8)).toBe(1)
    expect(pasosAlSoltar(-120, -2)).toBe(4)
  })
  it('gira por el camino corto', () => {
    expect(distancia(7, 0, 8)).toBe(1)
    expect(distancia(0, 7, 8)).toBe(-1)
  })
  it('distingue juntar de separar e ignora el temblor de los dedos', () => {
    expect([pellizco(200, 190), pellizco(200, 150), pellizco(200, 260)]).toEqual([null, 'juntar', 'separar'])
  })
})
