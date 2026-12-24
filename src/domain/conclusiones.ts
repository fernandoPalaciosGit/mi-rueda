import { AREAS, type Area } from '../data/areas'
import type { NotasCompletas } from './valoracion'

export interface AreaConNota {
  area: Area
  nota: number
}

export interface Conclusiones {
  titular: string
  lectura: string
  sostienen: AreaConNota[]
  piden: AreaConNota[]
  /** El área más baja: de ella salen las ideas para la semana. */
  foco: Area
}

/** Describe la foto del día. No es una medida clínica ni un diagnóstico. */
export function concluir(notas: NotasCompletas): Conclusiones {
  const orden: AreaConNota[] = AREAS.map((area) => ({ area, nota: notas[area.id] })).sort((a, b) => b.nota - a.nota)
  const n = orden.length
  const alta = orden[0].nota
  const baja = orden[n - 1].nota
  const media = orden.reduce((s, o) => s + o.nota, 0) / n
  const foco = orden.find((o) => o.nota === baja)!.area

  const igualadas = alta === baja
  const piden = igualadas ? [] : orden.filter((o) => o.nota <= orden[n - 2].nota && o.nota < alta).reverse().slice(0, 3)
  const sostienen = igualadas ? [] : orden.filter((o) => o.nota >= orden[1].nota && !piden.includes(o)).slice(0, 3)

  const [titular, lectura] =
    alta - baja >= 5
      ? ['Unas áreas tiran y otras se quedan atrás', 'La diferencia entre tu área más alta y la más baja es grande. Ahí es donde se nota el bache.']
      : media >= 7
        ? ['Tu rueda gira bien', 'Las áreas están altas y parecidas. Fíjate en qué estás haciendo para mantenerlas.']
        : media < 5
          ? ['Tu rueda pide cuidado', 'Casi todas las áreas están bajas. No hace falta moverlas todas: empieza por una.']
          : ['Tu rueda va cogiendo forma', 'No hay grandes desniveles. Subir un poco el área más baja ya se nota en el conjunto.']
  return { titular, lectura, sostienen, piden, foco }
}
