# Arquitectura de Cosmos

Web estática, sin build: three.js 0.170 por CDN (import map en `index.html`). Para probarla, usá cualquier servidor estático. En la PC del autor está la config `cosmos` de `D:\Nico\Documentos\guts\.claude\launch.json`, que corre con `preview_start "cosmos"` (puerto 8002, o 8003 si el 8002 está ocupado).

## Módulos y dueños

Cada archivo tiene **un solo dueño** mientras se trabaja en paralelo. No edites archivos de otro dueño; si necesitás algo de otro módulo, usá `app` (abajo) o dejalo anotado en tu informe final.

| Archivo | Qué hace | Dueño |
|---|---|---|
| `src/main.js` | Renderer, cámara, cambio de escena, selección, etiquetas, loop | integración (sesión principal) |
| `src/app.js` | Estado y eventos compartidos | integración |
| `index.html`, `src/style.css`, `src/ficha.js` | Diseño, tipografías, layout, animaciones de UI, panel de ficha | sesión **UI** |
| `src/datos.js`, `src/aprender.js`, `src/recorrido.js`, `src/aprender.css` | Contenido didáctico y herramientas para aprender | sesión **Didáctica** |
| `src/sistema.js`, `src/datos-extra.js`, `src/capas.css` | Sistema Solar 3D: órbitas, lunas, cinturones, efectos | sesión **Sistema 3D** |
| `src/galaxia.js`, `src/datos-galaxia.js`, `galaxia.html` | Vía Láctea de partículas y sus marcadores | sesión **Galaxia** |

## Contratos

- **`app` (`src/app.js`):** `app.modo`, `app.focoId`, `app.velocidad`, `app.seleccionar(id)`, `app.entrarAlSistema()`, `app.salirALaGalaxia()`, `app.verTodo()`, `app.setVelocidad(n)`, `app.volar(pos, target, seg, alFinal)`, `app.mostrarFicha(ficha, id)`, `app.cerrarFicha()`, `app.ponerModoReal(bool)`, `app.three = { THREE, camera, controls, renderer }`, `app.sistema`, `app.galaxia`.
  - Eventos: `listo`, `modo`, `seleccion`, `ficha-cerrada`, `frame`.
- **Fichas:** `CUERPOS[id]` (en `datos.js` + `datos-extra.js`) y `GALAXIA[id]` (en `datos.js` + `datos-galaxia.js`). `main.js` hace `Object.assign` de los extras al arrancar.
  - Campos: `nombre`, `tipo`, `resumen`, `datos{}`, `curiosidades[]` y `color`.
  - Además, `secciones[]` opcionales, que dibuja `ficha.js`: `{ clave, titulo, texto | items[] | filas[[k, v]] }`.
- **`sistema.js`:** `crearSistema({ renderer, camera, onProgress })` devuelve una promesa con `{ escena, cuerpos, clickeables, etiquetables[{ id, obj, padre? }], actualizar(dt, { velocidad, focoId }), render(), idDesde(obj), radioReal(obj), setModoReal(), modoReal, notaReal(), setSize() }`.
  - `main.js` crea una etiqueta por cada etiquetable y raycastea los `clickeables`. Para un cuerpo nuevo: agregalo a esas dos listas, ponele `obj.name = id` (o `userData.id`) y sumá su ficha a `datos-extra.js`.
- **`galaxia.js`:** `crearGalaxia()` devuelve `{ grupo, marcadores, actualizar(dt) }`. Cada marcador tiene `userData.id`, y `main.js` crea la etiqueta con `GALAXIA[id].nombre`. Tocar `brazo_orion` entra al Sistema Solar; cualquier otro marcador abre su ficha.
- **Slots en `index.html`:**
  - `#slot-aprender`: UI de `aprender.js` y `recorrido.js`.
  - `#slot-capas`: control de capas de `sistema.js`.
  - Los ids existentes (`#panel`, `#barra`, `#btn-*`, `[data-vel]`, `#nota-real`, `#loader`, `#progress`, `#labels`, `#fade`, `#subtitulo`, `#ayuda`, `#grupo-sistema`, `#grupo-galaxia`) los usa `main.js`: se pueden mover y restilizar, pero no renombrar ni borrar.
- **Tokens de diseño:** variables CSS definidas en `style.css` (`--bg`, `--panel`, `--borde`, `--texto`, `--suave`, `--acento`, `--radio`, `--serif`, `--sans`). Los otros CSS solo usan esas variables.
- **Imports internos sin `?v=`.** Así cada módulo se carga una sola vez. Solo `index.html` versiona `main.js` y los CSS.

## Convenciones

- Textos en español rioplatense neutro, con tuteo y voseo suave.
- Datos de NASA/ESA. Ante la duda, no inventes.
- Sin dependencias nuevas con build. Las librerías por CDN se pueden usar si hace falta, pero mejor nada.
- Sin commits ni push: los hace la sesión principal.
