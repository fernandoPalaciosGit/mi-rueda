import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { AREAS, TOTAL, type AreaId } from '../data/areas'
import { estaCompleta, siguienteVacia, type Notas } from '../domain/valoracion'
import { decidir, dentro, nivelEn, pasosAlSoltar, polar, PX_POR_AREA, type Intencion, type Medidas } from '../rueda/gesto'
import { distancia, modulo } from '../rueda/geometria'
import { Miniatura } from '../rueda/Miniatura'
import { Pista } from '../rueda/Pista'
import { Quesitos } from '../rueda/Quesitos'
import { useGiro } from '../rueda/useGiro'
import { usePellizco } from '../rueda/usePellizco'
import { IconoExportar, IconoHoja } from './iconos'
import { vibrar, vibrarCasilla } from '../servicios/vibracion'

interface Props {
  notas: Notas
  sel: number
  onSel: (i: number) => void
  onNota: (id: AreaId, nota: number) => void
  motivo?: string
  onMotivo: () => void
  onTerminar: () => void
  onCompleta: () => void
  onExportar: () => void
  onPapel: () => void
  aviso: ReactNode
}

interface Gesto {
  puntero: number
  x: number
  y: number
  r: number
  salto: number
  sel: number
  intencion: Intencion | null
  enBoton: boolean
  ultimaX: number
  ultimoT: number
  velocidad: number
}

const R0 = 48

