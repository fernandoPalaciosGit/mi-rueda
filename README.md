# Rueda de la vida

Rueda de áreas de vida para puntuar del 1 al 10, comentar en grupo e imprimir. React, TypeScript, Vite y Capacitor.

## Desarrollo

Requiere Node 24 y pnpm 10.

```sh
pnpm install
pnpm dev                 # navegador
pnpm test && pnpm lint
pnpm run sync            # compila la web y la copia a android/ e ios/
pnpm exec cap open android
pnpm run ios             # prepara y abre Xcode (solo en Mac)
```

## Compartir en la fase de pruebas

- **Android:** cada subida a `main` genera un APK en Actions, en el artefacto `mi-rueda-apk`. Todos llevan la misma firma de pruebas, así que uno nuevo se instala encima del anterior.
- **iPhone:** no hay equivalente al APK. Con un Apple ID gratuito se instala por cable desde Xcode y caduca a los 7 días. Para compartirla con más gente hace falta TestFlight. El flujo `iOS` solo comprueba que la app compila y arranca en un simulador.

## Gestos

Las reglas están en `src/rueda/gesto.ts` como funciones puras.

- Cada gesto se decide una vez, tras 10 px, y ya no cambia hasta levantar el dedo.
- En horizontal gira la rueda desde cualquier punto de la pantalla por encima de la barra inferior.
- Cada casilla que pasa por delante da un golpe de vibración y empuja la lengüeta, como en una ruleta. Al soltar con impulso avanza varias.
- En vertical puntúa, solo si empieza en el quesito de delante. Tocarlo también puntúa.
- Juntar dos dedos abre la rueda completa, que es solo para mirar y exportar; separarlos vuelve a la selección. Con dos dedos no se gira ni se puntúa.
- En el resumen, deslizar a la derecha vuelve a la rueda. En la web también funciona el gesto o botón Atrás del navegador (`src/pantallas/useVista.ts`).
- A partir de la segunda rueda se pueden comparar dos, ver el recorrido de cada área y contar cómo fue el paso elegido (`src/domain/evolucion.ts`). Los textos dicen qué se ha movido, no si es para bien o para mal.
- «Siguiente» vive fuera de la zona táctil de la rueda, así que no comparten eventos.
- La vibración crece en intensidad y duración con la nota (`src/servicios/vibracion.ts`).

## Compartir la app

`src/compartir/` es la pegatina de la esquina, que se despega y enseña el QR. Es la misma que en parada, pobles, barris y com-estam: un arreglo hay que llevarlo a todas. De cada app son solo `qr.ts`, los textos y los colores. El icono de arriba a la derecha es otra cosa: exporta tu rueda.

## Privacidad

No hay cuentas, servidor ni analítica. Las respuestas se guardan en el almacenamiento de la app. En Android quedan fuera de la copia de seguridad del sistema; en iOS pueden ir en la copia del dispositivo que haga cada persona.

## Versión web

La misma compilación (`pnpm build`) sirve como web estática en cualquier ruta. Es instalable desde el navegador y funciona sin conexión (`public/sw.js`). Cada subida a `main` la publica Cloudflare en https://rueda.estoyenello.app (`wrangler.jsonc`).

## Buscadores y asistentes de IA

Al compilar, `src/prerender.tsx` escribe `src/Entrada.tsx` en el HTML, porque muchos robots no ejecutan JavaScript. Título, descripción y datos estructurados están en `index.html`; los permisos, en `public/robots.txt`; las páginas, en `public/sitemap.xml`; el resumen para asistentes, en `public/llms.txt`.

## Antes de publicar

- Confirmar nombre y `appId` (`app.mirueda`): el identificador no se puede cambiar después.
- Clave de publicación de Android y cuentas de desarrollador.
- Política de privacidad pública.
