/* Relieve: inclina en 3D la tarjeta que se pulsa con el dedo o el lapiz.
   - Con el raton ya NO se inclina nada (shael lo pidio el 29/11/2026): las
     tarjetas se quedan quietas al pasar el puntero.
   - Tactil/lapiz: solo al pulsar (4 grados, hundida), una tarjeta a la vez,
     y se suelta al levantar, cancelar o si la pagina se desplaza. En tarjetas
     grandes el angulo baja para que el borde no se mueva mas de ~40 px.
   - El texto (.texto), los campos, .sin-relieve, la vista de sesion y las
     capas apiladas (.capas__pila > .capa) nunca se inclinan.
   - prefers-reduced-motion: reduce -> no se registra nada. */
(function (global) {
  'use strict';

  var MAX_TOQUE = 4;    // grados al pulsar con el dedo
  var RETRASO_TOQUE = 70; // ms: si en ese tiempo hay scroll, no se llega a inclinar
  var BORDE = 40;       // px: lo maximo que puede desplazarse un borde al girar
  var PERSPECTIVA = 900; // px: la misma de perspective() en app.css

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

  // Angulo maximo (grados) para una tarjeta: el borde se hunde/acerca h*sen(a)
  // y, por la perspectiva, el lado cercano crece ~h*h*sen(a)/900. Los dos <= BORDE.
  function limite(carta, max) {
    var h = Math.max(carta.offsetWidth || 0, carta.offsetHeight || 0) / 2;
    if (!h) return max;
    var seno = (BORDE / h) * Math.min(1, PERSPECTIVA / h);
    if (seno >= 1) return max;
    return Math.min(max, Math.asin(seno) * 180 / Math.PI);
  }

  var actual = null;     // tarjeta inclinada ahora mismo
  var caja = null;       // su rectangulo SIN girar (medido antes de inclinar)
  var temporizador = 0;  // retraso del toque

  function soltar() {
    if (temporizador) { clearTimeout(temporizador); temporizador = 0; }
    if (!actual) return;
    actual.classList.remove('inclina', 'inclina--toque');
    actual.style.removeProperty('--rx');
    actual.style.removeProperty('--ry');
    actual = null;
    caja = null;
  }

  function inclinar(carta, ev, max, toque) {
    if (carta !== actual) {
      soltar();
      // Se mide ANTES de girar: es la caja que se usa para todo mientras dure.
      var m = carta.getBoundingClientRect();
      caja = { left: m.left, right: m.right, top: m.top, bottom: m.bottom, width: m.width, height: m.height };
      actual = carta;
      carta.classList.add('inclina');
    }
    if (toque) carta.classList.add('inclina--toque');
    var r = caja;
    if (!r || !r.width || !r.height) return;
    max = limite(carta, max);
    var x = (ev.clientX - r.left) / r.width - 0.5;   // -0.5 .. 0.5
    var y = (ev.clientY - r.top) / r.height - 0.5;
    x = Math.max(-0.5, Math.min(0.5, x));
    y = Math.max(-0.5, Math.min(0.5, y));
    carta.style.setProperty('--ry', (x * 2 * max).toFixed(2) + 'deg');
    carta.style.setProperty('--rx', (-y * 2 * max).toFixed(2) + 'deg');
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

  var iniciado = false;
  function iniciar() {
    if (iniciado) return;
    if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    iniciado = true;
    var pasivo = { passive: true };
    document.addEventListener('pointerdown', alPulsar, pasivo);
    document.addEventListener('pointerup', alSoltarPuntero, pasivo);
    document.addEventListener('pointercancel', alSoltarPuntero, pasivo);
    // Cualquier desplazamiento (en captura, tambien el de contenedores) suelta la tarjeta.
    document.addEventListener('scroll', function () { soltar(); }, { passive: true, capture: true });
    document.addEventListener('touchmove', function () { soltar(); }, pasivo);
    global.addEventListener('blur', soltar);
  }

  global.Relieve = { iniciar: iniciar, objetivo: objetivo, limite: limite };
  iniciar();
})(window);
