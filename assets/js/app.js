/* ============================================================
   APP — armazon, navegacion y arranque
   ============================================================ */
window.App = (function () {

  const esc = UI.esc;

  /* Todas las pantallas que existen. Cada programa arma su menu con las
     que le sirven: no es lo mismo preparar una oposicion que aprobar un
     cuatrimestre, y forzar el mismo orden a los dos seria comodo para mi
     y malo para ellos. */
  const PANTALLAS = {
    inicio:      { em:'🏠', nombre:'Inicio',         ver: p => Vistas.inicio(p) },
    ruta:        { em:'👨‍⚕️', nombre:'Arturo',         ver: p => VistaRuta.menu(p) }, // en UNIRMIA se ve como R2D2, ver nombrePantalla()/emojiPantalla()
    simulacro:   { em:'📝', nombre:'Simulacro',      ver: p => Vistas.simulacro(p) },
    estudiar:    { em:'📖', nombre:'Estudiar',       ver: p => Apuntes.menu(p) },
    temario:     { em:'🗂️', nombre:'Temario',        ver: p => Temario.menu(p) },
    entrenar:    { em:'🧠', nombre:'Entrenar',       ver: p => Vistas.entrenar(p) },
    practicar:   { em:'🧠', nombre:'Practicar',      ver: p => Vistas.entrenar(p) },
    clinica:     { em:'🩺', nombre:'Clínica',        ver: p => Clinica.menu(p) },
    casos:       { em:'🧬', nombre:'Casos',          ver: p => CasosUnirm.menu(p) },
    medpractica: { em:'🧰', nombre:'Medicina práctica', ver: p => MedPractica.menu(p) },
    calculos:    { em:'🧮', nombre:'Cálculos médicos',  ver: p => Calculos.menu(p) },
    tubos:       { em:'🧪', nombre:'Tubos de laboratorio', ver: () => Tubos.menu() },
    laboratorio: { em:'🔬', nombre:'Analíticas e imágenes', ver: p => Laboratorio.menu(p) },
    diagnostico: { em:'🩺', nombre:'Simulacro diagnóstico', ver: p => Diagnostico.menu(p) },
    emergencias: { em:'🚑', nombre:'Emergencias médicas', ver: p => Emergencias.menu(p) },
    cronicas:    { em:'🩺', nombre:'Enfermedades crónicas', ver: p => Cronicas.menu(p) },
    flashcards:  { em:'⚡', nombre:'Flashcards',     ver: p => Flashcards.menu(p) },
    material:    { em:'📎', nombre:'Mi material',    ver: p => Material.menu(p) },
    razonar:     { em:'🔍', nombre:'Razonar',        ver: p => Vistas.razonar(p) },
    desafio:     { em:'⚔️', nombre:'Desafío',        ver: p => Vistas.desafio(p) },
    duelo:       { em:'🤺', nombre:'Duelo en vivo',  ver: p => Duelo.menu(p) },
    ranking:     { em:'🏆', nombre:'Clasificación',  ver: () => Ranking.menu() },
    biblioteca:  { em:'📚', nombre:'Biblioteca',     ver: p => Vistas.biblioteca(p) },
    examinar:    { em:'🧾', nombre:'Examinar',       ver: p => Examinar.menu(p) },
    indice:      { em:'🧮', nombre:'Índice',         ver: () => Indice.menu() },
    proximos:    { em:'🎓', nombre:'Próximos cursos', ver: () => Proximos.menu() },
    progreso:    { em:'📊', nombre:'Progreso',       ver: p => Vistas.progreso(p) },
    preparacion: { em:'🎓', nombre:'¿Estoy listo?',  ver: p => Vistas.preparacion(p) },
    ajustes:     { em:'⚙️', nombre:'Ajustes',        ver: p => Vistas.ajustes(p) },
    soporte:     { em:'💬', nombre:'Te escuchamos',  ver: () => Soporte.menu() },
    membresia:   { em:'💳', nombre:'Membresía',      ver: () => Vistas.membresia() },
    admin:       { em:'🛡️', nombre:'Administración', ver: () => Admin.menu() }
  };

  /* ENURMIA va de examen: el simulacro arriba y todo apuntando a el.
     UNIRMIA va de aprender una asignatura: primero leer y memorizar,
     despues practicar, y solo entonces razonar sobre lo aprendido. Por eso
     el orden no es el mismo ni las pantallas tampoco: un estudiante de
     cuatrimestre 7 no tiene nada que hacer en un simulacro del ENURM. */
  const MENUS = {
    enurm: {
      arriba: ['inicio','ruta','simulacro','estudiar','temario','entrenar','clinica','medpractica','flashcards','desafio','ranking','biblioteca'],
      abajo:  ['progreso','preparacion','ajustes','soporte','membresia'],
      movil:  ['inicio','ruta','estudiar','flashcards','progreso']
    },
    unirm: {
      arriba: ['inicio','ruta','simulacro','temario','entrenar','biblioteca','casos','desafio','examinar','indice','proximos'],
      abajo:  ['progreso','ajustes','soporte','membresia'],
      movil:  ['inicio','ruta','entrenar','examinar','progreso']
    }
  };

  /* El rol lo confirma el servidor despues de arrancar, asi que se guarda
     en una bandera y no como una ruta suelta: RUTAS se recalcula en cada
     repintado y un push se habria perdido. */
  let esAdmin = false;

  /* ---------- membresia ----------
     Pantallas que piden membresia al dia. Leer (estudiar, temario) y ver el
     propio progreso quedan fuera a proposito: quien se quedo a medias
     vuelve antes si puede seguir repasando que si se topa con una puerta.

     OJO con lo que esto es y lo que no: es un freno de INTERFAZ. El banco
     de preguntas viaja al navegador como archivos .js, asi que quien sepa
     abrir la consola puede leerlo igual. Para que fuera una barrera de
     verdad habria que servir las preguntas desde el servidor pidiendo la
     sesion, y eso es rehacer como se carga el banco entero. */
  const SOLO_CON_MEMBRESIA = new Set([
    'simulacro','entrenar','clinica','flashcards','desafio','ruta','biblioteca',
    'practicar','razonar','examinar','casos','duelo','diagnostico'
  ]);

  /* Nace en 'desconocida' a proposito: hasta que el servidor conteste no se
     bloquea nada. Si la respuesta no llega (sin internet, servidor caido) el
     estudiante sigue trabajando. Es preferible dejar pasar a alguien vencido
     que dejar fuera a quien si pago. */
  let membresia = { estado:'desconocida', plan:null, vence:null };

  function membresiaAlDia(){ return membresia.estado !== 'vencida'; }

  function menu(){
    const m = MENUS[Almacen.programa()] || MENUS.enurm;
    if (!esAdmin) return m;
    return { arriba: m.arriba, abajo: m.abajo.concat('admin'), movil: m.movil };
  }

  function rutas(){
    const m = menu();
    return m.arriba.concat(m.abajo).map(id => Object.assign({ id }, PANTALLAS[id]));
  }

  /* Se recalcula en cada repintado porque el programa puede confirmarse
     tarde: el servidor responde despues de que la pantalla ya este puesta. */
  let RUTAS = rutas();
  let actual = 'inicio';

  /* Varias pantallas navegan directo a un id con App.ir('estudiar'),
     App.ir('ranking'), App.ir('flashcards')... sin pasar por el menu (Temario
     al abrir un apunte, el cierre de Desafio, Flashcards al volver de una
     tanda por tema). Si ese id no esta en el menu del programa activo,
     antes caia en RUTAS[0] (Inicio) SIN AVISAR: parecia que el boton no
     hacia nada. Como PANTALLAS tiene la definicion de toda pantalla que
     existe en la app, cualquier id valido se puede abrir aunque no tenga
     boton en el riel; solo se pierde el resaltado, no la funcion. */
  function ir(id, param){
    const ruta = RUTAS.find(r => r.id === id)
      || (PANTALLAS[id] ? Object.assign({ id }, PANTALLAS[id]) : RUTAS[0]);
    cerrarMas();
    if (window.Sesion && Sesion.enCurso && Sesion.enCurso()){
      if (document.querySelector('.velo')) return;
      UI.modal('<h3 style="font-size:21px;margin-bottom:10px">¿Dejar la sesión a medias?</h3>' +
        '<p class="muted">Si sales ahora, lo que te falta por responder se pierde y el simulacro no se califica.</p>' +
        '<div class="row" style="margin-top:20px;gap:9px">' +
        '<button class="btn btn--fantasma grow" id="irSeguir">Seguir aquí</button>' +
        '<button class="btn grow" id="irSalir">Salir</button></div>');
      document.getElementById('irSeguir').onclick = () => document.querySelector('.velo').remove();
      document.getElementById('irSalir').onclick = () => {
        document.querySelector('.velo').remove();
        Sesion.salir();
        ir(id, param);
      };
      return;
    }
    if (window.Sesion) Sesion.salir();
    if (window.Flashcards) Flashcards.salir();
    if (window.Duelo) Duelo.salir();
    actual = ruta.id;
    marcar();
    document.getElementById('vista').innerHTML = '';

    if (SOLO_CON_MEMBRESIA.has(ruta.id) && !membresiaAlDia() && window.Vistas){
      Vistas.membresiaVencida(membresia);
      window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
      try { history.replaceState(null, '', '#' + ruta.id); } catch (e) {}
      return;
    }

    ruta.ver(param);
    window.scrollTo({ top:0, behavior:'instant' in window ? 'instant' : 'auto' });
    try { history.replaceState(null, '', '#' + ruta.id); } catch (e) {}
    // la guia de "para que sirve cada cosa", la primera vez que se entra
    if (window.Recorrido) Recorrido.alEntrar(ruta.id);
  }

  function marcar(){
    UI.$$('.rail__link').forEach(b => b.classList.toggle('on', b.dataset.ruta === actual));
    UI.$$('.movil button[data-ruta]').forEach(b => b.classList.toggle('on', b.dataset.ruta === actual));
    const mas = document.getElementById('btnMas');
    if (mas) mas.classList.toggle('on', !menu().movil.includes(actual));
  }

  /* En el telefono la barra inferior solo cabe con 5 accesos. El ☰ hace
     que la propia barra crezca hacia arriba y se convierta en el menu
     completo, ordenado por grupos. Se arma al abrirse desde menu(), asi que
     siempre refleja el programa y el rol confirmados por el servidor,
     aunque lleguen tarde. Las pantallas que no esten en GRUPO_MOVIL caen
     en "Practica" para que ninguna se quede sin acceso. */
  const GRUPOS_MOVIL = [
    ['prepara', 'Prepárate'], ['estudia', 'Estudia'], ['practica', 'Practica'], ['cuenta', 'Tu cuenta']
  ];
  const GRUPO_MOVIL = {
    inicio:'prepara', ruta:'prepara', simulacro:'prepara', preparacion:'prepara', proximos:'prepara',
    estudiar:'estudia', temario:'estudia', biblioteca:'estudia', flashcards:'estudia', indice:'estudia', material:'estudia',
    progreso:'cuenta', ajustes:'cuenta', soporte:'cuenta', admin:'cuenta'
  };

  function abrirMas(){
    const nav = document.querySelector('.movil');
    if (!nav || nav.classList.contains('movil--abierto')) return cerrarMas();
    const m = menu();
    const todas = m.arriba.concat(m.abajo);
    const item = id =>
      '<button class="movil__fila' + (id === actual ? ' on' : '') + '" data-ir="' + id + '"' + (id === actual ? ' aria-current="page"' : '') + '>' +
        '<span class="em">' + emojiPantalla(id) + '</span><span>' + esc(nombrePantalla(id)) + '</span></button>';
    nav.querySelector('.movil__menu').innerHTML = GRUPOS_MOVIL.map(([g, titulo]) => {
      const ids = todas.filter(id => (GRUPO_MOVIL[id] || 'practica') === g);
      return ids.length ? '<div class="movil__grupo"><small>' + titulo + '</small><div class="movil__filas">' + ids.map(item).join('') + '</div></div>' : '';
    }).join('');
    nav.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => { cerrarMas(); ir(b.dataset.ir); });

    let velo = document.querySelector('.movil-velo');
    if (!velo){
      velo = document.createElement('div');
      velo.className = 'movil-velo';
      velo.onclick = cerrarMas;
      document.body.appendChild(velo);
    }
    requestAnimationFrame(() => velo.classList.add('on'));
    nav.classList.add('movil--abierto');
    nav.setAttribute('aria-label', 'Todas las secciones');
    const btn = document.getElementById('btnMas');
    btn.textContent = '✕';
    btn.setAttribute('aria-expanded', 'true');
    btn.setAttribute('aria-label', 'Cerrar menú');
    document.body.classList.add('sin-scroll');
    document.addEventListener('keydown', escMas);
    const primero = nav.querySelector('.movil__fila.on') || nav.querySelector('.movil__fila');
    if (primero) primero.focus({ preventScroll: true });
  }

  function escMas(e){ if (e.key === 'Escape') cerrarMas(); }

  function cerrarMas(){
    const nav = document.querySelector('.movil');
    if (!nav || !nav.classList.contains('movil--abierto')) return;
    nav.classList.remove('movil--abierto');
    nav.removeAttribute('aria-label');
    const btn = document.getElementById('btnMas');
    btn.textContent = '☰';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Más secciones');
    const velo = document.querySelector('.movil-velo');
    if (velo) velo.classList.remove('on');
    document.body.classList.remove('sin-scroll');
    document.removeEventListener('keydown', escMas);
  }

  function marcaPrograma(){ return Almacen.programa() === 'unirm' ? 'UNIRMIA' : 'ENURMIA'; }

  /* La pantalla 'ruta' es el unico caso donde el nombre y el emoji del
     menu dependen del programa: Arturo en ENURMIA, R2D2 en UNIRMIA. El
     resto de PANTALLAS es fijo, asi que estas dos funciones solo
     resuelven ese caso y devuelven el valor de siempre para todo lo
     demas. */
  function nombrePantalla(id){
    if (id === 'ruta' && window.Arturo) return Arturo.nombre();
    return PANTALLAS[id].nombre;
  }
  function emojiPantalla(id){
    if (id === 'ruta' && window.Arturo) return Arturo.nombre() === 'R2D2' ? '🤖' : PANTALLAS[id].em;
    return PANTALLAS[id].em;
  }

  function boton(id){
    return '<button class="rail__link" data-ruta="' + id + '"><span class="em">' + emojiPantalla(id) + '</span>' + esc(nombrePantalla(id)) + '</button>';
  }

  function armazon(){
    const s = Almacen.sesion();
    RUTAS = rutas();
    document.title = marcaPrograma();
    const d = Almacen.datos();
    const r = Motor.resumen();

    document.getElementById('app').innerHTML =
    '<aside class="rail">' +
      '<div class="rail__marca"><span class="marca__sello">✚</span>' +
        marcaPrograma() + '</div>' +
      menu().arriba.map(id => boton(id)).join('') +
      '<div class="rail__sep"></div>' +
      menu().abajo.map(id => boton(id)).join('') +
      '<div class="rail__pie">' +
        '<span class="eyebrow">Racha</span>' +
        '<div class="rail__racha"><b>' + r.racha + '</b><span style="font-size:12px;opacity:.6">' +
          (r.racha === 1 ? 'día' : 'días') + '</span></div>' +
        '<div class="rail__trazo">' + UI.ecg(190, 26) + '</div>' +
      '</div>' +
    '</aside>' +

    '<main class="lienzo">' +
      '<div class="barra-sup">' +
        '<div class="buscador"><span>🔍</span>' +
          '<input id="buscarGlobal" placeholder="Buscar un tema: dengue, preeclampsia, hiperpotasemia…"></div>' +
        '<span class="grow"></span>' +
        '<button class="icono icono--guia" id="btnGuia" title="¿Para qué sirve esta pantalla?" aria-label="Guía de esta pantalla">?</button>' +
        '<button class="icono" id="btnTema" type="button"></button>' +
        '<button class="icono" id="btnRachaTop" title="Racha">🔥</button>' +
        '<div class="perfil" id="perfilTop">' +
          '<span class="avatar">' + esc(d.perfil.nombre.charAt(0).toUpperCase()) + '</span>' +
          '<span><b>' + esc(d.perfil.nombre) + '</b><small>' + esc(s.usuario) + '</small></span>' +
        '</div>' +
      '</div>' +
      '<div id="vista"></div>' +
    '</main>' +

    '<nav class="movil">' +
      '<div class="movil__menu"></div>' +
      '<div class="movil__iconos">' +
        menu().movil.map(id =>
          '<button data-ruta="' + id + '" title="' + esc(nombrePantalla(id)) + '" aria-label="' + esc(nombrePantalla(id)) + '">' + emojiPantalla(id) + '</button>'
        ).join('') +
        '<button id="btnMas" class="movil__mas" title="Más secciones" aria-label="Más secciones" aria-expanded="false">☰</button>' +
      '</div>' +
    '</nav>';

    UI.$$('[data-ruta]').forEach(b => b.onclick = () => ir(b.dataset.ruta));
    document.getElementById('btnMas').onclick = abrirMas;

    document.getElementById('perfilTop').onclick = () => ir('ajustes');
    document.getElementById('btnGuia').onclick = () => { if (window.Recorrido) Recorrido.ahora(); };
    /* Icono y etiqueta del boton del modo; busca el boton cada vez, asi no se
       queda colgado de uno viejo. Se repinta con el evento 'tema' (boton,
       Ajustes o cambio del dispositivo en Automatico). Un solo oyente. */
    const pintarBtnTema = () => {
      const b = document.getElementById('btnTema');
      if (!b) return;
      const oscuro = Tema.aplicado() === 'oscuro';
      b.textContent = oscuro ? '☀️' : '🌙';
      const txt = oscuro ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
      b.setAttribute('aria-label', txt);
      b.title = txt;
    };
    pintarBtnTema();
    document.getElementById('btnTema').onclick = () => { Tema.alternar(); };
    if (!window.__temaBtnOyente) {
      window.__temaBtnOyente = true;
      document.addEventListener('tema', pintarBtnTema);
    }
    document.getElementById('btnRachaTop').onclick = () => {
      UI.tostada('🔥 ' + r.racha + (r.racha === 1 ? ' día seguido' : ' días seguidos') + ' entrenando');
    };

    const buscar = document.getElementById('buscarGlobal');
    buscar.onkeydown = e => {
      if (e.key !== 'Enter') return;
      const t = buscar.value.trim();
      if (!t) return;
      ir('biblioteca');
      setTimeout(() => {
        const campo = document.getElementById('bibBuscar');
        if (campo){ campo.value = t; campo.dispatchEvent(new Event('input')); }
      }, 60);
    };
  }

  /* La subida a la nube va con 4 segundos de retardo para no lanzar una
     peticion por cada click. Eso deja una ventana pequena de perdida si
     el estudiante cierra de golpe, asi que forzamos la subida cuando la
     pestana deja de estar visible, que es el momento fiable para hacerlo
     (beforeunload aborta las peticiones a medias en muchos navegadores). */
  function vigilarSincronizacion(){
    const s = Almacen.sesion();
    if (!s || !s.nube) return;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') Almacen.sincronizarYa();
    });
    window.addEventListener('online', () => Almacen.sincronizarYa());
    Almacen.alSincronizar(estado => {
      const p = document.getElementById('perfilTop');
      if (!p) return;
      p.dataset.sync = estado;
      p.title = estado === 'ok'       ? 'Progreso guardado en la nube'
              : estado === 'error'    ? 'No se pudo sincronizar. Se reintentará.'
              : estado === 'subiendo' ? 'Sincronizando…'
              : estado === 'pendiente'? 'Cambios sin subir todavía'
              : '';
    });
  }

  /* El rol se pregunta al servidor, no se deduce del navegador. Si la
     respuesta es 'admin' se anade la ruta y se repinta el armazon para
     que aparezca en el menu. Aunque alguien forzara la ruta a mano, el
     panel no le devolveria nada: el RLS decide, no esta pantalla. */
  /* Igual que comprobarRol: el servidor contesta despues de que la pantalla
     ya este puesta. Si resulta vencida y justo esta en una pantalla de
     practica, se la cambia; si esta leyendo, no se le interrumpe. */
  async function comprobarMembresia(){
    const s = Almacen.sesion();
    if (!s || !s.nube || !window.Nube || !Nube.disponible()) return;

    let sus = null;
    try { sus = await Nube.miSuscripcion(); } catch (e) { return; }
    if (!sus) return;

    /* Lo que manda es la FECHA, no la columna: la fila puede seguir diciendo
       'activa' y haber vencido hace un mes. Se mira lo que es.

       Se comparan fechas de CALENDARIO ('AAAA-MM-DD'), no instantes.
       `vence` es un DATE de Postgres, sin hora. Convertirlo con new Date()
       lo situa en medianoche UTC, y como Republica Dominicana va cuatro
       horas por detras, a quien le vencia hoy se le cerraba la puerta a las
       ocho de la noche, con su ultimo dia todavia sin terminar. Comparando
       el texto de la fecha con el dia local, su ultimo dia le dura entero. */
    const hoy = new Date();
    const hoyLocal = hoy.getFullYear() + '-' +
                     String(hoy.getMonth() + 1).padStart(2, '0') + '-' +
                     String(hoy.getDate()).padStart(2, '0');
    const vencidaPorFecha = sus.vence
      ? String(sus.vence).slice(0, 10) < hoyLocal
      : false;
    const vencida = sus.estado !== 'activa' || vencidaPorFecha;

    membresia = { estado: vencida ? 'vencida' : 'activa',
                  plan: sus.plan, vence: sus.vence };

    if (vencida && SOLO_CON_MEMBRESIA.has(actual)) ir(actual);
  }

  async function comprobarRol(){
    const s = Almacen.sesion();
    if (!s || !s.nube || !window.Nube || !Nube.disponible()) return;
    let p = null;
    try { p = await Nube.perfil(); } catch (e) { return; }
    if (!p) return;

    /* El programa lo dice el servidor, no este navegador. Si no coincide con
       el reflejo local hay que corregirlo, y eso cambia el menu entero:
       ENURMIA y UNIRMIA no tienen las mismas pantallas. Se repinta solo la
       barra lateral, nunca #vista: si la respuesta llega tarde y el
       estudiante ya empezo una sesion de preguntas, repintar la cortaria. */
    const cambioPrograma = p.programa && p.programa !== Almacen.programa();
    if (cambioPrograma) Almacen.fijarPrograma(p.programa);
    if (p.rol === 'admin') esAdmin = true;
    if (!cambioPrograma && !esAdmin) return;

    RUTAS = rutas();
    document.title = marcaPrograma();
    repintarBarra();
    marcar();
  }

  /* Rehace la barra lateral dejando #vista intacto. */
  function repintarBarra(){
    const rail = document.querySelector('.rail');
    if (!rail) return;
    const marca = rail.querySelector('.rail__marca');
    const pie = rail.querySelector('.rail__pie');
    if (marca) marca.innerHTML = '<span class="marca__sello">✚</span>' + marcaPrograma();
    rail.querySelectorAll('.rail__link, .rail__sep').forEach(e => e.remove());
    const trozo = document.createElement('div');
    trozo.innerHTML = menu().arriba.map(id => boton(id)).join('') +
      '<div class="rail__sep"></div>' + menu().abajo.map(id => boton(id)).join('');
    while (trozo.firstChild) rail.insertBefore(trozo.firstChild, pie);
    rail.querySelectorAll('[data-ruta]').forEach(b => b.onclick = () => ir(b.dataset.ruta));
  }

  function arrancar(){
    if (!Almacen.sesion()){ location.replace('index.html'); return; }
    if (window.Tema) Tema.sincronizarCuenta();
    Motor.aplicarExplicaciones();
    /* Las tarjetas del material propio se rehacen al arrancar: viven en el
       progreso, no en un archivo, asi que no existen hasta que alguien las
       vuelve a generar a partir del texto guardado. */
    if (window.Material) try { Material.sembrar(); } catch (e) {}
    Almacen.tocarRacha();
    armazon();
    /* La app carga ~330 archivos de datos. Con mala señal alguno puede no
       llegar y la pantalla que lo usa quedaba rota sin explicacion. Si
       falta alguno de los grandes se avisa para recargar. */
    const faltan = ['BANCO','TEMARIO','APUNTES','TARJETAS','CASOS','CALCULOS','TUBOS','PRUEBAS','EMERGENCIAS','CRONICAS']
      .filter(k => !window[k] || (Array.isArray(window[k]) && !window[k].length));
    if (faltan.length) {
      console.warn('Datos sin cargar:', faltan.join(', '));
      UI.tostada('Parte del contenido no terminó de cargar. Recarga la página con buena conexión.', 'mal');
    }
    vigilarSincronizacion();
    comprobarRol();
    comprobarMembresia();
    const hash = (location.hash || '').replace('#','');
    ir(RUTAS.some(r => r.id === hash) ? hash : 'inicio');

    // atajos de teclado
    document.addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT' || e.target.isContentEditable) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;   // Ctrl+1 es cambiar de pestaña, no de pantalla
      if (document.querySelector('.velo')) return;       // con un aviso abierto, las teclas no tocan lo de detras
      const mapa = { '1':'inicio','2':'estudiar','3':'temario','4':'entrenar','5':'simulacro','6':'clinica','7':'flashcards','8':'progreso' };
      if (mapa[e.key]) ir(mapa[e.key]);
      if (/^[a-dA-D]$/.test(e.key)){
        const k = 'abcd'.indexOf(e.key.toLowerCase());
        const op = UI.$$('.opcion')[k];
        if (op && !op.disabled) op.click();
      }
      // Enter sobre un boton ya lo pulsa el navegador: no pulsar ademas Confirmar
      if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A'){
        const c = document.getElementById('btnConfirmar') || document.getElementById('btnSiguiente');
        if (c && !c.disabled) c.click();
      }
    });
  }

  return { ir, arrancar, RUTAS };
})();

document.addEventListener('DOMContentLoaded', App.arrancar);
