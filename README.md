# Mi rueda

Rueda de áreas de vida para puntuar del 1 al 10, comentar en grupo e imprimir. React, TypeScript, Vite y Capacitor.

## Desarrollo

Requiere Node 24 y pnpm 10.

```sh
pnpm install
pnpm dev                 # navegador
pnpm test && pnpm lint
pnpm run sync            # compila la web y la copia a android/ e ios/
pnpm exec cap open android
pnpm exec cap open ios   # requiere Mac con Xcode
```

Cada subida a `main` genera un APK de prueba en Actions, en el artefacto `mi-rueda-apk`.

## Gestos

Las reglas están en `src/rueda/gesto.ts` como funciones puras.

- Cada gesto se decide una vez, tras 10 px, y ya no cambia hasta levantar el dedo.
- En horizontal gira la rueda desde cualquier punto de la pantalla por encima de la barra inferior.
- En vertical puntúa, solo si empieza en el quesito de delante. Tocarlo también puntúa.
- Juntar dos dedos abre la rueda completa, que es solo para mirar y exportar; separarlos vuelve a la selección. Con dos dedos no se gira ni se puntúa.
- «Siguiente» vive fuera de la zona táctil de la rueda, así que no comparten eventos.
- La vibración crece en intensidad y duración con la nota (`src/servicios/vibracion.ts`).

## Privacidad

No hay cuentas, servidor ni analítica. Las respuestas se guardan en el almacenamiento de la app. En Android quedan fuera de la copia de seguridad del sistema; en iOS pueden ir en la copia del dispositivo que haga cada persona.

## Antes de publicar

- Confirmar nombre y `appId` (`app.mirueda`): el identificador no se puede cambiar después.
- Firma de Android y cuentas de desarrollador.
- Manifiesto de privacidad de iOS (`PrivacyInfo.xcprivacy`) y política de privacidad pública.
