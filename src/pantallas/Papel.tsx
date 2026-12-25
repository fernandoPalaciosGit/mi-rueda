import { useEffect, useRef } from 'react'
import { compartir, crearEnBlanco, descargar, opcionesHoja, type Pdf } from '../servicios/exportar'
import { Dialogo } from './Dialogo'
import { IconoDescargar, IconoExportar } from './iconos'

interface Props {
  /** Recibe la entrega en marcha, para avisar si falla. */
  onEntregar: (tarea: Promise<void>) => void
  onCerrar: () => void
}

export function Papel({ onEntregar, onCerrar }: Props) {
  const opciones = opcionesHoja()
  const hoja = useRef<Promise<Pdf> | null>(null)
  // Se prepara al abrir: Safari solo deja abrir el menú de compartir justo después del toque.
  useEffect(() => {
    hoja.current = crearEnBlanco()
    hoja.current.catch(() => {})
  }, [])
  const entregar = (accion: (h: Pdf) => void | Promise<void>) => {
    onCerrar()
    onEntregar((hoja.current ?? crearEnBlanco()).then(accion))
  }
  return (
    <Dialogo titulo="La rueda de la vida, en papel" onCerrar={onCerrar}>
      <p>Un ejercicio para ver de un vistazo cómo estás en cada parte de tu vida. Imprímela, coloréala a tu ritmo y llévala al grupo.</p>
      <div className="acciones">
        {opciones.descargar && (
          <button className="boton principal" autoFocus onClick={() => entregar(descargar)}>
            <IconoDescargar />
            Descargar
          </button>
        )}
        {opciones.compartir && (
          <button className={`boton ${opciones.descargar ? 'secundario' : 'principal'}`} autoFocus={!opciones.descargar} onClick={() => entregar(compartir)}>
            <IconoExportar />
            {opciones.descargar ? 'Compartir' : 'Guardar o compartir'}
          </button>
        )}
      </div>
      <button className="boton discreto" onClick={onCerrar}>
        Ahora no
      </button>
    </Dialogo>
  )
}
