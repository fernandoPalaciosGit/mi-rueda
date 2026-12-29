import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { Codigo } from './Codigo'
import './pegatina.css'
import { enviar, type Enlace, type Envio } from './enviar'
import { abierta, apretada, avance, pintarSolapa, plegar, recorte, reposo, viento, type P } from './pliegue'

const TEXTOS = {
  compartir: 'Compartir la app',
  volver: 'Volver a pegar la app',
  cerrar: 'Cerrar',
  titulo: 'Enséñala',
  guia: 'Que apunten con la cámara',
  enviar: 'Enviarla a alguien',
  copiada: 'Enlace copiado',
  fallo: 'No se ha podido enviar. Enseña el código.',
}
export type TextosPegatina = typeof TEXTOS

/** Muelles, como [rigidez, freno]: el de la mano apenas rebota; el de volver, un poco. */
const MANO = [900, 60] as const
const AIRE = [600, 40] as const
const SUELTA = [150, 19] as const
/** Hasta aquí la solapa se pinta entera en el lienzo y la página no se toca: el viento sale barato y se puede desplazar. */
const PEQUENA = 170

const Trazo = ({ d }: { d: string }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
)

type Props = {
  /** La página entera: es lo que se despega. */
  children: ReactNode
  visible: boolean
  app: Enlace
  /** El QR de `app.url`, ya calculado. */
  qr: readonly string[]
  /** Color del texto y del código, en hexadecimal. Tiene que ser oscuro o la cámara no lo lee. */
  tinta: string
  /** Colores del confeti que forma el código. */
  colores: readonly string[]
  textos?: TextosPegatina
  /** Otra forma de enviar, para quien no tenga la del navegador. */
  mandar?: (datos: Enlace) => Promise<Envio>
}

