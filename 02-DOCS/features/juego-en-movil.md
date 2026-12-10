# FTD: jugar desde el navegador del móvil

- **Fecha**: 2026-12-10
- **Rama**: `movil` (worktree `.worktrees/movil`)
- **Estado**: hecho, publicado y probado en móvil real

## Intención

Que el juego se pueda jugar entero desde el navegador de un móvil, en vertical y en horizontal, sin teclado ni ratón.

## Problemas de partida

- Para caminar hacía falta teclado (flechas o W, A, S, D).
- El lienzo 3D no bloqueaba los gestos táctiles del navegador (desplazamiento, zoom de página).
- Una pulsación larga en Android abría el menú contextual, que en el juego equivale a «Volver».
- El marcador de arriba, el inventario, «Volver», el botón de Vicenta y el reloj se solapaban en pantallas estrechas.
- El teclado del portátil y el teclado de la puerta no cabían en un móvil.
- Los documentos se cerraban con cualquier toque y no se podían ampliar.
- Los textos de ayuda hablaban solo de ratón y teclado.

## Alcance

- Dentro: `index.html`, `css/style.css`, `js/game.js` (controles táctiles, maquetación, textos de ayuda, rendimiento en móvil).
- Fuera: los retos y sus soluciones, la clasificación, Supabase.

## Lista de tareas

- [x] Detectar pantalla táctil y marcar el cuerpo de la página con la clase `touch`.
- [x] Joystick en pantalla para caminar y girar.
- [x] Pellizco con dos dedos para acercar la vista (lo que hace la rueda del ratón).
- [x] Bloquear gestos del navegador sobre el lienzo; la pulsación larga ya no hace «Volver».
- [x] Maquetación del HUD para pantallas estrechas y bajas (vertical y horizontal).
- [x] Portátil, teclado de la puerta y reloj adaptados.
- [x] Documentos: tocar para ampliar, desplazar con el dedo, cerrar con la X o tocando fuera.
- [x] Textos de inicio y ayuda con la versión táctil.
- [x] Menos carga gráfica en móvil (resolución limitada).
- [x] Verificado en viewport de móvil (vertical y horizontal) y en escritorio sin cambios.

## Evidencia (navegador integrado, 2026-12-10)

- 375x812 vertical: portada con textos táctiles; HUD sin solapes (marca oculta, marcador compacto); joystick visible solo en la vista general; el joystick hacia arriba avanzó 1,21 m en 0,7 s.
- Pellizco con dos dedos: el campo de visión pasó de 55 a 32 grados y no se disparó ningún toque.
- Reloj: mandos, «Volver», Vicenta e inventario caben sin solaparse.
- Portátil: el teclado mide 340 px dentro de 348 px; tocar la Q escribió «Q».
- Documento: tocar lo amplía de 344 a 750 px y no lo cierra; la X lo cierra.
- 812x375 horizontal: teclado de la puerta en dos columnas (72 a 303 px de 375); portátil cabe con 7 px de desplazamiento; burbuja de Vicenta dentro de pantalla.
- Escritorio 1024 px: sin clase `touch`, sin joystick, resolución 2x; aspecto igual que antes.
- Móvil real (2026-12-10): probado por la persona en la web publicada; funciona bien.

## Siguiente paso

Ninguno. Publicado en GitHub Pages y confirmado en un móvil real.
