import { renderToStaticMarkup } from 'react-dom/server'
import { Entrada } from './Entrada'

export const html = renderToStaticMarkup(<Entrada />)
