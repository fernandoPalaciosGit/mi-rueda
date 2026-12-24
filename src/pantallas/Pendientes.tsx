import { useEffect, useRef } from 'react'
import { AREAS, TOTAL } from '../data/areas'
import type { Notas } from '../domain/valoracion'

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
  const dialogo = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = dialogo.current!
    d.showModal()
    return () => d.close()
  }, [])
  const faltan = AREAS.flatMap((area, i) => (notas[area.id] === undefined ? [{ area, i }] : []))
  const [titulo, texto] = mensaje(faltan.length)
  return (
    <dialog
      ref={dialogo}
      className="pendientes"
      aria-labelledby="pendientes-titulo"
      onCancel={onCerrar}
      onClick={(e) => e.target === e.currentTarget && e.clientY < e.currentTarget.getBoundingClientRect().top && onCerrar()}
    >
      <h2 id="pendientes-titulo">{titulo}</h2>
      <p>{texto}</p>
      <ul>
        {faltan.map(({ area, i }) => (
          <li key={area.id}>
            <button style={{ background: area.tonos[1] }} onClick={() => onIr(i)}>
              {area.nombre}
            </button>
          </li>
        ))}
      </ul>
      <button className="principal" autoFocus onClick={() => onIr(faltan[0].i)}>
        {faltan.length === TOTAL ? 'Empezar' : 'Seguir'} por {faltan[0].area.nombre}
      </button>
      <button className="texto" onClick={onCerrar}>
        Ahora no
      </button>
    </dialog>
  )
}
