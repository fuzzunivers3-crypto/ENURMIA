# Profundidad en la interfaz — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar a ENURMIA y UNIRMIA el relieve que se inclina (maqueta C) en todo el sistema visual, y convertir la lectura de cada tema de Estudiar en 4 capas que se bajan.

**Architecture:** El relieve son tokens y reglas en `assets/css/app.css` más un script pequeño, `assets/js/relieve.js`, que inclina con escucha delegada. Las capas son lógica pura en `assets/js/capas.js` (decide qué va en cada nivel y se prueba en Node) y una vista nueva dentro de `Apuntes.abrir()`.

**Tech Stack:** JS y CSS a mano, sin dependencias. Las validaciones en Node siguen el estilo de `herramientas_validar_*.js` (cargan los archivos del navegador con `eval` sobre `global.window`). Las capturas se hacen con Playwright: los navegadores ya están en `%LOCALAPPDATA%\ms-playwright`; si no está el paquete, usar `npx -y playwright@1.49.1`.

**Spec:** `docs/superpowers/specs/2026-11-29-profundidad-interfaz-design.md`

## Global Constraints

- Letras al tamaño de siempre. NUNCA zoom ni escalar tipografía (regla de pantallas anchas de shael).
- Sin dependencias nuevas.
- Inclinación máxima ~7° (la maqueta usa 14°: demasiado).
- Teléfono: no se inclina al deslizar. Al tocar o mantener pulsado, la tarjeta se hunde y se inclina un poco hacia el punto tocado.
- No se inclinan el texto largo de lectura (`.texto`), los inputs ni nada dentro de la sesión de preguntas.
- `prefers-reduced-motion: reduce` → sin inclinación ni animación de capas.
- Las capas reordenan el texto del tema, no lo recortan: cada párrafo, FOCO, ALARMA y RECORDAR sigue apareciendo.
- Probar a 390 px y a 2844 px, en ENURMIA y en UNIRMIA.
- **Commits:** cada tarea deja sus cambios listos en el árbol de trabajo pero NO hace commit. shael commitea cuando dice "commit". Nada de push ni de publicar la web.

## Review Focus

1. **Un tema sin preguntas propias** (`preguntasDe` vacío): solo debe tener las capas esencial y porqué, puntos = 2, sin errores. Se prueba en la tarea 1.
2. **Un tema de UNIRMIA** (`programa:'unirm'`): las capas funcionan igual. La validación de la tarea 1 recorre también los apuntes `unirm-*`.
3. **El remate de Arturo con la Ruta activa:** `rematePie(ap)` sale en el nivel 4 y `Arturo.enganchar()` sigue funcionando. Se comprueba en la tarea 4, paso 6.
4. **Listas largas con muchas `.card`** (menú de Estudiar con más de 100 temas, Temario): la inclinación no debe dar tirones ni dejar varias tarjetas torcidas a la vez. Se comprueba en la tarea 3, paso 4.
5. **Volver a un tema ya abierto:** se reabre en la última capa guardada, y si esa capa ya no existe se reabre en la última disponible. Se prueba en la tarea 1 (`Capas.nivelInicial`).

---

### Task 1: Lógica de capas (`assets/js/capas.js`)

**Files:**
- Create: `assets/js/capas.js`
- Create: `herramientas_validar_capas.js`
- Modify: `app.html` (añadir `<script src="assets/js/capas.js"></script>` justo antes de `assets/js/vistas/apuntes.js`)

