---
author: Ecam
branch: usabilidad-jugabilidad
status: done
---
# FTD · Usabilidad y jugabilidad de La víspera del Demo Day

Propuesta del 17 de diciembre de 2026. Fases 1 a 3 hechas en la rama `usabilidad-jugabilidad` e integradas en `main`.

## Intención

Que el alumnado pueda explorar la sala por su cuenta, recuperarse de errores y demostrar lo aprendido en los talleres. Una victoria debe acreditar los ocho retos dentro de los 35 minutos.

## Alcance

La primera entrega comprende las fases 1 a 3. Conservar la sala 3D, la estética, la historia, Vicenta, los ocho retos y los controles actuales de ordenador y móvil. Mantener el acceso y la compatibilidad con la clasificación existente. Consultar la [guía de retos](../wiki/proyecto/guia-de-retos.md), la [arquitectura](../wiki/proyecto/arquitectura.md) y las [pruebas móviles anteriores](juego-en-movil.md).

Las fases 4 y 5 quedan como propuestas futuras. En la primera entrega no cambiar Supabase, el cálculo de la clasificación ni los datos reales. Usar una clasificación simulada en las pruebas.

## Lista de tareas

### 1. Fiabilidad

- [x] Exigir los siete retos previos, la tarjeta validada y el código correcto antes de conceder la victoria. Probar que el cajón y la puerta por sí solos no bastan y que cada requisito ausente impide registrar una victoria.
- [x] Guardar automáticamente la partida en el navegador. Recuperar jugador, tiempo de fin, variantes, ayudas, inventario, objetos recogidos, mecanismos, pósits y tarjeta. Al recargar, ofrecer continuar o empezar de nuevo con confirmación. Evitar mezclar jugadores en equipos compartidos.
- [x] Comprobar que cerrar la pestaña no detiene la cuenta atrás. Al volver fuera de plazo, mostrar el fin de partida. No duplicar resultados al recargar ni reabrir partidas terminadas.
- [x] Distinguir orientación gratuita, pista y solución. Consultar de nuevo la misma ayuda no aumenta el contador ni reduce las estrellas. Mostrar el coste antes de pedir ayuda. Reservar las penalizaciones de tiempo para la fase 4.

### 2. Usabilidad

- [x] Acortar la entrada y mantener visible el botón principal en móvil. Ofrecer un tutorial opcional de unos 30 segundos para mirar, caminar, examinar y recoger. Iniciar el reloj solo al terminar o saltar la bienvenida y el tutorial, sin regalar tiempo al reanudar.
- [x] Añadir un cuaderno que conserve documentos descubiertos, pistas consultadas y avances parciales. Comprobar que no revela objetos ocultos ni soluciones y que sobrevive a una recarga.
- [x] Ampliar el Lean Canvas a pantalla completa con texto legible, desplazamiento y retorno a la sala. Conservar el zoom de documentos. Verificar que la pizarra y el inventario se pueden usar juntos.
- [x] Señalar los objetos interactivos próximos sin revelar su contenido. Asociar símbolos y nombres a los colores de piezas, botones y pistas. Comprobar que se pueden resolver sin distinguir colores.

### 3. Jugabilidad y aprendizaje

- [x] Hacer que Vicenta ofrezca orientación opcional tras dos minutos sin progreso, una pregunta tras tres fallos y un recordatorio al quedar cinco minutos. Evitar interrupciones repetidas y explicar brevemente el aprendizaje tras cada reto.
- [x] Reloj y taquilla de Mabel. Permitir mover las agujas además de usar botones. Relacionar la etiqueta de la llave con una deducción sencilla basada en la nota de Mabel.
- [x] Torre y sombreros. Permitir corregir una torre fallida sin reconstruirla entera. Asociar los sombreros a decisiones empresariales que el alumno pueda deducir con el material disponible.
- [x] Portátil y taquilla de Mireia. Variar fechas y cifras entre partidas con dificultad equivalente. Ofrecer calculadora. Verificar que cada variante tiene una respuesta única, cabe en los controles y coincide con documentos, pistas y soluciones de Vicenta.
- [x] Lean Canvas. Admitir arrastrar y soltar, además de seleccionar y pulsar. Permitir recolocar pósits y dar una orientación conceptual al fallar, sin indicar directamente la casilla.
- [x] Puerta. Variar el código de forma coherente con la luz ultravioleta y el orden del lienzo. Integrar en el octavo reto una decisión de inversión entre tres opciones basada en los datos de esa partida. Explicar el error y permitir reintentar sin perder el progreso.

### Correcciones tras la primera revisión

