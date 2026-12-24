import { useState } from 'react'
import { concluir, type AreaConNota } from '../domain/conclusiones'
import type { Registro } from '../domain/valoracion'
import { Quesitos } from '../rueda/Quesitos'
import { exportarEnBlanco, exportarRueda } from '../servicios/exportar'

interface Props {
  registro: Registro
  anterior?: Registro
  onPaso: (paso: string) => void
  onVolver: () => void
  onNueva: () => void
  onBorrar: () => void
}

function Lista({ titulo, areas }: { titulo: string; areas: AreaConNota[] }) {
  return (
    <section>
      <h2>{titulo}</h2>
      <ul>
        {areas.map(({ area, nota }) => (
          <li key={area.id} style={{ background: area.tonos[1] }}>
            {area.nombre} {nota}
          </li>
        ))}
      </ul>
    </section>
  )
}

export function Resultado({ registro, anterior, onPaso, onVolver, onNueva, onBorrar }: Props) {
  const c = concluir(registro.notas)
  const [error, setError] = useState(false)
  const [confirmar, setConfirmar] = useState(false)
  const exportar = (tarea: Promise<void>) => {
    setError(false)
    tarea.catch(() => setError(true))
  }
  return (
    <main className="resultado">
      <button className="texto" onClick={onVolver}>
        Volver a puntuar
      </button>
      <h1>{c.titular}</h1>
      <p>{c.lectura}</p>
      <svg viewBox="-190 -190 380 380" role="img" aria-label="Tu rueda de hoy con las ocho áreas">
        <Quesitos notas={registro.notas} R={188} r0={26} pos={-0.5} etiquetas="todas" anterior={anterior?.notas} />
      </svg>
      {anterior && <p className="pie">La línea de puntos es tu rueda anterior.</p>}
      {c.piden.length > 0 && (
        <div className="listas">
          <Lista titulo="Te sostiene" areas={c.sostienen} />
          <Lista titulo="Pide atención" areas={c.piden} />
        </div>
      )}
      <fieldset>
        <legend>Un paso para esta semana</legend>
        <p>Ideas para {c.foco.nombre}. Elige una y coméntala en el grupo.</p>
        {c.foco.pasos.map((p) => (
          <label key={p}>
            <input type="radio" name="paso" checked={registro.paso === p} onChange={() => onPaso(p)} />
            {p}
          </label>
        ))}
      </fieldset>
      <div className="acciones">
        <button className="principal" onClick={() => exportar(exportarRueda(registro, anterior))}>
          Exportar para el grupo
        </button>
        <button className="secundario" onClick={() => exportar(exportarEnBlanco())}>
          Hoja en blanco para imprimir
        </button>
        <button className="secundario" onClick={onNueva}>
          Empezar una rueda nueva
        </button>
        {error && <p role="alert">No se ha podido crear la hoja. Vuelve a intentarlo.</p>}
      </div>
      <p className="pie">
        Es una foto de hoy para hablar en terapia, no un diagnóstico. Tus respuestas se guardan solo en este dispositivo.
      </p>
      {confirmar ? (
        <div className="confirmar" role="group" aria-label="Confirmar borrado">
          <p>Se borrarán todas tus ruedas. No se puede deshacer.</p>
          <button className="texto peligro" onClick={onBorrar}>
            Sí, borrar
          </button>
          <button className="texto" onClick={() => setConfirmar(false)}>
            Cancelar
          </button>
        </div>
      ) : (
        <button className="texto" onClick={() => setConfirmar(true)}>
          Borrar mis datos
        </button>
      )}
    </main>
  )
}
