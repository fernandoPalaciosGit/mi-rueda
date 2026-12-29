import { App as Nativa } from '@capacitor/app'
import { useCallback, useEffect, useState } from 'react'
import { Pegatina } from './compartir/Pegatina'
import { QR } from './compartir/qr'
import { AREAS, type AreaId } from './data/areas'
import { anotar, cerrar, elegirPaso, estaCompleta, nueva, puntuar, registroActual, registroAnterior, responderPaso, VACIO, type Datos } from './domain/valoracion'
import { Borrar } from './pantallas/Borrar'
import { Completa } from './pantallas/Completa'
import { Evolucion } from './pantallas/Evolucion'
import { Motivo } from './pantallas/Motivo'
import { Pendientes } from './pantallas/Pendientes'
import { Puntuar } from './pantallas/Puntuar'
import { RecorridoArea } from './pantallas/RecorridoArea'
import { Resultado } from './pantallas/Resultado'
import { Papel } from './pantallas/Papel'
import { useExportar } from './pantallas/useExportar'
import { useVista } from './pantallas/useVista'
import { almacen } from './servicios/almacen'
import { enviarApp } from './servicios/enviarApp'
import { exportarRueda } from './servicios/exportar'

const APP = { title: 'Rueda de la vida', text: 'Puntúa ocho áreas de tu vida y elige un paso.', url: 'https://rueda.estoyenello.app/' }
const COLORES = AREAS.map((a) => a.tonos[2])

export default function App() {
  const [datos, setDatos] = useState<Datos | null>(null)
  const [sel, setSel] = useState(0)
  const [recorrida, setRecorrida] = useState<AreaId | null>(null)
  const { vista, abrir, volver, restaurar } = useVista()
  const [dialogo, setDialogo] = useState<'pendientes' | 'motivo' | 'papel' | 'borrar' | null>(null)
  const { exportar, aviso } = useExportar()

  useEffect(() => {
    almacen.leer().then(
      (d) => {
        setDatos(d)
        restaurar(d.actual !== null)
      },
      () => setDatos(VACIO),
    )
  }, [restaurar])

  const cambiar = useCallback((f: (d: Datos) => Datos) => setDatos((d) => d && f(d)), [])

  useEffect(() => {
    if (datos) almacen.guardar(datos).catch(() => {})
  }, [datos])

  // Entre llaves: en los navegadores nuevos scrollTo devuelve una promesa, y React la tomaría por la limpieza.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [vista])

  // Botón Atrás de Android: retrocede una pantalla; desde la selección se sale.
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

  const cerrarDialogo = () => setDialogo(null)
  const borrado = dialogo === 'borrar' && (
    <Borrar
      onCerrar={cerrarDialogo}
      onBorrar={() => {
        cerrarDialogo()
        setDatos(VACIO)
        setSel(0)
        volver()
      }}
    />
  )

  const { historial } = datos
  const enEvolucion = vista === 'evolucion' || vista === 'recorrido'
  if (enEvolucion && historial.length > 1)
    return vista === 'recorrido' && recorrida ? (
      <RecorridoArea id={recorrida} historial={historial} onVolver={volver} />
    ) : (
      <Evolucion
        historial={historial}
        onArea={(id) => {
          setRecorrida(id)
          abrir('recorrido')
        }}
        onComoFue={(id, v) => cambiar((d) => responderPaso(d, id, v))}
        onVolver={volver}
      />
    )

  if ((vista === 'resultado' || enEvolucion) && registro)
    return (
      <>
        <Resultado
          registro={registro}
          anterior={registroAnterior(datos)}
          onPaso={(p) => cambiar((d) => elegirPaso(d, p))}
          onEvolucion={() => abrir('evolucion')}
          onVolver={volver}
          onNueva={() => {
            cambiar(nueva)
            setSel(0)
            volver()
          }}
          onBorrar={() => setDialogo('borrar')}
        />
        {borrado}
      </>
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
      <Papel onCerrar={cerrarDialogo} onEntregar={exportar} />
    ) : null

  if (vista === 'completa')
    return <Completa notas={datos.borrador} guardadas={historial.length} onEvolucion={() => abrir('evolucion')} onVolver={volver} onExportar={exportarBorrador} onBorrar={() => setDialogo('borrar')} aviso={<>{aviso}{modal}{borrado}</>} />
  return (
    <Pegatina visible={!dialogo} app={APP} qr={QR} tinta="#1d1b20" colores={COLORES} mandar={enviarApp}>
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
    </Pegatina>
  )
}
