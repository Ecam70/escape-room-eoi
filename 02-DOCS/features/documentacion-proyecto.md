# FTD: documentación del proyecto

- **Fecha**: 2026-12-10
- **Rama**: `docs-proyecto` (worktree `.worktrees/docs-proyecto`)
- **Estado**: hecho e integrado en `main`

## Intención

Documentar todo el proyecto: qué es el juego, cómo se resuelve, cómo está hecho y cómo se configura y publica.

## Alcance

- Dentro: páginas en `02-DOCS/wiki/proyecto/`, índice de la wiki, `README.md` en la raíz, exclusión del README en GitHub Pages.
- Fuera: cambios en el código del juego.

## Lista de tareas

- [x] Leer todo el código (`index.html`, `css/`, `js/`, `supabase.sql`, `_config.yml`, lanzador). Evidencia: lectura completa en la sesión.
- [x] Resumen del juego: `02-DOCS/wiki/proyecto/resumen.md`.
- [x] Guía de retos con soluciones, contrastadas con `js/game.js` y `js/tex.js` (CIMA, 130, 10:55, orden de piezas, colores 0-1-2-4, 3816): `guia-de-retos.md`.
- [x] Arquitectura, dónde tocar y limitaciones: `arquitectura.md`.
- [x] Configuración, pruebas y publicación: `operacion.md`.
- [x] Historial a partir de `git log`: `historial.md`.
- [x] Índice de la wiki: `02-DOCS/wiki/index.md`.
- [x] `README.md` en la raíz, excluido de GitHub Pages en `_config.yml`.

## Siguiente paso

Ninguno. Mantener la documentación al día cuando cambie el juego.
