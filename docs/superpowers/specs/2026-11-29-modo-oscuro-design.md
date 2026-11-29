# Modo oscuro de ENURMIA

Fecha: 29/11/2026 · Pedido por shael · Maqueta: `.superpowers/brainstorm/14905-1795985823/content/modo-oscuro.html` (opción C)

## Para qué

shael quiere las dos cosas a la vez:
- que los estudiantes **descansen la vista** cuando estudian de noche (muchos preparan el ENURM después de la guardia o del trabajo);
- que ENURMIA tenga una **versión oscura elegante**.

## Lo que eligió shael

- **Estilo "C · Carbón neutro"** (descartó "Quirófano de noche", cálido, y "Vino profundo", dramático):
  - Fondo grafito `#111113` con un degradado radial muy suave (`#1A1A1D` arriba a la izquierda).
  - Tarjetas `linear-gradient(145deg,#1D1D21,#18181B)` con borde `rgba(255,255,255,.06)`.
  - Relieve en oscuro: un filo de luz interior arriba (`inset 0 1px 0 rgba(255,255,255,.07)`) y sombras negras (`rgba(0,0,0,.55)`). La luz blanca grande del modo claro no se usa, porque en oscuro sería un halo.
  - Texto `#EDEDEF`, secundario `#9C9CA3` y lectura larga `#CFCFD4` (algo más suave que el blanco, para descansar la vista).
  - Acentos de marca:
    - tarjeta principal `linear-gradient(150deg,#7A1426,#4A0812)`;
    - botón principal `#F3DDE0` con letras `#6E0F1F`;
    - verde quirófano `#4E8C74` para el progreso;
    - alarma `#E0707F` sobre `rgba(224,112,127,.08)`.
  - La inclinación 3D y las letras que flotan funcionan igual que en claro.
- **Activación "1": sigue al dispositivo, con interruptor.**
  - Por defecto es **Automático**: si el teléfono o la computadora están en oscuro, ENURMIA se abre en oscuro (`prefers-color-scheme`). Si el estudiante cambia el modo del dispositivo con la app abierta, ENURMIA cambia también.
  - En **Ajustes** se elige Automático, Claro u Oscuro.
  - **Botón de luna/sol** en la barra de arriba, junto al 🔥 de la racha, para cambiar rápido. Alterna entre claro y oscuro y deja la elección fija (deja de ser Automático); para volver a Automático se usa Ajustes.
  - La elección se guarda en la cuenta (`datos.ajustes.tema`, que viaja a la nube con el resto) y también en `localStorage` (`enurmia-tema`), para que la página de entrada, que se abre antes de iniciar sesión, salga ya en el modo correcto.
- **Alcance: todo.** ENURMIA, UNIRMIA, la página de entrada (`index.html`, con login y pago) y privacidad (`privacidad.html`). Nadie pasa de golpe de una pantalla oscura a una blanca.

## Objetivos

- Todas las pantallas legibles y coherentes en oscuro, sin fondos blancos sueltos ni textos oscuros sobre fondo oscuro.
- Sin destello blanco al abrir: el modo se decide antes de pintar la página.
- El modo claro publicado hoy queda **idéntico**, píxel a píxel.

## No objetivos

- No se rediseña nada más. El oscuro es el mismo diseño con otra luz.
- No hay oscuro "por la hora".
- No se cambian los videos ni las capturas de los reels.

## Lo que lo haría un fracaso aunque funcione

- Que el modo claro cambie en algo.
- Un destello blanco al abrir o al navegar.
- Texto ilegible: contraste por debajo de 4,5:1 en texto normal (WCAG AA), en cualquier pantalla.
- Halos blancos alrededor de tarjetas o ventanas.
- Arturo, los tubos o los dibujos de medicina práctica con partes que desaparecen sobre el fondo oscuro.
- Letras más grandes o zoom (regla de pantallas anchas de shael).

## Restricciones

- Hoja nueva `assets/css/oscuro.css`, cargada la última en `app.html`, `index.html` y `privacidad.html`. Todo su contenido va bajo `:root[data-tema="oscuro"]`. El modo claro no depende de esta hoja.
- Script pequeño en el `<head>` de cada página, antes de las hojas de estilo:
  1. lee `localStorage['enurmia-tema']` (`auto`, `claro` u `oscuro`; por defecto `auto`);
  2. resuelve `auto` con `matchMedia('(prefers-color-scheme: dark)')`;
  3. pone `data-tema="oscuro"` o `"claro"` en `<html>`;
  4. añade `<meta name="color-scheme">` y `theme-color` (`#111113` en oscuro) para la barra del navegador del teléfono.
