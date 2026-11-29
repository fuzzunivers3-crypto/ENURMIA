/* ============================================================
   PAGO CON PAYPAL (solo ENURMIA)
   Pinta el "ticket" de cobro (estilos en assets/css/pago.css) con los
   botones de PayPal (cuenta PayPal o tarjeta) y, cuando el estudiante
   aprueba, le pide a la funcion paypal-pago que cobre y active la
   membresia. El navegador nunca decide el precio ni activa nada: solo
   dice "quiero el plan X" y "ya aprobe la orden Y".

   Lo usan index.html (al crear la cuenta) y la pantalla de membresia
   vencida de la app. Necesita nube.js cargado antes.

     PagoPayPal.config()  -> {disponible, precios, preciosRD, modo}
     PagoPayPal.precargar()  -> adelanta funcion + script de PayPal
     PagoPayPal.panel(caja, {planes, inicial, alPagar})  -> true / false
       planes: ['mensual'] para un plan fijo, o varios para elegir.
       Devuelve false si PayPal no esta configurado o no carga: quien
       llama esconde el bloque y queda WhatsApp.
   ============================================================ */
const PagoPayPal = (() => {
  let cfg = null;      // promesa de la configuracion
  let sdk = null;      // promesa del script de PayPal

  const NOMBRE = { mensual:'1 mes', trimestral:'3 meses', semestral:'6 meses', anual:'12 meses' };
  const CORTO  = { mensual:'1 mes', trimestral:'3 meses', semestral:'6 meses', anual:'1 año' };
  const ORDEN  = ['mensual', 'trimestral', 'semestral', 'anual'];

  /* La configuracion (precios, client-id) casi nunca cambia: se guarda 10
     minutos en sessionStorage para que el ticket salga al instante en vez
     de esperar a que la funcion del servidor despierte (hasta 1,4 s). */
  const CLAVE_CFG = 'enurmia.paypal.cfg', VIDA_CFG = 10 * 60 * 1000;
  function config(){
    if (!cfg){
      try {
        const g = JSON.parse(sessionStorage.getItem(CLAVE_CFG) || 'null');
        if (g && g.c && Date.now() - g.t < VIDA_CFG) cfg = Promise.resolve(g.c);
      } catch (e) {}
    }
    if (!cfg){
      cfg = Nube.invocar('paypal-pago', { accion:'config' })
        .then(c => {
          c = (c && c.precios) ? c : { disponible:false };
          if (c.disponible) try { sessionStorage.setItem(CLAVE_CFG, JSON.stringify({ t: Date.now(), c })); } catch (e) {}
          return c;
        })
        .catch(() => { cfg = null; return { disponible:false }; });
    }
    return cfg;
  }

  /* Adelanta el trabajo lento (despertar la funcion y bajar el script de
     PayPal) mientras el estudiante todavia esta leyendo, para que al pulsar
     un plan los botones ya esten listos. No pinta nada. */
  function precargar(){
    return config().then(c => (c && c.disponible) ? cargarSdk(c.clientId).catch(() => null) : null);
  }

  function cargarSdk(clientId){
    if (!sdk){
      sdk = new Promise((ok, mal) => {
        const s = document.createElement('script');
        s.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(clientId) +
                /* es_DO: botones en espanol y la direccion de la tarjeta con
                   Republica Dominicana de entrada (con es_ES salia Espana;
                   es_XC y es_419 PayPal los rechaza y no carga nada). */
                '&currency=USD&intent=capture&components=buttons&locale=es_DO';
        s.onload = () => ok(window.paypal);
        s.onerror = () => { sdk = null; mal(new Error('sdk')); };
        document.head.appendChild(s);
      });
    }
    return sdk;
  }

  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const rd = n => 'RD$' + Number(n).toLocaleString('es-DO');

  const ICONO = {
    rayo:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></svg>',
    candado:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    tarjeta:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/></svg>'
  };

  function equivalencia(c, plan){
    const r = c.preciosRD && c.preciosRD[plan];
    if (!r) return 'Cobro en dólares. Tu banco lo pasa a pesos.';
    const lista = c.preciosRDLista && c.preciosRDLista[plan];
    return (lista && lista > r ? '<s>' + rd(lista) + '</s>' : '') +
           'Equivale a ' + rd(r) + '. Tu banco hace la conversión.';
  }

  function monto(usd){
    const [ent, dec] = Number(usd).toFixed(2).split('.');
    return '<small>US$</small><strong>' + ent + '</strong><em>.' + dec + '</em>';
  }

  async function panel(caja, { planes = ORDEN, inicial, alPagar } = {}){
    caja.innerHTML = '';
    const c = await config();
    if (!c.disponible || !c.precios) return false;
    planes = planes.filter(p => c.precios[p]);
    if (!planes.length) return false;
    let plan = planes.includes(inicial) ? inicial : planes[planes.length - 1];

    caja.innerHTML =
      '<section class="cobro" aria-label="Pagar con PayPal o tarjeta">' +
        '<div class="cobro__cabeza">' +
          '<div class="cobro__fila">' +
            '<div class="cobro__plan"><span>Membresía ENURMIA</span><b data-c="nombre"></b></div>' +
            '<span class="cobro__sello"><i></i>Se activa al momento</span>' +
          '</div>' +
          '<div class="cobro__monto" data-c="monto" aria-live="polite"></div>' +
          '<p class="cobro__equiv" data-c="equiv"></p>' +
        '</div>' +
        '<div class="cobro__troquel" aria-hidden="true"></div>' +
        '<div class="cobro__cuerpo">' +
          (planes.length > 1
            ? '<div class="cobro__planes" role="group" aria-label="Elige tu plan">' +
                planes.map(p => '<button type="button" data-plan="' + p + '" aria-pressed="false">' +
                  (p === 'anual' ? '<em>−20 %</em>' : '') +
                  '<span>' + esc(CORTO[p]) + '</span>' +
                  '<small>US$' + Number(c.precios[p]).toFixed(2) + '</small></button>').join('') +
              '</div>'
            : '') +
          '<div class="cobro__botones" data-c="botones"><div class="cobro__carga"></div></div>' +
          '<div class="cobro__espera" aria-hidden="true"><span></span>Confirmando tu pago con PayPal…</div>' +
          '<div class="cobro__aviso" data-c="aviso" role="status"></div>' +
          '<ul class="cobro__garantias">' +
            '<li>' + ICONO.rayo + '<span><b>Sin códigos ni esperas.</b> Entras a practicar en cuanto se confirma el pago.</span></li>' +
            '<li>' + ICONO.tarjeta + '<span>Con tu cuenta PayPal o con tarjeta Visa o Mastercard, sin crear cuenta.</span></li>' +
            '<li>' + ICONO.candado + '<span>El pago lo procesa PayPal. ENURMIA nunca ve los datos de tu tarjeta.</span></li>' +
          '</ul>' +
        '</div>' +
      '</section>';

    const $c = k => caja.querySelector('[data-c="' + k + '"]');
    const ticket = caja.querySelector('.cobro');
    const aviso = (texto, ok) => {
      $c('aviso').innerHTML = texto ? '<div class="aviso' + (ok ? ' aviso--ok' : '') + '">' + esc(texto) + '</div>' : '';
    };

    function pintarCabeza(animar){
      $c('nombre').textContent = NOMBRE[plan];
      const m = $c('monto');
      m.innerHTML = monto(c.precios[plan]);
      if (animar){ m.classList.remove('cambia'); void m.offsetWidth; m.classList.add('cambia'); }
      $c('equiv').innerHTML = equivalencia(c, plan);
      caja.querySelectorAll('.cobro__planes button').forEach(b =>
        b.setAttribute('aria-pressed', b.dataset.plan === plan ? 'true' : 'false'));
    }
    pintarCabeza(false);

    let pp;
    try { pp = await cargarSdk(c.clientId); } catch (e) { caja.innerHTML = ''; return false; }
    if (!pp || !pp.Buttons){ caja.innerHTML = ''; return false; }

    /* Los botones se pintan UNA vez. createOrder lee `plan` en el momento
       del clic, asi que cambiar de plan solo cambia la cabeza del ticket:
       antes se cerraban y se volvian a pintar los botones de PayPal en cada
       cambio y eso tardaba uno o dos segundos. */
    const procesando = si => ticket.classList.toggle('procesando', !!si);
    async function montarBotones(){
      const sitio = $c('botones');
      const b = pp.Buttons({
        style: { layout:'vertical', shape:'pill', color:'black', label:'pay', height:48, tagline:false },

        createOrder: async () => {
          aviso('');
          const r = await Nube.invocar('paypal-pago', { accion:'crear', plan });
          if (!r || !r.orden) throw new Error((r && r.error) || 'No se pudo iniciar el pago.');
          return r.orden;
        },

        onApprove: async (datos, acciones) => {
          procesando(true);
          let r;
          try { r = await Nube.invocar('paypal-pago', { accion:'capturar', orden: datos.orderID }); }
          catch (e) { procesando(false); return aviso('Se cortó la conexión al confirmar el pago. Recarga la página: si PayPal te cobró, tu membresía ya está activa.'); }
          procesando(false);
          // Tarjeta rechazada: PayPal deja elegir otro metodo sin empezar de cero.
          if (r && r.reintentar){ aviso(r.error); return acciones.restart(); }
          if (!r || !r.ok) return aviso((r && r.error) || 'No se pudo completar el pago.');
          ticket.classList.add('pagado');
          caja.querySelector('.cobro__sello').lastChild.textContent = 'Pago recibido';
          alPagar && alPagar(r);
        },

        onCancel: () => { procesando(false); aviso('Cancelaste el pago. No se te cobró nada.'); },
        onError: e => { procesando(false); aviso((e && e.message && !/^[A-Z_]+$/.test(e.message)) ? e.message
                            : 'PayPal tuvo un problema. No se te cobró nada; inténtalo de nuevo.'); }
      });
      if (!b.isEligible()) return false;
      await b.render(sitio);
      const carga = sitio.querySelector('.cobro__carga');
      if (carga) carga.remove();
      return true;
    }

    const planesEl = caja.querySelector('.cobro__planes');
    if (planesEl) planesEl.onclick = e => {
      const btn = e.target.closest('button[data-plan]');
      if (!btn || btn.dataset.plan === plan || ticket.classList.contains('pagado')) return;
      plan = btn.dataset.plan;
      aviso('');
      pintarCabeza(true);
    };

    const listo = await montarBotones();
    if (!listo){ caja.innerHTML = ''; return false; }
    return true;
  }

  return { config, precargar, panel };
})();