- [x] Tutorial interactivo. Un paso cada vez, con icono animado, barra de avance al mirar y caminar, joystick iluminado en móvil, un círculo sobre el objeto que hay que examinar o recoger (o una flecha en el borde si no está a la vista) y un «¡Bien hecho!» al completar cada paso. Prueba: recorrerlo en ordenador y móvil.
- [x] La etiqueta «Pendiente» tapaba el texto del paso. La lista de pasos desaparece; queda el paso actual y unos puntos de progreso. Prueba: captura del tutorial.
- [x] La tarjeta del tutorial tapaba los mensajes (por ejemplo, al examinar la ventana). Con el tutorial abierto, los mensajes salen justo debajo de su tarjeta. Prueba: posición medida del mensaje y de la tarjeta.
- [x] El bolígrafo no se veía en el inventario (azul oscuro sobre fondo oscuro). Ahora es claro, con capuchón rojo y punta dorada. Prueba: captura del inventario.

### Pruebas de aceptación de la primera entrega

- [x] Completar los ocho retos mediante controles de jugador en ordenador y en móvil simulado. Comprobar 1280 × 720, 390 × 844 y 844 × 390. Registrar por separado cualquier prueba en dispositivo físico.
- [x] Probar dos variantes completas, errores y reintentos, pista repetida, recarga a mitad de un reto, caducidad, salida anticipada y victoria con un único resultado simulado. No usar funciones de depuración para acreditar una partida normal.
- [x] Actualizar la guía de retos y las instrucciones de juego. Registrar pruebas, capturas, limitaciones y tareas pendientes antes de marcar la entrega como terminada.

### Ampliaciones futuras fuera de la primera entrega

**4. Competición.** Separar entrenamiento libre sin clasificación y competición de 35 minutos. Probar una penalización de 30 segundos por pista nueva y 120 por solución nueva, sin cobrar dos veces la misma ayuda. Mostrar tiempo real, ayudas y tiempo final. Definir desempates y validar resultados en el servidor antes de tratar la clasificación como competitiva.

**5. Formación.** Diseñar un panel privado para el formador con progreso por equipo, bloqueos por reto, ayudas solicitadas y conceptos que conviene repasar. Definir acceso, datos mínimos y conservación antes de recoger información del alumnado.

## Evidencia

### Diagnóstico previo (versión 8817798)

Chrome concedió tres estrellas con solo el cajón y la puerta resueltos en una prueba automatizada. Al recargar se perdió el avance. Vicenta contabilizó dos veces la misma orientación. En 390 × 844 el botón de entrada quedaba fuera de la vista inicial y la pizarra resultaba difícil de leer.

Reproducción en esta intervención, sobre la versión 8817798 con el envío a Supabase bloqueado: victoria con solo los sombreros y la puerta, tiempo 00:06 y tres estrellas. Al recargar, la portada volvía a empezar y el avance se perdía. Pedir dos veces ayuda en el mismo reto subió el contador de 1 a 2.

### Entorno de las pruebas

- Navegador integrado de Claude (Chromium), servidor local `http://localhost:8765`, modo `?prueba` (clasificación simulada). Fecha: 17 de diciembre de 2026.
- El entorno dibuja entre 1,5 y 3,5 imágenes por segundo. La versión 8817798 da la misma cifra, así que no es una regresión. Las animaciones tardan más en tiempo real; las pruebas esperan a que terminen.
- Las pruebas de navegador están en `tests/e2e.mjs`. Juegan con eventos reales de puntero, teclado y joystick sobre el punto de la pantalla donde está cada objeto, y fallan si la interfaz lo tapa. `ER.probe` solo se usa para leer posiciones y comprobar el estado.
- Ninguna prueba envió datos a la clasificación común: `remoteOn()` es falso en modo prueba, `er_leaderboard_v1` quedó vacío y el registro de red no mostró peticiones a Supabase.

### Fase 1. Fiabilidad