- Al iniciar sesión, si `datos.ajustes.tema` existe, manda sobre `localStorage` y se copia ahí.
- Hay colores escritos a mano que deben corregirse en `oscuro.css`:
  - en estilos: unos 450 entre `app.css` (178), `juego.css` (159), `pago.css` (75), `acceso.css` (37), `recorrido.css` (3) y el `<style>` de `privacidad.html`;
  - en 5 vistas que pintan colores desde JS (`admin.js`, `duelo.js`, `indice.js`, `paneles.js`, `soporte.js`), que se corrigen con clases o variables, sin tocar su aspecto en claro;
  - en los SVG de Arturo, medpractica y tubos.
- Sin dependencias nuevas. Probar a 390 px y a 2844 px, en ENURMIA y UNIRMIA, en claro y en oscuro.
- Commit y publicación solo cuando shael diga "commit".

## Enfoques considerados

1. **Hoja aparte para el oscuro (elegido por shael).** `oscuro.css` cambia los tokens y corrige los colores escritos a mano. El claro no se toca y un fallo del oscuro no puede romperlo.
2. **Reescribir todos los estilos con variables.** Más ordenado a largo plazo, pero toca las ~450 líneas del claro recién publicado y arriesga romperlo.
3. **Inversión automática** (filtro `invert`). Estropea a Arturo, las fotos, la marca y el relieve, y no se parece a la maqueta C. Descartado.

## Diseño

### Tokens en oscuro (`oscuro.css`)
- Se redefinen los tokens de `app.css` en oscuro:
  - `--hueso`, `--hueso-hondo`, `--papel`, `--tinta`, `--tinta-60`, `--tinta-40` y `--linea`;
  - las variantes `-luz` (`--sangria-luz`, `--quirofano-luz`, `--yodo-luz`, `--suero-luz`, `--lila-luz`), que pasan a ser versiones oscuras y translúcidas de su color, con texto claro;
  - los tokens de relieve (`--relieve-luz`, `--relieve-sombra`, `--relieve-alto`, `--relieve-hundido`, `--sombra-*` y `--sombra-flotante`) con los valores del filo y la sombra negra de la maqueta.
- `body`, `.card`, `.metrica`, `.btn`, `.chip`, `.modal`, `.velo`, `.tostada`, la barra móvil, el menú lateral y los campos de texto, con los valores de la maqueta C.
- Las tarjetas de color (`--rosa`, `--verde`, `--suero`, `--yodo`, `--lila`) mantienen su color identificable pero oscurecido, para que se reconozcan sin deslumbrar.

### Interruptor
- `assets/js/tema.js` expone `Tema.actual()` (`'auto'|'claro'|'oscuro'`), `Tema.aplicado()` (`'claro'|'oscuro'`), `Tema.poner(modo)` y `Tema.alternar()`.
- El script del `<head>` es la parte mínima en línea; `tema.js` hace el resto: escucha cambios del sistema, guarda la elección y sincroniza con la cuenta.
- **Ajustes** (`paneles.js`, función `ajustes()`): un selector de tres opciones, Automático / Claro / Oscuro.
- **Barra de arriba** (`app.js`, junto a `#btnRachaTop`): un botón `.icono` 🌙/☀️ que llama a `Tema.alternar()`.
- El cambio de modo hace un fundido corto de color (~.3 s). Con `prefers-reduced-motion` el cambio es inmediato.

## Para quien lo construya
- Los valores exactos de cada color corregido: partir de la maqueta C y verificar el contraste (≥ 4,5:1 en texto normal, ≥ 3:1 en texto grande e iconos).
- Qué partes de los SVG necesitan otra tinta en oscuro.
- Comprobar visualmente en oscuro todas las pantallas: inicio, ruta/Arturo y su clase, simulacro y sesión de preguntas, estudiar (menú y capas), temario, entrenar, clínica y casos, medpractica (cálculos, tubos, laboratorio, diagnóstico, emergencias, crónicas), flashcards, desafío y duelo, ranking, biblioteca, progreso, preparación, ajustes, soporte, membresía, admin, índice y próximos, entrada y login, pago y privacidad.
