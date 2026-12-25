import type { Area } from '../data/areas'
import { MAX_MOTIVO } from '../domain/valoracion'
import { Dialogo } from './Dialogo'

interface Props {
  area: Area
  nota: number
  motivo: string
  onCambio: (motivo: string) => void
  onCerrar: () => void
}

/** Se guarda mientras se escribe: cerrar de cualquier manera nunca pierde el texto. */
export function Motivo({ area, nota, motivo, onCambio, onCerrar }: Props) {
  return (
    <Dialogo lado="arriba" titulo={`¿Por qué un ${nota}?`} onCerrar={onCerrar}>
      <label htmlFor="motivo">
        {area.nombre}. {nota < 10 ? `Piensa también qué haría falta para que fuera un ${nota + 1}.` : 'Piensa también qué haces para mantenerlo.'}
      </label>
      <textarea
        id="motivo"
        rows={3}
        maxLength={MAX_MOTIVO}
        autoFocus
        placeholder="Con una frase basta"
        value={motivo}
        style={{ borderColor: area.tonos[2] }}
        onChange={(e) => onCambio(e.target.value)}
      />
      <button className="boton principal" onClick={onCerrar}>
        Listo
      </button>
    </Dialogo>
  )
}
