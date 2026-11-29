/* Relieve: inclina en 3D la tarjeta que esta bajo el puntero.
   - Maximo 7 grados; solo UNA tarjeta inclinada a la vez.
   - Raton: sigue al puntero. Tactil/lapiz: solo al pulsar (4 grados, hundida)
     y se suelta al levantar, cancelar o si la pagina se desplaza.
   - El texto (.texto), los campos, .sin-relieve, la vista de sesion y las
     capas apiladas (.capas__pila > .capa) nunca se inclinan.
   - prefers-reduced-motion: reduce -> no se registra nada. */
(function (global) {
  'use strict';

  var MAX = 7;          // grados maximos con raton
  var MAX_TOQUE = 4;    // grados al pulsar con el dedo
  var RETRASO_TOQUE = 70; // ms: si en ese tiempo hay scroll, no se llega a inclinar

  var CANDIDATA = '.card, .metrica, .item-lista, .apunte, .hoja';
  var EXCLUIDO = '.texto, .sin-relieve, input, textarea, select, .sesion';
  var CAPA = '.capas__pila > .capa';

  // Devuelve la tarjeta inclinable mas cercana a `el`, o null.
  function objetivo(el) {
    if (el && el.nodeType === 3) el = el.parentElement;
    if (!el || el.nodeType !== 1 || !el.closest) return null;
    if (el.closest(EXCLUIDO)) return null;
    var carta = el.closest(CANDIDATA);
    if (!carta) return null;
    // Una capa apilada se anima con su propio transform; una card DENTRO si puede.
    if (carta.matches(CAPA)) return null;
    if (el.matches(CAPA)) return null;
    return carta;
  }

  var actual = null;     // tarjeta inclinada ahora mismo
  var ultimo = null;     // ultimo evento de puntero pendiente
  var cuadro = 0;        // id de requestAnimationFrame
  var temporizador = 0;  // retraso del toque

  function soltar() {
    if (temporizador) { clearTimeout(temporizador); temporizador = 0; }
    ultimo = null;
    if (!actual) return;
    actual.classList.remove('inclina', 'inclina--toque');
    actual.style.removeProperty('--rx');
    actual.style.removeProperty('--ry');
    actual = null;
  }

  function inclinar(carta, ev, max, toque) {
    if (carta !== actual) {
      soltar();
      actual = carta;
      carta.classList.add('inclina');
    }
    if (toque) carta.classList.add('inclina--toque');
    var r = carta.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var x = (ev.clientX - r.left) / r.width - 0.5;   // -0.5 .. 0.5
    var y = (ev.clientY - r.top) / r.height - 0.5;
    x = Math.max(-0.5, Math.min(0.5, x));
    y = Math.max(-0.5, Math.min(0.5, y));
    carta.style.setProperty('--ry', (x * 2 * max).toFixed(2) + 'deg');
    carta.style.setProperty('--rx', (-y * 2 * max).toFixed(2) + 'deg');
  }

  function alCuadro() {
    cuadro = 0;
    var ev = ultimo;
    if (!ev) return;
    var carta = objetivo(ev.target);
    if (!carta) { soltar(); return; }
    inclinar(carta, ev, MAX, false);
  }

  function alMoverRaton(ev) {
    if (ev.pointerType !== 'mouse') return;
    ultimo = { target: ev.target, clientX: ev.clientX, clientY: ev.clientY };
    if (!cuadro) cuadro = requestAnimationFrame(alCuadro);
  }

  function alPulsar(ev) {
    if (ev.pointerType !== 'touch' && ev.pointerType !== 'pen') return;
    var copia = { target: ev.target, clientX: ev.clientX, clientY: ev.clientY };
    var carta = objetivo(copia.target);
    soltar();
    if (!carta) return;
    // Pequeno retraso: si el gesto es un scroll, llega pointercancel/scroll antes.
    temporizador = setTimeout(function () {
      temporizador = 0;
      inclinar(carta, copia, MAX_TOQUE, true);
    }, RETRASO_TOQUE);
  }

  function alSoltarPuntero(ev) {
    if (ev && ev.pointerType === 'mouse') return;
    soltar();
  }

  function alSalir(ev) {
    // El raton salio de la ventana.
    if (!ev.relatedTarget) soltar();
  }

  var iniciado = false;
  function iniciar() {
    if (iniciado) return;
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    iniciado = true;
    var pasivo = { passive: true };
    document.addEventListener('pointermove', alMoverRaton, pasivo);
    document.addEventListener('pointerdown', alPulsar, pasivo);
    document.addEventListener('pointerup', alSoltarPuntero, pasivo);
    document.addEventListener('pointercancel', alSoltarPuntero, pasivo);
    document.addEventListener('mouseout', alSalir, pasivo);
    // Cualquier desplazamiento (en captura, tambien el de contenedores) suelta la tarjeta.
    document.addEventListener('scroll', function () { soltar(); }, { passive: true, capture: true });
    document.addEventListener('touchmove', function () { soltar(); }, pasivo);
    global.addEventListener('blur', soltar);
  }

  global.Relieve = { iniciar: iniciar, objetivo: objetivo };
  iniciar();
})(window);
