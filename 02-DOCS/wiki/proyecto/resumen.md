# Escape Room EOI: qué es

## En una frase

Un juego web en 3D. El jugador está encerrado en la sala de coworking de EOI Madrid la noche antes del Demo Day. Para salir resuelve 8 retos basados en los talleres del programa. Tiene 35 minutos.

## Para quién

Alumnos y coworkers del Coworking EOI Madrid 2026. Cada reto repasa un taller real del programa (gestión del tiempo, Design Thinking, finanzas, Lean Canvas, etc.).

## Cómo se juega

1. El jugador abre la página, escribe su nombre o nick y la clave de acceso.
2. Puede hacer un tutorial interactivo de unos 30 segundos, paso a paso, con el objeto señalado en pantalla: mirar, caminar, examinar y recoger.
3. Vicenta, la Mentora Residente, le saluda desde la pantalla de la pared. La cuenta atrás empieza al cerrar ese saludo.
4. Mira alrededor arrastrando el ratón. Camina con las flechas o con W, A, S, D. En móvil, con el joystick.
5. Hace clic en los objetos para acercarse, leerlos o usarlos. Unos marcadores señalan los objetos cercanos.
6. Lo que recoge va al inventario (abajo). El cuaderno guarda documentos, pistas, avances, lo aprendido y sus apuntes, y trae calculadora.
7. Si se atasca, pide ayuda a Vicenta: orientación (gratis), pista (1 ayuda) o solución (2 ayudas). Repasar una ayuda ya vista es gratis.
8. Sale cuando ha superado los siete retos, pasa la tarjeta, teclea el código y acierta la decisión de inversión final.

La partida se guarda sola. Si se recarga la página, se puede continuar donde se dejó. El reloj no se detiene con la pestaña cerrada. Cada partida trae cifras y contraseñas distintas (variantes).

## Final de la partida

- **Sale a tiempo**: ve su tiempo, las ayudas usadas y una valoración de 1 a 3 estrellas.
  - 3 estrellas: 1 ayuda o menos y menos de 30 minutos.
  - 2 estrellas: 5 ayudas o menos.
  - 1 estrella: el resto.
- **Se acaba el tiempo**: la partida queda como «No superado».
- En los dos casos el resultado entra una sola vez en la **clasificación común** y se muestra la tabla. Las partidas de prueba van a una clasificación simulada.

## Datos rápidos

| Dato | Valor |
|---|---|
| Duración máxima | 35 minutos |
| Retos | 8 |
| Clave de acceso actual | Se define en `js/config.js` |
| Clasificación | Compartida en Supabase (base de datos en la nube) |
| Dónde se publica | GitHub Pages, desde la rama `main` del repositorio `Ecam70/escape-room-eoi` |
| Idioma | Español |
| Necesita instalar algo | No. Solo un navegador moderno, en ordenador o móvil |

## Páginas relacionadas

- [Guía de retos y soluciones](guia-de-retos.md): el recorrido completo. Contiene las soluciones.
- [Cómo está hecho](arquitectura.md): los archivos y cómo encajan.
- [Configurar, probar y publicar](operacion.md): la clave, la clasificación y la publicación.