/** La app es una pegatina: su esquina gastada se levanta y debajo está el código para compartirla. */
export function Pegatina({ children, visible, app, qr, tinta, colores, textos: t = TEXTOS, mandar = enviar }: Props) {
  const pagina = useRef<HTMLDivElement>(null)
  const lienzo = useRef<HTMLCanvasElement>(null)
  const debajo = useRef<HTMLElement>(null)
  const titulo = useRef<HTMLHeadingElement>(null)
  const asa = useRef<HTMLButtonElement>(null)
  const [esta, setEsta] = useState(false)
  const [aviso, setAviso] = useState('')
  const mover = useRef<(a: (W: number, H: number) => P, muelle?: readonly [number, number]) => void>(() => {})
  const f = useRef({ W: 0, H: 0, p: [0, 0] as P, agarre: null as null | { id: number; x: number; y: number; p: P; lejos: number; ux: number; uy: number; v: number; t: number }, asomada: 0, abierta: false, visible: false, racha: 0 })

  useEffect(() => {
    const cv = lienzo.current
    const x = cv?.getContext('2d')
    if (!cv || !x) return
    const e = f.current
    const v = [0, 0]
    let meta: (W: number, H: number) => P = (W, H) => [W, H]
    let [k, c] = SUELTA as readonly [number, number]
    let raf = 0
    let antes = 0
    const pintar = () => {
      const { W, H } = e
      x.clearRect(0, 0, W, H)
      const pl = plegar(W, H, e.p)
      const lejos = Math.hypot(e.p[0] - W, e.p[1] - H)
      const grande = e.abierta || lejos > PEQUENA
      const hoja = pagina.current
      if (hoja) {
        if (pl && grande) {
          // El recorte va en las medidas de la página, que puede estar desplazada.
          const a = cv.getBoundingClientRect()
          const b = hoja.getBoundingClientRect()
          hoja.style.clipPath = recorte(pl.queda.map(([px, py]) => [px + a.left - b.left, py + a.top - b.top]))
        } else if (hoja.style.clipPath) hoja.style.clipPath = ''
      }
      if (debajo.current) debajo.current.style.visibility = pl && grande ? 'visible' : 'hidden'
      if (!pl) return
      const flecha = Math.min(1, Math.max(0, (lejos - 75) / 35)) * Math.min(1, Math.max(0, (420 - lejos) / 160))
      pintarSolapa(x, W, H, pl, flecha, !grande)
    }
    const paso = (ahora: number) => {
      const dt = Math.min(0.032, antes ? (ahora - antes) / 1000 : 0.016)
      antes = ahora
      const aire = e.racha ? viento((ahora - e.racha) / 1000) : ([0, 0] as const)
      if (e.racha && ahora - e.racha > 100 && !aire[0]) e.racha = 0
      const base = meta(e.W, e.H)
      const m: P = [base[0] + aire[0], base[1] + aire[1]]
      const p: [number, number] = [e.p[0], e.p[1]]
      for (let n = 0; n < 4; n++) {
        const h = dt / 4
        for (const i of [0, 1] as const) {
          v[i] += ((m[i] - p[i]) * k - v[i] * c) * h
          p[i] += v[i] * h
        }
      }
      const quieta = !e.racha && Math.hypot(m[0] - p[0], m[1] - p[1]) < 0.3 && Math.hypot(v[0], v[1]) < 3
      e.p = quieta ? m : p
      pintar()
      raf = quieta ? 0 : requestAnimationFrame(paso)
      if (quieta) antes = v[0] = v[1] = 0
    }
    mover.current = (a, muelle = SUELTA) => {
      meta = a
      ;[k, c] = muelle
      e.racha = 0
      if (matchMedia('(prefers-reduced-motion: reduce)').matches && !e.agarre) {
        e.p = a(e.W, e.H)
        pintar()
      } else raf ||= requestAnimationFrame(paso)
    }
    const medir = () => {
      const q = Math.min(devicePixelRatio || 1, 2)
      e.W = cv.clientWidth
      e.H = cv.clientHeight
      cv.width = e.W * q
      cv.height = e.H * q
      x.setTransform(q, 0, 0, q, 0, 0)
      e.p = meta(e.W, e.H)
      pintar()
    }
    const ro = new ResizeObserver(medir)
    ro.observe(cv)
    medir()
    // El viento la mueve a ráfagas; entre una y otra no se pinta nada.
    const soplar = setInterval(() => {
      if (!e.visible || e.abierta || e.agarre || e.asomada || raf || document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      mover.current(reposo, AIRE)
      e.racha = performance.now()
    }, 1400)
    const alDesplazar = () => e.abierta && pintar()
    addEventListener('scroll', alDesplazar, { passive: true })
    // iOS abre su lupa de texto al mantener el dedo; solo lo evita cancelar el toque.
    const sinLupa = (ev: TouchEvent) => ev.target === asa.current && ev.cancelable && ev.preventDefault()
    const raiz = cv.parentElement
    raiz?.addEventListener('touchstart', sinLupa, { passive: false })
    const hoja = pagina.current
    return () => {
      clearInterval(soplar)
      removeEventListener('scroll', alDesplazar)
      raiz?.removeEventListener('touchstart', sinLupa)
      cancelAnimationFrame(raf)
      ro.disconnect()
      if (hoja) hoja.style.clipPath = ''
    }
  }, [])

  useEffect(() => {
    f.current.visible = visible
    if (visible) mover.current(reposo)
    else mover.current((W, H) => [W, H])
  }, [visible])

  const poner = useCallback((si: boolean) => {
    clearTimeout(f.current.asomada)
    f.current.asomada = 0
    f.current.abierta = si
    setEsta(si)
    setAviso('')
    if (!si) asa.current?.focus({ preventScroll: true })
    mover.current(si ? abierta : reposo, si ? [70, 16] : [95, 16])
  }, [])

  useEffect(() => {
    if (esta) titulo.current?.focus({ preventScroll: true })
  }, [esta])
  useEffect(() => () => clearTimeout(f.current.asomada), [])

  const soltar = (ev: PointerEvent) => {
    const e = f.current
    const a = e.agarre
    if (!a || ev.pointerId !== a.id) return
    e.agarre = null
    const rapido = ev.timeStamp - a.t < 90 ? a.v : 0
    if (a.lejos < 10) {
      if (ev.type !== 'pointerup') return mover.current(e.abierta ? abierta : reposo)
      // Un toque la deja asomada un momento; si se vuelve a tocar, se abre entera.
      if (e.abierta || e.asomada) return poner(!e.abierta)
      e.asomada = window.setTimeout(() => {
        e.asomada = 0
        if (!e.agarre && !e.abierta) mover.current(e.visible ? reposo : (W, H) => [W, H])
      }, 1800)
      return mover.current(apretada)
    }
    clearTimeout(e.asomada)
    e.asomada = 0
    const va = avance(e.W, e.H, e.p)
    poner(e.abierta ? va > 0.85 && rapido < 0.6 : va > 0.22 || rapido < -0.7)
  }

  const alEnviar = async () => {
    setAviso('')
    const r = await mandar(app)
    setAviso(r === 'copiada' || r === 'fallo' ? t[r] : '')
  }
  const direccion = new URL(app.url).host

  return (
    <div className="cp" style={{ '--cp-tinta': tinta } as CSSProperties}>
      <div ref={pagina} className="cp-pagina" inert={esta}>{children}</div>
      <section ref={debajo} className="cp-debajo" style={{ visibility: 'hidden' }} inert={!esta} role="dialog" aria-label={t.titulo} onKeyDown={(ev) => ev.key === 'Escape' && poner(false)}>
        <button type="button" className="cp-cerrar" aria-label={t.cerrar} onClick={() => poner(false)}><Trazo d="M6 6l12 12M18 6 6 18" /></button>
        <h2 ref={titulo} tabIndex={-1}>{t.titulo}</h2>
        <p>{t.guia}</p>
        <Codigo qr={qr} tinta={tinta} colores={colores} listo={esta} nombre={`QR: ${direccion}`} />
        <p className="cp-direccion">{direccion}</p>
        <button type="button" className="cp-enviar" onClick={() => void alEnviar()}><Trazo d="M12 15V3m-4 4 4-4 4 4M7 11H5v10h14V11h-2" /> {t.enviar}</button>
        <p className="cp-aviso" role="status">{aviso}</p>
      </section>
      <canvas ref={lienzo} className="cp-solapa" aria-hidden="true" />
      {visible && (
        <button
          ref={asa}
          type="button"
          className={esta ? 'cp-asa cp-abierta' : 'cp-asa'}
          aria-label={esta ? t.volver : t.compartir}
          aria-expanded={esta}
          onPointerDown={(ev) => {
            const e = f.current
            if (e.agarre || (ev.pointerType === 'mouse' && ev.button)) return
            ev.currentTarget.setPointerCapture(ev.pointerId)
            const p = e.abierta ? e.p : apretada(e.W, e.H)
            e.agarre = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, p, lejos: 0, ux: ev.clientX, uy: ev.clientY, v: 0, t: ev.timeStamp }
            if (!e.abierta) mover.current(apretada, [420, 26])
          }}
          onPointerMove={(ev) => {
            const a = f.current.agarre
            if (!a || ev.pointerId !== a.id) return
            const dt = Math.max(1, ev.timeStamp - a.t)
            a.v = (ev.clientX - a.ux + ev.clientY - a.uy) / dt
            Object.assign(a, { ux: ev.clientX, uy: ev.clientY, t: ev.timeStamp })
            const dx = ev.clientX - a.x
            const dy = ev.clientY - a.y
            a.lejos = Math.max(a.lejos, Math.hypot(dx, dy))
            // La punta recorre más que el dedo: con medio gesto se ve casi todo el código.
            mover.current(() => [a.p[0] + dx * 1.3, a.p[1] + dy * 1.3], MANO)
          }}
          onPointerUp={soltar}
          onPointerCancel={soltar}
          onLostPointerCapture={soltar}
          onClick={(ev) => ev.detail === 0 && poner(!esta)}
        />
      )}
    </div>
  )
}