- **Victoria solo con los ocho retos.** Una única función (`canWin`) exige los siete retos, la tarjeta validada, el código y la decisión final. Prueba `prepararFalta` + `intentarSalir`: se cargó una partida casi completa a la que faltaba un requisito, y se jugó la puerta con controles reales. Resultado, uno por caso: sin reloj, sin taquilla de Mabel, sin portátil, sin taquilla de Mireia, sin torre y sin lienzo, el teclado responde «PROYECTO INCOMPLETO» y no hay decisión ni victoria. Sin cajón de María (el caso del fallo original) no hay tarjeta y el teclado responde «TARJETA NO DETECTADA». Con un guardado manipulado que ya marcaba el código como aceptado, el teclado tampoco salta a la decisión. `ER.dbg.win()` sin los ocho retos no hace nada y marca la partida como de prueba.
- **Guardado y recuperación.** Prueba `recuperacionA` + `recuperacionB` (1280 × 720, semilla 7): cuatro retos, torre a medias (3 piezas) y ayudas pedidas; recarga dentro de la torre. La portada dijo «4 de 8 retos, quedan 31:01. El reloj sigue corriendo.» Tras «Continuar», inventario, retos, torre, ruedas, pósits, ayudas, fallos, documentos y hora límite coincidían exactamente con lo guardado antes de recargar. La partida se terminó desde ahí. Otro jugador en el mismo navegador: «Empezar una nueva» pide confirmación («Se borrará la partida de PRUEBA-ESCRITORIO y no se podrá recuperar»).
- **Pestaña cerrada y caducidad.** Partida de 330 s (`?segundos=330`). Con 3:19 restantes se salió de la página; al volver, quedaban 2:31: el reloj siguió corriendo. Al volver pasada la hora límite, la portada dijo «ya terminó: se acabó el tiempo» y el resultado fue «No superado», con una sola entrada en la clasificación simulada. Recargar una partida terminada solo ofrece ver el resultado; tras recargar dos veces seguía habiendo una entrada.
- **Ayudas.** Prueba `ayudasTorre`: orientación 0 ayudas; pista 1; repasar la pista dos veces sigue en 1; solución 3; repasar la solución sigue en 3. Cada botón muestra su coste. Con 3 ayudas, la victoria dio dos estrellas.

### Fase 2. Usabilidad

- **Entrada y tutorial.** Botón de entrada visible sin desplazar: y = 478 a 532 de 720 en 1280 × 720, y = 568 a 622 de 844 en 390 × 844. El reloj no corre durante la oferta de tutorial, el tutorial ni la bienvenida, y empieza al cerrarla. Tutorial completado con arrastre, teclas o joystick, examinar la ventana y recoger el bolígrafo. Corrección durante las pruebas: en 390 × 844 la tarjeta del tutorial tapaba la ventana que pide tocar; ahora es más compacta y los pasos hechos solo muestran su título.
- **Cuaderno.** Pestañas Avances, Documentos, Pistas, Aprendizajes, Mis apuntes y Calculadora. Solo muestra lo ya descubierto. Documentos y ayudas sobreviven a la recarga (incluidos en la comparación de la recuperación).
- **Lean Canvas a pantalla completa.** Texto legible, arrastrar y soltar, y seleccionar y tocar. Al recolocar, el pósit desplazado vuelve a la bandeja. Con la linterna encendida, las cifras se ven en el lienzo ampliado. Inventario y pizarra se usan a la vez.
- **Marcadores y colores.** Los objetos cercanos llevan un marcador que no revela su contenido; se ven en todas las capturas. El interruptor para desactivarlos está en la ayuda; no tiene prueba automática. Piezas, póster y botones del cajón llevan el nombre del color. Los paneles de la torre, el cajón y la taquilla de Mireia nombran los colores y permiten resolver sin distinguirlos: las pruebas resolvieron la torre y el cajón leyendo solo los nombres del panel.

### Fase 3. Jugabilidad y aprendizaje

- **Vicenta.** Prueba `avisos` (330 s): aviso de cinco minutos a las 05:00; tras tres contraseñas erróneas, una pregunta sin coste; tras 121 s sin avanzar, orientación ofrecida y gratis; no vuelve a interrumpir enseguida. Tras cada reto superado explica lo aprendido.
- **Reloj y taquilla de Mabel.** Las agujas se arrastran (horas y minutos de 5 en 5). La llave lleva la etiqueta «Taller 4»: el programa dice que ese taller es el de Mabel Casares, la autora de la nota. Abrir otra taquilla cuenta como fallo.
- **Torre y sombreros.** Una torre equivocada no se desmonta: la prueba la corrigió bajando solo la pieza naranja desde el panel. La nota de María plantea cuatro decisiones de una reunión de negocio (datos, emociones, riesgos, ideas nuevas) y el libro relaciona cada una con un sombrero.
- **Portátil y taquilla de Mireia.** `node tests/variantes.test.mjs`: 5.000 variantes sin errores; contraseñas repartidas (CIMA 1218, CASA 1268, CAMA 1267, MASA 1247); 2.452 códigos distintos; cada variante tiene una sola respuesta y cabe en los controles; la semilla 0 es la versión clásica. Las ayudas de Vicenta usan los datos de la variante. Calculadora en el portátil, el cuaderno y la decisión final.
- **Lean Canvas.** Con dos pósits mal: «Los cuatro pósits están pegados, pero solo 2 de 4 encajan», con preguntas de orientación y sin decir la casilla.
- **Puerta.** El código sale de las cifras ultravioleta de la variante en el orden del lienzo. Código erróneo rechazado. Decisión de inversión: una opción equivocada explica cuántos clientes harían falta y deja reintentar sin perder nada.

