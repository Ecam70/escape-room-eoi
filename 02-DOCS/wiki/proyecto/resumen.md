# Escape Room EOI: qué es

## En una frase

Un juego web en 3D. El jugador está encerrado en la sala de coworking de EOI Madrid la noche antes del Demo Day. Para salir resuelve 8 retos basados en los talleres del programa. Tiene 35 minutos.

## Para quién

Alumnos y coworkers del Coworking EOI Madrid 2026. Cada reto repasa un taller real del programa (gestión del tiempo, Design Thinking, finanzas, Lean Canvas, etc.).

## Cómo se juega

1. El jugador abre la página, escribe su nombre o nick y la clave de acceso.
2. Entra en la sala. Vicenta, la Mentora Residente, le saluda desde la pantalla de la pared.
3. Mira alrededor arrastrando el ratón. Camina con las flechas o con W, A, S, D.
4. Hace clic en los objetos para acercarse, leerlos o usarlos.
5. Lo que recoge va al inventario (abajo). Desde allí lee notas, enciende la linterna o pega pósits.
6. Si se atasca, pide pistas a Vicenta. Cada reto tiene tres niveles: orientación, empujón y solución.
7. Sale cuando pasa la tarjeta por el lector de la puerta y teclea el código correcto.

## Final de la partida

- **Sale a tiempo**: ve su tiempo, las pistas usadas y una valoración de 1 a 3 estrellas.
  - 3 estrellas: 1 pista o menos y menos de 30 minutos.
  - 2 estrellas: 5 pistas o menos.
  - 1 estrella: el resto.
- **Se acaba el tiempo**: la partida queda como «No superado».
- En los dos casos el resultado entra en la **clasificación común** y se muestra la tabla.

## Datos rápidos

| Dato | Valor |
|---|---|
| Duración máxima | 35 minutos |
| Retos | 8 |
| Clave de acceso actual | Se define en `js/config.js` |
| Clasificación | Compartida en Supabase (base de datos en la nube) |
| Dónde se publica | GitHub Pages, desde la rama `main` del repositorio `Ecam70/escape-room-eoi` |
| Idioma | Español |
| Necesita instalar algo | No. Solo un navegador moderno con ratón y teclado |

## Páginas relacionadas

- [Guía de retos y soluciones](guia-de-retos.md): el recorrido completo. Contiene las soluciones.
- [Cómo está hecho](arquitectura.md): los archivos y cómo encajan.
- [Configurar, probar y publicar](operacion.md): la clave, la clasificación y la publicación.
