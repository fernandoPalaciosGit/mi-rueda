import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import jsQR from 'jsqr'
import { afterEach, expect, it, vi } from 'vitest'
import { Pegatina } from './Pegatina'
import { QR } from './qr'

const APP = { title: 'App', text: 'Pruébala.', url: 'https://rueda.estoyenello.app/' }
const pegatina = (visible = true) => (
  <Pegatina visible={visible} app={APP} qr={QR} tinta="#33133b" colores={['#ff6248']}>
    <p>La app</p>
  </Pegatina>
)
afterEach(cleanup)

it('el código lleva a la app', () => {
  const u = 4
  const lado = (QR.length + 8) * u
  const px = new Uint8ClampedArray(lado * lado * 4).fill(255)
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) if (QR[Math.floor(y / u) - 4]?.[Math.floor(x / u) - 4] === '#') px.fill(0, (y * lado + x) * 4, (y * lado + x) * 4 + 3)
  expect(jsQR(px, lado, lado)?.data).toBe(APP.url)
})

it('un toque la asoma, el segundo la abre, y desde ahí se envía', async () => {
  HTMLElement.prototype.setPointerCapture = vi.fn()
  HTMLCanvasElement.prototype.getContext = vi.fn(() => null)
  const share = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'share', { value: share, configurable: true })
  const { rerender } = render(pegatina())
  const asa = screen.getByLabelText('Compartir la app')
  for (const abierta of ['false', 'true']) {
    fireEvent.pointerDown(asa, { pointerId: 1, pointerType: 'touch' })
    fireEvent.pointerUp(asa, { pointerId: 1, pointerType: 'touch' })
    expect(asa.getAttribute('aria-expanded')).toBe(abierta)
  }
  await act(async () => void fireEvent.click(screen.getByText('Enviarla a alguien')))
  expect(share).toHaveBeenCalledWith(APP)
  fireEvent.click(screen.getByLabelText('Cerrar'))
  expect(asa.getAttribute('aria-expanded')).toBe('false')
  rerender(pegatina(false))
  expect(screen.queryByLabelText('Compartir la app')).toBeNull()
})
