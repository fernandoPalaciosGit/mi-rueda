import { AREAS } from './data/areas'

/** Lo que llega escrito en el HTML. Se ve si la app tarda en cargar y lo leen los robots; la app lo sustituye. */
export function Entrada() {
  return (
    <main className="entrada">
      <h1>Rueda de la vida</h1>
      <p>
        Puntúa ocho áreas de tu vida del 1, nada, al 10, mucho. Mira la forma que dibujan y elige un paso pequeño para una de
        ellas. Es gratis y sin registro: tus notas se quedan en este dispositivo.
      </p>
      <h2>Las ocho áreas</h2>
      <ul>
        {AREAS.map((a) => (
          <li key={a.id}>
            <strong>{a.nombre}.</strong> {a.pregunta}
          </li>
        ))}
      </ul>
      <p>También puedes imprimir una hoja en blanco y, con dos ruedas hechas, compararlas. Ayuda a mirar, no diagnostica.</p>
      <p>
        <a href="https://estoyenello.app/">Más en Estoy en ello</a>
      </p>
    </main>
  )
}
