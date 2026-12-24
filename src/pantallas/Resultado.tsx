import { useState } from 'react'
import { AREAS } from '../data/areas'
import { concluir, type AreaConNota } from '../domain/conclusiones'
import { MAX_PASO, type Registro } from '../domain/valoracion'
import { Quesitos } from '../rueda/Quesitos'
import { exportarRueda } from '../servicios/exportar'
import { Pagina } from './Pagina'
import { useExportar } from './useExportar'

interface Props {
  registro: Registro
  anterior?: Registro
  onPaso: (paso: string) => void
  onEvolucion: () => void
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

export function Resultado({ registro, anterior, onPaso, onEvolucion, onVolver, onNueva, onBorrar }: Props) {
  const c = concluir(registro.notas)
  const { exportar, aviso } = useExportar()
  const ideas: readonly string[] = c.foco.pasos
  const propio = registro.paso && !ideas.includes(registro.paso) ? registro.paso : ''
  const motivos = AREAS.filter((a) => registro.motivos?.[a.id])
  const [confirmar, setConfirmar] = useState(false)
  return (
    <Pagina id="resultado" titulo="Mi rueda de la vida" volverA="Volver a la rueda" onVolver={onVolver}>
      <h1>{c.titular}</h1>
      <p>{c.lectura}</p>
      <svg viewBox="-190 -190 380 380" role="img" aria-label="Tu rueda de hoy con las ocho áreas">
        <Quesitos notas={registro.notas} R={188} r0={26} pos={-0.5} etiquetas="todas" anterior={anterior?.notas} />
      </svg>
      {anterior && (
        <>
          <p className="pie">La línea de puntos es tu rueda anterior.</p>
          <button className="secundario" onClick={onEvolucion}>
            Ver cómo ha ido cambiando
          </button>
        </>
      )}
      {c.piden.length > 0 && (
        <div className="listas">
          <Lista titulo="Te sostiene" areas={c.sostienen} />
          <Lista titulo="Pide atención" areas={c.piden} />
        </div>
      )}
      {motivos.length > 0 && (
        <section className="motivos">
          <h2>Tus porqués</h2>
          <dl>
            {motivos.map((a) => (
              <div key={a.id} style={{ borderColor: a.tonos[2] }}>
                <dt>
                  {a.nombre} {registro.notas[a.id]}
                </dt>
                <dd>{registro.motivos?.[a.id]}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <fieldset>
        <legend>Un paso para esta semana</legend>
        <p>¿Qué haría falta para subir un punto en {c.foco.nombre}? Escríbelo tú o elige una idea.</p>
        <textarea
          rows={2}
          aria-label="Tu propio paso"
          placeholder="Mi paso es…"
          maxLength={MAX_PASO}
          value={propio}
          onChange={(e) => onPaso(e.target.value)}
        />
        {ideas.map((p) => (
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
        {motivos.length > 0 && <p className="pie">La hoja incluye tus porqués.</p>}
        <button className="secundario" onClick={onNueva}>
          Empezar una rueda nueva
        </button>
        {aviso}
      </div>
      <p className="pie">
        Es una foto de hoy para comentarla en el grupo, no un diagnóstico. Tus respuestas se guardan solo en este dispositivo.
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
    </Pagina>
  )
}
