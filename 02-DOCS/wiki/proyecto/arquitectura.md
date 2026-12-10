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
| `js/access.js` | Bloquea el botón de entrada hasta que la clave es correcta. Recuerda la clave mientras la pestaña siga abierta. |
| `js/tex.js` | Dibuja todas las imágenes del juego con código: suelo, paredes, cielo de Madrid, pósits, libros, programa de talleres, notas, póster, la cara de Vicenta. También guarda los datos de los talleres, el Lean Canvas y los pósits. |
| `js/world.js` | Monta la sala en 3D: paredes, luces, muebles y objetos. Marca qué objetos se pueden pulsar y define las «zonas» (los puntos de vista al acercarse a algo). |
| `js/game.js` | Las reglas: cámara, movimiento, clics, inventario, los 8 retos, las pistas de Vicenta, el sonido, la cuenta atrás, el final y la clasificación. |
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
2. Carga Three.js y después, en orden, `tex.js`, `world.js` y `game.js`.
3. `game.js` espera a las fuentes, dibuja las texturas, monta la sala y activa el botón «Entrar en la sala».
4. Al pulsarlo con nombre y clave, empieza la cuenta atrás y la cámara va a la pantalla de Vicenta.

## Cómo funciona por dentro (resumen)

- **Estado de la partida**: un único registro guarda todo lo que ha pasado: retos resueltos, inventario, pistas usadas, posición del reloj, colores de los botones, etc.
- **Objetos pulsables**: cada objeto lleva una etiqueta con su identificador y la zona en la que se puede pulsar. Al hacer clic, una sola función decide qué hacer según el identificador.
- **Zonas**: al hacer clic en algo grande (pizarra, taquillas, reloj), la cámara vuela hasta un punto de vista fijo. «Volver», Escape o el clic derecho regresan.
- **Movimiento**: el jugador camina con el teclado. Hay una lista de rectángulos que marcan los muebles, para no atravesarlos.
- **Luz ultravioleta**: al encenderla, la sala se oscurece y aparecen textos ocultos donde apunta el ratón.
- **Resaltado**: el objeto bajo el ratón se ilumina con un contorno y muestra su nombre.

## La clasificación

- Al terminar (gane o pierda), el resultado se guarda en dos sitios:
  - En el propio navegador, siempre.
  - En Supabase, si `config.js` tiene los datos de conexión.
- La tabla muestra primero los tiempos más bajos. Los «No superado» van al final.
- Si Supabase no responde, se muestra solo lo jugado en ese navegador y un aviso.
- La tabla `scores` guarda: un identificador, el nombre (1 a 20 caracteres), los segundos empleados (vacío si no superado) y la fecha.
- Permisos: cualquiera puede leer la tabla y añadir una fila. Nadie puede cambiar ni borrar filas desde el juego.

## Dónde tocar para cambiar cosas habituales

| Quiero cambiar... | Archivo | Qué buscar |
|---|---|---|
| La clave de acceso | `js/config.js` | `ER_ACCESS_KEY` |
| La duración de la partida | `js/game.js` | `LIMIT = 35 * 60` (y los textos que dicen «35 minutos» en `index.html` y `game.js`; el límite de 2100 segundos en `supabase.sql`) |
| Los textos de las pistas | `js/game.js` | `HINTS` |
| Los talleres del programa | `js/tex.js` | `ER.WORKSHOPS` |
| Los pósits y el Lean Canvas | `js/tex.js` | `ER.POSTITS` y `ER.BOARD` |
| La contraseña del portátil | `js/game.js` | `'CIMA'` (y la pista y las fechas en `renderLaptop`) |
| El código de la puerta | `js/game.js` | `'3816'` (y las cifras de `ER.POSTITS`) |
| Las estrellas del final | `js/game.js` | función `win`, variable `stars` |

Cambiar una solución obliga a cambiar también sus pistas, para que el juego siga teniendo sentido.

## Limitaciones conocidas

- **Las soluciones y la clave se pueden leer** en el código de la página. Cualquiera con conocimientos técnicos las encuentra. Sirven para filtrar, no para proteger.
- **La clasificación es abierta**: cualquiera con la clave pública de Supabase puede añadir filas falsas. Para limpiarla hay que borrar filas desde el panel de Supabase.
- **El tiempo lo mide el navegador del jugador**, así que se podría falsear.
- **Pensado para ordenador** con ratón y teclado. En móvil o tableta no está adaptado.
- **Necesita internet** para cargar Three.js, las fuentes y la clasificación.
- **No hay pruebas automáticas.** Las comprobaciones se hacen jugando.
- Para pruebas, la consola del navegador ofrece `ER.dbg` (por ejemplo, `ER.dbg.win()` termina la partida).
