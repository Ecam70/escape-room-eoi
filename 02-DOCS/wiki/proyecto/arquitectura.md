# Cómo está hecho

## La idea general

El juego es una sola página web. No hay servidor propio ni nada que instalar. Todo se dibuja en el navegador del jugador.

Una analogía: la página es un teatro. `index.html` es el edificio (escenario, telón, carteles). Los archivos de `js/` son el equipo: uno pinta los decorados, otro monta el escenario y otro dirige la función.

Solo hay una pieza externa: la **clasificación común**, que se guarda en Supabase (una base de datos en la nube).

## Los archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | La página. Contiene las pantallas de inicio y final, el marcador de arriba, el inventario, la burbuja de Vicenta y la ventana para leer documentos. Al final carga los demás archivos en orden. |
| `css/style.css` | El aspecto visual de todo lo que no es 3D: tarjetas, botones, marcador, inventario, portátil, teclado de la puerta. |
| `js/config.js` | Los dos ajustes que se cambian a mano: la clave de acceso y los datos de conexión de la clasificación. |
| `js/variants.js` | Genera la variante de cada partida a partir de un número (la semilla): fechas y contraseña del portátil, cifras de Mireia, cifras ocultas de los pósits y la decisión de inversión. Guarda también el programa de talleres. Funciona en el navegador y en Node, para las pruebas. |
| `js/access.js` | Bloquea el botón de entrada hasta que la clave es correcta. Recuerda la clave mientras la pestaña siga abierta. |
| `js/tex.js` | Dibuja todas las imágenes del juego con código: suelo, paredes, cielo de Madrid, pósits, libros, programa de talleres, notas, póster, la cara de Vicenta. También guarda los datos del Lean Canvas y los pósits. `ER.setVariant` vuelve a dibujar lo que cambia con la variante. |
| `js/world.js` | Monta la sala en 3D: paredes, luces, muebles y objetos. Marca qué objetos se pueden pulsar y define las «zonas» (los puntos de vista al acercarse a algo). |
| `js/game.js` | Las reglas: cámara, movimiento, clics, inventario, los 8 retos, las ayudas y avisos de Vicenta, el tutorial, el cuaderno, la pizarra ampliada, el guardado automático, el sonido, la cuenta atrás, el final y la clasificación. |
| `tests/` | Pruebas automáticas: `variantes.test.mjs` (Node) y `e2e.mjs` (en el navegador). No se publican. |
| `supabase.sql` | Las instrucciones para crear la tabla de la clasificación en Supabase. Se ejecuta una sola vez. |
| `Jugar (servidor local).command` | Doble clic en Mac: arranca el juego en el propio ordenador para probarlo. |
| `_config.yml` | Dice a GitHub Pages qué archivos NO debe publicar (documentación, herramientas, el SQL y el lanzador). |
| `.nojekyll` | Señal para GitHub Pages. |

Carpetas del sistema de trabajo con asistentes (no forman parte del juego):

- `01-TOOLS/`: plantilla para conectar herramientas externas.
- `02-DOCS/`: esta documentación.
- `.claude/`, `.codex/`, `.rsc/`, `.rsc.json`, `CLAUDE.md`, `AGENTS.md`: configuración de los asistentes de código.

## Tecnologías

- **Three.js** (versión 0.164.1): la librería que dibuja el 3D. Se descarga de un servidor público (jsDelivr) al abrir la página.
- **Fuentes de Google**: Outfit (texto) y Caveat (letra manuscrita).
- **Sonido**: se genera con código (Web Audio). No hay archivos de audio.
- **Imágenes**: se generan con código. No hay archivos de imagen.
- **Supabase**: guarda la clasificación común.

Por eso el juego necesita conexión a internet para cargar.

## Cómo arranca

1. El navegador carga `index.html`, la clave (`config.js`) y la pantalla de clave (`access.js`).
2. Carga `variants.js`, Three.js y después, en orden, `tex.js`, `world.js` y `game.js`.
3. `game.js` espera a las fuentes, dibuja las texturas, monta la sala y mira si hay una partida guardada.
4. Si la hay, ofrece continuarla o empezar una nueva (con confirmación). Si ya terminó, ofrece ver el resultado. Si caducó con la pestaña cerrada, la da por terminada.
5. Al entrar se ofrece un tutorial opcional. La cuenta atrás empieza al cerrar la bienvenida de Vicenta, no antes.

## Cómo funciona por dentro (resumen)

