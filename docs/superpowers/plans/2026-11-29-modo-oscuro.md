# Modo oscuro — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Modo oscuro "C · Carbón neutro" en toda ENURMIA y UNIRMIA (más la página de entrada y privacidad). Por defecto sigue al dispositivo, con un selector en Ajustes y un botón 🌙/☀️ en la barra de arriba; el modo claro de hoy no cambia.

**Architecture:** Un script en línea en el `<head>` pone `data-tema` en `<html>` antes de pintar. `assets/js/tema.js` lleva la lógica pura (resolver y elegir) y la sincronización. Una hoja nueva, `assets/css/oscuro.css` (cargada la última), redefine los tokens y corrige cada color escrito a mano, todo bajo `:root[data-tema="oscuro"]`.

**Tech Stack:** JS y CSS a mano, sin dependencias. Las validaciones en Node siguen el estilo de `herramientas_validar_*.js`. Las capturas y auditorías se hacen con Playwright: los navegadores ya están en `%LOCALAPPDATA%\ms-playwright`, y `node_modules` va fuera del repo.

**Spec:** `docs/superpowers/specs/2026-11-29-modo-oscuro-design.md`

## Global Constraints

- El modo claro queda **idéntico**. Las capturas en claro de esta rama deben salir byte a byte iguales a las de `main` (mismo md5) en las mismas pantallas y tamaños. La única excepción aceptada es la barra superior, que lleva el botón 🌙 nuevo (desde la tarea 2).
- Todo lo del oscuro va bajo `:root[data-tema="oscuro"]` en `assets/css/oscuro.css`. La única excepción son los cambios en JS o HTML que no alteran el aspecto en claro.
- Paleta C de la maqueta:
  - fondo `#111113` con radial a `#1A1A1D`;
  - tarjeta `linear-gradient(145deg,#1D1D21,#18181B)` con borde `rgba(255,255,255,.06)`;
  - filo `inset 0 1px 0 rgba(255,255,255,.07)` y sombra `rgba(0,0,0,.55)`;
  - texto `#EDEDEF`, secundario `#9C9CA3` y lectura `#CFCFD4`;
  - acento `linear-gradient(150deg,#7A1426,#4A0812)`;
  - botón principal `#F3DDE0` sobre `#6E0F1F`;
  - progreso `#4E8C74`;
  - alarma `#E0707F` sobre `rgba(224,112,127,.08)`;
  - `theme-color` `#111113`.
- Contraste: ≥ 4,5:1 en texto normal y ≥ 3:1 en texto grande (≥ 24 px, o ≥ 18,66 px en negrita) y en iconos.
- Sin halos blancos en oscuro.
- Sin destello blanco al abrir: el `data-tema` se pone antes de que carguen las hojas de estilo.
- Preferencia: `localStorage['enurmia-tema']` ∈ `auto|claro|oscuro` (por defecto `auto`) y `datos.ajustes.tema` en la cuenta. Al iniciar sesión, la de la cuenta manda si existe.
- Letras al tamaño de siempre; nunca zoom.
- `prefers-reduced-motion` → sin fundido.
- Probar a 390 y 2844 px, en ENURMIA y UNIRMIA, en claro y en oscuro.
- Commits en una rama aparte. Nada entra en `main` ni se publica hasta que shael diga "commit".

## Review Focus

1. **Un estudiante con el teléfono en oscuro que abre por primera vez la página de entrada** (sin cuenta ni `localStorage`): debe verla en oscuro desde el primer cuadro. Lo prueba la tarea 1 (`Tema.resolver('auto', true) === 'oscuro'`) y la tarea 5 (captura del primer cuadro).
2. **La cuenta dice "oscuro" pero este navegador tiene "claro"** (dos dispositivos): al iniciar sesión gana la cuenta. Lo prueba la tarea 1 (`Tema.elegir`).
3. **Pantallas con colores puestos desde JS** (admin, duelo, índice, paneles, soporte): sin fondos blancos ni texto oscuro en oscuro. Lo comprueba la auditoría de contraste de la tarea 5.
4. **Dibujos SVG** (Arturo, medpractica, tubos): ninguna línea o relleno se pierde sobre el fondo oscuro. Se revisa a ojo en la tarea 4, con capturas.
5. **Cambiar el modo del sistema con la app abierta en Automático:** la app cambia sola. Se prueba en la tarea 2, emulando `prefers-color-scheme` con Playwright.

