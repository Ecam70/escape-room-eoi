# Escape Room EOI: la víspera del Demo Day

Juego web en 3D para el Coworking EOI Madrid 2026. El jugador queda encerrado en la sala de coworking la noche antes del Demo Day y tiene 35 minutos para salir resolviendo 8 retos basados en los talleres del programa. Vicenta, la Mentora Residente, da pistas desde una pantalla. Los tiempos entran en una clasificación común.

## Probarlo

En Mac, doble clic en `Jugar (servidor local).command`. O desde esta carpeta:

```bash
python3 -m http.server 8765
```

y abre `http://localhost:8765/`. Para una partida de prueba que no toque la clasificación común, abre `http://localhost:8765/?prueba`.

## Estructura

- `index.html`, `css/`, `js/`: el juego (Three.js, sin compilación ni dependencias locales).
- `js/config.js`: clave de acceso y conexión con la clasificación (Supabase).
- `supabase.sql`: crea la tabla de la clasificación.
- `tests/`: pruebas automáticas (variantes con Node y partidas completas en el navegador). No se publican.
- `02-DOCS/wiki/`: documentación completa. Empieza por [el índice](02-DOCS/wiki/index.md).

Se publica con GitHub Pages desde `main`. Solo se publica el juego (ver `_config.yml`).
