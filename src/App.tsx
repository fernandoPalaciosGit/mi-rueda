import { App as Nativa } from '@capacitor/app'
import { useCallback, useEffect, useState } from 'react'
import { AREAS } from './data/areas'
import { anotar, cerrar, elegirPaso, estaCompleta, nueva, puntuar, registroActual, registroAnterior, VACIO, type Datos } from './domain/valoracion'
import { Completa } from './pantallas/Completa'
import { Motivo } from './pantallas/Motivo'
import { Pendientes } from './pantallas/Pendientes'
import { Puntuar } from './pantallas/Puntuar'
import { Resultado } from './pantallas/Resultado'
import { Papel } from './pantallas/Papel'
import { useExportar } from './pantallas/useExportar'
import { useVista } from './pantallas/useVista'
import { almacen } from './servicios/almacen'
import { exportarEnBlanco, exportarRueda } from './servicios/exportar'

export default function App() {
  const [datos, setDatos] = useState<Datos | null>(null)
  const [sel, setSel] = useState(0)
  const { vista, abrir, volver, restaurar } = useVista()
  const [dialogo, setDialogo] = useState<'pendientes' | 'motivo' | 'papel' | null>(null)
  const { exportar, aviso } = useExportar()

  useEffect(() => {
    almacen.leer().then(
      (d) => {
        setDatos(d)
        if (d.actual !== null) restaurar('resultado')
      },
      () => setDatos(VACIO),
    )
  }, [restaurar])

  const cambiar = useCallback((f: (d: Datos) => Datos) => setDatos((d) => d && f(d)), [])

  useEffect(() => {
    if (datos) almacen.guardar(datos).catch(() => {})
  }, [datos])

  // Botón Atrás de Android: las demás vistas vuelven a la selección; desde ella se sale.
  useEffect(() => {
    const oyente = Nativa.addListener('backButton', () => {
      if (dialogo) setDialogo(null)
      else if (vista !== 'puntuar') volver()
      else void Nativa.exitApp()
    })
    return () => void oyente.then((o) => o.remove())
  }, [vista, dialogo, volver])

  if (!datos) return null
  const registro = registroActual(datos)

  if (vista === 'resultado' && registro)
    return (
      <Resultado
        registro={registro}
        anterior={registroAnterior(datos)}
        onPaso={(p) => cambiar((d) => elegirPaso(d, p))}
        onVolver={volver}
        onNueva={() => {
          cambiar(nueva)
          setSel(0)
          volver()
        }}
        onBorrar={() => {
          setDatos(VACIO)
          setSel(0)
          volver()
        }}
      />
    )

  // La hoja sale con lo que haya en pantalla, aunque se haya corregido una rueda ya cerrada.
  const exportarBorrador = () => {
    const notas = datos.borrador
    if (!estaCompleta(notas)) return setDialogo('pendientes')
    exportar(
      exportarRueda(
        { fecha: registro?.fecha ?? new Date().toISOString(), notas, motivos: datos.motivos, paso: registro?.paso },
        registro ? registroAnterior(datos) : datos.historial.at(-1),
      ),
    )
  }
  const cerrarDialogo = () => setDialogo(null)
  const area = AREAS[sel]
  const modal =
    dialogo === 'pendientes' ? (
      <Pendientes
        notas={datos.borrador}
        onCerrar={cerrarDialogo}
        onIr={(i) => {
          cerrarDialogo()
          setSel(i)
          volver()
        }}
      />
    ) : dialogo === 'motivo' ? (
      <Motivo
        area={area}
        nota={datos.borrador[area.id] ?? 1}
        motivo={datos.motivos[area.id] ?? ''}
        onCambio={(m) => cambiar((d) => anotar(d, area.id, m))}
        onCerrar={cerrarDialogo}
      />
    ) : dialogo === 'papel' ? (
      <Papel
        onCerrar={cerrarDialogo}
        onDescargar={() => {
          cerrarDialogo()
          exportar(exportarEnBlanco())
        }}
      />
    ) : null

  if (vista === 'completa')
    return <Completa notas={datos.borrador} onVolver={volver} onExportar={exportarBorrador} aviso={<>{aviso}{modal}</>} />
  return (
    <Puntuar
      onCompleta={() => abrir('completa')}
      onPapel={() => setDialogo('papel')}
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
      motivo={datos.motivos[area.id]}
      onMotivo={() => setDialogo('motivo')}
      onNota={(id, n) => cambiar((d) => puntuar(d, id, n))}
      onTerminar={() => {
        const id = crypto.randomUUID()
        const fecha = new Date().toISOString()
        cambiar((d) => cerrar(d, id, fecha))
        abrir('resultado')
      }}
    />
  )
}
