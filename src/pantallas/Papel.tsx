import { Dialogo } from './Dialogo'

export const Papel = ({ onDescargar, onCerrar }: { onDescargar: () => void; onCerrar: () => void }) => (
  <Dialogo titulo="Tu rueda, también en papel" onCerrar={onCerrar}>
    <p>Una hoja para colorear a mano, a tu ritmo o con el grupo. Puedes imprimirla y hacer las copias que quieras.</p>
    <button className="principal" autoFocus onClick={onDescargar}>
      Descargar la hoja
    </button>
    <button className="texto" onClick={onCerrar}>
      Ahora no
    </button>
  </Dialogo>
)
