import { App as Nativa } from '@capacitor/app'
import { useCallback, useEffect, useState } from 'react'
import { cerrar, elegirPaso, estaCompleta, nueva, puntuar, registroActual, registroAnterior, VACIO, type Datos } from './domain/valoracion'
import { Completa } from './pantallas/Completa'
import { Pendientes } from './pantallas/Pendientes'
import { Puntuar } from './pantallas/Puntuar'
import { Resultado } from './pantallas/Resultado'
import { useExportar } from './pantallas/useExportar'
import { almacen } from './servicios/almacen'
import { exportarRueda } from './servicios/exportar'

export default function App() {
  const [datos, setDatos] = useState<Datos | null>(null)
  const [sel, setSel] = useState(0)
  const [vista, setVista] = useState<'puntuar' | 'completa' | 'resultado'>('puntuar')
  const [pendientes, setPendientes] = useState(false)
  const { exportar, aviso } = useExportar()

  useEffect(() => {
    almacen.leer().then(
      (d) => {
        setDatos(d)
        if (d.actual !== null) setVista('resultado')
      },
      () => setDatos(VACIO),
    )
  }, [])

  const cambiar = useCallback((f: (d: Datos) => Datos) => setDatos((d) => d && f(d)), [])

  useEffect(() => {
    if (datos) almacen.guardar(datos).catch(() => {})
  }, [datos])

  // Botón Atrás de Android: las demás vistas vuelven a la selección; desde ella se sale.
  useEffect(() => {
    const oyente = Nativa.addListener('backButton', () => {
      if (pendientes) setPendientes(false)
      else if (vista !== 'puntuar') setVista('puntuar')
      else void Nativa.exitApp()
    })
    return () => void oyente.then((o) => o.remove())
  }, [vista, pendientes])

  if (!datos) return null
  const registro = registroActual(datos)

  if (vista === 'resultado' && registro)
    return (
      <Resultado
        registro={registro}
        anterior={registroAnterior(datos)}
        onPaso={(p) => cambiar((d) => elegirPaso(d, p))}
        onVolver={() => setVista('puntuar')}
        onNueva={() => {
          cambiar(nueva)
          setSel(0)
          setVista('puntuar')
        }}
        onBorrar={() => {
          setDatos(VACIO)
          setSel(0)
          setVista('puntuar')
        }}
      />
    )

  // La hoja sale con lo que haya en pantalla, aunque se haya corregido una rueda ya cerrada.
  const exportarBorrador = () => {
    const notas = datos.borrador
    if (!estaCompleta(notas)) return setPendientes(true)
    exportar(
      exportarRueda(
        { fecha: registro?.fecha ?? new Date().toISOString(), notas, paso: registro?.paso },
        registro ? registroAnterior(datos) : datos.historial.at(-1),
      ),
    )
  }
  const modal = pendientes && (
    <Pendientes
      notas={datos.borrador}
      onCerrar={() => setPendientes(false)}
      onIr={(i) => {
        setPendientes(false)
        setSel(i)
        setVista('puntuar')
      }}
    />
  )

  if (vista === 'completa')
    return <Completa notas={datos.borrador} onVolver={() => setVista('puntuar')} onExportar={exportarBorrador} aviso={<>{aviso}{modal}</>} />
  return (
    <Puntuar
      onCompleta={() => setVista('completa')}
      onExportar={exportarBorrador}
      aviso={
        <>
          {aviso}
          {modal}
        </>
      }
      notas={datos.borrador}
      sel={sel}
      onSel={setSel}
      onNota={(id, n) => cambiar((d) => puntuar(d, id, n))}
      onTerminar={() => {
        const id = crypto.randomUUID()
        const fecha = new Date().toISOString()
        cambiar((d) => cerrar(d, id, fecha))
        setVista('resultado')
      }}
    />
  )
}
