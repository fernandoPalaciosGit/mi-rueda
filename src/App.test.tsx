import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, it, vi } from 'vitest'
import App from './App'
import { AREAS } from './data/areas'
import { exportarRueda } from './servicios/exportar'
import { vibrar } from './servicios/vibracion'

vi.mock('./servicios/vibracion', () => ({ vibrar: vi.fn() }))
vi.mock('./servicios/exportar', () => ({ exportarRueda: vi.fn(() => Promise.resolve()), exportarEnBlanco: vi.fn() }))
beforeEach(() => vi.clearAllMocks())

const titulo = () => screen.getByRole('heading', { level: 1 }).textContent
const arrastrar = (el: Element, x: number, y: number, dx: number, dy: number) => {
  const base = { pointerId: 1, button: 0 }
  fireEvent.pointerDown(el, { ...base, clientX: x, clientY: y })
  fireEvent.pointerMove(el, { ...base, clientX: x + dx / 2, clientY: y + dy / 2 })
  fireEvent.pointerMove(el, { ...base, clientX: x + dx, clientY: y + dy })
  fireEvent.pointerUp(el, { ...base, clientX: x + dx, clientY: y + dy })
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

it('deslizar en horizontal sobre el título gira la rueda y no puntúa', async () => {
  render(<App />)
  arrastrar(await screen.findByRole('heading', { level: 1 }), 200, 60, -130, 8)
  expect(titulo()).toBe('Amistad')
  arrastrar(screen.getByRole('heading', { level: 1 }), 200, 60, 130, 8)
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
  unmount()

  render(<App />)
  expect((await screen.findAllByRole('radio'))[1]).toBeChecked()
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
  expect(titulo()).toBe('Mi rueda')
  expect(screen.getByRole('img')).toHaveAccessibleName('Familia 1')
  pellizcar(screen.getByTestId('completa'), 240, 100)
  expect(titulo()).toBe('Mi rueda')
  pellizcar(screen.getByTestId('completa'), 100, 240)
  expect(titulo()).toBe('Familia')
  expect(screen.getByRole('slider')).toHaveAttribute('aria-valuetext', '1 de 10')
  expect(vibrar).toHaveBeenCalledTimes(1)
})

it('exporta desde la selección y desde la rueda completa', async () => {
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Sumar un punto' }))
  await userEvent.click(screen.getByRole('button', { name: 'Exportar' }))
  await userEvent.click(screen.getByRole('button', { name: 'Ver la rueda completa' }))
  await userEvent.click(screen.getByRole('button', { name: 'Exportar' }))
  const hojas = vi.mocked(exportarRueda).mock.calls.map(([h]) => h.notas)
  expect(hojas).toEqual([{ familia: 1 }, { familia: 1 }])
})

it('avisa si la hoja no se puede crear', async () => {
  vi.mocked(exportarRueda).mockRejectedValueOnce(new Error('sin espacio'))
  render(<App />)
  await userEvent.click(await screen.findByRole('button', { name: 'Exportar' }))
  expect(await screen.findByRole('alert')).toBeInTheDocument()
})
