/* ============================================================
   TEMA: claro / oscuro / automatico
   - La logica pura (resolver, elegir) no toca el navegador.
   - El script en linea del <head> hace lo minimo antes de pintar;
     aqui vive el resto: guardar, alternar y seguir al sistema.
   Preferencia: 'auto' | 'claro' | 'oscuro'.
     localStorage['enurmia-tema'] y datos.ajustes.tema (cuenta).
   ============================================================ */
(function () {
  const LLAVE = 'enurmia-tema';
  const VALIDAS = ['auto', 'claro', 'oscuro'];
  const COLOR_BARRA = { claro: '#FAF6F2', oscuro: '#111113' };

  function valida(p) { return VALIDAS.indexOf(p) >= 0; }

  /* 'auto' sigue al sistema; cualquier valor raro cuenta como 'auto'. */
  function resolver(pref, sistemaOscuro) {
    if (pref === 'claro') return 'claro';
    if (pref === 'oscuro') return 'oscuro';
    return sistemaOscuro ? 'oscuro' : 'claro';
  }

  /* Gana la cuenta si es valida; si no, la local; si no, 'auto'. */
  function elegir(prefCuenta, prefLocal) {
    if (valida(prefCuenta)) return prefCuenta;
    if (valida(prefLocal)) return prefLocal;
    return 'auto';
  }

  /* ---------- lo que sigue toca el navegador (con guardas) ---------- */
  function leerLocal() {
    try { return window.localStorage.getItem(LLAVE); } catch (e) { return null; }
  }
  function sistemaOscuro() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); }
    catch (e) { return false; }
  }

  function actual() {
    const p = leerLocal();
    return valida(p) ? p : 'auto';
  }
  function aplicado() {
    try {
      if (typeof document !== 'undefined') {
        const t = document.documentElement.getAttribute('data-tema');
        if (t === 'claro' || t === 'oscuro') return t;
      }
    } catch (e) {}
    return resolver(actual(), sistemaOscuro());
  }

  function aplicar(pref) {
    if (typeof document === 'undefined') return;
    const modo = resolver(pref, sistemaOscuro());
    const raiz = document.documentElement;
    raiz.setAttribute('data-tema', modo);
    const color = document.querySelector('meta[name="theme-color"]');
    if (color) color.setAttribute('content', COLOR_BARRA[modo]);
    const esquema = document.querySelector('meta[name="color-scheme"]');
    if (esquema) esquema.setAttribute('content', modo === 'oscuro' ? 'dark' : 'light');
    /* Avisa a quien pinte el modo (boton de la barra, selector de Ajustes). */
    try { document.dispatchEvent(new CustomEvent('tema', { detail: { pref: pref, modo: modo } })); } catch (e) {}
  }

  /* Fundido corto al cambiar a mano (el CSS lo anima solo con movimiento permitido). */
  let temporizador = null;
  function fundido() {
    try {
      if (typeof document === 'undefined') return;
      const raiz = document.documentElement;
      raiz.classList.add('tema-cambiando');
      clearTimeout(temporizador);
      temporizador = setTimeout(function () { raiz.classList.remove('tema-cambiando'); }, 350);
    } catch (e) {}
  }

  function poner(pref) {
    if (!valida(pref)) pref = 'auto';
    fundido();
    try { window.localStorage.setItem(LLAVE, pref); } catch (e) {}
    aplicar(pref);
    try {
      const A = window.Almacen;
      const d = A && A.datos && A.datos();
      if (d) {
        d.ajustes = d.ajustes || {};
        d.ajustes.tema = pref;
        A.guardar();
      }
    } catch (e) {}
  }

  function alternar() { poner(aplicado() === 'oscuro' ? 'claro' : 'oscuro'); }

  /* Al iniciar sesion: manda la preferencia de la cuenta y se copia a local. */
  function sincronizarCuenta() {
    let pref = actual();
    try {
      const A = window.Almacen;
      const d = A && A.datos && A.datos();
      const cuenta = d && d.ajustes && d.ajustes.tema;
      pref = elegir(cuenta, leerLocal());
      /* Sin preferencia en la cuenta: la local se copia a ella para seguirla a otros dispositivos. */
      if (d && !valida(cuenta) && valida(leerLocal())) {
        d.ajustes = d.ajustes || {};
        d.ajustes.tema = pref;
        A.guardar();
      }
    } catch (e) {}
    try { window.localStorage.setItem(LLAVE, pref); } catch (e) {}
    aplicar(pref);
  }

  /* En automatico, si el dispositivo cambia de modo, la pagina lo sigue. */
  try {
    if (window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const alCambiar = function () { if (actual() === 'auto') aplicar('auto'); };
      if (mq.addEventListener) mq.addEventListener('change', alCambiar);
      else if (mq.addListener) mq.addListener(alCambiar);
    }
  } catch (e) {}

  window.Tema = { resolver, elegir, actual, aplicado, poner, alternar, sincronizarCuenta };
})();