export function Puntuar({ notas, sel, onSel, onNota, motivo, onMotivo, onTerminar, onCompleta, onExportar, onPapel, aviso }: Props) {
  const zona = useRef<HTMLDivElement>(null)
  const escena = useRef<HTMLDivElement>(null)
  const gesto = useRef<Gesto | null>(null)
  const [tam, setTam] = useState({ w: 390, h: 480 })
  const { pos, pulso, golpe, nivel, mover, soltar, latir } = useGiro(sel, notas[AREAS[sel].id] ?? 0, vibrarCasilla)
  const [sentido, setSentido] = useState(1)
  // La pista acompaña a cada rueda nueva hasta que se desliza un quesito por primera vez.
  const [aprendido, setAprendido] = useState(() => Object.keys(notas).length > 0)
  const dosDedos = useRef(false)
  const pellizcar = usePellizco('juntar', onCompleta, () => {
    // El primer dedo pudo empezar a girar: la rueda vuelve a su sitio.
    if (gesto.current) ir(gesto.current.sel)
    gesto.current = null
    dosDedos.current = true
    soltar()
  })

  useLayoutEffect(() => {
    const el = escena.current!
    const medir = () => el.clientWidth && setTam({ w: el.clientWidth, h: el.clientHeight })
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const R = Math.max(120, Math.min(tam.h - 64, tam.w * 1.12))
  const area = AREAS[sel]
  const nota = notas[area.id]
  const completa = estaCompleta(notas)
  const previa = AREAS[modulo(sel - 1, TOTAL)]
  const proxima = AREAS[modulo(sel + 1, TOTAL)]

  const poner = (n: number) => {
    const v = Math.max(1, Math.min(10, n))
    if (v === nota) return
    onNota(area.id, v)
    vibrar(v)
    latir()
  }
  function ir(i: number) {
    const destino = modulo(i, TOTAL)
    if (destino === sel) return
    setSentido(Math.sign(distancia(sel, destino, TOTAL)))
    onSel(destino)
  }

  /** La rueda asoma por abajo: su centro coincide con el borde inferior de la escena. */
  const situar = (e: PointerEvent) => {
    const z = zona.current!.getBoundingClientRect()
    const s = escena.current!.getBoundingClientRect()
    const m: Medidas = { cx: s.left - z.left + s.width / 2, cy: s.bottom - z.top, R, r0: R0 }
    return { m, ...polar(e.clientX - z.left, e.clientY - z.top, m, TOTAL) }
  }

  const bajar = (e: PointerEvent) => {
    if (e.isPrimary) dosDedos.current = false
    if (gesto.current || dosDedos.current || e.button) return
    const { r, salto } = situar(e)
    gesto.current = {
      puntero: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      r,
      salto,
      sel,
      intencion: null,
      enBoton: (e.target as Element).closest('button') !== null,
      ultimaX: e.clientX,
      ultimoT: e.timeStamp,
      velocidad: 0,
    }
  }

  const arrastrar = (e: PointerEvent) => {
    const g = gesto.current
    if (!g || g.puntero !== e.pointerId) return
    const dx = e.clientX - g.x
    const { m, r } = situar(e)
    if (!g.intencion) {
      g.intencion = decidir(dx, e.clientY - g.y, !g.enBoton && g.salto === 0 && dentro(g.r, m))
      if (!g.intencion) return
      zona.current!.setPointerCapture?.(e.pointerId)
    }
    const dt = e.timeStamp - g.ultimoT
    if (dt > 0) g.velocidad = (e.clientX - g.ultimaX) / dt
    g.ultimaX = e.clientX
    g.ultimoT = e.timeStamp
    if (g.intencion === 'girar') {
      const destino = g.sel - dx / PX_POR_AREA
      mover(destino)
      ir(Math.round(destino))
    }
    if (g.intencion === 'puntuar') {
      setAprendido(true)
      poner(nivelEn(r, m))
    }
  }

  const levantar = (e: PointerEvent) => {
    const g = gesto.current
    if (!g || g.puntero !== e.pointerId) return
    gesto.current = null
    const cancelado = e.type === 'pointercancel'
    if (g.intencion === 'girar') {
      const reciente = e.timeStamp - g.ultimoT < 80
      const velocidad = reciente && !cancelado ? g.velocidad : 0
      ir(cancelado ? g.sel : g.sel + pasosAlSoltar(e.clientX - g.x, velocidad))
      soltar(velocidad)
      return
    }
    if (g.intencion || g.enBoton || cancelado) return
    const { m } = situar(e)
    if (!dentro(g.r, m)) return
    if (g.salto === 0) poner(nivelEn(g.r, m))
    else ir(sel + g.salto)
  }

  const tecla = (e: KeyboardEvent) => {
    const acciones: Record<string, () => void> = {
      ArrowUp: () => poner((nota ?? 0) + 1),
      ArrowDown: () => poner((nota ?? 2) - 1),
      ArrowRight: () => ir(sel + 1),
      ArrowLeft: () => ir(sel - 1),
    }
    if (!acciones[e.key]) return
    e.preventDefault()
    acciones[e.key]()
  }

  const quieta = Math.abs(distancia(pos, sel, TOTAL)) < 0.01
  const vista = `${-tam.w / 2} ${-tam.h} ${tam.w} ${tam.h}`
  return (
    <main className="puntuar" style={{ background: area.tonos[0] }}>
      <div ref={zona} className="zona" data-testid="zona" {...pellizcar} onPointerDown={bajar} onPointerMove={arrastrar} onPointerUp={levantar} onPointerCancel={levantar}>
        <header>
          <div className="barra">
            <button className="icono" aria-label="Ver la rueda completa" onClick={onCompleta}>
              <Miniatura notas={notas} />
            </button>
            <button className="icono" aria-label="Exportar" onClick={onExportar}>
              <IconoExportar />
            </button>
          </div>
          <div className="puntos" role="img" aria-label={`${Object.keys(notas).length} de ${TOTAL} áreas puntuadas`}>
            {AREAS.map((a, i) => (
              <span key={a.id} style={{ width: i === sel ? 24 : 8, background: notas[a.id] ? a.tonos[2] : '#cfcad2' }} />
            ))}
          </div>
          <div key={area.id} className="titulo" style={{ '--sentido': sentido } as CSSProperties}>
            <h1>{area.nombre}</h1>
            <p>{area.pregunta}</p>
          </div>
          <div className="marcador">
            <button className="icono" aria-label="Restar un punto" onClick={() => poner((nota ?? 2) - 1)}>
              −
            </button>
            <div
              className="nota"
              role="slider"
              tabIndex={0}
              aria-label={area.nombre}
              aria-valuemin={1}
              aria-valuemax={10}
              aria-valuenow={nota ?? 1}
              aria-valuetext={nota ? `${nota} de 10` : 'Sin puntuar'}
              onKeyDown={tecla}
            >
              {nota ?? '–'}
            </div>
            <button className="icono" aria-label="Sumar un punto" onClick={() => poner((nota ?? 0) + 1)}>
              +
            </button>
          </div>
        </header>
        <div ref={escena} className="escena">
          <nav className="vecinas" aria-label="Cambiar de área">
            <button onClick={() => ir(sel - 1)}>
              <span aria-hidden="true">‹</span> {previa.nombre}
            </button>
            <button onClick={() => ir(sel + 1)}>
              {proxima.nombre} <span aria-hidden="true">›</span>
            </button>
          </nav>
          <svg viewBox={vista} aria-hidden="true">
            <Quesitos notas={notas} R={R} r0={R0} pos={pos} activa={sel} nivel={nivel} pulso={pulso} etiquetas="vecinas" />
            {/* La key la reinicia al medir: una animación en marcha no recoge el recorrido nuevo. */}
            {!aprendido && !nota && quieta && <Pista key={R} R={R} r0={R0} color={area.tonos[2]} />}
            {/* Lengüeta de ruleta: la casilla que pasa la empuja y vuelve sola. */}
            <path
              d="M-9 -13a9 9 0 0 1 18 0C9 -5 3 3 0 12C-3 3 -9 -5 -9 -13Z"
              fill="#1d1b20"
              stroke="#fff"
              strokeWidth={2.5}
              transform={`translate(0 ${-R}) rotate(${(golpe * 32).toFixed(1)} 0 -13)`}
            />
          </svg>
          <button className="papel" aria-label="Hoja en blanco para colorear" onClick={onPapel}>
            <IconoHoja giro={(-pos * 360) / TOTAL} />
          </button>
          {(['izquierda', 'derecha'] as const).map((lado) => (
            <div key={lado} className={`velo ${lado}`} style={{ background: area.tonos[0] }} aria-hidden="true">
              <svg viewBox={vista} style={{ width: tam.w, height: tam.h }}>
                <Quesitos notas={notas} R={R} r0={R0} pos={pos} />
              </svg>
            </div>
          ))}
        </div>
      </div>
      {/* Fuera de la zona táctil: ni el gesto pulsa el botón ni el botón frena el gesto. */}
      <footer>
        {aviso}
        <button className="boton secundario" disabled={!nota} onClick={onMotivo}>
          {motivo ? 'Ver mi porqué' : nota ? `¿Por qué un ${nota}?` : '¿Por qué?'}
        </button>
        {completa ? (
          <button key="ver" className="boton ver" onClick={onTerminar}>
            <Miniatura notas={notas} />
            Ver mi rueda
          </button>
        ) : (
          <button key="siguiente" className="boton principal" onClick={() => ir(siguienteVacia(notas, sel))}>
            Siguiente
          </button>
        )}
      </footer>
    </main>
  )
}
