/* ============================================================
   VISTAS — inicio, entrenar, simulacro, desafio,
   biblioteca, progreso y ajustes
   ============================================================ */
window.Vistas = (function () {

  const esc = UI.esc;
  function V(){ return document.getElementById('vista'); }

  /* Como se llama "el examen" en cada programa. ENURMIA prepara una prueba
     concreta con nombre propio; UNIRMIA prepara los examenes del
     cuatrimestre, que no tienen uno. Una sola funcion para no ir sembrando
     condicionales por todas las pantallas. */
  function EX(){ return Almacen.programa() === 'unirm' ? 'los exámenes' : 'el ENURM'; }

  /* ============================================================
     INICIO
     ============================================================ */
  function inicio(){
    const d = Almacen.datos();
    const r = Motor.resumen();
    const prep = Motor.preparacion();
    const acc = Motor.proximaAccion();
    const areas = Motor.dominioPorEspecialidad();
    const niv = Motor.nivel();

    const debiles = areas.filter(a => a.dominio !== null).slice(0, 4);
    const sinTocar = areas.filter(a => a.dominio === null).slice(0, 4);

    const filas = (debiles.length ? debiles : areas.slice(0, 4)).map(a =>
      '<div class="dominio__fila" data-esp="' + esc(a.nombre) + '">' +
        '<div class="row-b"><b>' + esc(a.nombre) + '</b>' +
        '<span class="mono">' + UI.pctTexto(a.dominio) + '</span></div>' +
        UI.barra(a.dominio) +
        '<small class="muted" style="font-size:12px">' + a.respondidas + ' respondidas de ' + a.total + ' disponibles</small>' +
      '</div>').join('');

    /* UNIRMIA comparte toda la maquinaria con ENURMIA pero tiene su propio
       banco por asignaturas. Mientras ese banco no este cargado no hay que
       fingir que la app funciona: se dice claro y se evita que el
       estudiante se pasee por pantallas vacias sin entender por que. */
    const vacio = Motor.banco().length === 0;
    const avisoVacio = (Almacen.programa() === 'unirm')
      ? tarjetaUnirm(vacio)
      : (vacio ? '<div class="card card--yodo" style="margin-bottom:18px">' +
          '<span class="eyebrow">Sin preguntas</span>' +
          '<p style="margin-top:6px">No hay preguntas cargadas para este programa.</p></div>' : '');

    V().innerHTML =
    '<div class="escalona">' +
      avisoVacio +
      (window.Ruta && Ruta.activa() ? Arturo.barra() + '<div style="height:18px"></div>' : '') +
      '<div class="encabezado">' +
        '<p class="eyebrow">' + esc(UI.saludo()) + '</p>' +
        '<h1>' + esc(d.perfil.nombre) + ', esto es lo que toca hoy</h1>' +
        '<p>' + (r.respondidas === 0
          ? 'Todavía no tengo datos tuyos. Diez preguntas bastan para saber dónde estás parado.'
          : 'Llevas ' + r.respondidas + ' preguntas respondidas y ' + r.racha + (r.racha === 1 ? ' día' : ' días') + ' de racha.') + '</p>' +
      '</div>' +

      '<div class="rejilla rejilla--4" style="margin-bottom:18px">' +
        '<div class="metrica"><b>' + prep.pct + '%</b><span>Preparación ' +
          (Almacen.programa() === 'unirm' ? 'UNIRMIA' : 'ENURM') + '</span>' +
          '<span class="delta ' + (prep.pct >= 70 ? 'delta--sube' : 'delta--baja') + '">' + esc(prep.etiqueta) + '</span></div>' +
        '<div class="metrica"><b>' + r.respondidas + '</b><span>Preguntas respondidas</span>' +
          '<span class="delta">' + r.cobertura + '% del banco visto</span></div>' +
        '<div class="metrica"><b>' + r.precision + '%</b><span>Precisión global</span>' +
          '<span class="delta">' + r.correctas + ' correctas</span></div>' +
        '<div class="metrica"><b>' + r.racha + '</b><span>Días de racha</span>' +
          '<span class="delta">' + esc(niv.actual.em + ' ' + niv.actual.nombre) + '</span></div>' +
      '</div>' +

      '<div class="rejilla rejilla--tablero">' +
        '<div style="display:flex;flex-direction:column;gap:16px">' +

          '<div class="accion">' +
            '<p class="eyebrow">Tu próxima mejor acción</p>' +
            '<h3>' + esc(acc.titulo) + '</h3>' +
            '<p>' + esc(acc.texto) + '</p>' +
            '<button class="btn btn--claro" id="btnAccion">' + esc(acc.boton) + ' →</button>' +
          '</div>' +

          '<div class="card">' +
            '<div class="row-b" style="margin-bottom:16px">' +
              '<span class="eyebrow">Tu dominio por especialidad</span>' +
              '<button class="chip" id="verTodas">Ver todas →</button></div>' +
            '<div class="dominio">' + filas + '</div>' +
            (sinTocar.length ? '<p class="muted" style="margin-top:16px;font-size:13px">Sin datos todavía en: ' +
              sinTocar.map(a => esc(a.nombre)).join(', ') + '.</p>' : '') +
          '</div>' +

          '<div class="rejilla rejilla--2">' +
            atajo('🧠', 'Entrenar', 'Preguntas con explicación completa', 'entrenar', 'card--rosa') +
            atajo('📝', 'Simulacro', 'Con reloj, sin ayudas', 'simulacro', 'card--suero') +
            (Almacen.programa() === 'unirm'
              ? atajo('🧬', 'Casos', 'Casos prácticos paso a paso', 'casos', 'card--verde')
              : atajo('🩺', 'Clínica', 'Casos y pacientes virtuales', 'clinica', 'card--verde')) +
            atajo('⚔️', 'Desafío', 'Difíciles contra reloj', 'desafio', 'card--yodo') +
          '</div>' +
        '</div>' +

        '<div style="display:flex;flex-direction:column;gap:16px">' +
          '<div class="card card--carbon">' +
            '<div class="row-b"><span class="eyebrow" style="color:rgba(255,255,255,.45)">Nivel actual</span>' +
            '<span style="font-size:22px">' + niv.actual.em + '</span></div>' +
            '<h3 style="font-size:22px;margin:6px 0 12px">' + esc(niv.actual.nombre) + '</h3>' +
            '<div class="barra" style="background:rgba(255,255,255,.14)"><i style="width:' + niv.pct + '%;background:#B31331"></i></div>' +
            '<p style="margin-top:10px;font-size:13px;color:rgba(255,255,255,.6)">' +
              (niv.siguiente ? 'Faltan ' + niv.faltan + ' preguntas para ' + esc(niv.siguiente.nombre)
                             : 'Has llegado al último nivel.') + '</p>' +
          '</div>' +

          '<div class="card">' +
            '<span class="eyebrow">Pendientes de repaso</span>' +
            '<div class="row" style="margin:12px 0;gap:22px">' +
              '<div><b style="font-family:var(--display);font-size:32px;display:block;line-height:1">' + r.pendientes + '</b>' +
              '<small class="muted">vencidas hoy</small></div>' +
              '<div><b style="font-family:var(--display);font-size:32px;display:block;line-height:1">' + r.falladas + '</b>' +
              '<small class="muted">falladas</small></div>' +
              '<div><b style="font-family:var(--display);font-size:32px;display:block;line-height:1">' + r.marcadas + '</b>' +
              '<small class="muted">marcadas</small></div>' +
            '</div>' +
            '<button class="btn btn--ancho btn--sm" id="btnRepaso">Hacer el repaso de hoy</button>' +
          '</div>' +

          '<div class="card card--rosa">' +
            '<span class="eyebrow">¿Estoy listo para ' + EX() + '?</span>' +
            '<p style="margin:8px 0 14px;font-size:14px">Tu índice combina dominio, volumen de práctica, amplitud y consistencia entre áreas.</p>' +
            '<button class="btn btn--sm btn--ancho" id="btnPrep">Ver mi preparación</button>' +
          '</div>' +

          '<div class="card">' +
            '<span class="eyebrow">Racha</span>' +
            '<div class="row" style="margin-top:8px;gap:10px;align-items:baseline">' +
              '<b style="font-family:var(--display);font-size:38px;line-height:1">' + r.racha + '</b>' +
              '<span class="muted">' + (r.racha === 1 ? 'día seguido' : 'días seguidos') + '</span></div>' +
            '<div style="height:30px;color:var(--sangria-vivo);margin-top:8px">' + UI.ecg(220, 30) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>';

    document.getElementById('btnAccion').onclick = () => {
      if (acc.accion === 'entrenar') lanzarEntrenamiento(acc.param);
      else App.ir(acc.accion);
    };
    document.getElementById('verTodas').onclick = () => App.ir('progreso');
    document.getElementById('btnPrep').onclick = () => App.ir('preparacion');
    document.getElementById('btnRepaso').onclick = () => {
      const n = Motor.resumen().pendientes;
      if (!n) return UI.tostada('No tienes repasos vencidos. Entrena material nuevo.');
      lanzarEntrenamiento({ soloPendientes:true, n:Math.min(20, n) });
    };
    UI.$$('[data-esp]').forEach(el => el.onclick = () => App.ir('entrenar', { esp: el.dataset.esp }));
    UI.$$('[data-atajo]').forEach(el => el.onclick = () => App.ir(el.dataset.atajo));
    engancharMaterias(inicio);
    if (window.Ruta && Ruta.activa() && window.Arturo) Arturo.enganchar();

    /* Lo primero que ve un estudiante nuevo: organizar su estudio. Solo
       sale si no hay recorrido y no lo ha despachado antes. */
    if (window.Ruta && !Ruta.activa() && !d.ajustes.bienvenidaVista &&
        window.VistaRuta && Almacen.programa() !== 'unirm'){
      setTimeout(bienvenida, 350);
    }

    /* El mismo ejercicio, version UNIRMIA: elegir materias en vez de
       armar un recorrido. Sale una sola vez, y solo si todavia no eligio
       ninguna materia (si ya tiene, tarjetaUnirm() de arriba ya se lo
       esta mostrando, no hace falta el modal encima). */
    if (Almacen.programa() === 'unirm' && !Almacen.materiasUnirm().length && !d.ajustes.bienvenidaVista){
      setTimeout(bienvenidaUnirm, 350);
    }

    setTimeout(() => UI.$$('.barra i').forEach(b => b.style.width = b.style.width), 30);
  }

  /* El menu central de la primera vez. Usa el mismo selector que la
     pantalla de Arturo para no tener dos sitios que mantener. */
  function bienvenida(){
    const elegidos = Ruta.bloquesDisponibles().map(function (b) { return b.bloque; });
    let tam = 5;

    function pintar(){
      /* UI.modal apila un velo nuevo cada vez, y este menu se repinta en
         cada clic del selector. Sin quitar el anterior se acumulaban
         capas: el pie que leias era el del primer modal y al cerrar
         quedaba otro debajo. */
      const previo = document.querySelector('.velo');
      if (previo) previo.remove();
      UI.modal(
        '<p class="eyebrow">Antes de empezar</p>' +
        '<h3 style="font-size:24px;margin:4px 0 10px">Vamos a organizar tu estudio</h3>' +
        '<p class="muted" style="margin-bottom:16px">Elige los bloques que quieres preparar y en qué orden. Irás cerrándolos de uno en uno: no pasas al siguiente hasta terminar el anterior.</p>' +
        VistaRuta.selectorBloques(elegidos, tam) +
        '<div class="row wrap" style="gap:9px;margin:16px 0;align-items:center">' +
          '<span class="muted" style="font-size:13px">Temas por tanda:</span>' +
          [3, 5, 8, 10].map(function (n) {
            return '<button class="chip' + (tam === n ? ' on' : '') + '" data-bt="' + n + '">' + n + '</button>';
          }).join('') +
        '</div>' +
        '<div class="row" style="margin-top:18px;gap:9px">' +
          '<button class="btn btn--fantasma grow" id="bvDespues">Lo haré después</button>' +
          '<button class="btn grow" id="bvCrear">Crear mi recorrido</button>' +
        '</div>');

      VistaRuta.engancharSelector(elegidos, pintar);
      UI.$$('[data-bt]').forEach(function (b) {
        b.onclick = function () { tam = +b.dataset.bt; pintar(); };
      });
      document.getElementById('bvDespues').onclick = function () {
        const dd = Almacen.datos();
        dd.ajustes.bienvenidaVista = true;
        Almacen.guardar();
        document.querySelector('.velo').remove();
      };
      document.getElementById('bvCrear').onclick = function () {
        if (!elegidos.length) return UI.tostada('Marca al menos un bloque', 'mal');
        const dd = Almacen.datos();
        dd.ajustes.bienvenidaVista = true;
        Almacen.guardar();
        Ruta.crear(tam, elegidos);
        document.querySelector('.velo').remove();
        UI.tostada('Recorrido creado. Arturo te espera.', 'ok');
        App.ir('ruta');
      };
    }

    pintar();
  }

  /* Lo primero que necesita saber UNIRMIA es que materias tiene activas el
     estudiante. No es un adorno: el pensum de la universidad mete
     asignaturas distintas en el 7, el 8 y el 9, y de ahi sale que
     preguntas le tocan y como se reparte su simulacro. Hasta que no elija
     al menos una, no hay nada sensato que ensenarle, asi que se pregunta
     arriba del todo.

     A diferencia de la version vieja (un solo cuatrimestre a la vez), aqui
     el estudiante arma su propia lista: puede marcar un cuatrimestre
     entero de un tiron o combinar materias sueltas de cuatrimestres
     distintos (por ejemplo, si va repitiendo una sola materia atrasada).
     El picker completo vive en abrirSelectorMaterias(), mas abajo, porque
     con 24 materias no cabe bien dentro de esta tarjeta. */
  function tarjetaUnirm(vacio){
    const activas = Almacen.materiasUnirm();
    if (!activas.length){
      return '<div class="card card--carbon" style="margin-bottom:18px">' +
        '<span class="eyebrow" style="color:rgba(255,255,255,.45)">Antes de empezar</span>' +
        '<h3 style="font-size:22px;margin-top:6px">¿Qué materias vas a estudiar?</h3>' +
        '<p style="color:rgba(255,255,255,.72);font-size:14px;margin-top:6px">' +
        'Puedes marcar un bloque completo o combinar materias sueltas. Lo puedes cambiar cuando quieras.</p>' +
        '<button class="btn btn--claro" id="btnElegirMaterias" style="margin-top:14px">Elegir materias</button>' +
        '</div>';
    }
    const porCuatri = {};
    activas.forEach(nombre => {
      const info = Almacen.infoMateriaUnirm(nombre);
      const c = info ? info.cuatri : 0;
      (porCuatri[c] = porCuatri[c] || []).push(nombre);
    });
    const resumen = Object.keys(porCuatri).sort((a, b) => +a - +b).map(c =>
      '<div style="margin-top:10px"><span class="eyebrow" style="font-size:11px">' + esc(Almacen.nombreBloque(c)) + '</span>' +
      '<div class="row wrap" style="gap:6px;margin-top:5px">' +
        porCuatri[c].map(n => '<span class="chip">' + esc(n) + '</span>').join('') +
      '</div></div>'
    ).join('');
    return '<div class="card card--yodo" style="margin-bottom:18px">' +
      '<div class="row-b"><span class="eyebrow">' + activas.length + ' materia' + (activas.length === 1 ? '' : 's') +
        ' activa' + (activas.length === 1 ? '' : 's') + '</span>' +
        '<button class="btn btn--sm btn--fantasma" id="btnElegirMaterias">Cambiar</button></div>' +
      resumen +
      (vacio ? '<p style="margin-top:12px;font-size:13.5px">Todavía no hay preguntas cargadas de alguna de estas materias. ' +
        'La plataforma está lista y el pensum también; falta escribir el banco. ' +
        'Mientras tanto esas pantallas de estudio aparecerán vacías.</p>' : '') +
      '</div>';
  }

  function engancharMaterias(repintar){
    const b = document.getElementById('btnElegirMaterias');
    if (b) b.onclick = () => abrirSelectorMaterias(repintar);
  }

  /* El picker completo: un bloque por cuatrimestre (con boton para
     marcar/quitar todas sus materias de una vez) y un checkbox por
     materia individual. Se abre desde Inicio (primera vez o "Cambiar") y
     desde Ajustes. */
  function htmlSelectorMaterias(seleccionActual, primeraVez){
    const todo = window.UNIRM_CUATRIMESTRES || {};
    const marcado = {};
    seleccionActual.forEach(n => { marcado[n] = true; });
    const secciones = Object.keys(todo).sort((a, b) => +a - +b).map(c => {
      const info = todo[c];
      return '<div class="card" style="margin-bottom:12px;padding:14px" data-cuatri-box="' + c + '">' +
        '<div class="row-b" style="margin-bottom:8px">' +
          '<b style="font-size:14px">' + esc(info.nombre) + ' · ' + esc(info.ciclo) + '</b>' +
          '<button type="button" class="btn btn--sm btn--fantasma" data-todo-cuatri="' + c + '">Marcar / quitar todo</button>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:7px">' +
        info.asignaturas.map(a =>
          '<label class="row" style="gap:8px;align-items:center;font-size:13.5px;cursor:pointer">' +
            '<input type="checkbox" data-materia="' + esc(a.nombre) + '"' + (marcado[a.nombre] ? ' checked' : '') + '>' +
            '<span class="grow">' + esc(a.nombre) + '</span>' +
            '<span class="muted mono" style="font-size:11.5px">' + a.cr + ' cr</span>' +
          '</label>').join('') +
        '</div></div>';
    }).join('');

    return (primeraVez
        ? '<p class="eyebrow">Antes de empezar</p>' +
          '<h3 style="font-size:24px;margin:4px 0 10px">¿Qué materias vas a estudiar?</h3>' +
          '<p class="muted" style="margin-bottom:16px">Marca las que estás cursando en este bloque. ' +
          'De ahí sale qué preguntas te tocan en Temario, Entrenar, Simulacro, Biblioteca y Casos. Lo puedes cambiar cuando quieras.</p>'
        : '<h3 style="font-size:21px;margin-bottom:6px">Elige tus materias</h3>' +
          '<p class="muted" style="font-size:13.5px;margin-bottom:16px">Marca las que estás cursando o quieres repasar. ' +
          'Puedes tomar un bloque completo o combinar materias sueltas, y cambiarlo cuando quieras.</p>') +
      '<div style="max-height:calc(50vh / var(--zoom, 1));overflow-y:auto;padding-right:4px">' + secciones + '</div>' +
      '<div class="row" style="margin-top:14px;gap:9px">' +
        (primeraVez
          ? '<button type="button" class="btn btn--fantasma grow" id="msDespues">Lo haré después</button>'
          : '<button type="button" class="btn btn--fantasma grow" onclick="this.closest(\'.velo\').remove()">Cancelar</button>') +
        '<button type="button" class="btn grow" id="guardarMaterias">Guardar</button>' +
      '</div>';
  }

  function abrirSelectorMaterias(alGuardar, primeraVez){
    UI.modal(htmlSelectorMaterias(Almacen.materiasUnirm(), primeraVez));
    UI.$$('[data-todo-cuatri]').forEach(b => b.onclick = () => {
      const caja = b.closest('[data-cuatri-box]');
      const checks = UI.$$('input[data-materia]', caja);
      const todasMarcadas = checks.every(c => c.checked);
      checks.forEach(c => { c.checked = !todasMarcadas; });
    });
    document.getElementById('guardarMaterias').onclick = () => {
      const elegidas = UI.$$('[data-materia]').filter(i => i.checked).map(i => i.dataset.materia);
      Almacen.fijarMateriasUnirm(elegidas);
      if (primeraVez){ Almacen.datos().ajustes.bienvenidaVista = true; Almacen.guardar(); }
      document.querySelector('.velo').remove();
      if (alGuardar) alGuardar();
    };
    const despues = document.getElementById('msDespues');
    if (despues) despues.onclick = () => {
      Almacen.datos().ajustes.bienvenidaVista = true;
      Almacen.guardar();
      document.querySelector('.velo').remove();
    };
  }

  /* El mismo ejercicio de bienvenida() de ENURMIA, pero para elegir
     materias en vez de armar un recorrido: sale solo, una vez, la primera
     vez que un estudiante de UNIRMIA entra a Inicio sin materias
     elegidas. "Lo hare despues" lo despacha sin forzar nada (igual que
     en ENURMIA), asi que no vuelve a salir aunque siga sin elegir. */
  function bienvenidaUnirm(){
    abrirSelectorMaterias(inicio, true);
  }

  function atajo(em, titulo, texto, destino, cls){
    return '<button class="card ' + cls + ' card--flota" data-atajo="' + destino + '" style="text-align:left;cursor:pointer;border:none;font:inherit">' +
      '<span style="font-size:24px">' + em + '</span>' +
      '<b style="display:block;font-family:var(--display);font-size:18px;margin-top:8px">' + esc(titulo) + '</b>' +
      '<small class="muted" style="font-size:12.5px">' + esc(texto) + '</small></button>';
  }

  /* ============================================================
     ENTRENAR — configuracion
     ============================================================ */
  let filtro = { esp:null, tema:null, sub:null, n:10, modo:'aprender', banco:'todo' };

  function entrenar(param){
    if (param && param.esp) filtro.esp = param.esp;
    const esps = Motor.especialidades();
    const temas = filtro.esp ? Motor.temas(filtro.esp) : [];
    /* Con la norma de bloques activada solo se entrena lo ya cerrado, el
       bloque en curso y las transversales. Los demas salen con candado y
       dicen que hay que cerrar. */
    const bloqueado = function (n) { return window.Ruta && !Ruta.espDisponible(n); };
    const faltaCerrar = (window.Ruta && Ruta.porBloques()) ? Ruta.bloqueActual() : null;
    const r = Motor.resumen();

    const opBanco = filtro.banco === 'curado' ? { soloCurado:true }
                : filtro.banco === 'extendido' ? { soloExtendido:true } : {};
    const disponibles = Motor.seleccionar(Object.assign({ esp:filtro.esp, tema:filtro.tema, sub:filtro.sub, n:9999 }, opBanco)).length;

    V().innerHTML =
    '<div class="escalona" style="max-width:960px">' +
      '<div class="encabezado"><p class="eyebrow">Modo aprender</p>' +
      '<h1>Entrena con explicación completa</h1>' +
      '<p>Sin reloj y con ayudas disponibles. Cada respuesta te devuelve el porqué, el dato clave, la trampa y la fuente.</p></div>' +

      '<div class="card" style="margin-bottom:16px">' +
        '<span class="eyebrow">Especialidad</span>' +
        '<div class="filtros" style="margin-top:12px">' +
          '<button class="chip' + (!filtro.esp ? ' on' : '') + '" data-f-esp="">Todas</button>' +
          esps.map(e => bloqueado(e.nombre)
            ? '<button class="chip chip--llave" data-llave="' + esc(e.nombre) + '">🔒 ' + esc(e.nombre) + '</button>'
            : '<button class="chip' + (filtro.esp === e.nombre ? ' on' : '') +
              '" data-f-esp="' + esc(e.nombre) + '">' + esc(e.nombre) + ' · ' + e.total + '</button>').join('') +
        '</div>' +
        (temas.length ? '<span class="eyebrow" style="display:block;margin-top:18px">Tema</span>' +
          '<div class="filtros" style="margin-top:12px;margin-bottom:0">' +
          '<button class="chip' + (!filtro.tema ? ' on' : '') + '" data-f-tema="">Todos</button>' +
          temas.map(t => '<button class="chip' + (filtro.tema === t.tema ? ' on' : '') +
            '" data-f-tema="' + esc(t.tema) + '">' + esc(t.tema) + ' · ' + t.total + '</button>').join('') + '</div>' : '') +
      '</div>' +

      '<div class="card" style="margin-bottom:16px">' +
        '<span class="eyebrow">Cuántas preguntas</span>' +
        '<div class="filtros" style="margin-top:12px;margin-bottom:0">' +
          [5,10,20,30].map(n => '<button class="chip' + (filtro.n === n ? ' on' : '') +
            '" data-f-n="' + n + '">' + n + '</button>').join('') +
        '</div>' +
        '<p class="muted" style="margin-top:14px;font-size:13.5px">Hay <b>' + disponibles +
        '</b> preguntas disponibles con este filtro. La selección prioriza lo que fallaste, lo vencido y tus áreas débiles.</p>' +
        '<div class="filtros" style="margin-top:12px;margin-bottom:0">' +
          '<button class="chip' + (filtro.banco === 'todo' ? ' on' : '') + '" data-f-banco="todo">Todo el banco · ' + r.disponibles + '</button>' +
          '<button class="chip' + (filtro.banco === 'curado' ? ' on' : '') + '" data-f-banco="curado">Solo con explicación · ' + r.curadas + '</button>' +
          '<button class="chip' + (filtro.banco === 'extendido' ? ' on' : '') + '" data-f-banco="extendido">Solo exámenes MIR · ' + r.extendidas + '</button>' +
        '</div>' +
        '<div style="margin-top:16px;padding-top:14px;border-top:1px solid var(--linea)">' +
          '<div class="row-b" style="margin-bottom:6px">' +
            '<span class="eyebrow">Explicaciones escritas</span>' +
            '<span class="mono" style="font-size:12.5px">' + r.conExplicacion + ' de ' + (r.curadas + r.extendidas) + '</span></div>' +
          UI.barra(Math.round(r.conExplicacion / Math.max(1, r.curadas + r.extendidas) * 100), true) +
          '<p class="muted" style="margin-top:8px;font-size:12.5px">Las preguntas importadas traen la respuesta oficial del examen. La explicación se redacta por lotes: ya van ' +
          r.enriquecidas + ' de las ' + r.extendidas + ' importadas.</p>' +
        '</div>' +
      '</div>' +

      '<div class="rejilla rejilla--3" style="margin-bottom:18px">' +
        modoCard('🧠', 'Aprender', 'Explicación después de cada pregunta', 'aprender') +
        modoCard('🎯', 'Razonamiento guiado', 'Seis pasos antes de ver las opciones', 'razonar') +
        modoCard('🔁', 'Solo mis errores', r.falladas + ' preguntas falladas esperando', 'errores') +
      '</div>' +

      '<div class="row wrap" style="gap:9px">' +
        '<button class="btn btn--lg" id="btnEmpezar">Empezar sesión →</button>' +
        (r.marcadas ? '<button class="btn btn--fantasma" id="btnMarcadas">Repasar mis ' + r.marcadas + ' marcadas</button>' : '') +
        (r.pendientes ? '<button class="btn btn--fantasma" id="btnVencidas">Repaso vencido (' + r.pendientes + ')</button>' : '') +
      '</div>' +
    '</div>';

    UI.$$('[data-llave]').forEach(b => b.onclick = () => UI.tostada(
      faltaCerrar
        ? 'Cierra ' + faltaCerrar + ' para abrir este bloque. Puedes quitar la norma en Ajustes.'
        : 'Este bloque todavía no está abierto.', 'mal'));

    UI.$$('[data-f-esp]').forEach(b => b.onclick = () => {
      filtro.esp = b.dataset.fEsp || null; filtro.tema = null; entrenar();
    });
    UI.$$('[data-f-tema]').forEach(b => b.onclick = () => { filtro.tema = b.dataset.fTema || null; entrenar(); });
    UI.$$('[data-f-n]').forEach(b => b.onclick = () => { filtro.n = +b.dataset.fN; entrenar(); });
    UI.$$('[data-f-banco]').forEach(b => b.onclick = () => { filtro.banco = b.dataset.fBanco; entrenar(); });
    UI.$$('[data-modo]').forEach(b => b.onclick = () => { filtro.modo = b.dataset.modo; entrenar(); });

    document.getElementById('btnEmpezar').onclick = () => {
      const soloFalladas = filtro.modo === 'errores';
      lanzarEntrenamiento(Object.assign({ esp:filtro.esp, tema:filtro.tema, n:filtro.n, soloFalladas,
        modo: filtro.modo === 'razonar' ? 'razonar' : 'aprender' }, opBanco));
    };
    const bm = document.getElementById('btnMarcadas');
    if (bm) bm.onclick = () => lanzarEntrenamiento({ soloMarcadas:true, n:30 });
    const bv = document.getElementById('btnVencidas');
    if (bv) bv.onclick = () => lanzarEntrenamiento({ soloPendientes:true, n:20 });
  }

  function modoCard(em, titulo, texto, id){
    const on = filtro.modo === id;
    return '<button class="card' + (on ? ' card--carbon' : '') + ' card--flota" data-modo="' + id +
      '" style="text-align:left;cursor:pointer;font:inherit;border:' + (on ? 'none' : '1px solid var(--linea)') + '">' +
      '<span style="font-size:22px">' + em + '</span>' +
      '<b style="display:block;font-family:var(--display);font-size:17px;margin-top:7px">' + esc(titulo) + '</b>' +
      '<small style="font-size:12.5px;' + (on ? 'color:rgba(255,255,255,.6)' : 'color:var(--tinta-60)') + '">' + esc(texto) + '</small></button>';
  }

  function lanzarEntrenamiento(op){
    /* Con la norma activada el entrenamiento sale solo de lo abierto. */
    if (window.Ruta && Ruta.porBloques() && !op.esp){
      const ids = {};
      Ruta.preguntasDisponibles().forEach(function (q) { ids[q.id] = 1; });
      const sel = Motor.seleccionar(op).filter(function (q) { return ids[q.id]; });
      if (sel.length) return Sesion.iniciar({ modo: op.modo || 'aprender',
        titulo: op.titulo || 'Entrenamiento', preguntas: sel });
    }
    const preguntas = Motor.seleccionar(op);
    if (!preguntas.length) return UI.tostada('No hay preguntas con ese filtro', 'mal');
    Sesion.iniciar({
      modo: op.modo || 'aprender',
      titulo: op.soloFalladas ? 'Repaso de errores' : op.soloPendientes ? 'Repaso programado'
              : op.soloMarcadas ? 'Preguntas marcadas' : (op.esp || 'Entrenamiento general'),
      preguntas
    });
  }

  /* ============================================================
     SIMULACRO
     ============================================================ */
  function simulacro(){
    const d = Almacen.datos();
    const total = Motor.banco().length;
    const previos = d.simulacros.slice().reverse();

    const historial = previos.length ? previos.map(s =>
      '<div class="item-lista"><span class="item-lista__n">' + UI.fecha(s.fecha) + '</span>' +
      '<span class="grow"><b style="display:block">' + s.precision + '% · ' + s.correctas + '/' + s.respondidas + '</b>' +
      '<small class="muted">' + esc(s.etiqueta || 'Simulacro') + ' · ' + UI.reloj(s.ms) + '</small></span>' +
      '<span class="chip ' + (s.precision >= 70 ? 'chip--verde' : s.precision >= 50 ? 'chip--yodo' : 'chip--sangria') + '">' +
      (s.precision >= 70 ? 'Aprobatorio' : s.precision >= 50 ? 'Justo' : 'Bajo') + '</span></div>').join('')
      : '<p class="muted">Todavía no has hecho ningún simulacro.</p>';

    const dist = Object.keys(Motor.DISTRIBUCION).map(e =>
      '<div class="row-b" style="font-size:13.5px;padding:5px 0"><span>' + esc(e) + '</span>' +
      '<span class="mono">' + Math.round(Motor.DISTRIBUCION[e] * 100) + '%</span></div>').join('');

    V().innerHTML =
    '<div class="escalona" style="max-width:960px">' +
      '<div class="encabezado"><p class="eyebrow">Modo examen</p>' +
      '<h1>Simulacro ' + (Almacen.programa() === 'unirm' ? 'UNIRMIA' : 'ENURM') + '</h1>' +
      '<p>Con reloj, sin pistas y sin explicación hasta el final. Así es como se siente el examen real.</p></div>' +

      '<div class="rejilla rejilla--2" style="margin-bottom:18px">' +
        '<div class="card card--sangria">' +
          '<span class="eyebrow" style="color:rgba(255,255,255,.5)">Simulacro adaptativo</span>' +
          '<h3 style="font-size:24px;margin:8px 0 10px">Ajustado a tu nivel</h3>' +
          '<p style="color:rgba(255,255,255,.75);font-size:14px">La selección pondera tus errores recientes, tus áreas débiles y las preguntas que hace tiempo no ves. Distribución de referencia:</p>' +
          '<div style="margin-top:14px;border-top:1px solid rgba(255,255,255,.18);padding-top:10px">' + dist + '</div>' +
        '</div>' +
        '<div class="card">' +
          '<span class="eyebrow">Elige el formato</span>' +
          '<div style="display:flex;flex-direction:column;gap:9px;margin-top:14px">' +
  
            '<span class="eyebrow" style="display:block;margin-bottom:8px">Simulacro ENURM — de todo el temario</span>' +
            formato('Simulacro corto', '25 preguntas · 30 minutos', 25, 30) +
            formato('Medio simulacro', '50 preguntas · 60 minutos', 50, 60) +
            formato('Simulacro completo', Math.min(100, total) + ' preguntas · 120 minutos', 100, 120) +
            '<p class="muted" style="margin:12px 0 0;font-size:12.5px">Siempre del temario completo, hayas estudiado o no. Es el único número que responde a "¿estaría listo hoy?".</p>' +
            ((window.Ruta && Ruta.porBloques())
              ? '<div style="border-top:1px solid var(--linea);margin-top:16px;padding-top:16px">' +
                '<span class="eyebrow" style="display:block;margin-bottom:8px">Examen de lo que llevas</span>' +
                '<button class="accion-clinica" id="simMio"><span class="em">📗</span>' +
                '<span class="grow"><b>Examen de mi bloque</b><small>Solo de lo que ya estudiaste · 30 preguntas</small></span>→</button>' +
                '</div>'
              : '') +

          '</div>' +
          '<p class="muted" style="margin-top:14px;font-size:12.5px">El banco tiene ' + total +
          ' preguntas cargadas. Si pides más de las disponibles, se usan todas.</p>' +
        '</div>' +
      '</div>' +

      ((window.Ruta && Ruta.activa())
        ? '<p class="muted" style="margin:-6px 0 18px;font-size:13px">Llevas el ' +
          Ruta.avance().pct + '% del temario recorrido. El simulacro ENURM te pregunta del 100%, que es lo que hará el examen real.</p>'
        : '') +

      '<div class="card"><span class="eyebrow">Tus simulacros anteriores</span>' +
      '<div style="display:flex;flex-direction:column;gap:9px;margin-top:14px">' + historial + '</div></div>' +
    '</div>';

    const sm = document.getElementById('simMio');
    if (sm) sm.onclick = () => {
      const pool = Ruta.preguntasDisponibles().filter(q => !!q.exp);
      if (pool.length < 10) return UI.tostada('Todavía no has abierto suficientes preguntas', 'mal');
      const n = Math.min(30, pool.length);
      const preguntas = pool.slice().sort(() => Math.random() - 0.5).slice(0, n);
      Sesion.iniciar({ modo:'examen', titulo:'Examen de lo que llevas',
        preguntas, tiempoTotal: Math.round(n * 1.2) * 60000,
        etiqueta: 'Mi bloque · ' + n + ' preguntas' });
    };

    UI.$$('[data-sim]').forEach(b => b.onclick = () => {
      const n = +b.dataset.sim, min = +b.dataset.min;
      const preguntas = Motor.seleccionar({ n, distribuida:true });
      UI.modal('<h3 style="font-size:22px;margin-bottom:10px">' + preguntas.length + ' preguntas · ' + min + ' minutos</h3>' +
        '<p class="muted">Sin pistas, sin explicación hasta el final y con el reloj corriendo. Si se acaba el tiempo se califica lo respondido.</p>' +
        '<div class="row" style="margin-top:20px;gap:9px">' +
        '<button class="btn btn--fantasma grow" onclick="this.closest(\'.velo\').remove()">Todavía no</button>' +
        '<button class="btn grow" id="empezarSim">Empezar ahora</button></div>');
      document.getElementById('empezarSim').onclick = () => {
        document.querySelector('.velo').remove();
        Sesion.iniciar({ modo:'examen', titulo:'Simulacro ' + (Almacen.programa() === 'unirm' ? 'UNIRMIA' : 'ENURM'), preguntas,
          tiempoTotal: min * 60000, etiqueta: preguntas.length + ' preguntas' });
      };
    });
  }

  function formato(titulo, texto, n, min){
    return '<button class="accion-clinica" data-sim="' + n + '" data-min="' + min + '">' +
      '<span class="em">📝</span><span class="grow"><b>' + esc(titulo) + '</b><small>' + esc(texto) + '</small></span>→</button>';
  }

  /* ============================================================
     RAZONAR  (UNIRMIA)
     ------------------------------------------------------------
     El puente entre memorizar y decidir. En ciencias basicas es
     facil aprenderse la lista y no saber para que sirve; aqui la
     pregunta llega al reves: primero se piensa en voz alta por los
     seis pasos y solo al final aparecen las opciones, para que no
     se pueda reconocer la respuesta sin haberla razonado.
     ============================================================ */
  function razonar(){
    const asigs = Almacen.materiasUnirm().map(nombre => {
      const info = Almacen.infoMateriaUnirm(nombre);
      return { nombre, cr: info ? info.cr : 0 };
    });
    const hay = {};
    Motor.bancoActivo().forEach(q => { hay[q.esp] = (hay[q.esp] || 0) + 1; });

    const fichas = asigs.map(a =>
      '<button class="card card--flota" data-razon="' + esc(a.nombre) + '"' +
      (hay[a.nombre] ? '' : ' disabled') +
      ' style="text-align:left;cursor:' + (hay[a.nombre] ? 'pointer' : 'not-allowed') +
      ';font:inherit;border:1px solid var(--linea);opacity:' + (hay[a.nombre] ? '1' : '.45') + '">' +
      '<b style="display:block;font-family:var(--display);font-size:16px">' + esc(a.nombre) + '</b>' +
      '<small class="muted">' + (hay[a.nombre] ? hay[a.nombre] + ' preguntas' : 'sin preguntas todavía') + '</small></button>').join('');

    V().innerHTML =
    '<div class="escalona" style="max-width:900px">' +
      '<div class="encabezado"><p class="eyebrow">Razonar</p>' +
      '<h1>Piensa antes de ver las opciones</h1>' +
      '<p>Saberse la tabla no es entenderla. Aquí la pregunta se abre en seis pasos y las ' +
      'opciones aparecen al final, cuando ya decidiste. Es la parte que convierte lo memorizado en criterio.</p></div>' +

      '<div class="card card--carbon" style="margin-bottom:18px">' +
        '<span class="eyebrow" style="color:rgba(255,255,255,.45)">Cómo funciona</span>' +
        '<ul style="margin:12px 0 0;padding-left:18px;color:rgba(255,255,255,.72);font-size:14px;line-height:1.9">' +
          '<li>Se te presenta el escenario sin opciones a la vista.</li>' +
          '<li>Dices qué te llama la atención y qué mecanismo lo explica.</li>' +
          '<li>Solo entonces aparecen las cuatro opciones.</li>' +
          '<li>Al final se compara tu razonamiento con el correcto, paso por paso.</li>' +
        '</ul>' +
      '</div>' +

      (asigs.length
        ? '<span class="eyebrow">Elige asignatura</span>' +
          '<div class="rejilla rejilla--3" style="margin:12px 0 18px">' + fichas + '</div>'
        : '<div class="card card--yodo" style="margin-bottom:18px"><p>Elige primero tus materias, en Inicio.</p></div>') +

      '<button class="btn btn--lg" id="btnRazonarTodo">Razonar con todas mis materias →</button>' +
    '</div>';

    UI.$$('[data-razon]').forEach(b => b.onclick = () => lanzarRazonar(b.dataset.razon));
    document.getElementById('btnRazonarTodo').onclick = () => lanzarRazonar(null);
  }

  function lanzarRazonar(esp){
    const preguntas = Motor.seleccionar(esp ? { esp, n:8 } : { n:8, distribuida:true });
    if (!preguntas.length) return UI.tostada('Todavía no hay preguntas de eso', 'mal');
    Sesion.iniciar({ modo:'razonar', titulo: esp || 'Razonamiento guiado', preguntas });
  }

  /* ============================================================
     DESAFIO
     ============================================================ */
  function desafio(){
    const dificiles = Motor.seleccionar({ difMin:4, n:999 }).length;
    V().innerHTML =
    '<div class="escalona" style="max-width:860px">' +
      '<div class="encabezado"><p class="eyebrow">Modo desafío</p>' +
      '<h1>Casos difíciles contra reloj</h1>' +
      '<p>Sesenta segundos por pregunta, tres vidas y multiplicador por racha. Para cuando ya dominas lo básico.</p></div>' +

      '<div class="card card--carbon" style="margin-bottom:18px">' +
        '<div class="row-b"><div>' +
          '<span class="eyebrow" style="color:rgba(255,255,255,.45)">Reglas</span>' +
          '<h3 style="font-size:22px;margin-top:6px">3 vidas · 60 segundos · sin ayudas</h3>' +
        '</div><span style="font-size:34px">⚔️</span></div>' +
        '<ul style="margin:14px 0 0;padding-left:18px;color:rgba(255,255,255,.72);font-size:14px;line-height:1.9">' +
          '<li>Cada acierto suma 100 puntos más el tiempo que te sobre.</li>' +
          '<li>Dos aciertos seguidos activan el multiplicador, hasta ×5.</li>' +
          '<li>Fallar o quedarte sin tiempo cuesta una vida.</li>' +
        '</ul>' +
      '</div>' +

      '<div class="rejilla rejilla--2" style="margin-bottom:18px">' +
        '<button class="card card--yodo card--flota" data-reto="10" style="text-align:left;cursor:pointer;font:inherit;border:none">' +
          '<span style="font-size:24px">🔥</span><b style="display:block;font-family:var(--display);font-size:19px;margin-top:8px">Reto de 10</b>' +
          '<small class="muted">Rápido. ¿Puedes hacer 9 de 10?</small></button>' +
        '<button class="card card--rosa card--flota" data-reto="20" style="text-align:left;cursor:pointer;font:inherit;border:none">' +
          '<span style="font-size:24px">💀</span><b style="display:block;font-family:var(--display);font-size:19px;margin-top:8px">Alto rendimiento</b>' +
          '<small class="muted">20 preguntas, solo dificultad alta y muy alta</small></button>' +
      '</div>' +

      '<p class="muted" style="font-size:13.5px">Hay ' + dificiles + ' preguntas de dificultad alta o muy alta en el banco.</p>' +

      '<div class="card card--lila" style="margin-top:18px">' +
        '<div class="row-b" style="flex-wrap:wrap;gap:10px"><div>' +
          '<span class="eyebrow">Nuevo</span>' +
          '<h3 style="font-size:19px;margin-top:4px">Duelo en vivo contra un compañero</h3>' +
          '<p class="muted" style="font-size:13.5px;margin-top:4px">Las mismas preguntas, al mismo tiempo, con el marcador del otro en vivo. Se juega por código, no contra desconocidos.</p>' +
        '</div><span style="font-size:30px">🤺</span></div>' +
        '<button class="btn btn--sm" id="btnDuelo" style="margin-top:12px">Ir a Duelo en vivo</button>' +
      '</div>' +
    '</div>';

    UI.$$('[data-reto]').forEach(b => b.onclick = () => {
      const n = +b.dataset.reto;
      const preguntas = Motor.seleccionar(n === 20 ? { difMin:4, n } : { n });
      if (!preguntas.length) return UI.tostada('No hay preguntas disponibles', 'mal');
      Sesion.iniciar({ modo:'desafio', titulo:'Desafío', preguntas, tiempoPregunta:60000, vidas:3 });
    });
    document.getElementById('btnDuelo').onclick = () => App.ir('duelo');
  }

  /* ============================================================
     BIBLIOTECA
     ============================================================ */
  let bibFiltro = { esp:null, texto:'' };

  function biblioteca(){
    const esps = Motor.especialidades();
    let lista = Motor.banco().filter(q => !Motor.enRevision(q.id));
    if (bibFiltro.esp) lista = lista.filter(q => q.esp === bibFiltro.esp);
    if (bibFiltro.texto){
      const t = bibFiltro.texto.toLowerCase();
      lista = lista.filter(q =>
        (q.enunciado + ' ' + (q.caso || '') + ' ' + q.sub + ' ' + q.tema + ' ' + (q.tags || []).join(' ')).toLowerCase().indexOf(t) >= 0);
    }

    const items = lista.slice(0, 120).map(q => {
      const s = Motor.estadoPregunta(q.id);
      const estado = !s ? '<span class="chip">Sin ver</span>'
        : s.fallos > s.aciertos ? '<span class="chip chip--sangria">Fallada</span>'
        : s.paso >= 4 ? '<span class="chip chip--verde">Dominada</span>'
        : '<span class="chip chip--yodo">En progreso</span>';
      return '<div class="item-lista" data-q="' + q.id + '">' +
        '<span class="item-lista__n">' + esc(q.id) + '</span>' +
        '<span class="grow"><b style="display:block;font-size:14px">' + esc(q.sub) + '</b>' +
        '<small class="muted">' + esc(q.esp) + ' · ' + esc(q.tema) + '</small></span>' +
        estado + '</div>';
    }).join('');

    V().innerHTML =
    '<div class="escalona">' +
      '<div class="encabezado"><p class="eyebrow">Biblioteca</p>' +
      '<h1>Todo el banco, abierto</h1>' +
      '<p>Cada pregunta con su explicación, su trampa y su bibliografía. Úsalo como material de consulta, no solo de examen.</p></div>' +

      '<div class="card" style="margin-bottom:16px">' +
        '<div class="buscador" style="max-width:none;box-shadow:none;border-color:var(--linea)">' +
          '<span>🔍</span><input id="bibBuscar" placeholder="Buscar por tema, síntoma o palabra clave…" value="' + esc(bibFiltro.texto) + '"></div>' +
        '<div class="filtros" style="margin-top:14px;margin-bottom:0">' +
          '<button class="chip' + (!bibFiltro.esp ? ' on' : '') + '" data-b-esp="">Todas · ' + Motor.banco().length + '</button>' +
          esps.map(e => '<button class="chip' + (bibFiltro.esp === e.nombre ? ' on' : '') +
            '" data-b-esp="' + esc(e.nombre) + '">' + esc(e.nombre) + ' · ' + e.total + '</button>').join('') +
        '</div>' +
      '</div>' +

      '<p class="muted" style="margin-bottom:12px;font-size:13.5px">' + lista.length + ' preguntas' +
      (lista.length > 120 ? ' · mostrando las primeras 120' : '') + '</p>' +
      '<div style="display:flex;flex-direction:column;gap:9px">' + (items || '<p class="muted">Nada coincide con esa búsqueda.</p>') + '</div>' +
    '</div>';

    UI.$$('[data-b-esp]').forEach(b => b.onclick = () => { bibFiltro.esp = b.dataset.bEsp || null; biblioteca(); });
    UI.$$('[data-q]').forEach(el => el.onclick = () => Sesion.revisarPregunta(el.dataset.q));
    const inp = document.getElementById('bibBuscar');
    let t;
    inp.oninput = () => { clearTimeout(t); t = setTimeout(() => {
      bibFiltro.texto = inp.value; biblioteca();
      const n = document.getElementById('bibBuscar'); n.focus(); n.setSelectionRange(n.value.length, n.value.length);
    }, 320); };
  }

  /* ============================================================
     PROGRESO
     ============================================================ */
  function progreso(){
    const r = Motor.resumen();
    const areas = Motor.dominioPorEspecialidad();
    const serie = Motor.serieDiaria(14);
    const errores = Motor.erroresPorTipo();
    const frag = Motor.fragilidad();
    const meds = Motor.medallas();
    const mapa = Motor.mapaConocimiento();

    if (r.respondidas === 0){
      V().innerHTML = '<div class="encabezado"><h1>Todavía no hay nada que medir</h1>' +
        '<p>Responde algunas preguntas y esta pantalla se llena: dominio por área, tipos de error, curva de precisión y mapa de conocimiento.</p></div>' +
        '<button class="btn btn--lg" onclick="App.ir(\'entrenar\')">Empezar a entrenar →</button>';
      return;
    }

    const filasAreas = areas.map(a =>
      '<div class="dominio__fila" data-ir-esp="' + esc(a.nombre) + '">' +
        '<div class="row-b"><b>' + esc(a.nombre) + '</b><span class="mono">' + UI.pctTexto(a.dominio) + '</span></div>' +
        UI.barra(a.dominio) +
        '<small class="muted" style="font-size:12px">' + a.respondidas + ' respondidas</small></div>').join('');

    const filasError = errores.filter(e => e.n > 0).map(e =>
      '<div style="margin-bottom:12px"><div class="row-b" style="margin-bottom:5px">' +
      '<span class="row" style="gap:8px"><span class="err-punto" style="background:' + e.color + '"></span>' +
      '<b style="font-size:13.5px">' + esc(e.nombre) + '</b></span>' +
      '<span class="mono" style="font-size:13px">' + e.n + ' · ' + e.pct + '%</span></div>' +
      '<div class="barra barra--fina"><i style="width:' + e.pct + '%;background:' + e.color + '"></i></div></div>').join('');

    const nodos = mapa.map((esp, i) =>
      '<div class="nodo" data-nodo="' + i + '">' +
        '<button class="nodo__cabeza"><span class="nodo__flecha">▶</span>' +
        '<b class="grow">' + esc(esp.esp) + '</b>' +
        '<span class="mono" style="font-size:13px">' + UI.pctTexto(esp.dominio) + '</span></button>' +
        '<div class="nodo__hijos">' +
          esp.temas.map(t =>
            '<div><div class="row-b" style="margin-bottom:6px"><b style="font-size:13.5px">' + esc(t.tema) + '</b>' +
            '<span class="mono" style="font-size:12.5px">' + UI.pctTexto(t.dominio) + '</span></div>' +
            t.subs.map(s => '<div class="hoja" data-hoja-esp="' + esc(esp.esp) + '" data-hoja-tema="' + esc(t.tema) + '">' +
              '<span class="grow" style="font-size:13px">' + esc(s.sub) + '</span>' +
              UI.barra(s.dominio) + '<span class="mono" style="font-size:12px;width:38px;text-align:right">' +
              UI.pctTexto(s.dominio) + '</span></div>').join('') + '</div>').join('') +
        '</div>' +
      '</div>').join('');

    V().innerHTML =
    '<div class="escalona">' +
      '<div class="encabezado"><p class="eyebrow">Mi progreso</p><h1>Cómo estás aprendiendo</h1>' +
      '<p>No solo qué fallaste: también cómo lo fallaste y en qué parte del mapa está el hueco.</p></div>' +

      '<div class="rejilla rejilla--4" style="margin-bottom:18px">' +
        '<div class="metrica"><b>' + r.respondidas + '</b><span>Respondidas</span></div>' +
        '<div class="metrica"><b>' + r.precision + '%</b><span>Precisión global</span></div>' +
        '<div class="metrica"><b>' + r.simulacros + '</b><span>Simulacros</span></div>' +
        '<div class="metrica"><b>' + r.cobertura + '%</b><span>Banco recorrido</span></div>' +
      '</div>' +

      '<div class="rejilla rejilla--tablero" style="margin-bottom:18px">' +
        '<div class="card"><span class="eyebrow">Precisión de los últimos 14 días</span>' +
          '<div style="margin-top:14px">' + UI.grafico(serie) + '</div></div>' +
        '<div class="card"><span class="eyebrow">Cómo estás fallando</span>' +
          '<p class="muted" style="margin:6px 0 14px;font-size:13px">Clasificación de tus errores. Saber el tipo de error dice más que la especialidad.</p>' +
          (filasError || '<p class="muted">Aún no has clasificado ningún error. Cuando falles una pregunta, elige el motivo: se acumula aquí.</p>') +
          (frag.total >= 5 ? '<div class="bloque bloque--clave" style="margin-top:14px"><span class="eyebrow">Confianza vs conocimiento</span>' +
          '<p>' + frag.fragil + ' aciertos con poca seguridad y ' + frag.excesoConfianza +
          ' errores con mucha seguridad. Los primeros son conocimiento frágil; los segundos, puntos ciegos.</p></div>' : '') +
        '</div>' +
      '</div>' +

      '<div class="card" style="margin-bottom:18px"><span class="eyebrow">Dominio por especialidad</span>' +
        '<p class="muted" style="margin:6px 0 16px;font-size:13px">Ordenado de menor a mayor dominio. Toca cualquiera para entrenar esa área.</p>' +
        '<div class="dominio">' + filasAreas + '</div></div>' +

      '<div class="card" style="margin-bottom:18px"><span class="eyebrow">Mapa de conocimiento</span>' +
        '<p class="muted" style="margin:6px 0 16px;font-size:13px">Especialidad → tema → subtema. Ahí es donde se ve el hueco exacto.</p>' +
        '<div class="mapa">' + nodos + '</div></div>' +

      '<div class="card"><span class="eyebrow">Medallas</span>' +
        '<div class="medallas" style="margin-top:14px">' +
          meds.map(m => '<div class="medalla' + (m.ganada ? ' ganada' : '') + '">' +
            '<span class="em">' + m.em + '</span><b>' + esc(m.nombre) + '</b>' +
            '<small>' + esc(m.desc) + '</small></div>').join('') +
        '</div></div>' +
    '</div>';

    UI.$$('[data-ir-esp]').forEach(el => el.onclick = () => App.ir('entrenar', { esp: el.dataset.irEsp }));
    UI.$$('.nodo__cabeza').forEach(b => b.onclick = () => b.parentElement.classList.toggle('abierto'));
    UI.$$('.hoja').forEach(el => el.onclick = e => {
      e.stopPropagation();
      lanzarEntrenamiento({ esp: el.dataset.hojaEsp, tema: el.dataset.hojaTema, n:10 });
    });
  }

  /* ============================================================
     PREPARACION ENURM
     ============================================================ */
  function preparacion(){
    const p = Motor.preparacion();
    const d = Almacen.datos();

    const fuerzas = p.fuerzas.length
      ? p.fuerzas.map(a => '<div class="row" style="gap:9px;padding:7px 0"><span>🟢</span><b class="grow">' + esc(a.nombre) + '</b><span class="mono">' + a.dominio + '%</span></div>').join('')
      : '<p class="muted">Todavía no hay ningún área por encima del 75%.</p>';

    const debiles = p.debilidades.length
      ? p.debilidades.map(a => '<div class="row" style="gap:9px;padding:7px 0;cursor:pointer" data-deb="' + esc(a.nombre) + '">' +
          '<span>' + (a.dominio < 50 ? '🔴' : '🟠') + '</span><b class="grow">' + esc(a.nombre) + '</b>' +
          '<span class="mono">' + a.dominio + '%</span></div>').join('')
      : '<p class="muted">Ninguna área por debajo del 65%. Buen equilibrio.</p>';

    V().innerHTML =
    '<div class="escalona" style="max-width:1000px">' +
      '<div class="encabezado"><p class="eyebrow">Índice de preparación</p>' +
      '<h1>¿Estoy listo para ' + EX() + '?</h1>' +
      '<p>' + esc(p.detalle) + '</p></div>' +

      '<div class="rejilla rejilla--tablero" style="margin-bottom:18px">' +
        '<div class="card" style="text-align:center;padding:30px">' +
          UI.anillo(p.pct, p.etiqueta) +
          '<p class="muted" style="margin-top:18px;font-size:13.5px;max-width:420px;margin-left:auto;margin-right:auto">' +
          (p.pct >= 85 ? 'Estás en rango de preparación alto. Mantén el ritmo y no abandones las áreas fuertes.'
           : p.pct >= 70 ? 'Vas encaminado. Cerrar dos o tres debilidades te mueve mucho el índice.'
           : p.pct >= 50 ? 'Hay base, pero el índice se sostiene sobre pocas áreas. Amplía la cobertura.'
           : 'Etapa inicial. Lo que más sube este número ahora es volumen de práctica con explicación.') + '</p>' +
        '</div>' +
        '<div style="display:flex;flex-direction:column;gap:16px">' +
          '<div class="card card--verde"><span class="eyebrow">Fortalezas</span><div style="margin-top:10px">' + fuerzas + '</div></div>' +
          '<div class="card card--rosa"><span class="eyebrow">Debilidades</span><div style="margin-top:10px">' + debiles + '</div></div>' +
        '</div>' +
      '</div>' +

      '<div class="card"><span class="eyebrow">Quién te guía</span>' +
        '<h3 style="font-size:22px;margin:8px 0 10px">Arturo lleva tu recorrido</h3>' +
        '<p class="muted" style="font-size:13.5px">El índice de arriba te dice dónde estás. El recorrido de Arturo te dice qué hacer con eso: qué tema toca hoy, en qué orden y cuándo medirte.</p>' +
        '<button class="btn btn--sm" style="margin-top:14px" id="prepRuta">Ir con Arturo</button>' +
      '</div>' +
    '</div>';

    document.getElementById('prepRuta').onclick = () => App.ir('ruta');
    UI.$$('[data-deb]').forEach(el => el.onclick = () => App.ir('entrenar', { esp: el.dataset.deb }));
  }

  /* ============================================================
     AJUSTES
     ============================================================ */
  /* Marca el chip activo del selector de Apariencia cuando el modo cambia por
     cualquier via. Un solo oyente; si Ajustes no esta en pantalla, no hace nada. */
  if (!window.__temaChipsOyente) {
    window.__temaChipsOyente = true;
    document.addEventListener('tema', () => {
      const act = window.Tema ? Tema.actual() : 'auto';
      UI.$$('[data-tema-op]').forEach(x => {
        const on = x.dataset.temaOp === act;
        x.classList.toggle('on', on);
        x.setAttribute('aria-pressed', String(on));
      });
    });
  }

  function ajustes(){
    const d = Almacen.datos();
    const s = Almacen.sesion();
    const a = d.ajustes;
    const temaAct = window.Tema ? Tema.actual() : 'auto';

    V().innerHTML =
    '<div class="escalona" style="max-width:760px">' +
      '<div class="encabezado"><p class="eyebrow">Ajustes</p><h1>Tu cuenta y tu forma de estudiar</h1></div>' +

      '<div class="card" style="margin-bottom:16px"><span class="eyebrow">Cuenta</span>' +
        '<div class="row" style="margin-top:14px;gap:14px">' +
          '<span class="avatar" style="width:52px;height:52px;font-size:20px">' + esc(d.perfil.nombre.charAt(0).toUpperCase()) + '</span>' +
          '<div class="grow"><b style="font-size:17px;display:block">' + esc(d.perfil.nombre) + '</b>' +
          '<small class="muted">usuario: ' + esc(s.usuario) + ' · desde ' + UI.fecha(d.perfil.creado) + '</small></div>' +
          '<button class="btn btn--sm btn--fantasma" id="btnClave">Cambiar contraseña</button>' +
        '</div>' +
      '</div>' +

      /* Plan actual y renovacion. Se rellena con la nube (miPlan, abajo). */
      '<div class="card miplan" id="tarjetaMembresia" style="margin-bottom:16px"><span class="eyebrow">Tu membresía</span>' +
        '<div id="miPlanInfo"><p class="muted" style="margin-top:10px;font-size:13.5px">Consultando tu plan…</p></div>' +
      '</div>' +

      (Almacen.programa() === 'unirm'
        ? '<div class="card" style="margin-bottom:16px"><span class="eyebrow">Tus materias</span>' +
          '<p class="muted" style="margin:8px 0 12px;font-size:13.5px">' +
          (Almacen.materiasUnirm().length
            ? Almacen.materiasUnirm().length + ' materia' + (Almacen.materiasUnirm().length === 1 ? '' : 's') + ' activa' + (Almacen.materiasUnirm().length === 1 ? '' : 's') + '. Esto controla qué ves en Temario, Estudiar, Entrenar, Simulacro, Biblioteca y Casos.'
            : 'Todavía no has elegido materias.') +
          '</p>' +
          '<button class="btn btn--sm" id="btnCambiarMaterias">Elegir materias</button>' +
        '</div>'
        : '') +

      '<div class="card" style="margin-bottom:16px"><span class="eyebrow">Apariencia</span>' +
        '<div class="row wrap" id="selTema" role="group" aria-label="Modo de color" style="gap:9px;margin-top:14px">' +
          [['auto','Automático'],['claro','Claro'],['oscuro','Oscuro']].map(o =>
            '<button type="button" class="chip' + (temaAct === o[0] ? ' on' : '') + '" data-tema-op="' + o[0] + '" aria-pressed="' + (temaAct === o[0]) + '">' + o[1] + '</button>'
          ).join('') +
        '</div>' +
        '<p class="muted" style="margin:10px 0 0;font-size:13px">Automático sigue el modo de tu teléfono o computadora.</p>' +
      '</div>' +

      '<div class="card" style="margin-bottom:16px"><span class="eyebrow">Cómo quieres entrenar</span>' +
        conmutador('pedirConfianza', 'Preguntar mi nivel de confianza', 'Antes de confirmar, declaras qué tan seguro estás. Acertar con poca seguridad se trata como conocimiento frágil.', a.pedirConfianza) +
        conmutador('defenderRespuesta', 'Pedirme que defienda mi respuesta', 'Escribes tu razonamiento antes de ver el resultado y recibes análisis del argumento, no solo del acierto.', a.defenderRespuesta) +
        conmutador('bancoExtendido', 'Incluir el banco extendido',
          'Añade ' + Motor.resumen().extendidas + ' preguntas reales del MIR de medicina (España, 2013-2022) a las ' +
          Motor.resumen().curadas + ' redactadas aquí. ' + Motor.resumen().enriquecidas +
          ' ya tienen explicación completa; el resto trae la respuesta oficial pero todavía no el porqué. ' +
          'No se incluye el bloque del examen FIR de farmacia, que quedó fuera por no ser materia del ENURM. ' +
          'Apágalo si prefieres estudiar solo con explicación completa.', a.bancoExtendido) +
        conmutador('porBloques', 'Estudiar por bloques en orden',
          'Eliges los bloques y su orden, y no pasas al siguiente hasta cerrar el anterior con sus temas hechos y su examen aprobado. Al apagarlo desaparecen los candados y entras a lo que quieras; tu avance se sigue registrando igual.',
          a.porBloques !== false) +
        conmutador('reexplicar', Arturo.nombre() + ' puede reformular',
          'Cuando falles una pregunta y la explicación no te entre, puedes pedirle a ' + Arturo.nombre() +
          ' que te la cuente de otra forma, partiendo solo de lo que ya está escrito para esa pregunta. Necesita internet y cuenta en la nube.',
          a.reexplicar !== false) +
        conmutador('guias', 'Guías de cada sección',
          'La primera vez que entras a una sección, ' + Arturo.nombre() + ' te enseña para qué sirve cada cosa. ' +
          'Sale una sola vez; después la consultas cuando quieras con el botón ? de arriba.', a.guias !== false) +
      '</div>' +

      '<div class="card" style="margin-bottom:16px"><span class="eyebrow">Copia de seguridad</span>' +
        '<p class="muted" style="margin:8px 0 14px;font-size:13.5px">Tu progreso vive solo en este navegador. Si vas a formatear, cambiar de computadora o limpiar datos, exporta primero.</p>' +
        '<div class="row wrap" style="gap:9px">' +
          '<button class="btn btn--sm" id="btnExportar">Exportar mi progreso</button>' +
          '<button class="btn btn--sm btn--fantasma" id="btnImportar">Importar desde archivo</button>' +
          '<input type="file" id="archivo" accept="application/json" class="hidden">' +
        '</div>' +
      '</div>' +

      '<div class="card"><span class="eyebrow">Zona delicada</span>' +
        '<div class="row wrap" style="gap:9px;margin-top:14px">' +
          '<button class="btn btn--sm btn--fantasma" id="btnReiniciar">Borrar mi progreso</button>' +
          '<button class="btn btn--sm btn--carbon" id="btnSalirCuenta">Cerrar sesión</button>' +
        '</div>' +
      '</div>' +
    '</div>';


    const btnMaterias = document.getElementById('btnCambiarMaterias');
    if (btnMaterias) btnMaterias.onclick = () => abrirSelectorMaterias(ajustes);

    UI.$$('[data-tema-op]').forEach(b => b.onclick = () => Tema.poner(b.dataset.temaOp));

    UI.$$('[data-ajuste]').forEach(b => b.onclick = () => {
      const k = b.dataset.ajuste;
      d.ajustes[k] = !d.ajustes[k];
      Almacen.guardar(); ajustes();
    });

    miPlan();
    document.getElementById('btnClave').onclick = () => {
      UI.modal('<h3 style="font-size:21px;margin-bottom:16px">Cambiar contraseña</h3>' +
        '<div class="campo"><label>Contraseña actual</label><input type="password" id="c1"></div>' +
        '<div class="campo"><label>Nueva contraseña</label><input type="password" id="c2"></div>' +
        '<div id="msgClave"></div>' +
        '<button class="btn btn--ancho" style="margin-top:14px" id="guardarClave">Guardar</button>');
      document.getElementById('guardarClave').onclick = () => {
        const r = Almacen.cambiarClave(document.getElementById('c1').value, document.getElementById('c2').value);
        if (!r.ok) return document.getElementById('msgClave').innerHTML = '<div class="aviso">' + esc(r.error) + '</div>';
        document.querySelector('.velo').remove();
        UI.tostada('Contraseña actualizada', 'ok');
      };
    };

    document.getElementById('btnExportar').onclick = () => {
      const txt = Almacen.exportar();
      const blob = new Blob([txt], { type:'application/json' });
      const a2 = document.createElement('a');
      a2.href = URL.createObjectURL(blob);
      a2.download = 'enurm-progreso-' + Almacen.hoyISO() + '.json';
      a2.click();
      UI.tostada('Archivo descargado', 'ok');
    };
    document.getElementById('btnImportar').onclick = () => document.getElementById('archivo').click();
    document.getElementById('archivo').onchange = e => {
      const f = e.target.files[0]; if (!f) return;
      const lector = new FileReader();
      lector.onload = () => {
        const r = Almacen.importar(lector.result);
        UI.tostada(r.ok ? 'Progreso importado' : r.error, r.ok ? 'ok' : 'mal');
        if (r.ok) App.ir('inicio');
      };
      lector.readAsText(f);
    };

    document.getElementById('btnReiniciar').onclick = () => {
      UI.modal('<h3 style="font-size:21px;margin-bottom:10px">¿Borrar todo tu progreso?</h3>' +
        '<p class="muted">Se pierden respuestas, simulacros, rachas y medallas. La cuenta se mantiene. Esto no se puede deshacer.</p>' +
        '<div class="row" style="margin-top:20px;gap:9px">' +
        '<button class="btn btn--fantasma grow" onclick="this.closest(\'.velo\').remove()">Cancelar</button>' +
        '<button class="btn grow" id="siBorrar">Sí, borrar</button></div>');
      document.getElementById('siBorrar').onclick = () => {
        Almacen.reiniciarProgreso();
        document.querySelector('.velo').remove();
        UI.tostada('Progreso borrado');
        App.ir('inicio');
      };
    };
    document.getElementById('btnSalirCuenta').onclick = async (ev) => {
      const b = ev.currentTarget; b.disabled = true; b.textContent = 'Guardando y saliendo…';
      await Almacen.salir();
      location.href = 'index.html';
    };
  }

  function conmutador(id, titulo, texto, on){
    return '<div class="row" style="gap:14px;padding:14px 0;border-bottom:1px solid var(--linea);align-items:flex-start">' +
      '<div class="grow"><b style="font-size:14.5px">' + esc(titulo) + '</b>' +
      '<p class="muted" style="font-size:13px;margin-top:3px">' + esc(texto) + '</p></div>' +
      '<button class="btn btn--sm ' + (on ? '' : 'btn--fantasma') + '" data-ajuste="' + id + '">' +
      (on ? 'Activado' : 'Desactivado') + '</button></div>';
  }

  /* ============================================================
     MEMBRESÍA VENCIDA
     Sale cuando se intenta entrar a una pantalla de práctica sin
     membresía al día. Leer (Estudiar, Temario) sigue abierto a
     propósito: quien se quedó a medias vuelve antes si puede seguir
     repasando que si se encuentra una puerta cerrada.
     ============================================================ */
  const WHATSAPP = '18493712222';

  function membresiaVencida(info){
    const plan = (info && info.plan) || '';
    const vence = info && info.vence
      ? UI.fecha(new Date(info.vence).getTime()) : null;
    const texto = encodeURIComponent(
      'Hola, quiero renovar mi membresía de ' +
      (Almacen.programa() === 'unirm' ? 'UNIRMIA' : 'ENURMIA') + '.\n\n' +
      'Mi correo de la cuenta: ' + ((Almacen.sesion() || {}).correo || '') + '\n\n' +
      '¿Me pasas el número de cuenta para hacer el pago?');

    V().innerHTML =
      '<div class="encabezado"><p class="eyebrow">Tu membresía</p>' +
      '<h1>Se venció tu acceso a la práctica</h1>' +
      '<p class="muted" style="max-width:62ch">' +
        (vence ? 'Tu plan ' + esc(plan) + ' venció el ' + esc(vence) + '. ' : '') +
        'Puedes seguir leyendo <b>Estudiar</b> y <b>Temario</b> con normalidad, y tu progreso ' +
        'está intacto. Para volver a los simulacros, las preguntas y las flashcards, ' +
        'renueva tu membresía.</p></div>' +

      /* Dos caminos lado a lado en pantallas anchas: el ticket de PayPal
         (solo ENURMIA, se rellena abajo si PayPal esta disponible) y
         WhatsApp + codigo. Si no hay PayPal, WhatsApp ocupa todo. */
      '<div class="renovar renovar--solo" id="renovar">' +
      '<div class="renovar__pp hidden" id="renovarPayPal"></div>' +
      '<div class="card renovar__wa" style="padding:26px">' +
        '<b style="font-size:15px">Renovar por WhatsApp</b>' +
        '<p class="muted" style="font-size:13.5px;margin:8px 0 18px">' +
          'Escríbenos, te pasamos el número de cuenta y al confirmar el pago ' +
          'recibes un código. Lo escribes aquí abajo y vuelves a entrar al instante.</p>' +

        '<div class="row" style="gap:22px;align-items:flex-start;flex-wrap:wrap">' +
          '<div class="grow" style="min-width:210px">' +
            '<a class="btn btn--ancho" href="https://wa.me/' + WHATSAPP + '?text=' + texto +
              '" target="_blank" rel="noopener" ' +
              'style="background:#25D366;border-color:#25D366;color:#0B3D22">Abrir WhatsApp</a>' +
            '<p class="muted" style="font-size:12px;margin-top:8px">Si estás en la computadora, ' +
              'escanea el código con tu teléfono.</p>' +
          '</div>' +
          '<img src="assets/img/qr-whatsapp.png" alt="Código QR de WhatsApp" ' +
            'style="width:128px;height:128px;border:1.5px solid var(--linea);border-radius:10px;padding:6px;background:#fff">' +
        '</div>' +

        '<div style="margin-top:22px;padding-top:20px;border-top:1px solid var(--linea)">' +
          '<label for="codigoRenovar" style="display:block;font-size:12px;font-weight:800;margin-bottom:7px">' +
            'Ya tengo mi código</label>' +
          '<div class="row" style="gap:9px">' +
            '<input id="codigoRenovar" class="grow" type="text" placeholder="ENUR-XXXXXXXX" ' +
              'autocomplete="off" spellcheck="false" maxlength="20" ' +
              'style="padding:12px 14px;border-radius:10px;border:1.5px solid var(--linea);font:inherit">' +
            '<button class="btn" id="btnRenovar">Activar</button>' +
          '</div>' +
          '<div id="avisoRenovar"></div>' +
        '</div>' +
      '</div>' +
      '</div>';

    const btn = document.getElementById('btnRenovar');
    btn.onclick = async () => {
      const cod = document.getElementById('codigoRenovar').value.trim();
      const caja = document.getElementById('avisoRenovar');
      if (cod.length < 6){
        caja.innerHTML = '<div class="aviso">Escribe el código completo.</div>';
        return;
      }
      btn.disabled = true; btn.textContent = 'Comprobando…';
      let r = { ok:false, error:'No se pudo conectar.' };
      try { r = await Nube.canjearCodigo(cod); } catch (e) {}
      btn.disabled = false; btn.textContent = 'Activar';
      if (!r.ok){
        caja.innerHTML = '<div class="aviso">' + esc(r.error) + '</div>';
        return;
      }
      caja.innerHTML = '<div class="aviso aviso--ok">Membresía activa. Recargando…</div>';
      setTimeout(() => location.reload(), 900);
    };

    renovarConPayPal();
  }

  /* ============================================================
     MEMBRESÍA
     Pantalla propia (menu de abajo, debajo de "Te escuchamos"): el plan,
     cuanto queda, el ticket de PayPal ya abierto (solo ENURMIA), otras
     formas de pagar y el historial de pagos. Cualquiera puede renovar
     antes de que venza (tambien con prueba o cortesia): los meses nuevos
     se suman al final, asi que no pierde dias.
     En Ajustes queda solo un resumen con un enlace a esta pantalla.
     ============================================================ */
  const NOMBRE_PLAN = { prueba:'Prueba gratis', cortesia:'Cortesía', mensual:'1 mes',
                        trimestral:'3 meses', semestral:'6 meses', anual:'12 meses' };
  const fechaLarga = f => f.toLocaleDateString('es-DO', { day:'numeric', month:'long', year:'numeric' });

  function sesionNube(){
    const ses = Almacen.sesion();
    return !!(ses && ses.nube && window.Nube && Nube.disponible());
  }

  /* Lo que se ensena del plan, sacado de la fila de suscripciones. */
  function leerPlan(sus){
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const vence = sus && sus.vence ? new Date(String(sus.vence).slice(0, 10) + 'T00:00:00') : null;
    const dias = vence ? Math.round((vence - hoy) / 86400000) : null;
    const activa = !!(sus && sus.estado === 'activa' && dias !== null && dias >= 0);
    const total = sus && sus.inicia && vence
      ? Math.max(1, Math.round((vence - new Date(String(sus.inicia).slice(0, 10) + 'T00:00:00')) / 86400000)) : 30;
    return {
      activa, dias,
      nombre: sus ? (NOMBRE_PLAN[sus.plan] || sus.plan) : 'Sin membresía',
      estado: !sus ? '' : activa
        ? '<span class="miplan__estado miplan__estado--ok">Activa</span>'
        : '<span class="miplan__estado miplan__estado--no">Vencida</span>',
      detalle: !sus
        ? 'Todavía no tienes un plan. Elige uno para practicar sin límites.'
        : activa
          ? 'Vence el ' + fechaLarga(vence) + '. ' + (dias === 0 ? 'Hoy es el último día.' : 'Te queda' + (dias === 1 ? ' 1 día.' : 'n ' + dias + ' días.'))
          : 'Venció el ' + fechaLarga(vence) + '. Renueva para volver a la práctica.',
      pct: activa ? Math.max(3, Math.min(100, Math.round(dias / total * 100))) : 0,
      barra: !!sus
    };
  }

  function bloquePlan(d){
    return '<b class="miplan__nombre">' + esc(d.nombre) + '</b>' + d.estado +
      '<p class="muted miplan__detalle">' + esc(d.detalle) + '</p>' +
      (d.barra ? '<div class="miplan__barra" aria-hidden="true"><i style="width:' + d.pct + '%"></i></div>' : '');
  }

  function textoWhatsAppRenovar(){
    return encodeURIComponent('Hola, quiero renovar mi membresía de ' +
      (Almacen.programa() === 'unirm' ? 'UNIRMIA' : 'ENURMIA') + '.' + '\n' + '\n' +
      'Mi correo de la cuenta: ' + ((Almacen.sesion() || {}).correo || '') + '\n' + '\n' +
      '¿Me pasas el número de cuenta para hacer el pago?');
  }

  /* Resumen en Ajustes. */
  async function miPlan(){
    const caja = document.getElementById('miPlanInfo');
    if (!caja) return;
    if (!sesionNube()){
      caja.innerHTML = '<p class="muted" style="margin-top:10px;font-size:13.5px">Esta es una sesión local, sin cuenta en la nube. Entra con tu cuenta para ver y renovar tu plan.</p>';
      return;
    }
    let sus = null;
    try { sus = await Nube.miSuscripcion(); } catch (e) {}
    if (!document.getElementById('miPlanInfo')) return;   // cambio de pantalla mientras cargaba
    const d = leerPlan(sus);
    caja.innerHTML =
      '<div class="miplan__fila">' +
        '<div class="grow">' + bloquePlan(d) + '</div>' +
        '<div class="miplan__acciones"><button class="btn btn--sm" id="irMembresia">Ver mi membresía</button></div>' +
      '</div>';
    document.getElementById('irMembresia').onclick = () => App.ir('membresia');
  }

  /* Pantalla completa. */
  function membresia(){
    const enurm = Almacen.programa() !== 'unirm';
    if (enurm && typeof PagoPayPal !== 'undefined') PagoPayPal.precargar();

    V().innerHTML =
    '<div class="escalona">' +
      '<div class="encabezado"><p class="eyebrow">Membresía</p><h1>Tu plan y tus pagos</h1>' +
        '<p>Mira cuánto te queda y renueva cuando quieras. Si renuevas antes de que venza, ' +
        'los meses nuevos se suman al final de tu plan actual: no pierdes ningún día.</p></div>' +

      '<div class="membresia' + (enurm ? '' : ' membresia--sin-pp') + '">' +
        '<div class="membresia__col">' +
          '<div class="card miplan membresia__plan" id="membresiaPlan">' +
            '<span class="eyebrow">Tu plan</span>' +
            '<div class="miplan__cuerpo"><p class="muted" style="margin-top:10px;font-size:13.5px">Consultando tu plan…</p></div>' +
          '</div>' +

          '<div class="card membresia__otras">' +
            '<span class="eyebrow">' + (enurm ? 'Otras formas de pagar' : 'Cómo renovar') + '</span>' +
            '<p class="muted" style="font-size:13.5px;margin:8px 0 14px">Escríbenos por WhatsApp, te pasamos el número de cuenta y al confirmar ' +
              'la transferencia recibes un código. Lo activas aquí abajo.</p>' +
            '<a class="btn btn--sm membresia__wa" href="https://wa.me/' + WHATSAPP + '?text=' + textoWhatsAppRenovar() + '" target="_blank" rel="noopener">Abrir WhatsApp</a>' +
            '<label for="codigoMembresia" class="membresia__etiqueta">Ya tengo mi código</label>' +
            '<div class="row" style="gap:9px">' +
              '<input id="codigoMembresia" class="grow membresia__input" type="text" placeholder="ENUR-XXXXXXXX" autocomplete="off" spellcheck="false" maxlength="20">' +
              '<button class="btn" id="btnCodigoMembresia">Activar</button>' +
            '</div>' +
            '<div id="avisoCodigoMembresia"></div>' +
          '</div>' +

          '<div class="card membresia__historial" id="membresiaPagos">' +
            '<span class="eyebrow">Tus pagos</span>' +
            '<p class="muted" style="margin-top:10px;font-size:13.5px">Cargando…</p>' +
          '</div>' +
        '</div>' +

        (enurm ? '<div class="membresia__cobro" id="membresiaCobro"></div>' : '') +
      '</div>' +
    '</div>';

    // Codigo de WhatsApp
    const bc = document.getElementById('btnCodigoMembresia');
    bc.onclick = async () => {
      const cod = document.getElementById('codigoMembresia').value.trim();
      const av = document.getElementById('avisoCodigoMembresia');
      if (cod.length < 6){ av.innerHTML = '<div class="aviso">Escribe el código completo.</div>'; return; }
      bc.disabled = true; bc.textContent = 'Comprobando…';
      let r = { ok:false, error:'No se pudo conectar.' };
      try { r = await Nube.canjearCodigo(cod); } catch (e) {}
      bc.disabled = false; bc.textContent = 'Activar';
      if (!r.ok){ av.innerHTML = '<div class="aviso">' + esc(r.error) + '</div>'; return; }
      av.innerHTML = '<div class="aviso aviso--ok">Membresía activa. Actualizando…</div>';
      setTimeout(() => location.reload(), 900);
    };

    pintarMembresia();
  }

  async function pintarMembresia(){
    const plan = document.querySelector('#membresiaPlan .miplan__cuerpo');
    const pagos = document.getElementById('membresiaPagos');
    const cobro = document.getElementById('membresiaCobro');

    if (!sesionNube()){
      plan.innerHTML = '<p class="muted" style="margin-top:10px;font-size:13.5px">Esta es una sesión local, sin cuenta en la nube. Entra con tu cuenta para ver y renovar tu plan.</p>';
      pagos.classList.add('hidden');
      if (cobro) cobro.classList.add('hidden');
      return;
    }

    // El ticket no espera a la consulta del plan: sale en paralelo.
    if (cobro && typeof PagoPayPal !== 'undefined'){
      PagoPayPal.panel(cobro, {
        inicial: 'anual',
        alPagar: r => {
          const nota = document.createElement('div');
          nota.className = 'aviso aviso--ok'; nota.style.marginTop = '12px';
          nota.textContent = 'Membresía activa hasta el ' + UI.fecha(new Date(r.vence + 'T00:00:00').getTime()) + '. Actualizando…';
          cobro.appendChild(nota);
          setTimeout(() => location.reload(), 1400);
        }
      }).then(listo => {
        if (!listo && document.getElementById('membresiaCobro') === cobro){
          cobro.classList.add('hidden');
          cobro.parentNode.classList.add('membresia--sin-pp');
        }
      });
    }

    const [sus, lista] = await Promise.all([
      Nube.miSuscripcion().catch(() => null),
      Nube.misPagos().catch(() => [])
    ]);
    if (!document.getElementById('membresiaPlan')) return;

    const d = leerPlan(sus);
    plan.innerHTML = '<div style="margin-top:12px">' + bloquePlan(d) + '</div>' +
      (sus && sus.plan === 'cortesia' && d.activa ? '<p class="muted miplan__nota">Tu acceso de cortesía es un regalo. Si pagas un plan ahora, se suma al final de la cortesía.</p>' : '');

    pagos.innerHTML = '<span class="eyebrow">Tus pagos</span>' + (lista.length
      ? '<ul class="pagos">' + lista.map(x =>
          '<li><div class="grow"><b>' + esc(NOMBRE_PLAN[x.plan] || x.plan) + '</b>' +
            (x.modo === 'sandbox' ? ' <span class="pagos__prueba">prueba</span>' : '') +
            '<small>' + esc(x.pagado_en ? fechaLarga(new Date(x.pagado_en)) : '') + ' con PayPal</small></div>' +
            '<span class="pagos__monto">' + esc((x.moneda === 'USD' ? 'US$' : '') + Number(x.monto).toFixed(2)) + '</span></li>').join('') +
        '</ul>'
      : '<p class="muted" style="margin-top:10px;font-size:13.5px">Todavía no hay pagos con PayPal en esta cuenta. Los pagos por transferencia se activan con código y no aparecen aquí.</p>');
  }

  /* Ticket de PayPal en la pantalla de renovar (solo ENURMIA). Si PayPal
     no esta configurado o no carga, se queda escondido y WhatsApp ocupa
     todo el ancho. */
  async function renovarConPayPal(){
    if (Almacen.programa() === 'unirm' || typeof PagoPayPal === 'undefined') return;
    const sitio = document.getElementById('renovarPayPal');
    if (!sitio) return;
    sitio.classList.remove('hidden');
    document.getElementById('renovar').classList.remove('renovar--solo');
    const listo = await PagoPayPal.panel(sitio, {
      inicial: 'anual',
      alPagar: r => {
        const nota = document.createElement('div');
        nota.className = 'aviso aviso--ok';
        nota.style.marginTop = '12px';
        nota.textContent = 'Membresía activa hasta el ' + UI.fecha(new Date(r.vence + 'T00:00:00').getTime()) + '. Recargando…';
        sitio.appendChild(nota);
        setTimeout(() => location.reload(), 1400);
      }
    });
    if (!listo && document.getElementById('renovarPayPal') === sitio){
      sitio.classList.add('hidden');
      document.getElementById('renovar').classList.add('renovar--solo');
    }
  }

  return { inicio, entrenar, simulacro, desafio, razonar, biblioteca, progreso,
           preparacion, ajustes, lanzarEntrenamiento, membresiaVencida, membresia };
})();
