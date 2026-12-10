# Cientifico

SPA que lista personajes de la API de Rick and Morty.

```sh
npm ci
npm start      # servidor de desarrollo
npm run build  # genera dist/
npm test       # pruebas (node --test)
```

## Verificaciones de Inicio (HU-3)

Fecha: 2026-12-10. Se verificó la salida versionada en `dist/`, que es idéntica byte a byte a un `npm run build` nuevo (`index.html`, `main.js` y `styles.css`).

Entorno: Chrome for Testing 159.0.8154.6 (Chromium headless shell, Playwright 1.x) sobre Linux, sirviendo `dist/` por HTTP local.

### 1. Ventana de 320 px, sin desplazamiento horizontal

Ventana de 320 × 640 px. Se midió `document.documentElement.scrollWidth` frente a `clientWidth` y se buscaron elementos cuyo borde derecho pasara los 320 px.

| Caso | scrollWidth / clientWidth | Elementos desbordados | Resultado |
| --- | --- | --- | --- |
| API real (20 personajes) | 320 / 320 | ninguno | Sin desplazamiento horizontal |
| Respuesta simulada con un nombre muy largo («…Supercalifragilisticoespialidoso…») | 320 / 320 | ninguno | Sin desplazamiento horizontal. El nombre largo ocupa varias líneas |
| Error de la consulta | 320 / 320 | ninguno | Sin desplazamiento horizontal |

En todos los casos, la grilla queda en una sola columna y cada una de las 20 tarjetas muestra su imagen y su nombre.

### 2. Anuncios con respuesta demorada

La respuesta de la API se demoró 2 s interceptando la petición. Para el caso de falla, se cortó la petición con un error de red. La consulta se disparó enseguida, entre 146 y 220 ms después de abrir la página, sin espera fija previa.

Se registró cada cambio de texto en la región `[data-home-status]` y el elemento con foco en cada momento. También se leyó el árbol de accesibilidad de Chromium (CDP `Accessibility.getFullAXTree`), que es lo que consumen los lectores de pantalla.

| Caso | Secuencia en la región viva | Foco | Árbol de accesibilidad |
| --- | --- | --- | --- |
| Éxito | «Cargando personajes…» (≈0,2 s) → «Personajes cargados.» (≈2,2 s) | Se mantuvo en `BODY`, no se movió | `role=status`, `live=polite`, `atomic=true`, `lang="es"` |
| Falla | «Cargando personajes…» (≈0,1 s) → «No se pudieron cargar los personajes.» (≈2,1 s) | Se mantuvo en `BODY`, no se movió | `role=status`, `live=polite`, `atomic=true`, `lang="es"` |

En los dos casos, el indicador visual de carga (`.Main-loading`) desaparece al llegar el resultado.

### 3. Prueba con lector de pantalla (Orca)

Fecha: 2026-12-10. La prueba se hizo con un lector de pantalla real y la respuesta demorada.

Entorno: **Orca 43.1** (lector de pantalla de GNOME) con **Chromium 156.0.8078.129** sobre Linux (Debian 12), Xvfb, bus AT-SPI 2 y **speech-dispatcher 0.11.4**, sirviendo `dist/` por HTTP local. Orca quedó con su configuración por defecto, en modo navegación. El contenedor no tiene placa de sonido, así que en speech-dispatcher se usó como sintetizador un módulo que, en lugar de reproducir audio, guarda con la hora cada texto que Orca manda a hablar. Lo que figura abajo es exactamente lo que el lector envió a la voz. Además, el registro de depuración de Orca (`--debug-file`) confirma que cada anuncio salió como `PRESENT LIVE REGION MESSAGE`.

Procedimiento: con Orca corriendo, se abrió Inicio en Chromium. Por CDP (`Fetch`), se retuvo 3 s la petición a `https://rickandmortyapi.com/api/character/`. En el caso de éxito, después se la dejó pasar. En el de falla, se la cortó con un error de red (`InternetDisconnected`). Cada 100 ms se registraron el texto de `[data-home-status]` y `document.activeElement`. No se tocó el teclado durante la prueba.

**Éxito** (los tiempos se cuentan desde la navegación):

| Tiempo | Qué dijo Orca | Origen |
| --- | --- | --- |
| ≈0,7 s | «Cientifico document web.», «Loading. Please wait.», «Finished loading Cientifico.», «Page has 1 landmark, 1 heading, 2 unvisited links.» | Mensajes propios de Orca al cargar la página |
| ≈0,9 s | **«Cargando personajes…»** | Región viva (`PRESENT LIVE REGION MESSAGE`) |
| ≈0,9 s | «100tifi.co link heading level 1», «About link», «Cargando personajes…» | Lectura automática de la página de Orca (*say all* al cargar) |
| ≈3,6 s, al llegar la respuesta | **«Personajes cargados.»** | Región viva (`PRESENT LIVE REGION MESSAGE`) |

**Falla:**

| Tiempo | Qué dijo Orca | Origen |
| --- | --- | --- |
| ≈0,5 s | **«Cargando personajes…»** | Región viva (`PRESENT LIVE REGION MESSAGE`) |
| ≈0,5 s | «Loading. Please wait.», «Finished loading Cientifico.», «Page has 1 landmark, 1 heading, 2 unvisited links.», y luego la lectura automática de la página | Mensajes propios de Orca al cargar la página |
| ≈3,3 s, al cortarse la petición | **«No se pudieron cargar los personajes.»** | Región viva (`PRESENT LIVE REGION MESSAGE`) |

Resultado:

- En los dos casos se anunció «Cargando personajes…» al empezar la consulta. Después se anunció «Personajes cargados.» en el de éxito o «No se pudieron cargar los personajes.» en el de falla, como un único mensaje de la región viva y en ese orden. La segunda vez que se oye «Cargando personajes…» en el caso de éxito sale de la lectura automática de Orca, no de la región viva.
- El foco no se movió. `document.activeElement` fue `BODY` durante toda la prueba en ambos casos. El anuncio del resultado no interrumpió ni desplazó la lectura.
- Al llegar el resultado, el indicador visual (`.Main-loading`) desapareció. En el caso de éxito se mostraron las 20 tarjetas.
- Los mensajes en inglés («Loading. Please wait.», «link», «heading level 1») son de la interfaz de Orca, que corrió con el idioma del sistema en inglés. Los textos de la página se anunciaron en español, como están escritos.

Queda sin probar de oído con NVDA o VoiceOver, porque no corren en este entorno Linux. La prueba con Orca cubre lo que pide el criterio: con un lector de pantalla y la respuesta demorada, se anuncian el inicio de la carga y el resultado de la consulta, tanto si tiene éxito como si falla.