**Interfaces:**
- Produces:
  - `Capas.casoDe(ap, preguntas) -> { texto:string, fuente:'propio'|'banco', qid:string|null } | null`. Si `ap.caso` existe, devuelve el caso propio (`fuente:'propio'`, `qid:null`). Si no, toma la primera pregunta con `caso` y `exp` en orden estable por `id` (comparación de strings); si no hay, la primera con `caso`; si tampoco, `null`.
  - `Capas.pruebas(preguntas, qidExcluida) -> q[]`: hasta 3 preguntas, explicadas primero y luego por `id`, sin la del caso.
  - `Capas.construir(ap, preguntas) -> Array<{ id:'esencial'|'porque'|'caso'|'prueba', titulo:string }>`. Títulos exactos: `'Lo esencial'`, `'El porqué'`, `'Un caso real'`, `'Ponte a prueba'`. Omite `caso` si `casoDe` es null y `prueba` si `preguntas` está vacío.
  - `Capas.nivelInicial(guardado:number|undefined, total:number) -> number`: 0 si no hay nada guardado; si no, el guardado limitado a `[0, total-1]`.

- [ ] **Step 1: Escribir la validación que falla** en `herramientas_validar_capas.js`, con el mismo patrón `cargar()` que `herramientas_validar_ruta.js`. Debe cargar todos los `datos/apuntes-*.js` y `datos/unirm-*-apuntes*.js` y después `assets/js/capas.js`. Comprobaciones con `assert`:
  - Con un fixture `ap={tema:'X',idea:'i',secciones:[{t:'a',p:['p']}],recordar:['r']}` y `preguntas=[]`, `construir` da `['esencial','porque']`.
  - Con `ap.caso='Don Ramón…'`, `casoDe` da `fuente:'propio'`.
  - Con preguntas `[{id:'B',caso:'c2',exp:'e'},{id:'A',caso:'c1'}]`, `casoDe` da `qid:'B'` (la explicada gana a la de id menor).
  - `pruebas` con 5 preguntas y `qidExcluida:'B'` devuelve 3 elementos, ninguno con id `'B'`.
  - `nivelInicial(undefined,4)===0`, `nivelInicial(3,2)===1` y `nivelInicial(-1,3)===0`.
  - Sobre TODOS los apuntes reales (pasando `preguntas=[]`), `construir` empieza siempre por `esencial` y `porque`. Imprimir `N apuntes validados` y salir con código 1 si algo falla.
- [ ] **Step 2: Ejecutar** `node herramientas_validar_capas.js`. Esperado: falla con `Capas is not defined`.
- [ ] **Step 3: Implementar `assets/js/capas.js`** como `window.Capas = (function(){ … return { casoDe, pruebas, construir, nivelInicial }; })();`, sin tocar el DOM.
- [ ] **Step 4: Ejecutar** `node herramientas_validar_capas.js`. Esperado: `N apuntes validados`, código 0. Ejecutar también `node herramientas_validar_ruta.js` y comprobar que sigue pasando.

### Task 2: Relieve en el sistema visual (CSS)

**Files:**
- Modify: `assets/css/app.css`: tokens (líneas 41-43), `body` (~52), `.btn` (101-121), `.card` (151-160), `.metrica` (310), `.chip`.

**Interfaces:**
- Produces: tokens `--relieve-luz`, `--relieve-sombra`, `--relieve-alto` y `--relieve-hundido`; las clases `.flota` (hijo que se eleva con `translateZ(var(--flota,18px))`) y `.sin-relieve` (excluye un elemento de la inclinación). Las tareas 3 y 4 usan estas clases.

- [ ] **Step 1: Captura "antes"** del inicio, Estudiar y flashcards a 390 y 2844 px, guardada en `docs/superpowers/capturas/antes/`. Abrir `app.html` con un servidor local (`npx -y http-server@14.1.1 -p 8090 -c-1`) y entrar con un perfil local.
- [ ] **Step 2: Implementar los valores de la maqueta C:**
  - `--relieve-alto: -6px -6px 14px rgba(255,255,255,.95), 8px 10px 22px rgba(110,60,50,.18)`.
  - `.card` y `.metrica` con `background:linear-gradient(145deg,#FFFFFF,#F7EFEA)` y `border:1px solid rgba(255,255,255,.7)`.
  - `body` con `background:radial-gradient(120% 90% at 20% 0%,#FFFFFF,var(--hueso-hondo) 70%) fixed`.
  - Las variantes de color (`--sangria`, `--carbon`, `--rosa`, `--verde`…) conservan su fondo de color y usan la misma doble sombra, con la sombra en el tono de su color.
  - `.btn` en relieve y `:active` hundido con `--relieve-hundido` (inset).
  - `--sombra-baja/media/alta` se reescriben sobre el relieve para que los ~46 usos existentes lo hereden sin tocarlos uno a uno.