### Partidas completas

Todas con controles de jugador y la clasificación simulada.

| Pantalla | Variante | Jugador | Resultado |
|---|---|---|---|
| Ordenador 1280 × 720, ratón y teclado | semilla 7 (CAMA, 133, código 3542) | PRUEBA-ESCRITORIO | Victoria con los 8 retos, 02:59, 0 ayudas, 3 estrellas |
| Ordenador 1280 × 720, con recarga a mitad | semilla 7 | PRUEBA-RECUPERA | Victoria tras recargar, 07:50, 3 ayudas, 2 estrellas |
| Móvil 390 × 844, táctil y joystick | semilla 0 (clásica: CIMA, 130, 3816) | PRUEBA-MOVIL | Victoria con los 8 retos, 09:27, 0 ayudas, 3 estrellas |
| Móvil 844 × 390, táctil y joystick | semilla 12 (precio 21 €, 147 clientes) | PRUEBA-HORIZONTAL | Victoria con los 8 retos, 03:15, 0 ayudas, 3 estrellas |
| Ordenador 1280 × 720, control final | semilla 5 (precio 24 €, 184 clientes) | PRUEBA-CONTROL | Victoria con los 8 retos, 10:04, 0 ayudas, 3 estrellas (hecha con el código final, tras la revisión) |

Notas sobre las partidas en móvil:

- En las dos orientaciones la partida se reanudó tras corregir algo a mitad (ver abajo). Fue la misma partida, recuperada con «Continuar»; eso sirvió también como prueba de recuperación en móvil.
- 844 × 390: el navegador de pruebas solo emula un móvil por debajo de 768 de ancho. La página se cargó en 390 × 844 (modo táctil) y se giró a 844 × 390 sin recargar, como hace un teléfono.
- En 390 × 844 dos piezas de la torre quedaban fuera de la vista; se usaron los botones del panel, que es la alternativa prevista.

Correcciones hechas durante las pruebas:

- Tutorial: la tarjeta tapaba la ventana en 390 × 844 y media pantalla en 844 × 390. Ahora solo el paso actual muestra su explicación, y en pantallas bajas es más estrecha.
- Torre y cajón con el móvil en vertical: la cámara abre el ángulo y se aleja un poco para que quepa la mesa.
- Pizarra ampliada en 844 × 390: el lienzo apenas tenía 130 píxeles de alto y el botón de Vicenta tapaba «Volver a la sala». Ahora el lienzo ocupa toda la altura a la izquierda y pósits, mensajes y botones van en una columna a la derecha.
- Clasificación: con partidas de prueba de distinta duración, un «No superado» podía salir por delante de un tiempo. Ahora los no superados van siempre al final.
- Volver a jugar volvía a guardar la partida terminada al salir. Corregido.

### Accesibilidad

- Colores con nombre en piezas, póster, botones del cajón, pósits y paneles. La torre y el cajón se resolvieron en las pruebas sin depender del color.
- Botones de iconos con `aria-label` (cuaderno, ayuda, sonido, flechas y aspas del panel, teclado de la puerta). Mensajes de Vicenta, del lienzo y del tutorial en regiones `aria-live` o `role="status"`. El lienzo ampliado se usa con teclado (Tab y Enter sobre los bloques). Foco visible en botones y bloques.
- No se ejecutó una auditoría WCAG completa ni una prueba con lector de pantalla.

### Revisión independiente

`rsc risk` sobre los archivos del juego: nivel 1, un revisor. (El nivel 2 que da el árbol completo procede de `.claude/rsc-bootstrap.mjs` y `.rsc.json`, actualizados solos por el sistema de asistentes; no forman parte de este cambio y no se incluyen en el commit.) El revisor no encontró ninguna forma de ganar antes de tiempo con la interfaz del juego. Señaló tres fallos medios y varios menores, todos corregidos:

- El estado de la partida estaba expuesto en `ER.S`: desde la consola se podía marcar los retos y la victoria iría a Supabase. Eliminado; solo `ER.dbg` da acceso, y marca la partida como de prueba.
- Una segunda pestaña podía reabrir una partida terminada al guardar encima. Ahora, si otra pestaña ya la terminó, no se guarda encima y se recarga.
- Las partidas depuradas entraban en la tabla local real. Ahora van a la simulada.
- Menores: un temporizador pendiente ya no resuelve retos con la partida terminada; la victoria comprueba también la hora límite; se elimina un oyente que se acumulaba en la pizarra; la decisión de inversión nunca deja un coste variable negativo (comprobado en las 5.000 variantes); el envío del resultado usa `keepalive`; y la carga de partidas guardadas valida listas, ruedas, piezas y ayudas.