- **Estado de la partida**: un único registro guarda todo lo que ha pasado: retos resueltos, inventario, ayudas vistas, posición del reloj, colores de los botones, pósits pegados, fallos, apuntes, etc.
- **Guardado automático**: ese registro se guarda en el navegador (clave `er_partida_v1`) cada pocos segundos y al cerrar la pestaña. Incluye la hora límite absoluta, así que cerrar la pestaña no para el reloj. Cada partida tiene un identificador único: el resultado se registra una sola vez.
- **Victoria**: solo se concede con los siete retos previos, la tarjeta validada, el código correcto y la decisión final acertada. Lo comprueba una única función (`canWin`).
- **Objetos pulsables**: cada objeto lleva una etiqueta con su identificador y la zona en la que se puede pulsar. Al hacer clic, una sola función decide qué hacer según el identificador.
- **Zonas**: al hacer clic en algo grande (pizarra, taquillas, reloj), la cámara vuela hasta un punto de vista fijo. «Volver», Escape o el clic derecho regresan.
- **Movimiento**: el jugador camina con el teclado. Hay una lista de rectángulos que marcan los muebles, para no atravesarlos.
- **Luz ultravioleta**: al encenderla, la sala se oscurece y aparecen textos ocultos donde apunta el ratón.
- **Resaltado**: el objeto bajo el ratón se ilumina con un contorno y muestra su nombre. Los marcadores señalan los objetos cercanos con los que se puede interactuar (se desactivan en la ayuda).
- **Paneles**: en la torre, el cajón y la taquilla de Mireia, un panel lateral nombra los colores y permite actuar con botones.

## La clasificación

- Al terminar (gane o pierda), el resultado se guarda en dos sitios, una sola vez por partida:
  - En el propio navegador, siempre.
  - En Supabase, si `config.js` tiene los datos de conexión.
- La tabla muestra primero los tiempos más bajos. Los «No superado» van al final.
- Si Supabase responde que la fila ya existe (código 409), se da por enviada: no hay duplicados.
- Las partidas de prueba (`?prueba`) y las que han usado `ER.dbg` nunca se envían a Supabase. Van a una clasificación simulada del navegador.
- Si Supabase no responde, se muestra solo lo jugado en ese navegador y un aviso.
- La tabla `scores` guarda: un identificador, el nombre (1 a 20 caracteres), los segundos empleados (vacío si no superado) y la fecha.
- Permisos: cualquiera puede leer la tabla y añadir una fila. Nadie puede cambiar ni borrar filas desde el juego.

## Dónde tocar para cambiar cosas habituales

| Quiero cambiar... | Archivo | Qué buscar |
|---|---|---|
| La clave de acceso | `js/config.js` | `ER_ACCESS_KEY` |
| La duración de la partida | `js/game.js` | `LIMIT = 35 * 60` (y los textos que dicen «35 minutos» en `index.html` y `game.js`; el límite de 2100 segundos en `supabase.sql`) |
| Los textos de las ayudas | `js/game.js` | función `helpText` |
| Los talleres del programa | `js/variants.js` | `WORKSHOPS` |
| Los pósits y el Lean Canvas | `js/tex.js` | `ER.POSTITS` y `ER.BOARD` |
| Contraseñas, cifras, código y decisión | `js/variants.js` | `makeVariant` (la semilla 0 es la versión clásica). Después, `node tests/variantes.test.mjs` |
| Las estrellas del final | `js/game.js` | función `finish`, variable `stars` |
| Lo aprendido tras cada reto | `js/game.js` | `LEARN` y `QUESTION` |

Cambiar una solución obliga a cambiar también sus pistas, para que el juego siga teniendo sentido.

## Limitaciones conocidas

- **Las soluciones y la clave se pueden leer** en el código de la página. Cualquiera con conocimientos técnicos las encuentra. Sirven para filtrar, no para proteger.
- **La clasificación es abierta**: cualquiera con la clave pública de Supabase puede añadir filas falsas. Para limpiarla hay que borrar filas desde el panel de Supabase.
- **El tiempo lo mide el navegador del jugador**, así que se podría falsear.
- **Móvil**: adaptado (joystick, pellizco, paneles). Las pruebas de esta versión en móvil fueron simuladas en el navegador, no en un teléfono real.
- **Necesita internet** para cargar Three.js, las fuentes y la clasificación.
- **Pruebas automáticas**: `tests/variantes.test.mjs` comprueba 5.000 variantes; `tests/e2e.mjs` juega partidas completas en el navegador con controles de jugador. Ver [operación](operacion.md).
- `ER.dbg` da herramientas de depuración en la consola. Usarlo marca la partida como de prueba: nunca entra en la clasificación común, y `ER.dbg.win()` no concede la victoria sin los ocho retos.
- `ER.probe` es una sonda de solo lectura para las pruebas: dice dónde está un objeto en pantalla y copia el estado.
