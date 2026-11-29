# Profundidad en la interfaz de ENURMIA

Fecha: 29/11/2026 · Pedido por shael · Maquetas en `.superpowers/brainstorm/1979-1795963728/content/`

## Para qué

shael quiere darle profundidad a ENURMIA en dos sentidos a la vez:

1. **Que se vea con volumen.** Hoy la app es de estilo "papel": tarjetas blancas sobre crema, con sombras muy suaves. Se ve plana.
2. **Que se sienta más profunda al usarla.** Al estudiar, el estudiante debe "bajar" dentro de un tema en vez de leer una página larga de corrido.

El login ya recibió su profundidad (commit c704bd8: capas de luz y prismas). Esto lleva la idea al resto de la app.

## Lo que eligió shael (con maquetas)

- **Volumen: "C · Relieve que se inclina".** Las tarjetas salen del fondo como piezas talladas: luz arriba a la izquierda y sombra abajo a la derecha. Se inclinan en 3D siguiendo el ratón, y los títulos, cifras y botones flotan por encima. El fondo pasa de crema plano a un degradado radial de blanco a hueso. Descartadas: A (papel en capas, más tímida) y B (vidrio sobre vino oscuro, cambia la personalidad y cansa en sesiones largas).
- **Uso: "B · Capas que bajan"** dentro de cada tema de Estudiar. Hay 4 niveles apilados. Cada "Bajar un nivel" hunde la capa actual hacia el fondo y sube la siguiente. A la izquierda, cuatro puntos indican la profundidad. Descartadas: "la tarjeta se abre" y "mapa con zoom" (no le convencieron).
- **Caso clínico: la mezcla (opción 3).** Ver Enfoques.

## Objetivos

- Toda la app de ENURMIA y UNIRMIA (tarjetas, métricas, botones, chips, modales, menú) con el relieve C, cambiando el sistema visual compartido y no pantalla por pantalla.
- Cada tema de Estudiar se lee en 4 capas:
  1. **Lo esencial:** `idea` + la lista `recordar` ("Para llevarse").
  2. **El porqué:** las `secciones` con sus cajas FOCO y ALARMA, tal como se leen hoy.
  3. **Un caso real:** el `caso` propio del tema si existe; si no, el `caso` de una pregunta propia del tema (de `preguntasDe(ap)`).
  4. **Ponte a prueba:** 1 a 3 preguntas del tema dentro de la capa, más el botón "Practicar el tema (N)" de siempre.
- Todos los temas tienen sus 4 niveles desde el primer día, sin escribir contenido nuevo.

## No objetivos

- No se escriben casos nuevos en esta tanda. El campo `caso` propio queda listo para irlos añadiendo después, por bloques.
- No se cambian Arturo/Ruta, el simulacro ni el motor de preguntas, salvo lo que ya hereden del sistema visual.
- No hay modo oscuro (la app no lo tiene hoy).

## Lo que lo haría un fracaso aunque funcione

- Que algo se vea agrandado o con zoom. Las letras se quedan al tamaño de siempre (ver la regla de pantallas anchas).
- Que la inclinación estorbe: maree en listas largas, se active al hacer scroll en el teléfono o haga temblar el texto.
- Que se pierda texto del tema. Las capas reordenan el contenido, no lo resumen ni lo recortan.
- Que se rompa el remate de Arturo al terminar la lectura (`rematePie`, `Arturo.enganchar`) o el "Marcar como leído".
- Que la app vaya lenta en teléfonos baratos.

## Restricciones

- JS y CSS a mano, sin dependencias nuevas (como el resto de ENURMIA).
- `.card` aparece unas 176 veces en las vistas, `.btn` 177 y `.metrica` 48. El cambio va en `assets/css/app.css` (tokens `--sombra-*`, `.card`, `.metrica`, `.btn`, `.chip`, fondo del `body`) para que llegue a todas las pantallas a la vez.
- Respetar `prefers-reduced-motion`: sin inclinación ni animación de capas, solo cambio inmediato.
- Probar a 390 px (teléfono) y a 2844 px (monitor de shael).
- Commit y publicación solo cuando shael diga "commit".

## Enfoques considerados (nivel 3, el caso)

1. **Solo lo que ya hay:** el caso sale de una pregunta del banco con campo `caso`. Funciona hoy en todos los temas, pero a veces se queda corto como historia.
2. **Un caso nuevo escrito por tema:** con nombre, historia, examen y desenlace. Es lo más rico, pero son cientos de casos que redactar y verificar médicamente.
3. **Mezcla (elegida por shael):** las capas salen ya con la opción 1. Luego se escriben casos propios en un campo `caso` del apunte, y cada uno reemplaza al del banco en cuanto existe.

## Diseño

### Relieve (sistema visual)
- Nuevas sombras dobles de relieve: luz blanca arriba a la izquierda y sombra cálida abajo a la derecha, como en la maqueta C. `.card` y `.metrica` usan degradado de blanco a `#F7EFEA` y borde de luz.
- Las tarjetas de color (`.card--sangria`, `--carbon`, etc.) conservan su color, con el mismo juego de luz.
- Los botones se ven en relieve y se hunden al pulsarlos.
- **Inclinación:** un solo script (p. ej. `assets/js/relieve.js`) con escucha delegada. Solo inclina la tarjeta bajo el puntero, con un máximo de unos 6–8° (la maqueta usa 14°, demasiado para una app real), y vuelve suave al salir. Los hijos marcados (títulos, cifras, botón principal) flotan con `translateZ`.
- **Teléfono (decisión de Claude):** no inclina al mover el dedo, para no estorbar el scroll. Al tocar o mantener pulsada una tarjeta, se hunde y se inclina un poco hacia el punto tocado.
- No se inclinan los elementos donde molestaría: el texto largo de lectura, los inputs ni la sesión de preguntas en curso.

### Capas del tema (`assets/js/vistas/apuntes.js`, función `abrir`)
- La cabecera (bloque, minutos, título) se queda arriba, fija.
- Las 4 capas van en una pila con perspectiva, y los 4 puntos de profundidad a la izquierda se pueden tocar para saltar a un nivel.
- Al pie de cada capa están "Bajar un nivel ↓" y "↑ Subir". El nivel 2 es largo y se lee con scroll normal dentro de su capa; su índice de secciones se conserva.
- Nivel 3: si el caso viene del banco, se muestra como caso (sin la pregunta). Si el tema no tiene ninguno, el nivel se salta y los puntos pasan a ser 3.
- Nivel 4: 1–3 preguntas para responder ahí mismo con su explicación (las explicadas primero). Luego vienen "Practicar el tema", "Solo las explicadas", "Marcar como leído", "Siguiente tema" y el remate de Arturo, tal como hoy.
- Al llegar al nivel 4, el tema se marca como leído si aún no lo estaba (**decisión de Claude**: llegar hasta ahí equivale a haberlo leído; se puede desmarcar).
- Se recuerda la última capa abierta de cada tema en los datos del usuario (`Almacen`).

## Para quien lo construya
- Valores exactos de sombras, ángulos, curvas y duraciones: partir de la maqueta C y ajustar con capturas a 390 y 2844 px.
- Cómo elegir la pregunta-caso: la primera propia con `caso` y explicación, de forma estable para que no cambie en cada visita.
- Comprobar visualmente las pantallas más usadas (inicio, temario, estudiar, flashcards, medpractica, progreso) y las de UNIRMIA, sin desbordes en el teléfono.
