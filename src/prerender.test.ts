import { describe, expect, it } from 'vitest'
import index from '../index.html?raw'
import sitemap from '../public/sitemap.xml?raw'
import { html } from './prerender'

describe('lo que leen los robots', () => {
  it('el HTML inicial lleva el texto de la página', () => {
    expect(index).toContain('<div id="root"><!--entrada--></div>')
    expect(html).toMatch(/<h1[^>]*>Rueda de la vida<\/h1>/)
    expect(html).toContain('¿Te sientes a gusto con tu familia?')
  })

  it('se puede indexar y los datos estructurados son válidos', () => {
    expect(index).not.toContain('noindex')
    const datos = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(index)![1])
    const canonica = /rel="canonical" href="([^"]+)"/.exec(index)![1]
    expect(datos['@graph'][0].url).toBe(canonica)
    expect(sitemap).toContain(`<loc>${canonica}</loc>`)
  })
})
