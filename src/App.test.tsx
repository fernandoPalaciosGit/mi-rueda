import { createEvent, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import { AREAS } from './data/areas'
import { compartir, crearEnBlanco, descargar, exportarRueda, opcionesHoja } from './servicios/exportar'
import { vibrar, vibrarCasilla } from './servicios/vibracion'

vi.mock('./servicios/vibracion', () => ({ vibrar: vi.fn(), vibrarCasilla: vi.fn() }))
vi.mock('./servicios/exportar', () => ({
  exportarRueda: vi.fn(() => Promise.resolve()),
  crearEnBlanco: vi.fn(() => Promise.resolve({ nombre: 'hoja.pdf' })),
  descargar: vi.fn(),
  compartir: vi.fn(() => Promise.resolve()),
  opcionesHoja: vi.fn(() => ({ descargar: true, compartir: true })),
}))
beforeEach(() => vi.clearAllMocks())

const titulo = () => screen.getByRole('heading', { level: 1 }).textContent
// Arrastre lento: con 200 ms entre eventos no hay impulso al soltar.
const arrastrar = (el: Element, x: number, y: number, dx: number, dy: number) => {
  const pasos = [['pointerDown', 0], ['pointerMove', 0.5], ['pointerMove', 1], ['pointerUp', 1]] as const
  pasos.forEach(([tipo, t], i) => {
    const e = createEvent[tipo](el, { pointerId: 1, isPrimary: true, button: 0, clientX: x + dx * t, clientY: y + dy * t })
    Object.defineProperty(e, 'timeStamp', { value: 1000 + i * 200 })
    fireEvent(el, e)
  })
}

it('Siguiente está fuera de la zona de la rueda y no arrastra', async () => {
  render(<App />)
  const boton = await screen.findByRole('button', { name: 'Siguiente' })
  expect(screen.getByTestId('zona')).not.toContainElement(boton)
  arrastrar(boton, 200, 700, -150, 0)
  expect(titulo()).toBe('Familia')
  await userEvent.click(boton)
  expect(titulo()).toBe('Amistad')
})

it('deslizar en horizontal por encima de la rueda la gira la rueda y no puntúa', async () => {
  render(<App />)
  const zona = await screen.findByTestId('zona')
  arrastrar(zona, 200, 60, -130, 8)
  expect(titulo()).toBe('Amistad')
  arrastrar(zona, 200, 60, 130, 8)
  expect(titulo()).toBe('Familia')
  expect(vibrar).not.toHaveBeenCalled()
})

it('vibra con cada nota nueva', async () => {
  render(<App />)
  const mas = await screen.findByRole('button', { name: 'Sumar un punto' })
  await userEvent.click(mas)
  await userEvent.click(mas)
  expect(vi.mocked(vibrar).mock.calls).toEqual([[1], [2]])
})

it('recorre la rueda, concluye, guarda y borra', async () => {
  const user = userEvent.setup()
  const { unmount } = render(<App />)
  for (let i = 0; i < AREAS.length; i++) {
    await user.click(await screen.findByRole('button', { name: 'Sumar un punto' }))
    if (i < AREAS.length - 1) await user.click(screen.getByRole('button', { name: 'Siguiente' }))
  }
  await user.click(screen.getByRole('button', { name: 'Ver mi rueda' }))
  expect(titulo()).toBe('Tu rueda pide cuidado')
  await user.click(screen.getAllByRole('radio')[1])
  await user.type(screen.getByRole('textbox', { name: 'Tu propio paso' }), 'Llamar a Luis')
  expect(screen.getAllByRole('radio').some((r) => (r as HTMLInputElement).checked)).toBe(false)
  unmount()

  render(<App />)
  expect(await screen.findByRole('textbox', { name: 'Tu propio paso' })).toHaveValue('Llamar a Luis')
  await user.click(screen.getByRole('button', { name: 'Borrar mis datos' }))
  await user.click(screen.getByRole('button', { name: 'Sí, borrar' }))
  expect(titulo()).toBe('Familia')
  expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Sin puntuar')
})

const pellizcar = (el: Element, desde: number, hasta: number) => {
  const dedo = (id: number, x: number) => ({ pointerId: id, isPrimary: id === 1, button: 0, clientX: x, clientY: 300 })
  fireEvent.pointerDown(el, dedo(1, 200 - desde / 2))
  fireEvent.pointerDown(el, dedo(2, 200 + desde / 2))
  for (const t of [0.5, 1]) {
    const d = desde + (hasta - desde) * t
    fireEvent.pointerMove(el, dedo(1, 200 - d / 2))
    fireEvent.pointerMove(el, dedo(2, 200 + d / 2))
  }
  if (!el.isConnected) return
  fireEvent.pointerUp(el, dedo(1, 200 - hasta / 2))
  fireEvent.pointerUp(el, dedo(2, 200 + hasta / 2))
}

it('juntar los dedos abre la rueda completa y separarlos vuelve, sin tocar notas ni área', async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Sumar un punto' }))
  pellizcar(screen.getByTestId('zona'), 100, 240)
  expect(titulo()).toBe('Familia')
  pellizcar(screen.getByTestId('zona'), 240, 100)
  expect(titulo()).toBe('Mi rueda de la vida')
  expect(screen.getByRole('img')).toHaveAccessibleName('Familia 1')
  pellizcar(screen.getByTestId('completa'), 240, 100)
  expect(titulo()).toBe('Mi rueda de la vida')
  pellizcar(screen.getByTestId('completa'), 100, 240)
  expect(titulo()).toBe('Familia')
  expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '1 de 10')
  expect(vibrar).toHaveBeenCalledTimes(1)
})