---

### Task 1: Núcleo del tema (script de cabecera + `tema.js` + hoja vacía)

**Files:**
- Create: `assets/js/tema.js`, `assets/css/oscuro.css` (de momento solo la cabecera de comentario), `herramientas_validar_tema.js`
- Modify: `app.html`, `index.html`, `privacidad.html`. En cada uno:
  - el script en línea del `<head>` va antes del primer `<link rel="stylesheet">`;
  - `<meta name="color-scheme" content="light dark">` y `<meta name="theme-color">`;
  - `<link rel="stylesheet" href="assets/css/oscuro.css">` después de todas las demás hojas;
  - `<script src="assets/js/tema.js">` antes de `app.js` (en app.html) o al final (en las otras).

**Interfaces:**
- Produces, en `window.Tema`:
  - `resolver(pref, sistemaOscuro:boolean) -> 'claro'|'oscuro'`: `auto` sigue al sistema y cualquier valor raro cuenta como `auto`.
  - `elegir(prefCuenta, prefLocal) -> pref`: gana la cuenta si es válida; si no, la local; si no, `'auto'`.
  - `actual() -> pref`, `aplicado() -> 'claro'|'oscuro'`.
  - `poner(pref)`: guarda en `localStorage`, aplica, actualiza `theme-color` y, si hay `Almacen.datos()`, guarda `ajustes.tema` con `Almacen.guardar()`.
  - `alternar()`: hace `poner(aplicado()==='oscuro'?'claro':'oscuro')`.
  - `sincronizarCuenta()`: aplica `elegir(datos.ajustes.tema, local)` y lo copia a `localStorage`.
- El script en línea solo hace `resolver` + `setAttribute('data-tema', …)` + `theme-color`, metido en un `try/catch` (si falla, se queda en claro).

- [ ] **Step 1: Escribir la validación que falla** (`herramientas_validar_tema.js`, que carga `assets/js/tema.js` en Node con `global.window`):
  - `resolver('auto',true)==='oscuro'`, `resolver('auto',false)==='claro'`, `resolver('oscuro',false)==='oscuro'`, `resolver('claro',true)==='claro'`, `resolver('xyz',true)==='oscuro'`;
  - `elegir('oscuro','claro')==='oscuro'`, `elegir(undefined,'claro')==='claro'`, `elegir('basura',undefined)==='auto'`.
- [ ] **Step 2: Ejecutar** `node herramientas_validar_tema.js`. Esperado: falla porque `tema.js` no existe.
- [ ] **Step 3: Implementar** `tema.js` (sin tocar el DOM fuera de `poner`/`aplicar`), el script de cabecera y los enlaces en las 3 páginas.
- [ ] **Step 4: Ejecutar** `node herramientas_validar_tema.js` (debe pasar) y `node herramientas_validar_capas.js` y `node herramientas_validar_ruta.js` (deben seguir pasando).
- [ ] **Step 5: Comprobar que el claro no cambia.** Con Playwright en claro (`colorScheme:'light'`), capturar inicio y estudiar a 390 y 2844 px desde esta rama (puerto 8791) y desde `main` (`C:/Users/shael/OneDrive/Desktop/ENURM`, puerto 8792, solo lectura). Los md5 deben ser iguales.
- [ ] **Step 6: Commit.**

### Task 2: Controles (Ajustes, botón de la barra y cuenta)