- [ ] **Step 3: Captura "después"** de las mismas pantallas y tamaños en `docs/superpowers/capturas/despues/`. Comprobar a ojo que no hay texto más grande y ejecutar en consola `document.documentElement.scrollWidth <= innerWidth` a 390 px: debe dar `true`.

### Task 3: Inclinación (`assets/js/relieve.js`)

**Files:**
- Create: `assets/js/relieve.js`
- Modify: `app.html` (cargarlo después de `assets/js/app.js`)
- Modify: `assets/css/app.css` (reglas `.inclina`, `.flota` y `@media (prefers-reduced-motion:reduce)`)

**Interfaces:**
- Consumes: `.flota` y `.sin-relieve` de la tarea 2.
- Produces: `Relieve.iniciar()` (se llama solo al cargar) y `Relieve.objetivo(el) -> Element|null`, que devuelve la `.card`, `.metrica` o `.item-lista` más cercana que se puede inclinar, o `null` si está dentro de `.texto`, `.sin-relieve`, `input`, `textarea`, `select` o de la vista de sesión.

- [ ] **Step 1: Prueba que falla** en la consola del navegador (añadirla como script `herramientas_validar_relieve.html` que carga `relieve.js` y crea un DOM de prueba): `Relieve.objetivo(span dentro de .card)` es la card, `Relieve.objetivo(p dentro de .texto dentro de .card)` es `null` y `Relieve.objetivo(input dentro de .card)` es `null`. Esperado al abrirla sin el archivo: error `Relieve is not defined`.
- [ ] **Step 2: Implementar.**
  - Una escucha `pointermove` en `document` con `requestAnimationFrame`. Solo una tarjeta inclinada a la vez: al cambiar de objetivo se suelta la anterior.
  - `rotateX/rotateY` con un máximo de 7°, aplicado mediante `--rx/--ry` en el estilo.
  - Con `pointerType==='mouse'` se inclina al mover el ratón. Con `touch`/`pen`, solo en `pointerdown`: se hunde e inclina 4° hacia el punto tocado y se suelta en `pointerup/cancel` o si hay scroll.
  - Si `matchMedia('(prefers-reduced-motion: reduce)').matches`, no se registra nada.
- [ ] **Step 3: Abrir `herramientas_validar_relieve.html`.** Esperado: 3 `✓` en la consola.
- [ ] **Step 4: Comprobar en la app** a 2844 px: pasar el ratón rápido por el menú de Estudiar (más de 100 temas) y por el Temario. Esperado: nunca hay más de una tarjeta inclinada y no hay tirones. Comprobar también que el texto del tema no se inclina. A 390 px en modo táctil, deslizar la lista no inclina nada.

### Task 4: Vista de capas en Estudiar

**Files:**
- Modify: `assets/js/vistas/apuntes.js`: `abrir(k)` (líneas ~161-236). El cuerpo actual se reparte en capas.
- Modify: `assets/css/app.css`: bloque nuevo `/* ---------- capas del tema ---------- */` con `.capas`, `.capas__pila`, `.capa`, `.capas__puntos`, `.capa--atras` y `.capa--delante`.

**Interfaces:**
- Consumes: `Capas.construir`, `Capas.casoDe`, `Capas.pruebas` y `Capas.nivelInicial` (tarea 1); `.flota` (tarea 2); `Motor.registrar({qid, ok, elegida, ms, modo:'aprender'})`.
- Produces: la memoria `Almacen.datos().capas[k] = nivel` (objeto que se crea si falta, como `d.apuntes`).

