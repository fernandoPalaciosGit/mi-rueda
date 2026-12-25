import { Dialogo } from './Dialogo'

export const Papel = ({ onDescargar, onCerrar }: { onDescargar: () => void; onCerrar: () => void }) => (
  <Dialogo titulo="La rueda de la vida, en papel" onCerrar={onCerrar}>
    <p>Un ejercicio para ver de un vistazo cómo estás en cada parte de tu vida. Imprímela, coloréala a tu ritmo y llévala al grupo.</p>
    <button className="boton principal" autoFocus onClick={onDescargar}>
      Descargar la hoja
    </button>
    <button className="boton discreto" onClick={onCerrar}>
      Ahora no
    </button>
  </Dialogo>
)