const guardar = (notas: Record<string, number>) =>
  localStorage.setItem('CapacitorStorage.mi-rueda', JSON.stringify({ v: 1, borrador: notas, actual: null, historial: [] }))
const llena = Object.fromEntries(AREAS.map((a) => [a.id, 5]))

it('exporta una rueda completa desde la selección y desde la rueda entera', async () => {
  guardar(llena)
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Exportar' }))
  await userEvent.click(screen.getByRole('button', { name: 'Ver la rueda completa' }))
  await userEvent.click(screen.getByRole('button', { name: 'Exportar' }))
  expect(vi.mocked(exportarRueda).mock.calls.map(([h]) => h.notas)).toEqual([llena, llena])
})

it('con áreas pendientes no exporta: invita a seguir y lleva a la que falta', async () => {
  const { ocio: _ocio, dinero: _dinero, ...notas } = llena
  guardar(notas)
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Ver la rueda completa' }))
  await userEvent.click(screen.getByRole('button', { name: 'Exportar' }))
  expect(screen.getByRole('dialog')).toHaveAccessibleName('Te faltan 2 áreas por pensar')
  expect(exportarRueda).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Seguir por Ocio' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(titulo()).toBe('Ocio')
})

it('da un golpe de ruleta por cada casilla que pasa', async () => {
  render(<App />)
  arrastrar(await screen.findByTestId('zona'), 300, 60, -240, 0)
  expect(titulo()).toBe('Pareja y afecto')
  expect(vibrarCasilla).toHaveBeenCalledTimes(2)
  expect(vibrar).not.toHaveBeenCalled()
})

it('avisa si la hoja no se puede crear', async () => {
  guardar(llena)
  vi.mocked(exportarRueda).mockRejectedValueOnce(new Error('sin espacio'))
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Exportar' }))
  expect(await screen.findByRole('alert')).toBeInTheDocument()
})