- [ ] **Step 1: Renderizar las capas.**
  - La cabecera (`eyebrow` + `h1`) sigue fija arriba.
  - Debajo, `.capas` contiene `.capas__puntos` (un botón por capa, con `aria-label` igual al título) y `.capas__pila`.
  - Contenido de cada capa:
    - `esencial`: `ap.idea` en grande + la lista `recordar`.
    - `porque`: el `cuerpo` de hoy (secciones, FOCO, ALARMA) con su `nav.lectura__indice`.
    - `caso`: el texto de `casoDe` con la etiqueta "Caso del tema" o "Caso del banco de preguntas", según la fuente.
    - `prueba`: las preguntas de `Capas.pruebas`, más el `.lectura__pie` actual completo (leído, practicar, explicadas, siguiente) y `rematePie(ap)`.
  - Al pie de cada capa, salvo la última: botón "Bajar un nivel ↓". En todas menos la primera: "↑ Subir".
- [ ] **Step 2: Transición.** La capa que se va recibe `.capa--atras` (`translateZ(-260px) translateY(-40px)` y opacidad 0, como en la maqueta). La que entra viene desde `.capa--delante`. Duración .55s con `var(--salida)`. Con reduced-motion el cambio es inmediato. Al cambiar de capa, `scrollTo` al inicio de `.capas`.
- [ ] **Step 3: Preguntas en línea** del nivel 4. Se muestra el enunciado (y el `caso` si la pregunta lo tiene) con sus `ops` como botones. Al elegir: se marca la correcta y la elegida, se muestra `exp` (y `no[elegida]` si falló) y se llama a `Motor.registrar` con `modo:'aprender'`. Se responde una sola vez.
- [ ] **Step 4: Memoria y leído.** Al abrir, el nivel es `Capas.nivelInicial(d.capas?.[k], capas.length)`; cada cambio se guarda con `Almacen.guardar()`. Al llegar a la capa `prueba` (o a la última si no existe), se llama a `marcarLeido(k)` si no estaba leído y se muestra la tostada "Tema marcado como leído". El botón de desmarcar sigue funcionando.
- [ ] **Step 5: Mantener `seguirLectura()`** (el índice que marca la sección visible), que solo actúa dentro de la capa `porque`, y llamar a `Arturo.enganchar()` como hoy.
- [ ] **Step 6: Comprobar en el navegador**, a 390 y 2844 px:
  - Hipertensión arterial (4 capas).
  - Un tema sin preguntas propias (2 capas; buscarlo con `node -e` usando `Apuntes`/`Ruta`, o elegir uno con `preguntasDe` vacío).
  - Un tema de UNIRMIA.
  - Con la Ruta activa sobre un tema: el remate de Arturo aparece en el nivel 4 y su botón "Hacer las preguntas" funciona.
  - Recargar la página y reabrir el tema: vuelve a la capa guardada.
  - Sin desbordes horizontales.
- [ ] **Step 7: Ejecutar** `node herramientas_validar_capas.js` y `node herramientas_validar_ruta.js`. Esperado: los dos pasan.

### Task 5: Repaso visual de toda la app

**Files:**
- Create: `docs/superpowers/capturas/despues/*.png` (no se commitean si shael no quiere; mencionarlo)

- [ ] **Step 1: Capturar** inicio, temario, estudiar (menú y un tema), flashcards, medpractica, clínica, progreso, ajustes y un modal, en ENURMIA y en UNIRMIA, a 390 y 2844 px.
- [ ] **Step 2: En cada captura**, comprobar: sin desbordes (`scrollWidth <= innerWidth`), letras del mismo tamaño que en "antes", tarjetas de color legibles y botones que se hunden. Arreglar en `app.css` lo que falle y repetir la captura.
- [ ] **Step 3: Contarle a shael** qué cambió en cada pantalla, con 2 o 3 capturas antes/después, y esperar a su "commit".