**Files:**
- Modify: `assets/js/vistas/paneles.js` (`ajustes()`, ~l. 911): una tarjeta nueva "Apariencia" con tres botones `chip`: Automático, Claro y Oscuro.
- Modify: `assets/js/app.js` (~l. 278): `<button class="icono" id="btnTema" aria-label="Cambiar a modo oscuro|claro">🌙|☀️</button>` antes de `#btnRachaTop`, y llamar a `Tema.sincronizarCuenta()` justo después de tener los datos de la sesión.
- Modify: `assets/js/almacen.js` (l. 70): añadir `tema:'auto'` a los ajustes por defecto, sin que los datos viejos sin `tema` fallen.
- Modify: `assets/css/app.css` → solo el fundido: `html.tema-cambiando *{transition:background-color .3s,color .3s,border-color .3s,box-shadow .3s}` dentro de `@media (prefers-reduced-motion:no-preference)`. `tema.js` pone esa clase unos 350 ms al cambiar. En claro no cambia nada visible.

**Interfaces:**
- Consumes: `Tema.poner`, `Tema.alternar`, `Tema.actual`, `Tema.aplicado` y `Tema.sincronizarCuenta` (tarea 1).

- [ ] **Step 1: Prueba que falla** (`herramientas_validar_tema.js`, nuevos casos con un `Almacen` falso): `Tema.poner('oscuro')` deja `datos.ajustes.tema==='oscuro'` y `localStorage['enurmia-tema']==='oscuro'`, y llama a `guardar` una vez. Con `ajustes.tema='claro'` y local `'oscuro'`, `sincronizarCuenta()` deja el local en `'claro'`.
- [ ] **Step 2: Ejecutar**: esperado que falle. **Step 3: Implementar** y **Step 4: ejecutar**: esperado que pase.
- [ ] **Step 5: Comprobar en el navegador:**
  - el selector de Ajustes marca la opción activa y cambia el modo al instante;
  - el botón alterna y su icono y `aria-label` se actualizan;
  - recargando se conserva;
  - en Automático, al emular `prefers-color-scheme: dark` y luego `light` con `page.emulateMedia`, el `data-tema` cambia sin recargar.
- [ ] **Step 6:** Volver a hacer el md5 del claro contra `main`. La barra lleva el botón nuevo, así que las capturas cambian por ese botón: se aceptan solo diferencias dentro del área de la barra superior. Medirlo recortando esa área, o comparando capturas de `#vista` sola. **Step 7: Commit.**

### Task 3: Tokens y componentes base en oscuro (`oscuro.css` ← `app.css`)

**Files:**
- Modify: `assets/css/oscuro.css`
- Create: `herramientas_validar_contraste.js`: lee una lista de pares (texto, fondo) declarada al principio del archivo con los valores de oscuro y falla si alguno no llega a 4,5:1 (o a 3:1 en los marcados como grandes).

**Interfaces:**
- Produces: en oscuro, todos los tokens de `app.css` redefinidos. Son `--hueso`, `--hueso-hondo`, `--papel`, `--tinta`, `--tinta-60`, `--tinta-40`, `--linea`, los `-luz`, `--relieve-*`, `--sombra-*` y `--sombra-flotante`, más las reglas para los colores escritos a mano en `app.css` (178 literales). Las tareas 4 y 5 usan estos tokens.

- [ ] **Step 1: Escribir `herramientas_validar_contraste.js`** con los pares de la paleta C:
  - `#EDEDEF`, `#9C9CA3` y `#CFCFD4` sobre `#1D1D21` y sobre `#111113`;
  - `#6E0F1F` sobre `#F3DDE0`;
  - `#E0707F` sobre `#18181B`;
  - el texto de cada variante `-luz` sobre su fondo oscuro.
  Ejecutarlo y ajustar los valores que no pasen. Esperado al final: `N pares, todos ≥ umbral`.
