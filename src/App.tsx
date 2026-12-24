import { App as Nativa } from '@capacitor/app'
import { useCallback, useEffect, useState } from 'react'
import { cerrar, elegirPaso, nueva, puntuar, registroActual, registroAnterior, VACIO, type Datos } from './domain/valoracion'
import { Puntuar } from './pantallas/Puntuar'
import { Resultado } from './pantallas/Resultado'
import { almacen } from './servicios/almacen'

export default function App() {
  const [datos, setDatos] = useState<Datos | null>(null)
  const [sel, setSel] = useState(0)
  const [viendo, setViendo] = useState(false)

  useEffect(() => {
    almacen.leer().then(
      (d) => {
        setDatos(d)
        setViendo(d.actual !== null)
      },
      () => setDatos(VACIO),
    )
  }, [])

  const cambiar = useCallback((f: (d: Datos) => Datos) => setDatos((d) => d && f(d)), [])

  useEffect(() => {
    if (datos) almacen.guardar(datos).catch(() => {})
  }, [datos])

  // Botón Atrás de Android: del resultado se vuelve a la rueda; desde la rueda se sale.
  useEffect(() => {
    const oyente = Nativa.addListener('backButton', () => (viendo ? setViendo(false) : void Nativa.exitApp()))
    return () => void oyente.then((o) => o.remove())
  }, [viendo])

  if (!datos) return null
  const registro = registroActual(datos)

  if (viendo && registro)
    return (
      <Resultado
        registro={registro}
        anterior={registroAnterior(datos)}
        onPaso={(p) => cambiar((d) => elegirPaso(d, p))}
        onVolver={() => setViendo(false)}
        onNueva={() => {
          cambiar(nueva)
          setSel(0)
          setViendo(false)
        }}
        onBorrar={() => {
          setDatos(VACIO)
          setSel(0)
          setViendo(false)
        }}
      />
    )
  return (
    <Puntuar
      notas={datos.borrador}
      sel={sel}
      onSel={setSel}
      onNota={(id, n) => cambiar((d) => puntuar(d, id, n))}
      onTerminar={() => {
        const id = crypto.randomUUID()
        const fecha = new Date().toISOString()
        cambiar((d) => cerrar(d, id, fecha))
        setViendo(true)
      }}
    />
  )
}
