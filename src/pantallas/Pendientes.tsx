import { AREAS, TOTAL } from '../data/areas'
import type { Notas } from '../domain/valoracion'
import { Dialogo } from './Dialogo'

interface Props {
  notas: Notas
  onIr: (area: number) => void
  onCerrar: () => void
}

const mensaje = (faltan: number) =>
  faltan === TOTAL
    ? ['Tu rueda está por empezar', 'Dedica un momento a cada parte de tu vida. No hay notas buenas ni malas: vale lo que sientes hoy.']
    : faltan === 1
      ? ['Te falta un área por pensar', 'Estás a una nota de ver tu rueda entera y de tener algo que compartir en el grupo.']
      : [`Te faltan ${faltan} áreas por pensar`, 'La rueda dice más cuando está entera. Si alguna te cuesta, quizá sea justo la que merece un rato.']

/** Aparece al exportar una rueda a medias: invita a terminarla en vez de sacar una hoja incompleta. */
export function Pendientes({ notas, onIr, onCerrar }: Props) {
  const faltan = AREAS.flatMap((area, i) => (notas[area.id] === undefined ? [{ area, i }] : []))
  const [titulo, texto] = mensaje(faltan.length)
  return (
    <Dialogo titulo={titulo} onCerrar={onCerrar}>
      <p>{texto}</p>
      <ul className="fichas">
        {faltan.map(({ area, i }) => (
          <li key={area.id}>
            <button className="ficha" style={{ background: area.tonos[1] }} onClick={() => onIr(i)}>
              {area.nombre}
            </button>
          </li>
        ))}
      </ul>
      <button className="boton principal" autoFocus onClick={() => onIr(faltan[0].i)}>
        {faltan.length === TOTAL ? 'Empezar' : 'Seguir'} por {faltan[0].area.nombre}
      </button>
      <button className="boton discreto" onClick={onCerrar}>
        Ahora no
      </button>
    </Dialogo>
  )
}