- [ ] **Step 2: Implementar los tokens y las reglas.** Para encontrar los literales: `grep -nE "#[0-9A-Fa-f]{3,8}|rgba?\(" assets/css/app.css`. Cada uno se cubre con un token ya redefinido o con una regla en `oscuro.css`. El relieve en oscuro usa filo y sombra negra, nunca `rgba(255,255,255,.9)` grande.
- [ ] **Step 3: Capturas en oscuro** de inicio, estudiar (menú y capas), temario, progreso, ajustes y un modal, a 390 y 2844 px, en `.superpowers/sdd/<plan>/capturas/oscuro-base/`. Revisarlas a ojo buscando halos, blancos sueltos y texto ilegible. Las clases que vienen de `juego.css`, `pago.css` o JS se quedan para la tarea 4.
- [ ] **Step 4:** md5 del claro contra `main`: debe ser igual. **Step 5: Commit.**

### Task 4: El resto (otras hojas, colores desde JS y dibujos)

**Files:**
- Modify: `assets/css/oscuro.css`, con secciones `/* juego.css */`, `/* pago.css */`, `/* acceso.css */`, `/* recorrido.css */` y `/* privacidad */` para los 159 + 75 + 37 + 3 literales y el `<style>` de `privacidad.html`.
- Modify: `assets/js/vistas/admin.js`, `duelo.js`, `indice.js`, `paneles.js` y `soporte.js`, donde haya colores escritos en estilos en línea (encontrarlos con `grep -nE "(background|color|border)[^;\"']*#[0-9A-Fa-f]{3,6}"`). El color se pasa a una clase o variable con el mismo valor en claro, y `oscuro.css` lo corrige.
- Modify: los SVG de `assets/js/arturo.js`, `vistas/medpractica.js` y `vistas/tubos.js`. Los colores de trazo y relleno que se pierden sobre oscuro pasan a `currentColor` o a una variable CSS con fallback del valor actual, y se corrigen en `oscuro.css`.

- [ ] **Step 1: Capturas "antes"** en oscuro, desde el estado de la tarea 3, de:
  - juego y desafío, y duelo;
  - pago (la pasarela de `index.html` y la pantalla de Membresía);
  - la página de entrada y el login;
  - privacidad;
  - admin (con un perfil local con rol admin, solo en `localStorage`);
  - índice y próximos (UNIRMIA);
  - soporte;
  - Arturo y su clase;
  - medpractica: cálculos, tubos, laboratorio, diagnóstico, emergencias y crónicas.
  Todo a 390 y 2844 px. Anotar cada fallo.
- [ ] **Step 2: Corregir** cada fallo anotado y ampliar los pares de `herramientas_validar_contraste.js` con los colores nuevos.
- [ ] **Step 3: Capturas "después"** de las mismas pantallas, revisarlas a ojo y ejecutar `node herramientas_validar_contraste.js`, que debe pasar.
- [ ] **Step 4:** md5 del claro contra `main` en esas mismas pantallas: debe ser igual (salvo la barra superior por el botón nuevo). **Step 5: Commit.**

### Task 5: Auditoría completa

**Files:**
- Create: un script de auditoría fuera del repo (en la carpeta del workspace) y capturas en `.superpowers/sdd/<plan>/capturas/auditoria/`.

- [ ] **Step 1: Auditoría automática.** En cada pantalla de la lista del spec ("Para quien lo construya"), en oscuro, ENURMIA y UNIRMIA, a 390 y 2844 px, un script en la página recorre los elementos visibles con texto. Calcula el contraste entre su `color` y el primer fondo opaco de sus ancestros (si el fondo es un degradado, usa su color más claro) y lista los que no llegan al umbral. Esperado: 0. Además, `scrollWidth <= innerWidth` y 0 errores de página.
- [ ] **Step 2: Primer cuadro.** Con `colorScheme:'dark'` y sin `localStorage`, abrir `index.html` y capturar con `page.screenshot` justo en `domcontentloaded`. Esperado: el fondo ya es oscuro, sin destello blanco.
- [ ] **Step 3: Claro idéntico.** md5 del claro contra `main` en las mismas pantallas (salvo la barra superior). Esperado: iguales.
- [ ] **Step 4: Arreglar** en `oscuro.css` lo que salga y repetir. **Commit.**
- [ ] **Step 5: Elegir** los 3 mejores pares claro/oscuro para enseñárselos a shael.