it('anota el porqué de una nota y lo lleva a la hoja', async () => {
  guardar(llena)
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: '¿Por qué un 5?' }))
  await userEvent.type(screen.getByRole('textbox'), 'Hablamos poco')
  await userEvent.click(screen.getByRole('button', { name: 'Listo' }))
  expect(screen.getByRole('button', { name: 'Ver mi porqué' })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Exportar' }))
  expect(vi.mocked(exportarRueda).mock.calls[0][0].motivos).toEqual({ familia: 'Hablamos poco' })
  await userEvent.click(screen.getByRole('button', { name: 'Ver mi rueda' }))
  expect(screen.getByText('Hablamos poco')).toBeInTheDocument()
})

it('sin nota no se puede anotar un porqué', async () => {
  render(<App />)
  expect(await screen.findByRole('button', { name: '¿Por qué?' })).toBeDisabled()
})

const terminada = () =>
  localStorage.setItem(
    'CapacitorStorage.mi-rueda',
    JSON.stringify({ v: 1, borrador: llena, actual: 'a', historial: [{ id: 'a', fecha: '2026-01-01', notas: llena }] }),
  )

it('del resumen se vuelve con el icono, deslizando a la derecha o con Atrás del navegador', async () => {
  terminada()
  render(<App />)
  const reabrir = async () => userEvent.click(await screen.findByRole('button', { name: 'Ver mi rueda' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Volver a la rueda' }))
  await reabrir()
  arrastrar(screen.getByTestId('resultado'), 20, 300, 150, 10)
  await reabrir()
  history.back()
  await screen.findByRole('button', { name: 'Ver mi rueda' })
})

it('en el resumen, deslizar en vertical o hacia la izquierda no vuelve', async () => {
  terminada()
  render(<App />)
  const resumen = await screen.findByTestId('resultado')
  arrastrar(resumen, 200, 300, 30, 200)
  arrastrar(resumen, 200, 300, -150, 0)
  expect(resumen).toBeInTheDocument()
})

const abrirPapel = async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Hoja en blanco para colorear' }))
}

it('la hoja en blanco se descarga o se comparte, cada cosa con su botón', async () => {
  await abrirPapel()
  await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Hoja en blanco para colorear' }))
  await userEvent.click(screen.getByRole('button', { name: 'Descargar' }))
  expect(descargar).toHaveBeenCalledOnce()
  expect(compartir).not.toHaveBeenCalled()
  expect(screen.queryByRole('dialog')).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Hoja en blanco para colorear' }))
  await userEvent.click(screen.getByRole('button', { name: 'Compartir' }))
  expect(compartir).toHaveBeenCalledOnce()
  expect(descargar).toHaveBeenCalledOnce()
})

it('donde no se puede descargar, un solo botón lo dice', async () => {
  vi.mocked(opcionesHoja).mockReturnValueOnce({ descargar: false, compartir: true })
  await abrirPapel()
  expect(screen.queryByRole('button', { name: 'Descargar' })).toBeNull()
  await userEvent.click(screen.getByRole('button', { name: 'Guardar o compartir' }))
  expect(compartir).toHaveBeenCalledOnce()
})

it('avisa si la hoja en blanco no se puede crear', async () => {
  vi.mocked(crearEnBlanco).mockRejectedValueOnce(new Error('sin conexión'))
  await abrirPapel()
  await userEvent.click(screen.getByRole('button', { name: 'Descargar' }))
  expect(await screen.findByRole('alert')).toBeInTheDocument()
})

const conHistorial = () => {
  const r = (id: string, fecha: string, amistad: number, extra = {}) => ({ id, fecha, notas: { ...llena, amistad }, ...extra })
  const historial = [
    r('a', '2026-01-01T12:00', 3, { motivos: { amistad: 'Quedo poco' } }),
    r('b', '2026-01-10T12:00', 4, { paso: 'Escribir a alguien' }),
    r('c', '2026-01-20T12:00', 6, { motivos: { amistad: 'He quedado dos tardes' } }),
  ]
  localStorage.setItem('CapacitorStorage.mi-rueda', JSON.stringify({ v: 1, borrador: historial[2].notas, actual: 'c', historial }))
}

it('compara ruedas, revisa el paso y muestra el recorrido de un área', async () => {
  conHistorial()
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Ver cómo ha ido cambiando' }))
  expect(titulo()).toBe('Amistad se ha movido')
  await userEvent.click(screen.getByRole('button', { name: 'Lo hice' }))
  expect(screen.getByRole('button', { name: 'Lo hice' })).toHaveAttribute('aria-pressed', 'true')
  expect(JSON.parse(localStorage.getItem('CapacitorStorage.mi-rueda')!).historial[1].comoFue).toBe('si')
  await userEvent.click(screen.getAllByRole('button', { pressed: false })[0])
  await userEvent.click(screen.getByRole('button', { name: 'Amistad, de 3 a 6' }))
  expect(titulo()).toBe('De 3 a 6 en 3 ruedas')
  expect(screen.getByText('He quedado dos tardes')).toBeInTheDocument()
})

it('Atrás retrocede de una en una por las pantallas', async () => {
  conHistorial()
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Ver cómo ha ido cambiando' }))
  await userEvent.click(screen.getByRole('button', { name: /^Amistad, de/ }))
  history.back()
  await screen.findByTestId('evolucion')
  arrastrar(screen.getByTestId('evolucion'), 20, 300, 150, 10)
  await screen.findByTestId('resultado')
  await userEvent.click(screen.getByRole('button', { name: 'Volver a la rueda' }))
  expect(titulo()).toBe('Familia')
})

it('con una sola rueda no hay nada que comparar', async () => {
  terminada()
  render(<App />)
  await screen.findByTestId('resultado')
  expect(screen.queryByRole('button', { name: 'Ver cómo ha ido cambiando' })).toBeNull()
})

it('desde la rueda entera se ven los cambios, aunque la nueva esté a medias, y se vuelve a ella', async () => {
  conHistorial()
  const d = JSON.parse(localStorage.getItem('CapacitorStorage.mi-rueda')!)
  localStorage.setItem('CapacitorStorage.mi-rueda', JSON.stringify({ ...d, borrador: {}, actual: null }))
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Ver la rueda completa' }))
  await userEvent.click(screen.getByRole('button', { name: 'Ver cómo ha ido cambiando' }))
  expect(titulo()).toBe('Amistad se ha movido')
  await userEvent.click(screen.getByRole('button', { name: 'Volver' }))
  await vi.waitFor(() => expect(history.state).toMatchObject({ vista: 'completa' }))
  arrastrar(screen.getByTestId('completa'), 20, 300, 150, 10)
  expect(titulo()).toBe('Familia')
})

it('sin dos ruedas cerradas, la rueda entera explica cuándo se podrán comparar', async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Ver la rueda completa' }))
  expect(screen.getByText(/Cuando termines dos ruedas/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Volver a la rueda' }))
  expect(titulo()).toBe('Familia')
})

it('la pista del gesto acompaña a la rueda vacía y se va al deslizar el quesito', async () => {
  render(<App />)
  const zona = await screen.findByTestId('zona')
  expect(screen.getByTestId('pista')).toBeInTheDocument()
  // En jsdom la escena mide 0 y su centro es el origen; el quesito de delante queda por encima.
  arrastrar(zona, 0, -100, 0, -60)
  expect(screen.getByRole('slider')).not.toHaveAttribute('aria-valuetext', 'Sin puntuar')
  await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
  expect(titulo()).toBe('Amistad')
  expect(screen.queryByTestId('pista')).toBeNull()
})

it('desde la rueda entera se pueden borrar los datos, con confirmación', async () => {
  guardar(llena)
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Ver la rueda completa' }))
  await userEvent.click(screen.getByRole('button', { name: 'Borrar mis datos' }))
  await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
  expect(screen.getByRole('img')).toHaveAccessibleName(/Familia 5/)
  await userEvent.click(screen.getByRole('button', { name: 'Borrar mis datos' }))
  await userEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }))
  expect(titulo()).toBe('Familia')
  expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', 'Sin puntuar')
})
