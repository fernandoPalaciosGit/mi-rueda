import { Dialogo } from './Dialogo'
import { IconoBorrar } from './iconos'

/** Mismo enlace y mismo sitio, abajo a la izquierda, en todas las pantallas que lo ofrecen. */
export const EnlaceBorrar = ({ onClick }: { onClick: () => void }) => (
  <button className="enlace peligro" onClick={onClick}>
    <IconoBorrar />
    Borrar mis datos
  </button>
)

export const Borrar = ({ onBorrar, onCerrar }: { onBorrar: () => void; onCerrar: () => void }) => (
  <Dialogo titulo="¿Borrar todas tus ruedas?" onCerrar={onCerrar}>
    <p>Se borrarán de este dispositivo tus notas, tus porqués y tus ruedas anteriores. No se puede deshacer.</p>
    <button className="boton destructivo" onClick={onBorrar}>
      Sí, borrar
    </button>
    <button className="boton discreto" autoFocus onClick={onCerrar}>
      Cancelar
    </button>
  </Dialogo>
)
