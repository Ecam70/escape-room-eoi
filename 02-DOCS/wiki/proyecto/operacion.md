# Configurar, probar y publicar

## 1. Cambiar la clave de acceso

1. Abre `js/config.js`.
2. Cambia el texto de `window.ER_ACCESS_KEY`. Ejemplo: `'DEMODAY2026'`.
3. No importan mayúsculas, minúsculas ni espacios.
4. Si la dejas vacía (`''`), el juego no pide clave.

## 2. La clasificación común (Supabase)

Supabase es una base de datos en la nube. Aquí guarda los tiempos de todos los jugadores.

**Ya está configurada.** Solo hay que repetir estos pasos si se crea otro proyecto de Supabase:

1. Crea un proyecto en Supabase.
2. Abre el **SQL Editor**, pega el contenido de `supabase.sql` y pulsa **Run**. Esto crea la tabla `scores` con sus permisos. Se hace una sola vez.
3. En los ajustes del proyecto, copia la **Project URL** y la clave pública (**publishable** o **anon**).
4. Pégalas en `js/config.js`, en `window.ER_LEADERBOARD` (`url` y `key`).

Notas:

- La clave pública está pensada para ir en la página. No es secreta. Nunca pongas ahí la clave **service_role** (esa sí es secreta).
- Si `url` y `key` están vacías, cada navegador ve solo sus propias partidas.
- **Evitar que Supabase se pause.** El plan gratuito pausa la base de datos tras 7 días sin actividad. `supabase-activo.sql` crea la tabla `escape_room_eoi_activo` y una tarea programada (pg_cron) que suma 1 a su campo `numero` los días 1, 7, 13, 19, 25 y 31 de cada mes, a las 04:00 UTC. Se ejecuta una vez en el SQL Editor. Para ver que funciona: `select * from cron.job_run_details order by start_time desc limit 5;`
- Para **vaciar la clasificación** antes de una sesión: en Supabase, Table Editor, tabla `scores`, selecciona las filas y bórralas.

## 3. Probar en tu ordenador

Opción fácil (Mac): doble clic en **`Jugar (servidor local).command`**. Arranca un pequeño servidor y abre el juego en `http://localhost:8765/`. Para pararlo, cierra la ventana de Terminal.

Opción manual, desde la carpeta del proyecto:

```bash
python3 -m http.server 8765
```

Este comando sirve la carpeta como una web local en el puerto 8765. Después abre `http://localhost:8765/` en el navegador.

### Partidas de prueba (no tocan la clasificación común)

Añade `?prueba` a la dirección: `http://localhost:8765/?prueba`. El resultado va a una clasificación simulada de ese navegador y nunca a Supabase. Solo en modo prueba:

- `?prueba&semilla=7` fija la variante (la semilla 0 es la clásica: CIMA, 130, 3816).
- `?prueba&segundos=330` acorta la partida, para probar avisos y caducidad.

### Pruebas automáticas

- Variantes: `node tests/variantes.test.mjs`. Comprueba que 5.000 variantes tienen una única respuesta y coinciden con las pistas.

```bash
node tests/variantes.test.mjs
```

- Partida completa en el navegador: abre `http://localhost:8765/?prueba&semilla=7`, abre la consola y escribe `const T = await import('/tests/e2e.mjs'); await T.partidaCompleta('PRUEBA')`. Juega con clics, arrastres y teclas reales. El archivo incluye también pruebas de recuperación, ayudas, avisos y bloqueo de la puerta.

Lista de comprobación rápida tras un cambio:

- La pantalla de inicio carga y el botón pasa a «Entrar en la sala».
- La clave incorrecta se rechaza y la correcta deja entrar.
- Vicenta saluda al entrar.
- El reto que has cambiado se puede resolver.
- Al terminar aparece la clasificación con tu partida.

## 4. Publicar

El juego se publica con **GitHub Pages** desde la rama `main` del repositorio `Ecam70/escape-room-eoi`.

1. Si has cambiado algún archivo de `js/` o `css/`, cambia el número de versión `?v=` en `index.html` (por ejemplo, `?v=20261217`). Así los navegadores no usan la copia antigua.
2. Guarda los cambios en un commit en `main`.
3. Súbelos a GitHub (`git push`).
4. GitHub Pages publica la nueva versión en uno o dos minutos.

Qué se publica: solo el juego (`index.html`, `css/`, `js/`). El archivo `_config.yml` excluye la documentación, las herramientas, las pruebas (`tests/`), `supabase.sql`, el lanzador `.command`, `README.md` y la configuración de los asistentes.

Si añades un archivo nuevo que no debe ser público, añádelo a la lista `exclude` de `_config.yml`.

## 5. Antes de cada sesión con alumnos

1. Decide la clave y ponla en `js/config.js`. Publica.
2. Vacía la clasificación en Supabase si quieres empezar de cero.
3. Abre la página publicada con `?prueba` al final y juega una partida corta. Así no queda ninguna fila en la clasificación común.
4. Da a los alumnos el enlace y la clave.