### Controles obligatorios

- `node --check` de todos los archivos de `js/`: sin errores.
- `node tests/variantes.test.mjs`: 5.000 variantes, 0 errores.
- Pruebas de navegador: las descritas arriba.
- Tras las correcciones de la revisión se repitieron la partida de control completa y dos casos de bloqueo (sin lienzo: «PROYECTO INCOMPLETO»; sin cajón: «TARJETA NO DETECTADA»). `ER.S` ya no existe y `ER.dbg.win()` sigue sin conceder la victoria. Las demás pruebas de esta página se hicieron antes de esas correcciones, que solo endurecen condiciones.
- No hay compilación ni análisis de seguridad automático en este proyecto: no ejecutados.
- Al terminar se borraron del navegador de pruebas las claves de prueba (`er_partida_prueba`, `er_leaderboard_prueba` y las auxiliares). `er_leaderboard_v1` y `er_partida_v1` nunca llegaron a existir.

### Correcciones tras la primera revisión (evidencia)

- **Ordenador 1280 × 720, a mano.** Los cuatro pasos se completan con arrastre, tecla S, clic en la ventana y clic en el bolígrafo. Tras cada paso sale «¡Bien hecho!» y el siguiente. El círculo marcó la ventana; con el bolígrafo fuera de la vista salió la flecha «Gira hacia aquí» y, al girar, el círculo «Bolígrafo». El mensaje de la ventana salió debajo de la tarjeta. Al final, «¡Tutorial completado!» y el bolígrafo visible en el inventario. Capturas: `escritorio-tutorial-paso-ventana.jpg`, `escritorio-tutorial-mensaje-visible.jpg`.
- **Móvil 390 × 844.** Texto adaptado al tacto y joystick iluminado en el paso de caminar (`movil-390-tutorial-joystick.jpg`). Mensaje de la ventana: tarjeta hasta y = 204, mensaje desde y = 212. La etiqueta de la flecha se cortaba en el borde izquierdo; ahora se alinea hacia dentro. Prueba automática `entrar` con tutorial: todas las comprobaciones correctas y el reloj parado hasta cerrar la bienvenida. Bolígrafo en el inventario: `movil-390-boligrafo-inventario.jpg`.
- **Móvil 844 × 390.** Tarjeta hasta y = 159, mensaje desde y = 167; círculo sobre el bolígrafo (`movil-844-tutorial-mensaje.jpg`).
- **Partida completa de control en ordenador** tras los cambios (semilla 3, con tutorial): victoria con los ocho retos, 3 estrellas, 0 ayudas. Ninguna petición a Supabase; `er_leaderboard_v1` y `er_partida_v1` vacías. Prueba de variantes: 5000 revisadas, 0 errores.

- **Revisión independiente** (nivel de riesgo 1, un revisor): ningún fallo alto ni medio; el tutorial no se puede atascar y no toca reloj, clasificación ni victoria. Cuatro detalles menores corregidos: la barra de «mirar» volvía a cero si se adelantaba otro paso; el mensaje no se recolocaba al girar el móvil; con el objeto detrás, la flecha apuntaba abajo en vez de a un lado; la tarjeta «¡Tutorial completado!» seguía visible si se iba a Vicenta sin pulsar su botón. Tras corregirlos, la prueba `entrar` con tutorial volvió a pasar entera en 1280 × 720.

### Limitaciones pendientes

- Ninguna prueba en un teléfono real. El móvil se simuló en el navegador.
- El entorno de pruebas va a 1,5 a 3,5 imágenes por segundo; no se midió el rendimiento real.
- Las soluciones siguen pudiéndose leer en el código de la página, y el tiempo lo mide el navegador del jugador. Validar resultados en el servidor es parte de la fase 4.
- Con el móvil en vertical la sala se ve estrecha; la portada lo indica («Mejor con el móvil en horizontal»).
- Los textos de la portada dicen «35 minutos» también en las partidas de prueba acortadas con `?segundos`.

## Siguiente paso

Revisado y aprobado por la persona responsable el 17 de diciembre de 2026. Integrado en `main` y publicado en GitHub Pages. Pendiente: probar en un teléfono real. Las fases 4 (competición) y 5 (formación) quedan para una intervención posterior.
