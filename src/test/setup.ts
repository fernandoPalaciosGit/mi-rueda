import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, '')
  // Como los navegadores nuevos, que devuelven una promesa.
  window.scrollTo = (() => Promise.resolve()) as unknown as typeof window.scrollTo
  window.matchMedia ??= ((q: string) => ({ matches: true, media: q })) as unknown as typeof window.matchMedia
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver
})
// jsdom no implementa los diálogos modales.
HTMLDialogElement.prototype.showModal ??= function () {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function () {
  this.open = false
}
afterEach(cleanup)
