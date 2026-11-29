/* ============================================================
   ESTUDIAR — los temas explicados para leer, no para consultar
   Cada tema es un texto seguido, con tres marcas que siempre
   responden a la misma pregunta:
     FOCO      qué decide la conducta en este paciente
     ALARMA    qué no se puede pasar por alto
     RECORDAR  lo que hay que llevarse a la cabeza
   ============================================================ */
window.Apuntes = (function () {

  const esc = UI.esc;
  function V(){ return document.getElementById('vista'); }
  let filtro = null;
  let observador = null;

  /* ---------- datos ---------- */
  /* Los apuntes de UNIRMIA llevan `programa:'unirm'`; los de ENURMIA no
     llevan nada, igual que en el banco y en las tarjetas. Un estudiante de
     ciencias basicas no tiene que tropezarse con un apunte de crisis
     hipertensiva, ni al reves. */
  function todos(){
    const prog = Almacen.programa();
    const todo = window.APUNTES || {};
    const activas = prog === 'unirm' ? Almacen.materiasUnirm() : null;
    const out = {};
    Object.keys(todo).forEach(k => {
      const a = todo[k];
      const suyo = (a.programa === 'unirm');
      if (prog === 'unirm' ? suyo : !suyo){
        if (activas && activas.indexOf(a.bloque) < 0) return;
        out[k] = a;
      }
    });
    return out;
  }
  function lista(){ return Object.keys(todos()).map(k => Object.assign({ k }, todos()[k])); }

  function leidos(){
    const d = Almacen.datos();
    if (!d) return {};
    if (!d.apuntes) d.apuntes = {};
    return d.apuntes;
  }
  function marcarLeido(k){
    const d = Almacen.datos(); if (!d) return;
    if (!d.apuntes) d.apuntes = {};
    d.apuntes[k] = Date.now();
    Almacen.guardar();
  }
  function quitarLeido(k){
    const d = Almacen.datos(); if (!d) return;
    if (d.apuntes) delete d.apuntes[k];
    Almacen.guardar();
  }

  /* ---------- enlace con el banco de preguntas ---------- */
  function norm(s){
    return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }
  function preguntasDe(ap){
    /* Si el tema esta en el Temario, las mismas que usa Arturo: solo las
       propias del tema, sin las que solo lo mencionan de pasada. */
    if (window.Ruta && Ruta.temaPorNombre(ap.tema)) return Ruta.preguntasDe(ap.tema);
    const ks = (ap.claves || []).map(norm).filter(Boolean);
    if (!ks.length) return [];
    return Motor.bancoActivo().filter(q => {
      const t = norm([q.enunciado, q.caso, q.tema, q.sub, q.clave, q.exp, (q.tags || []).join(' ')].join(' '));
      return ks.some(x => t.indexOf(x) >= 0);
    });
  }

  /* ============================================================
     MENÚ
     ============================================================ */
  function menu(){
    const L = lista();
    if (!L.length){
      V().innerHTML = '<div class="encabezado"><h1>Estudiar</h1>' +
        '<p>Todavía no hay temas escritos.</p></div>';
      return;
    }

    const ls = leidos();
    const bloques = {};
    L.forEach(a => { (bloques[a.bloque] = bloques[a.bloque] || []).push(a); });
    const nombres = Object.keys(bloques);
    const total = L.length;
    const hechos = L.filter(a => ls[a.k]).length;
    const pct = Math.round(hechos / total * 100);
    const minutos = L.filter(a => !ls[a.k]).reduce((s, a) => s + (a.min || 6), 0);

    const secciones = nombres
      .filter(b => !filtro || b === filtro)
      .map(b => {
        const arr = bloques[b];
        const listos = arr.filter(a => ls[a.k]).length;
        return '<div style="margin-bottom:26px">' +
          '<div class="row-b" style="margin-bottom:12px">' +
            '<span class="eyebrow">' + esc(b) + '</span>' +
            '<span class="mono" style="font-size:11.5px;color:var(--tinta-40)">' +
              listos + ' de ' + arr.length + ' leídos</span>' +
          '</div>' +
          '<div class="apuntes-rejilla">' +
            arr.map(a =>
              '<button class="apunte' + (ls[a.k] ? ' apunte--leido' : '') + '" data-ap="' + esc(a.k) + '">' +
                '<span class="apunte__t">' + esc(a.tema) + '</span>' +
                '<span class="apunte__idea">' + esc(a.idea) + '</span>' +
                '<span class="apunte__pie">' + (a.min || 6) + ' min' +
                  (ls[a.k] ? ' · leído' : '') + '</span>' +
              '</button>').join('') +
          '</div></div>';
      }).join('');

    V().innerHTML =
    '<div class="escalona">' +
      '<div class="encabezado"><p class="eyebrow">Estudiar</p>' +
      '<h1>Los temas, explicados</h1>' +
      '<p>Aquí no hay preguntas: hay texto para leer. ' + (Almacen.programa() === 'unirm' ? 'Cada tema está escrito para que entiendas el mecanismo, no para que te lo aprendas de memoria.' : 'Cada tema está escrito para que entiendas cómo se presenta el paciente, cómo se confirma el diagnóstico y qué decide la conducta.') + ' Si tienes poco tiempo, el bloque negro del final es lo que hay que llevarse.</p></div>' +

      '<div class="rejilla rejilla--4" style="margin-bottom:18px">' +
        '<div class="metrica"><b>' + total + '</b><span>Temas escritos</span></div>' +
        '<div class="metrica"><b>' + hechos + '</b><span>Ya leídos</span>' +
          '<span class="delta ' + (pct >= 50 ? 'delta--sube' : 'delta--baja') + '">' + pct + '%</span></div>' +
        '<div class="metrica"><b>' + Math.round(minutos / 60 * 10) / 10 + ' h</b><span>Lectura pendiente</span></div>' +
        '<div class="metrica"><b>' + nombres.length + '</b><span>Bloques</span></div>' +
      '</div>' +

      '<div class="card" style="margin-bottom:18px">' +
        '<div class="row-b" style="margin-bottom:8px"><span class="eyebrow">Avance de lectura</span>' +
        '<span class="mono">' + hechos + ' / ' + total + '</span></div>' + UI.barra(pct) +
      '</div>' +

      '<div class="filtros">' +
        '<button class="chip' + (filtro ? '' : ' chip--sangria') + '" data-f="">Todos</button>' +
        nombres.map(b => '<button class="chip' + (filtro === b ? ' chip--sangria' : '') +
          '" data-f="' + esc(b) + '">' + esc(b) + '</button>').join('') +
      '</div>' +

      secciones +
    '</div>';

    UI.$$('[data-ap]').forEach(b => b.onclick = () => abrir(b.dataset.ap));
    UI.$$('[data-f]').forEach(b => b.onclick = () => { filtro = b.dataset.f || null; menu(); });
  }

  /* ============================================================
     LECTURA DE UN TEMA
     ============================================================ */
  /* Arturo remata la lectura solo si este es el tema que esta
     acompanando: leer un apunte suelto desde el indice no tiene por que
     arrastrarte al recorrido. */
  function rematePie(ap){
    if (!window.Ruta || !Ruta.activa() || !window.Arturo) return '';
    const h = Ruta.hilo();
    if (!h || h.tema !== ap.tema) return '';
    return '<div style="margin-top:16px">' +
      Arturo.barra({ frase: Arturo.frase('cierraLectura', { tema: ap.tema }),
                     boton: 'Hacer las preguntas', accion: 'cerrarLectura' }) +
      '</div>';
  }

  /* Cada tema se baja por capas (ver assets/js/capas.js): lo esencial,
     el porqué, un caso real y ponte a prueba. La cabecera queda arriba y
     los puntos de la izquierda saltan a cualquier nivel. */
  const LETRAS = ['A','B','C','D','E','F','G','H'];
  let capaActual = null; // { k, capas, i, pruebas, t0 } del tema abierto

  function memoriaCapas(){
    const d = Almacen.datos(); if (!d) return null;
    if (!d.capas) d.capas = {};
    return d.capas;
  }
  function sinMovimiento(){
    return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function abrir(k){
    const ap = todos()[k];
    if (!ap) return UI.tostada('Ese tema todavía no está escrito', 'mal');

    const yaLeido = !!leidos()[k];
    const qs = preguntasDe(ap);
    const explicadas = qs.filter(q => q.exp);
    const caso = Capas.casoDe(ap, qs);
    const pruebas = Capas.pruebas(qs, caso ? caso.qid : null);
    const capas = Capas.construir(ap, qs);
    const mem = memoriaCapas();
    const nivel = Capas.nivelInicial(mem ? mem[k] : undefined, capas.length);

    const cuerpo = (ap.secciones || []).map((s, i) =>
      '<h2 id="s' + i + '">' + esc(s.t) + '</h2>' +
      s.p.map(par => '<p>' + resaltar(par) + '</p>').join('') +
      (s.foco ? caja('foco', 'Lo que decide la conducta', s.foco) : '') +
      (s.alarma ? caja('alarma', 'No se puede pasar por alto', s.alarma) : '')
    ).join('');

    const indice = (ap.secciones || []).map((s, i) =>
      '<a href="#s' + i + '" data-ir="s' + i + '">' + esc(s.t) + '</a>').join('');

    const pie =
      '<div class="lectura__pie">' +
        '<div class="row wrap" style="gap:8px">' +
          '<button class="btn btn--sm' + (yaLeido ? ' btn--fantasma' : '') + '" id="leido">' +
            (yaLeido ? '✓ Leído — desmarcar' : 'Marcar como leído') + '</button>' +
          (qs.length ? '<button class="btn btn--sm btn--fantasma" id="practicar">Practicar el tema (' + qs.length + ')</button>' : '') +
          (explicadas.length ? '<button class="btn btn--sm btn--fantasma" id="explicadas">Solo las explicadas (' + explicadas.length + ')</button>' : '') +
          (ap.sigue ? '<button class="btn btn--sm btn--fantasma" data-ap="' + esc(ap.sigue) + '">Siguiente tema →</button>' : '') +
        '</div>' +
        (qs.length ? '' : '<p class="muted" style="margin-top:10px;font-size:12.5px">Este tema todavía no tiene preguntas enlazadas.</p>') +
        rematePie(ap) +
      '</div>';

    const contenido = {
      esencial: () =>
        '<div class="capa__esencial">' +
        '<p class="capa__idea">' + esc(ap.idea) + '</p>' +
        '<div class="recordar" id="recordar">' +
          '<div class="recordar__t">▸ Para llevarse</div><ul>' +
          (ap.recordar || []).map(x => '<li>' + resaltar(x) + '</li>').join('') +
          '</ul></div></div>',
      porque: () =>
        '<div class="lectura">' +
          '<nav class="lectura__indice">' + indice + '</nav>' +
          '<article class="texto">' + cuerpo +
            (ap.ref ? '<p class="fuente">' + esc(ap.ref) + '</p>' : '') +
          '</article>' +
        '</div>',
      caso: () =>
        '<p class="eyebrow" style="margin-bottom:10px">' +
          (caso.fuente === 'propio' ? 'Caso del tema' : 'Caso del banco de preguntas') + '</p>' +
        '<p class="capa__caso">' + (caso.fuente === 'propio' ? resaltar(caso.texto) : esc(caso.texto)) + '</p>' +
        '<p class="capa__nota">Antes de bajar: ¿qué harías tú con este paciente?</p>',
      prueba: () => pruebas.length ? '<div class="pruebas">' + pruebas.map(pintarPrueba).join('') + '</div>' : ''
    };

    const ultima = capas.length - 1;
    const pila = capas.map((c, i) =>
      '<section class="capa" data-capa="' + c.id + '" data-i="' + i + '" aria-label="' + esc(c.titulo) + '"' +
        (i === nivel ? '' : ' hidden') + '>' +
        '<p class="eyebrow capa__nivel" tabindex="-1">Nivel ' + (i + 1) + ' de ' + capas.length + ' · <b>' + esc(c.titulo) + '</b></p>' +
        contenido[c.id]() +
        (i === ultima ? pie : '') +
        '<div class="capa__mover">' +
          (i > 0 ? '<button class="btn btn--sm btn--fantasma" data-mover="-1">↑ Subir</button>' : '') +
          (i < ultima ? '<button class="btn btn--sm capa__bajar" data-mover="1">Bajar un nivel ↓</button>' : '') +
        '</div>' +
      '</section>').join('');

    V().innerHTML =
    '<div class="escalona">' +
      '<button class="btn btn--sm btn--fantasma" id="volver" style="margin-bottom:14px">← Todos los temas</button>' +

      '<div class="encabezado" style="margin-bottom:20px">' +
        '<p class="eyebrow">' + esc(ap.bloque) + ' · ' + (ap.min || 6) + ' min de lectura</p>' +
        '<h1>' + esc(ap.tema) + '</h1>' +
      '</div>' +

      '<div class="capas" id="capas">' +
        '<nav class="capas__puntos" aria-label="Niveles del tema">' +
          capas.map((c, i) =>
            '<button class="capas__punto" data-nivel="' + i + '" aria-label="' + esc(c.titulo) +
            '" title="' + esc(c.titulo) + '"></button>').join('') +
        '</nav>' +
        '<div class="capas__pila">' + pila + '</div>' +
      '</div>' +
    '</div>';

    capaActual = { k, capas, i: nivel, pruebas, t0: Date.now() };
    marcarPuntos();

    document.getElementById('volver').onclick = () => menu();
    document.getElementById('leido').onclick = () => {
      if (leidos()[k]){ quitarLeido(k); UI.tostada('Desmarcado'); }
      else { marcarLeido(k); UI.tostada('Tema marcado como leído', 'ok'); }
      pintarLeido(k);
    };
    const bp = document.getElementById('practicar');
    if (bp) bp.onclick = () => lanzar(qs, ap.tema);
    const be = document.getElementById('explicadas');
    if (be) be.onclick = () => lanzar(explicadas, ap.tema);
    UI.$$('[data-ap]').forEach(b => b.onclick = () => { window.scrollTo(0, 0); abrir(b.dataset.ap); });

    UI.$$('[data-mover]').forEach(b => b.onclick = () => irA(capaActual.i + Number(b.dataset.mover)));
    UI.$$('[data-nivel]').forEach(b => b.onclick = () => irA(Number(b.dataset.nivel)));
    UI.$$('[data-resp]').forEach(b => b.onclick = () => responder(b));

    // índice: desplazamiento suave y marca de la sección visible
    UI.$$('[data-ir]').forEach(a => a.onclick = e => {
      e.preventDefault();
      const el = document.getElementById(a.dataset.ir);
      if (el) el.scrollIntoView({ behavior: sinMovimiento() ? 'auto' : 'smooth', block:'start' });
    });
    seguirLectura();
    if (window.Arturo) Arturo.enganchar();
    window.scrollTo(0, 0);
  }

  function pintarLeido(k){
    const b = document.getElementById('leido'); if (!b) return;
    const si = !!leidos()[k];
    b.classList.toggle('btn--fantasma', si);
    b.textContent = si ? '✓ Leído — desmarcar' : 'Marcar como leído';
  }

  function marcarPuntos(){
    const c = capaActual; if (!c) return;
    UI.$$('[data-nivel]').forEach(b => {
      const n = Number(b.dataset.nivel);
      b.classList.toggle('act', n === c.i);
      b.classList.toggle('hecho', n < c.i);
      if (n === c.i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    const pila = document.querySelector('.capas__pila');
    if (pila) pila.dataset.detras = String(Math.min(c.i, 3));
  }

  const CLASES_PASO = ['capa--saliendo', 'capa--atras', 'capa--delante'];
  function limpiarCapa(el, oculta){
    clearTimeout(el._fin);
    el.classList.remove.apply(el.classList, CLASES_PASO);
    el.hidden = !!oculta;
  }

  /* Cambiar de capa: al bajar, la que se va se hunde hacia atrás y la que
     llega sube desde delante; al subir, el camino contrario. */
  function irA(n){
    const c = capaActual; if (!c) return;
    if (n < 0 || n >= c.capas.length || n === c.i) return;
    const capasEl = document.getElementById('capas'); if (!capasEl) return;
    const sale = capasEl.querySelector('.capa[data-i="' + c.i + '"]');
    const entra = capasEl.querySelector('.capa[data-i="' + n + '"]');
    if (!sale || !entra) return;
    const baja = n > c.i;
    c.i = n;

    const mem = memoriaCapas();
    if (mem){ mem[c.k] = n; Almacen.guardar(); }

    // Ninguna otra capa se queda a medias de una transición anterior
    UI.$$('.capas__pila > .capa').forEach(el => { if (el !== entra && el !== sale) limpiarCapa(el, true); });

    if (sinMovimiento()){
      limpiarCapa(sale, true);
      limpiarCapa(entra, false);
    } else {
      const fuera = baja ? 'capa--atras' : 'capa--delante';
      const desde = baja ? 'capa--delante' : 'capa--atras';
      limpiarCapa(sale, false);
      sale.classList.add('capa--saliendo');
      limpiarCapa(entra, false);
      entra.classList.add(desde);
      void entra.offsetWidth; // fija el punto de partida antes de animar
      requestAnimationFrame(() => {
        sale.classList.add(fuera);
        entra.classList.remove(desde);
      });
      sale._fin = setTimeout(() => limpiarCapa(sale, true), 600);
    }
    marcarPuntos();

    // Volver al inicio de las capas si ya se había bajado más allá
    const arriba = capasEl.getBoundingClientRect().top + window.scrollY - 90;
    if (window.scrollY > arriba) window.scrollTo({ top: Math.max(0, arriba), behavior: sinMovimiento() ? 'auto' : 'smooth' });
    // El boton pulsado queda oculto con la capa que se va: el foco pasa al
    // titulo del nivel que llega (sin desplazar, que ya se hizo arriba).
    const nivelEl = entra.querySelector('.capa__nivel');
    if (nivelEl) { try { nivelEl.focus({ preventScroll: true }); } catch (e) { nivelEl.focus(); } }

    if (c.capas[n].id === 'prueba') c.t0 = Date.now();
    // Llegar al último nivel es haber leído el tema (se puede desmarcar)
    if (n === c.capas.length - 1 && !leidos()[c.k]){
      marcarLeido(c.k);
      pintarLeido(c.k);
      UI.tostada('Tema marcado como leído', 'ok');
    }
  }

  /* ---------- ponte a prueba: preguntas en línea ---------- */
  function pintarPrueba(q, j){
    return '<div class="prueba" data-q="' + j + '">' +
      (q.caso ? '<p class="prueba__caso">' + esc(q.caso) + '</p>' : '') +
      '<p class="prueba__enunciado">' + esc(q.enunciado) + '</p>' +
      '<div class="opciones">' +
        q.ops.map((o, i) =>
          '<button class="opcion" data-resp="' + i + '">' +
            '<span class="opcion__letra">' + (LETRAS[i] || i + 1) + '</span>' +
            '<span class="opcion__texto">' + esc(o) + '</span></button>').join('') +
      '</div>' +
    '</div>';
  }

  const DIA_MS = 24 * 60 * 60 * 1000;
  function yaRespondidaHoy(qid){
    const d = Almacen.datos();
    const rs = (d && d.respuestas) || [];
    const desde = Date.now() - DIA_MS;
    for (let i = rs.length - 1; i >= 0; i--){
      const r = rs[i];
      if (r && r.qid === qid && r.modo === 'aprender' && r.fecha >= desde) return true;
    }
    return false;
  }

  /* Se responde una sola vez: se marca la correcta y la elegida, se
     explica y queda en el historial como modo aprender. */
  function responder(boton){
    const c = capaActual; if (!c) return;
    const caja = boton.closest('.prueba'); if (!caja || caja.dataset.hecha) return;
    const q = c.pruebas[Number(caja.dataset.q)]; if (!q) return;
    const elegida = Number(boton.dataset.resp);
    const ok = elegida === q.ok;
    caja.dataset.hecha = '1';

    caja.querySelectorAll('[data-resp]').forEach(b => {
      const i = Number(b.dataset.resp);
      b.disabled = true;
      if (i === q.ok) b.classList.add('correcta');
      else if (i === elegida) b.classList.add('incorrecta');
      else b.classList.add('apagada');
    });

    const L = i => LETRAS[i] || String(i + 1);
    const porQueNo = !ok && q.no && q.no[elegida];
    caja.insertAdjacentHTML('beforeend',
      '<div class="explica">' +
        '<div class="veredicto veredicto--' + (ok ? 'ok' : 'mal') + '">' +
          '<span class="veredicto__sello">' + (ok ? '✓' : '✕') + '</span>' +
          '<span><b>' + (ok ? 'Correcto' : 'Incorrecto') + '</b>' +
          '<small>' + (ok ? 'Respuesta ' + L(q.ok) : 'Tu respuesta: ' + L(elegida) + ' · Correcta: ' + L(q.ok)) + '</small></span></div>' +
        (q.exp
          ? '<div class="bloque bloque--porque"><span class="eyebrow">Por qué ' + L(q.ok) + ' es la correcta</span><p>' + resaltar(q.exp) + '</p></div>'
          : '<div class="bloque bloque--porque"><span class="eyebrow">Respuesta correcta</span><p>' +
            L(q.ok) + '. ' + esc(q.ops[q.ok]) + '</p></div>') +
        (porQueNo ? '<div class="bloque bloque--trampa"><span class="eyebrow">Por qué no la ' + L(elegida) + '</span><p>' + esc(q.no[elegida]) + '</p></div>' : '') +
      '</div>');

    // Volver a abrir el tema no cuenta otra vez: si ya hay una respuesta de esta
    // pregunta en modo aprender en las ultimas 24 h, solo se muestra la explicacion.
    if (!yaRespondidaHoy(q.id))
      Motor.registrar({ qid: q.id, ok, elegida, ms: Date.now() - (c.t0 || Date.now()), modo:'aprender' });
    c.t0 = Date.now();
    if (Motor.revisarMedallas) Motor.revisarMedallas().forEach(m => UI.tostada(m.em + ' Medalla: ' + m.nombre, 'ok'));
  }

  /* Marca en el índice la sección que se está leyendo (solo en la capa
     del porqué, que es la que tiene índice) */
  function seguirLectura(){
    if (observador) observador.disconnect();
    const enlaces = UI.$$('.capa[data-capa="porque"] [data-ir]');
    if (!enlaces.length || !window.IntersectionObserver) return;
    observador = new IntersectionObserver(entradas => {
      entradas.forEach(en => {
        if (!en.isIntersecting) return;
        enlaces.forEach(a => a.classList.toggle('act', a.dataset.ir === en.target.id));
      });
    }, { rootMargin:'-90px 0px -70% 0px' });
    enlaces.forEach(a => {
      const el = document.getElementById(a.dataset.ir);
      if (el) observador.observe(el);
    });
  }

  function caja(clase, titulo, items){
    return '<div class="' + clase + '">' +
      '<div class="' + clase + '__t">▸ ' + esc(titulo) + '</div><ul>' +
      items.map(x => '<li>' + resaltar(x) + '</li>').join('') + '</ul></div>';
  }

  /* *negrita* y _énfasis_ sobre texto ya escapado */
  function resaltar(s){
    return esc(s)
      .replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
      .replace(/_([^_]+)_/g, '<em>$1</em>');
  }

  function lanzar(preguntas, titulo){
    if (!preguntas.length) return UI.tostada('No hay preguntas de este tema', 'mal');
    const orden = preguntas.slice().sort((a, b) => (b.exp ? 1 : 0) - (a.exp ? 1 : 0));
    const n = Math.min(20, orden.length);
    Sesion.iniciar({ modo:'aprender', titulo: titulo,
      preguntas: orden.slice(0, n).sort(() => Math.random() - 0.5) });
  }

  /* Para que el Temario pueda saltar al texto de un tema */
  function claveDeTema(nombreTema){
    const L = lista();
    const hit = L.find(a => a.tema === nombreTema);
    return hit ? hit.k : null;
  }

  return { menu, abrir, claveDeTema, preguntasDe, marcarLeido };
})();
