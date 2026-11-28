/* ============================================================
   VALIDADOR DE LA RUTA Y DE ARTURO
   Se ejecuta con:   node herramientas_validar_ruta.js
   El proyecto no tiene framework de tests: esto sigue la
   convencion de los herramientas_validar_*.py, pero en Node
   porque lo que valida es codigo del navegador.
   ============================================================ */

const fs = require('fs');
const path = require('path');

global.window = global;

/* ---------- cargar un archivo del navegador en este proceso ---------- */
function cargar(rel){
  const src = fs.readFileSync(path.join(__dirname, rel), 'utf8');
  (0, eval)(src);
}

/* Los datos van en el mismo orden que app.html: primero los bancos,
   despues la cuarentena, despues las explicaciones que se fusionan
   encima, y al final temario, tarjetas y apuntes. */
const dir = fs.readdirSync(path.join(__dirname, 'datos')).filter(f => f.endsWith('.js'));
const orden = []
  .concat(dir.filter(f => /^banco-/.test(f)).sort())
  .concat(dir.filter(f => /^revision-/.test(f)).sort())
  .concat(dir.filter(f => /^explicaciones-/.test(f)).sort())
  .concat(['temario.js', 'tarjetas.js'])
  .concat(dir.filter(f => /^apuntes-/.test(f)).sort());
orden.forEach(f => cargar('datos/' + f));

/* ---------- un estudiante de mentira ---------- */
function estudianteVacio(){
  return {
    perfil:{ nombre:'Prueba', creado:Date.now(), cuatrimestre:null },
    respuestas:[], srs:{}, marcadas:[], simulacros:[], casos:{},
    srsTarjetas:{}, tarjetas:{ vistas:0, sesiones:0 }, apuntes:{},
    racha:{ dias:0, ultimo:null },
    desafios:{ mejor:0, mejorMes:0, mes:null, partidas:0 },
    material:[], medallas:[], plan:null, ruta:null,
    ajustes:{ pedirConfianza:true, defenderRespuesta:false, animaciones:true, bancoExtendido:true }
  };
}
let D = estudianteVacio();
let sesionFalsa = { usuario:'prueba', nube:false };
function reiniciar(){ D = estudianteVacio(); if (window.Ruta) Ruta.invalidar(); }

window.Almacen = {
  datos: function(){ return D; },
  guardar: function(){},
  sesion: function(){ return sesionFalsa; },
  programa: function(){ return 'enurm'; },
  cuatrimestre: function(){ return null; }
};

cargar('assets/js/motor.js');
cargar('assets/js/ruta.js');
Motor.aplicarExplicaciones();

/* ---------- comprobaciones ---------- */
let pasadas = 0;
const fallos = [];
function ok(cond, msg){ if (cond) pasadas++; else fallos.push(msg); }
function igual(a, b, msg){
  ok(a === b, msg + '  (esperaba ' + JSON.stringify(b) + ', salio ' + JSON.stringify(a) + ')');
}
function titulo(t){ console.log('\n- ' + t); }
function fin(){
  console.log('\n' + pasadas + ' comprobaciones pasadas.');
  if (fallos.length){
    console.log(fallos.length + ' FALLOS:');
    fallos.forEach(function(f){ console.log('  x ' + f); });
    process.exit(1);
  }
  console.log('Todo en orden.');
}

/* ============================================================
   1. El orden del recorrido
   ============================================================ */
titulo('Orden del recorrido');

const TEMAS = Ruta.temas();
igual(TEMAS.length, 101, 'el temario de ENURMIA tiene 101 temas');

const ORDEN = Ruta._orden();
igual(ORDEN.length, 101, 'el orden lleva los 101 temas');

const unicos = {};
let repes = 0;
ORDEN.forEach(function(n){ if (unicos[n]) repes++; unicos[n] = 1; });
igual(repes, 0, 'ningun tema aparece dos veces en el orden');
igual(Object.keys(unicos).length, 101, 'los 101 temas distintos estan en el orden');

/* En cualquier prefijo el reparto por bloque no se desvia mas de 1 tema
   del proporcional: eso es lo que evita ocho tandas seguidas de Medicina
   Interna al principio. */
const bloqueDe = {};
TEMAS.forEach(function(t){ bloqueDe[t.t] = t.bloque; });
const tamBloque = {};
TEMAS.forEach(function(t){ tamBloque[t.bloque] = (tamBloque[t.bloque] || 0) + 1; });

let desviacionMax = 0;
const acum = {};
ORDEN.forEach(function(n, i){
  const b = bloqueDe[n];
  acum[b] = (acum[b] || 0) + 1;
  const k = i + 1;
  Object.keys(tamBloque).forEach(function(bb){
    const esperado = k * tamBloque[bb] / 101;
    const dif = Math.abs((acum[bb] || 0) - esperado);
    if (dif > desviacionMax) desviacionMax = dif;
  });
});
ok(desviacionMax <= 1, 'el reparto por bloque nunca se desvia mas de 1 tema (max ' + desviacionMax.toFixed(2) + ')');

/* La primera tanda de 5 debe salir 2 de Medicina Interna y uno de cada
   uno de los otros tres bloques. */
const primeros5 = ORDEN.slice(0, 5).map(function(n){ return bloqueDe[n]; });
igual(primeros5.filter(function(b){ return b === 'Medicina Interna'; }).length, 2,
      'la primera tanda de 5 lleva 2 de Medicina Interna');
igual(new Set(primeros5).size, 4, 'la primera tanda de 5 toca los cuatro bloques');

/* ============================================================
   2. Tamanos de tanda equilibrados
   ============================================================ */
titulo('Tamanos de tanda');

[3, 5, 8, 10].forEach(function(tam){
  const t = Ruta._tandas(101, tam);
  const suma = t.reduce(function(a, c){ return a + c; }, 0);
  igual(suma, 101, 'con tam=' + tam + ' las tandas suman 101');
  const min = Math.min.apply(null, t), max = Math.max.apply(null, t);
  ok(max - min <= 1, 'con tam=' + tam + ' ninguna tanda se descuelga (min ' + min + ', max ' + max + ')');
});

igual(Ruta._tandas(101, 5).length, 20, 'con tam=5 salen 20 tandas');

/* La primera tanda tiene que ser del tamano que pidio el estudiante:
   si pide 5 no puede recibir 6. Los sobrantes se colocan donde no
   toquen la primera. */
[2, 3, 5, 8, 10, 20].forEach(function (tam) {
  igual(Ruta._tandas(101, tam)[0], tam, 'con tam=' + tam + ' la primera tanda trae ' + tam + ' temas');
});

/* ============================================================
   3. Crear la ruta, con tam fuera de rango incluido
   ============================================================ */
titulo('Crear la ruta');

reiniciar();
igual(Ruta.activa(), null, 'sin crear nada no hay ruta');

const r1 = Ruta.crear(5);
ok(!!r1, 'crear(5) devuelve una ruta');
igual(r1.tam, 5, 'guarda el tamano pedido');
igual(r1.vuelta, 1, 'empieza en la vuelta 1');
igual(r1.cursor, 0, 'el cursor empieza en 0');
igual(r1.tanda, 1, 'la tanda empieza en 1');
igual(r1.orden.length, 101, 'la ruta guarda los 101 temas');
igual(r1.repaso.length, 0, 'la cola de repaso empieza vacia');
igual(r1.historial.length, 0, 'el historial empieza vacio');
igual(r1.terminada, null, 'la ruta nace sin terminar');
ok(Ruta.activa() === r1, 'activa() devuelve la ruta recien creada');

reiniciar();
const rMin = Ruta.crear(1);
igual(rMin.tam, 2, 'crear(1) se acota a 2');
igual(rMin.tandasN.reduce(function(a, c){ return a + c; }, 0), 101, 'crear(1) sigue cubriendo los 101 temas');

reiniciar();
const rMax = Ruta.crear(50);
igual(rMax.tam, 20, 'crear(50) se acota a 20');
igual(rMax.tandasN.reduce(function(a, c){ return a + c; }, 0), 101, 'crear(50) sigue cubriendo los 101 temas');

reiniciar();
Ruta.crear(5);
Ruta.borrar();
igual(Ruta.activa(), null, 'borrar() deja la ruta en null');

/* ============================================================
   4. El material de cada tema
   ============================================================ */
titulo('Material por tema');

reiniciar();

igual(Ruta.preguntasDe('Tema que no existe').length, 0, 'un tema inexistente no devuelve preguntas');
ok(Ruta.preguntasDe('Hipertensión arterial').length > 0,
   'el emparejamiento usa el nombre exacto del temario');

let sinApunte = 0, pocasPreg = 0, pocasTarj = 0;
const flacos = [], finos = [];
Ruta.temas().forEach(function (t) {
  const k = Ruta.claveApunte(t.t);
  const qs = Ruta.preguntasDe(t.t);
  const exp = qs.filter(function (q) { return !!q.exp; });
  const cs = Ruta.tarjetasDe(t.t);
  if (!k) { sinApunte++; flacos.push('sin apunte: ' + t.t); }
  if (exp.length < 3) { pocasPreg++; flacos.push('menos de 3 explicadas: ' + t.t + ' (' + exp.length + ')'); }
  if (cs.length < 6) { pocasTarj++; flacos.push('menos de 6 tarjetas: ' + t.t + ' (' + cs.length + ')'); }
  if (exp.length < 8) finos.push(t.t + ' (' + exp.length + ')');
});
igual(sinApunte, 0, 'los 101 temas tienen apunte');
igual(pocasPreg, 0, 'los 101 temas tienen al menos 3 preguntas explicadas');
igual(pocasTarj, 0, 'los 101 temas tienen al menos 6 flashcards');
if (flacos.length) flacos.forEach(function (f) { console.log('    . ' + f); });

/* Los umbrales son 3 y 6 y no mas porque son las cifras REALES una vez
   que el emparejamiento dejo de contar menciones de pasada. Las metas de
   cada paso se adaptan (min(10, disponibles)), asi que un tema fino
   funciona igual: pide lo que tiene. Esta lista es la cola de trabajo
   para escribir preguntas nuevas. */
console.log('\n    temas con menos de 8 preguntas propias explicadas: ' + finos.length);
finos.forEach(function (f) { console.log('      - ' + f); });

/* ---------- precision: las preguntas tienen que SER del tema ----------
   El fallo que se arregla aqui: las claves se buscaban dentro del caso
   clinico y de la explicacion. Toda vinneta reporta la presion arterial
   en las constantes, asi que "presion arterial" casaba con medio banco y
   estudiando Hipertension arterial salian preguntas de neumonia. */
titulo('Precision del emparejamiento');

const hta = Ruta.preguntasDe('Hipertensión arterial');
const idsHta = hta.map(function (q) { return q.id; });

/* MI-011 es de neumonia (escala CURB-65): solo menciona la presion
   arterial en el caso. No puede salir estudiando hipertension. */
ok(idsHta.indexOf('MI-011') < 0, 'una pregunta de neumonia no sale en hipertension arterial');
/* MF-003 esta clasificada como sub "Hipertension arterial": tiene que salir. */
ok(idsHta.indexOf('MF-003') >= 0, 'una pregunta clasificada en el tema si sale');

/* Lo que ve el estudiante son las diez primeras. Todas tienen que ser
   del tema por clasificacion, no por una mencion de pasada. */
function normV(s){ return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function esDelTema(q, claves){
  const campo = normV([q.tema, q.sub, (q.tags || []).join(' ')].join(' '));
  return claves.some(function (k) {
    let i = campo.indexOf(k);
    while (i >= 0){
      const a = i === 0 ? ' ' : campo.charAt(i - 1);
      if (!/[a-z0-9]/.test(a)) return true;
      i = campo.indexOf(k, i + 1);
    }
    return false;
  });
}
const clavesHta = Ruta.temaPorNombre('Hipertensión arterial').claves.map(normV);
const diez = hta.filter(function (q) { return !!q.exp; }).slice(0, 10);
const ajenas = diez.filter(function (q) { return !esDelTema(q, clavesHta); });
igual(ajenas.length, 0, 'las diez primeras de hipertension son del tema' +
  (ajenas.length ? ' (se colaron: ' + ajenas.map(function (q) { return q.id + '/' + (q.sub || q.tema); }).join(', ') + ')' : ''));

/* Limite de palabra: "parto" no puede casar dentro de "posparto". */
const clavesParto = Ruta.temaPorNombre('Parto').claves.map(normV);
const primerosParto = Ruta.preguntasDe('Parto').filter(function (q) { return !!q.exp; }).slice(0, 2);
ok(primerosParto.every(function (q) { return esDelTema(q, clavesParto); }),
   'las primeras de Parto son del tema, no de posparto');

/* Y que el apretar la regla no deje ningun tema sin material. */
let vacios = 0, ralos = [];
Ruta.temas().forEach(function (t) {
  const n = Ruta.preguntasDe(t.t).filter(function (q) { return !!q.exp; }).length;
  if (n === 0) vacios++;
  if (n < 3) ralos.push(t.t + ' (' + n + ')');
});
igual(vacios, 0, 'ningun tema se queda sin preguntas explicadas');
igual(ralos.length, 0, 'ningun tema baja de 3 explicadas' +
  (ralos.length ? ' (' + ralos.join(', ') + ')' : ''));

/* Las tarjetas de un tema tienen que venir de sus preguntas: es lo que
   hoy NO hace el boton "Flashcards del tema" del Temario. */
const idsHTA = {};
Ruta.preguntasDe('Hipertensión arterial').forEach(function (q) { idsHTA[q.id] = 1; });
const cartasHTA = Ruta.tarjetasDe('Hipertensión arterial');
ok(cartasHTA.length > 0, 'hipertension arterial tiene flashcards');
ok(cartasHTA.every(function (c) { return !!idsHTA[c.origen]; }),
   'todas las flashcards de un tema nacen de preguntas de ese tema');

/* ============================================================
   5. Los tres pasos
   ============================================================ */
titulo('Los tres pasos');

/* Marca un tema como estudiado del todo, tocando SOLO el progreso
   normal del estudiante: es la prueba de que la Ruta lo deduce y no
   guarda nada aparte. */
function estudiarTema(nombre){
  const k = Ruta.claveApunte(nombre);
  if (k) D.apuntes[k] = Date.now();
  Ruta.preguntasDe(nombre).slice(0, 10).forEach(function (q) {
    D.srs[q.id] = { vistas:1, aciertos:1, fallos:0, prox: Date.now() + 86400000 };
  });
  Ruta.tarjetasDe(nombre).slice(0, 12).forEach(function (c) {
    D.srsTarjetas[c.id] = { vistas:1, nivel:1, prox: Date.now() + 86400000 };
  });
}

reiniciar();
Ruta.crear(5);
const t0 = Ruta.activa().orden[0];

let p = Ruta.pasosDe(t0);
igual(p.leer.hecho, false, 'un tema sin leer no tiene el paso de leer');
igual(p.preg.hecho, false, 'un tema sin preguntas hechas no tiene el paso de preguntas');
igual(p.tarj.hecho, false, 'un tema sin tarjetas repasadas no tiene el paso de tarjetas');
igual(p.completo, false, 'un tema recien empezado no esta completo');
igual(p.preg.meta, 10, 'la meta de preguntas es 10 cuando hay de sobra');
igual(p.tarj.meta, 12, 'la meta de tarjetas es 12 cuando hay de sobra');

D.apuntes[Ruta.claveApunte(t0)] = Date.now();
p = Ruta.pasosDe(t0);
igual(p.leer.hecho, true, 'marcar el apunte leido cierra el paso de leer');
igual(p.completo, false, 'leer solo no completa el tema');

/* Nueve de diez no basta, y diez con mal porcentaje tampoco. */
Ruta.preguntasDe(t0).slice(0, 9).forEach(function (q) {
  D.srs[q.id] = { vistas:1, aciertos:1, fallos:0, prox:0 };
});
igual(Ruta.pasosDe(t0).preg.hecho, false, 'nueve preguntas de diez no cierran el paso');

reiniciar();
Ruta.crear(5);
Ruta.preguntasDe(t0).slice(0, 10).forEach(function (q) {
  D.srs[q.id] = { vistas:1, aciertos:0, fallos:1, prox:0 };
});
igual(Ruta.pasosDe(t0).preg.pct, 0, 'diez preguntas falladas dan 0% de dominio');
igual(Ruta.pasosDe(t0).preg.hecho, false, 'diez preguntas con 0% no cierran el paso');

reiniciar();
Ruta.crear(5);
estudiarTema(t0);
p = Ruta.pasosDe(t0);
igual(p.completo, true, 'los tres pasos hechos completan el tema');

/* ============================================================
   6. La tanda en curso y el avance
   ============================================================ */
titulo('Tanda y avance');

reiniciar();
Ruta.crear(5);
let ta = Ruta.tandaActual();
igual(ta.indice, 1, 'la primera tanda es la 1');
igual(ta.temas.length, ta.n, 'la tanda trae tantas fichas como temas');
igual(ta.n, 5, 'con tam=5 la primera tanda trae 5 temas');
igual(ta.completa, false, 'una tanda sin estudiar no esta completa');
igual(ta.perdidos, 0, 'ningun tema de la tanda falta del temario');

ta.temas.forEach(function (f) { estudiarTema(f.tema); });
Ruta.invalidar();
igual(Ruta.tandaActual().completa, true, 'estudiar todos los temas completa la tanda');

const av = Ruta.avance();
igual(av.temasCerrados, 0, 'sin cerrar tanda no hay temas cerrados');
igual(av.total, 101, 'el avance cuenta sobre 101 temas');
igual(av.tanda, 1, 'el avance dice en que tanda vas');
igual(av.tandas, 20, 'con tam=5 el avance dice que hay 20 tandas');
igual(av.pct, 0, 'el avance empieza en 0%');
igual(av.vuelta, 1, 'el avance dice la vuelta');

/* En la segunda vuelta los pasos no bloquean. */
reiniciar();
const rv = Ruta.crear(5);
rv.vuelta = 2;
igual(Ruta.tandaActual().completa, true, 'en la vuelta 2 la tanda esta abierta sin estudiar nada');

/* ============================================================
   7. El simulacro de cierre
   ============================================================ */
titulo('Simulacro de cierre');

reiniciar();
Ruta.crear(5);
Ruta.tandaActual().temas.forEach(function (f) { estudiarTema(f.tema); });
Ruta.invalidar();

const sim1 = Ruta.simulacroDeTanda();
const rep1 = Ruta._reparto();
igual(sim1.length, rep1.n, 'el simulacro devuelve exactamente n preguntas');
ok(rep1.n >= 20 && rep1.n <= 100, 'n queda entre 20 y 100 (salio ' + rep1.n + ')');
igual(rep1.n, 30, 'con una tanda de 5 temas el simulacro es de 30 preguntas');
igual(Ruta.minutosDeTanda(), 36, 'con 30 preguntas el examen dura 36 minutos');

const vistos = {};
let dups = 0;
sim1.forEach(function (q) { if (vistos[q.id]) dups++; vistos[q.id] = 1; });
igual(dups, 0, 'el simulacro no repite ninguna pregunta');

igual(rep1.nTanda, 21, 'el 70% de 30 son 21 preguntas de la tanda');
igual(rep1.nRepaso, 9, 'el 30% restante son 9 de repaso');
igual(rep1.puestasTanda, 21, 'se colocan las 21 de la tanda');
/* En la primera tanda no hay temas cerrados todavia, asi que el bloque
   de repaso no tiene de donde salir y lo cubre el relleno general. */
igual(rep1.puestasRepaso, 0, 'en la tanda 1 no hay repaso acumulado');
igual(rep1.puestasRelleno, 9, 'el relleno general cubre lo que falta');

/* Con tandas ya cerradas, el bloque de repaso si se llena. */
reiniciar();
const r7 = Ruta.crear(5);
r7.cursor = 20;
r7.tanda = 5;
Ruta.invalidar();
Ruta.tandaActual().temas.forEach(function (f) { estudiarTema(f.tema); });
Ruta.invalidar();

const sim2 = Ruta.simulacroDeTanda();
const rep2 = Ruta._reparto();
igual(sim2.length, rep2.n, 'con repaso disponible sigue devolviendo n preguntas');
ok(rep2.puestasRepaso >= rep2.nRepaso - 1,
   'el bloque de repaso se llena con temas ya cerrados (' + rep2.puestasRepaso + ' de ' + rep2.nRepaso + ')');

/* Los temas flojos pasan delante en el bloque de repaso. */
reiniciar();
const r8 = Ruta.crear(5);
r8.cursor = 20;
r8.tanda = 5;
r8.repaso = [r8.orden[0]];
Ruta.invalidar();
Ruta.tandaActual().temas.forEach(function (f) { estudiarTema(f.tema); });
Ruta.invalidar();

const sim3 = Ruta.simulacroDeTanda();
const idsFlojo = {};
Ruta.preguntasDe(r8.orden[0]).forEach(function (q) { idsFlojo[q.id] = 1; });
ok(sim3.some(function (q) { return idsFlojo[q.id]; }),
   'un tema en la cola de repaso aparece en el simulacro');

/* ============================================================
   8. Cierre de tanda y reinyeccion
   ============================================================ */
titulo('Cierre de tanda');

/* Genera el examen DE VERDAD y lo responde segun el tema al que se
   asigno cada pregunta. Medir por `claves` no vale: las de dos temas se
   solapan y el resultado saldria falseado. Los temas que no aparezcan en
   `pctPorTema` se responden al 100%. */
function examenReal(pctPorTema){
  const qs = Ruta.simulacroDeTanda();
  const mapa = Ruta.activa().sim || {};
  const porTema = {};
  qs.forEach(function (q) {
    const t = mapa[q.id] || '(relleno)';
    (porTema[t] = porTema[t] || []).push(q);
  });
  const respuestas = [];
  Object.keys(porTema).forEach(function (t) {
    const lista = porTema[t];
    const pct = pctPorTema[t] === undefined ? 100 : pctPorTema[t];
    const aciertos = Math.round(lista.length * pct / 100);
    lista.forEach(function (q, i) { respuestas.push({ qid:q.id, ok: i < aciertos }); });
  });
  return { respuestas: respuestas };
}

reiniciar();
const rc = Ruta.crear(5);
const temasT1 = Ruta.tandaActual().temas.map(function (f) { return f.tema; });
temasT1.forEach(estudiarTema);
Ruta.invalidar();

/* El primero sale al 40% (flojo), los demas al 90%. */
const notas1 = {};
temasT1.forEach(function (t, i) { notas1[t] = i === 0 ? 40 : 90; });
const res1 = Ruta.cerrarTanda(examenReal(notas1));

igual(res1.flojos.length, 1, 'solo el tema por debajo del 60% queda flojo');
igual(res1.flojos[0], temasT1[0], 'el tema flojo es el que salio al 40%');
igual(Ruta.activa().repaso.length, 1, 'el tema flojo entra en la cola de repaso');
igual(Ruta.activa().cursor, 5, 'el cursor avanza los temas de la tanda');
igual(Ruta.activa().tanda, 2, 'se pasa a la tanda siguiente');
igual(Ruta.activa().historial.length, 1, 'la tanda cerrada queda en el historial');
igual(Ruta.activa().hilo, null, 'cerrar la tanda cierra el hilo');
igual(Ruta.avance().temasCerrados, 5, 'el avance cuenta los 5 temas cerrados');

const h = Ruta.activa().historial[0];
igual(h.n, 1, 'el historial guarda el numero de tanda');
igual(h.temas.length, 5, 'el historial guarda los temas de la tanda');
ok(h.pct > 0 && h.pct < 100, 'el historial guarda el porcentaje global (' + h.pct + '%)');
ok(h.porTema[temasT1[0]] < 60, 'el historial guarda el porcentaje por tema');

/* Cada tema se mide SOLO con sus preguntas asignadas. Es lo que fallaba
   midiendo por claves: el tema al 40% se llevaba el credito de las
   preguntas de preeclampsia porque las dos enganchan "hipertensi". */
ok(res1.porTema[temasT1[0]] < 60, 'el tema al 40% se mide como suyo, sin credito ajeno');
ok(res1.porTema[temasT1[1]] >= 60, 'los temas al 90% se miden por encima del corte');

/* La tanda se cierra siempre, aunque salga fatal. */
reiniciar();
const rz = Ruta.crear(5);
const temasZ = Ruta.tandaActual().temas.map(function (f) { return f.tema; });
temasZ.forEach(estudiarTema);
Ruta.invalidar();
const notasZ = {};
temasZ.forEach(function (t) { notasZ[t] = 0; });
Ruta.cerrarTanda(examenReal(notasZ));
igual(Ruta.activa().cursor, 5, 'con 0% la tanda se cierra igual');
igual(Ruta.activa().repaso.length, 5, 'con 0% los cinco temas quedan flojos');

/* Un tema flojo se recupera con >= 60% y al menos 3 preguntas. */
reiniciar();
const rr = Ruta.crear(5);
const temasR = Ruta.tandaActual().temas.map(function (f) { return f.tema; });
temasR.forEach(estudiarTema);
Ruta.invalidar();
const notasR = {}; notasR[temasR[0]] = 20;
Ruta.cerrarTanda(examenReal(notasR));
igual(Ruta.activa().repaso.length, 1, 'el tema queda en la cola');

const temasT2 = Ruta.tandaActual().temas.map(function (f) { return f.tema; });
temasT2.forEach(estudiarTema);
Ruta.invalidar();
/* El de la cola vuelve en el bloque de repaso; esta vez se responde bien. */
const res2 = Ruta.cerrarTanda(examenReal({}));
igual(res2.recuperados.length, 1, 'el tema flojo se recupera al sacar 100%');
igual(Ruta.activa().repaso.length, 0, 'la cola de repaso queda vacia');

/* Con menos de 3 preguntas no se rescata: una pregunta afortunada no
   puede sacar un tema de la cola. Se arma el mapa a mano porque el
   selector normal le habria dado seis. */
reiniciar();
const rp = Ruta.crear(5);
const tp = rp.orden[0];
rp.cursor = 5; rp.tanda = 2; rp.repaso = [tp];
Ruta.invalidar();
const dos = Ruta.preguntasDe(tp).slice(0, 2);
rp.sim = {};
dos.forEach(function (q) { rp.sim[q.id] = tp; });
Ruta.cerrarTanda({ respuestas: dos.map(function (q) { return { qid:q.id, ok:true }; }) });
igual(Ruta.activa().repaso.length, 1, 'con 2 preguntas al 100% el tema sigue en la cola');

reiniciar();
const rq = Ruta.crear(5);
const tq = rq.orden[0];
rq.cursor = 5; rq.tanda = 2; rq.repaso = [tq];
Ruta.invalidar();
const tres = Ruta.preguntasDe(tq).slice(0, 3);
rq.sim = {};
tres.forEach(function (q) { rq.sim[q.id] = tq; });
Ruta.cerrarTanda({ respuestas: tres.map(function (q) { return { qid:q.id, ok:true }; }) });
igual(Ruta.activa().repaso.length, 0, 'con 3 preguntas al 100% si se rescata');

/* ============================================================
   9. Fin del recorrido y segunda vuelta
   ============================================================ */
titulo('Fin y segunda vuelta');

reiniciar();
/* El reparto [5 x19, 6] sobre los 101 temas seguidos es el del modo
   mezclado. En modo bloques las tandas se reparten por bloque y las
   fronteras caen en otro sitio. */
D.ajustes.porBloques = false;
const rf = Ruta.crear(5);
/* Con tam=5 las tandas son [5 x19, 6]: antes de la ultima hay 95 temas. */
rf.cursor = 95;
rf.tanda = rf.tandasN.length;
Ruta.invalidar();
const ultimos = Ruta.tandaActual().temas.map(function (f) { return f.tema; });
ultimos.forEach(estudiarTema);
Ruta.invalidar();
var notasF = {}; notasF[ultimos[0]] = 20;
Ruta.cerrarTanda(examenReal(notasF));
ok(!!Ruta.activa().terminada, 'al agotar los temas la ruta queda terminada');
igual(Ruta.avance().terminada, true, 'el avance dice que la ruta termino');
igual(Ruta.avance().pct, 100, 'el avance llega al 100%');

const flojoFinal = Ruta.activa().repaso[0];
const rv2 = Ruta.segundaVuelta();
igual(rv2.vuelta, 2, 'la segunda vuelta incrementa el contador');
igual(rv2.cursor, 0, 'la segunda vuelta reinicia el cursor');
igual(rv2.tanda, 1, 'la segunda vuelta reinicia la tanda');
igual(rv2.terminada, null, 'la segunda vuelta deja de estar terminada');
igual(rv2.orden.length, 101, 'la segunda vuelta recorre los 101 temas otra vez');
igual(rv2.orden[0], flojoFinal, 'la segunda vuelta empieza por el tema flojo');
ok(rv2.historial.length > 0, 'la segunda vuelta conserva el historial');
igual(Ruta.tandaActual().completa, true, 'en la segunda vuelta el simulacro esta abierto ya');

/* ============================================================
   9 bis. Temas anadidos al temario con la ruta ya en marcha
   ============================================================ */
titulo('Temas nuevos');

reiniciar();
const rn = Ruta.crear(5);
igual(Ruta.temasNuevos().length, 0, 'una ruta recien creada no deja temas fuera');

/* Se simula que el temario crecio: se quitan dos del recorrido. */
const fuera = rn.orden.splice(40, 2);
rn.tandasN = Ruta._tandas(rn.orden.length, rn.tam);
igual(Ruta.temasNuevos().length, 2, 'detecta los dos temas fuera del recorrido');

rn.cursor = 10;
rn.tanda = 3;
rn.repaso = [rn.orden[0]];
const antesHistorial = rn.historial.length;
const absorbidos = Ruta.absorber();

igual(absorbidos, 2, 'absorber() se lleva los dos temas');
igual(Ruta.temasNuevos().length, 0, 'despues de absorber no queda ninguno fuera');
igual(Ruta.activa().orden.length, 101, 'el recorrido vuelve a tener los 101 temas');
igual(Ruta.activa().orden[99], fuera[0], 'los nuevos se anaden al final, no en medio');
igual(Ruta.activa().cursor, 10, 'absorber no mueve el cursor');
igual(Ruta.activa().tanda, 3, 'absorber no cambia la tanda en curso');
igual(Ruta.activa().repaso.length, 1, 'absorber conserva la cola de repaso');
igual(Ruta.activa().historial.length, antesHistorial, 'absorber conserva el historial');
igual(Ruta.activa().tandasN.reduce(function (a, c) { return a + c; }, 0), 101,
      'las tandas vuelven a sumar 101');

/* ============================================================
   10. El proximo paso y el hilo
   ============================================================ */
titulo('Proximo paso');

reiniciar();
igual(Ruta.proximoPaso().tipo, 'sinruta', 'sin ruta el paso es sinruta');

Ruta.crear(5);
const tA = Ruta.activa().orden[0];
let pp = Ruta.proximoPaso();
igual(pp.tipo, 'leer', 'lo primero de un tema es leer');
igual(pp.tema, tA, 'el primer tema de la tanda es el primero del orden');
ok(!!pp.clave, 'el paso de leer trae la clave del apunte');

D.apuntes[Ruta.claveApunte(tA)] = Date.now();
Ruta.invalidar();
pp = Ruta.proximoPaso();
igual(pp.tipo, 'preg', 'despues de leer tocan las preguntas');
igual(pp.tema, tA, 'las preguntas son del mismo tema, no de otro');

Ruta.preguntasDe(tA).slice(0, 10).forEach(function (q) {
  D.srs[q.id] = { vistas:1, aciertos:1, fallos:0, prox:0 };
});
Ruta.invalidar();
pp = Ruta.proximoPaso();
igual(pp.tipo, 'tarj', 'despues de las preguntas tocan las tarjetas');
igual(pp.tema, tA, 'las tarjetas son del mismo tema');

Ruta.tarjetasDe(tA).slice(0, 12).forEach(function (c) {
  D.srsTarjetas[c.id] = { vistas:1, nivel:1, prox:0 };
});
Ruta.invalidar();
pp = Ruta.proximoPaso();
igual(pp.tipo, 'leer', 'cerrado un tema se pasa al siguiente');
ok(pp.tema !== tA, 'el siguiente paso ya no es del tema cerrado');

Ruta.tandaActual().temas.forEach(function (f) { estudiarTema(f.tema); });
Ruta.invalidar();
igual(Ruta.proximoPaso().tipo, 'simulacro', 'con la tanda completa toca el simulacro');

/* El hilo manda: un tema empezado no se suelta por otro. */
reiniciar();
Ruta.crear(5);
const tercero = Ruta.tandaActual().temas[2].tema;
D.apuntes[Ruta.claveApunte(tercero)] = Date.now();
Ruta.abrirHilo(tercero);
Ruta.invalidar();
igual(Ruta.proximoPaso().tema, tercero, 'con el hilo abierto se sigue con ese tema');
igual(Ruta.proximoPaso().tipo, 'preg', 'y por el paso que le toca');
igual(Ruta.hilo().tema, tercero, 'hilo() dice que tema esta abierto');
Ruta.cerrarHilo();
igual(Ruta.hilo(), null, 'cerrarHilo lo deja en null');

/* ============================================================
   11. La voz de Arturo
   ============================================================ */
titulo('Arturo');

cargar('assets/js/arturo.js');

igual(Arturo.nombre(), 'Arturo', 'el profesor se llama Arturo');

/* Todos los estados posibles dan una frase y un titulo. */
const estados = [];

reiniciar();
estados.push({ n:'sin ruta', p:Arturo.paso() });

Ruta.crear(5);
estados.push({ n:'leer', p:Arturo.paso() });

const tB = Ruta.activa().orden[0];
D.apuntes[Ruta.claveApunte(tB)] = Date.now();
Ruta.invalidar();
estados.push({ n:'preguntas', p:Arturo.paso() });

Ruta.preguntasDe(tB).slice(0, 10).forEach(function (q) {
  D.srs[q.id] = { vistas:1, aciertos:1, fallos:0, prox:0 };
});
Ruta.invalidar();
estados.push({ n:'tarjetas', p:Arturo.paso() });

Ruta.tandaActual().temas.forEach(function (f) { estudiarTema(f.tema); });
Ruta.invalidar();
estados.push({ n:'simulacro', p:Arturo.paso() });

Ruta.activa().terminada = Date.now();
estados.push({ n:'fin', p:Arturo.paso() });

estados.forEach(function (e) {
  ok(!!e.p, 'hay paso en el estado "' + e.n + '"');
  ok(!!e.p.frase && e.p.frase.length > 10, 'hay frase en el estado "' + e.n + '"');
  ok(!!e.p.titulo, 'hay titulo en el estado "' + e.n + '"');
  ok(!!e.p.boton, 'hay boton en el estado "' + e.n + '"');
  ok(e.p.frase.indexOf('{') < 0, 'la frase de "' + e.n + '" no deja huecos sin rellenar');
});

/* Cada situacion tiene al menos tres frases, y no repite la misma dos
   veces seguidas. */
const SITUACIONES = ['sinruta', 'leer', 'preg', 'tarj', 'simulacro', 'fin',
                     'cierraLectura', 'resultadoAlto', 'resultadoBajo',
                     'cierraTema', 'resultadoTanda', 'retomar'];
SITUACIONES.forEach(function (s) {
  const vistas = {};
  for (let i = 0; i < 40; i++) vistas[Arturo.frase(s, { tema:'Gota', tanda:3, tandas:20, repaso:1 })] = 1;
  const distintas = Object.keys(vistas).length;
  ok(distintas >= 3, 'la situacion "' + s + '" tiene al menos 3 frases (salieron ' + distintas + ')');
  let seguidas = 0, previa = null;
  for (let i = 0; i < 40; i++){
    const f = Arturo.frase(s, { tema:'Gota', tanda:3, tandas:20, repaso:1 });
    if (f === previa) seguidas++;
    previa = f;
  }
  igual(seguidas, 0, 'la situacion "' + s + '" no repite frase dos veces seguidas');
});

/* barra() devuelve HTML sin depender del DOM. */
reiniciar();
Ruta.crear(5);
const html = Arturo.barra();
ok(html.indexOf('arturo') >= 0, 'barra() devuelve la tira de Arturo');
ok(html.indexOf('arturoSeguir') >= 0, 'barra() trae el boton de seguir');

/* ============================================================
   12. Elegir que bloques entran en el recorrido
   ============================================================ */
titulo('Bloques elegidos');

const BL = Ruta.bloquesDisponibles();
igual(BL.length, 4, 'ENURMIA tiene cuatro bloques');
igual(BL.reduce(function (a, b) { return a + b.n; }, 0), 101, 'entre los cuatro suman 101 temas');

reiniciar();
const rTodo = Ruta.crear(5);
igual(rTodo.orden.length, 101, 'sin elegir bloques entran los 101 temas');
igual(rTodo.bloques.length, 4, 'sin elegir se guardan los cuatro bloques');

reiniciar();
const rPed = Ruta.crear(5, ['Pediatría']);
igual(rPed.orden.length, 20, 'eligiendo solo Pediatria el recorrido trae sus 20 temas');
igual(rPed.tandasN.reduce(function (a, c) { return a + c; }, 0), 20, 'las tandas suman los 20');
igual(rPed.tandasN[0], 5, 'la primera tanda sigue siendo del tamano pedido');
ok(rPed.orden.every(function (x) { return Ruta.temaPorNombre(x).bloque === 'Pediatría'; }),
   'no se cuela ningun tema de otro bloque');
igual(Ruta.temasNuevos().length, 0, 'los temas de bloques no elegidos no cuentan como nuevos');

reiniciar();
/* Este comprueba el INTERCALADO, que ahora solo sale con la norma
   apagada: por defecto los recorridos nacen por bloques. */
D.ajustes.porBloques = false;
const rDos = Ruta.crear(4, ['Pediatría', 'Cirugía']);
igual(rDos.orden.length, 39, 'con dos bloques entran sus 39 temas');
/* El intercalado reparte en proporcion ENTRE LOS ELEGIDOS: 20 y 19 temas
   es casi mitad y mitad, asi que los cuatro primeros no pueden ser todos
   del mismo bloque. */
const primeros4 = rDos.orden.slice(0, 4).map(function (x) { return Ruta.temaPorNombre(x).bloque; });
igual(new Set(primeros4).size, 2, 'la primera tanda mezcla los dos bloques elegidos');

reiniciar();
const rNada = Ruta.crear(5, []);
igual(rNada.orden.length, 101, 'elegir cero bloques equivale a elegirlos todos');

/* ============================================================
   13. Examinarse de un tema al cerrarlo
   ============================================================ */
titulo('Examen de un tema');

reiniciar();
Ruta.crear(5);
const tx = Ruta.activa().orden[0];

const ex = Ruta.examenDeTema(tx);
ok(ex.length > 0, 'el examen de un tema trae preguntas');
ok(ex.length <= 10, 'como mucho diez preguntas (salieron ' + ex.length + ')');
const idsTema = {};
Ruta.preguntasDe(tx).forEach(function (q) { idsTema[q.id] = 1; });
ok(ex.every(function (q) { return idsTema[q.id]; }), 'todas las preguntas son del tema');
const vistosEx = {};
let dupsEx = 0;
ex.forEach(function (q) { if (vistosEx[q.id]) dupsEx++; vistosEx[q.id] = 1; });
igual(dupsEx, 0, 'el examen del tema no repite preguntas');
ok(Ruta.minutosDeTema(tx) > 0, 'el examen del tema tiene tiempo asignado');

/* Aprobarlo deja el tema marcado como solido y NO mueve la tanda. */
const cursorAntes = Ruta.activa().cursor, tandaAntes = Ruta.activa().tanda;
const bien = Ruta.cerrarExamenDeTema(tx, {
  respuestas: ex.map(function (q) { return { qid:q.id, ok:true }; })
});
igual(bien.pct, 100, 'un examen perfecto da 100%');
igual(bien.solido, true, 'con 100% el tema queda solido');
igual(Ruta.activa().examenes[tx], 100, 'la nota del tema se guarda');
igual(Ruta.activa().repaso.indexOf(tx), -1, 'un tema solido no entra en la cola de repaso');
igual(Ruta.activa().cursor, cursorAntes, 'el examen de un tema no mueve el cursor');
igual(Ruta.activa().tanda, tandaAntes, 'ni cambia la tanda en curso');

/* Suspenderlo lo manda a la cola sin esperar al examen de la tanda. */
reiniciar();
Ruta.crear(5);
const ty = Ruta.activa().orden[0];
const ex2 = Ruta.examenDeTema(ty);
const mal = Ruta.cerrarExamenDeTema(ty, {
  respuestas: ex2.map(function (q) { return { qid:q.id, ok:false }; })
});
igual(mal.pct, 0, 'un examen fallado da 0%');
igual(mal.solido, false, 'con 0% el tema no es solido');
ok(Ruta.activa().repaso.indexOf(ty) >= 0, 'un tema suspendido entra en la cola de repaso');

/* ============================================================
   14. Arturo reformula: el material que se manda
   ============================================================ */
titulo('Material para reformular');

cargar('assets/js/arturo-ia.js');

reiniciar();

/* Una pregunta con explicacion completa del banco curado. */
const qRef = Motor.bancoActivo().filter(function (q) {
  return q.exp && q.no && Object.keys(q.no).length && q.ops && q.ops.length === 4;
})[0];
ok(!!qRef, 'hay una pregunta con explicacion y descartes para la prueba');

/* El nombre se pone ANTES de armar el material: si se pusiera despues, la
   comprobacion de mas abajo pasaria sola y no probaria nada. */
D.perfil.nombre = 'NombreDelEstudiante';

const distinto = qRef.ok === 0 ? 1 : 0;
const mat = ArturoIA.armarMaterial(qRef, distinto);

/* 1. Lleva lo que hace falta para reformular. */
['qid', 'tema', 'enunciado', 'opciones', 'correcta', 'clave', 'exp', 'ref'].forEach(function (k) {
  ok(mat[k] !== undefined, 'el material lleva ' + k);
});
igual(mat.qid, qRef.id, 'el material identifica la pregunta');
igual(mat.correcta, qRef.ok, 'el material dice cual es la correcta');
ok(mat.descarte !== undefined, 'lleva el descarte del distractor que se marco');
igual(mat.eligio, distinto, 'y dice cual se marco');

/* 2. Y NADA mas. Esta es la comprobacion que importa: lo que se manda a
      un tercero es una lista blanca, no el objeto pregunta entero ni nada
      del estudiante. */
const PERMITIDOS = ['qid','tema','enunciado','caso','opciones','correcta',
                    'clave','exp','trampa','ref','descarte','eligio'];
const colados = Object.keys(mat).filter(function (k) { return PERMITIDOS.indexOf(k) < 0; });
igual(colados.length, 0, 'no se cuela ningun campo fuera de la lista blanca' +
  (colados.length ? ' (' + colados.join(', ') + ')' : ''));

/* El progreso del estudiante no puede viajar ni por accidente. */
const textoMat = JSON.stringify(mat);
ok(textoMat.indexOf('NombreDelEstudiante') < 0, 'el nombre del estudiante no viaja');
ok(textoMat.indexOf('"srs"') < 0 && textoMat.indexOf('"respuestas"') < 0, 'el progreso no viaja');

/* 3. Sin explicacion no hay material: ahi el boton no debe existir. */
const qSin = Motor.banco().filter(function (q) { return !q.exp; })[0];
if (qSin) igual(ArturoIA.armarMaterial(qSin, 0), null, 'una pregunta sin explicacion no produce material');

/* 4. Si no marco nada, no hay descarte pero si material. */
const matBlanco = ArturoIA.armarMaterial(qRef, null);
ok(!!matBlanco, 'sin marcar opcion sigue habiendo material');
igual(matBlanco.descarte, undefined, 'sin marcar opcion no hay descarte');

/* 5. La pregunta mas larga del banco cabe por debajo del tope de 6 KB. */
let peorPeso = 0, peorId = '';
Motor.bancoActivo().forEach(function (q) {
  const m = ArturoIA.armarMaterial(q, 0);
  if (!m) return;
  const p = ArturoIA.pesa(m);
  if (p > peorPeso){ peorPeso = p; peorId = q.id; }
});
ok(peorPeso <= 6144, 'la pregunta mas pesada cabe en 6 KB (' + peorId + ': ' + peorPeso + ' bytes)');

/* 6. La llave distingue dos distractores de la misma pregunta. */
ok(ArturoIA.clave('TE-012', 1) !== ArturoIA.clave('TE-012', 2), 'dos distractores dan llaves distintas');
/* TE-012 tiene las opciones reordenadas (ord:2): su llave lleva '|o2' detras. */
igual(ArturoIA.clave('TE-012', null), 'TE-012|-|o2', 'sin marcar opcion la llave usa un guion');

/* 7. Guardar y reutilizar. */
reiniciar();
igual(ArturoIA.guardada('TE-012', 1), null, 'sin nada guardado devuelve null');
ArturoIA.guardar('TE-012', 1, 'Otra forma de verlo.');
igual(ArturoIA.guardada('TE-012', 1), 'Otra forma de verlo.', 'lo guardado se recupera');
igual(ArturoIA.guardada('TE-012', 2), null, 'y no se confunde con otro distractor');

/* 8. La poda deja las 100 mas recientes. Este objeto viaja entero a
      Supabase en cada sincronizacion, asi que el tope no es cosmetico. */
const mapa = {};
for (let i = 0; i < 130; i++) mapa['Q-' + i + '|0'] = { texto:'t', fecha: 1000 + i };
const podado = ArturoIA._podar(mapa, 100);
igual(Object.keys(podado).length, 100, 'la poda deja exactamente 100');
ok(!!podado['Q-129|0'], 'conserva la mas reciente');
ok(!podado['Q-0|0'], 'tira la mas vieja');

/* 9. Sin sesion de nube no esta disponible: la funcion exige autenticacion. */
igual(ArturoIA.disponible(), false, 'una cuenta solo local no puede usarlo');

/* ============================================================
   15. Orden por bloques y modo del recorrido
   ============================================================ */
titulo('Orden por bloques');

/* Concatenacion pura, en el orden pedido: nada de intercalar. */
const ordenPB = Ruta._ordenPorBloques(['Pediatría', 'Cirugía']);
igual(ordenPB.length, 39, 'Pediatria y Cirugia suman 39 temas');
const bloquePB = ordenPB.map(function (n) { return Ruta.temaPorNombre(n).bloque; });
igual(bloquePB.slice(0, 20).filter(function (b) { return b === 'Pediatría'; }).length, 20,
      'los 20 primeros son todos de Pediatria');
igual(bloquePB.slice(20).filter(function (b) { return b === 'Cirugía'; }).length, 19,
      'los 19 siguientes son todos de Cirugia');

const alReves = Ruta._ordenPorBloques(['Cirugía', 'Pediatría']);
igual(Ruta.temaPorNombre(alReves[0]).bloque, 'Cirugía', 'invertir la lista invierte el recorrido');

igual(Ruta._ordenPorBloques(['Pediatría'])[0],
      Ruta.temas().filter(function (t) { return t.bloque === 'Pediatría'; })[0].t,
      'dentro del bloque los temas van en el orden del temario');

/* ---- el modo se fija al crear, mirando el ajuste ---- */
reiniciar();
D.ajustes.porBloques = true;
const rB = Ruta.crear(5, ['Pediatría', 'Cirugía']);
igual(rB.modo, 'bloques', 'con la norma activada el recorrido nace en modo bloques');
igual(rB.orden.length, 39, 'y recorre los dos bloques elegidos');
igual(Ruta.temaPorNombre(rB.orden[0]).bloque, 'Pediatría', 'empieza por el primero que eligio');
ok(!!rB.bloquesCerrados, 'nace con el registro de bloques cerrados');
igual(Object.keys(rB.bloquesCerrados).length, 0, 'y vacio');
igual(Ruta.porBloques(), true, 'porBloques() dice que si');

reiniciar();
D.ajustes.porBloques = false;
const rM = Ruta.crear(5, ['Pediatría', 'Cirugía']);
igual(rM.modo, 'mezclado', 'con la norma apagada el recorrido nace mezclado');
const primerosMez = rM.orden.slice(0, 4).map(function (n) { return Ruta.temaPorNombre(n).bloque; });
igual(new Set(primerosMez).size, 2, 'en mezclado los dos bloques salen desde el principio');
igual(Ruta.porBloques(), false, 'porBloques() dice que no');

/* ---- un recorrido viejo, sin modo, se lee como mezclado ---- */
reiniciar();
D.ajustes.porBloques = true;
const rViejo = Ruta.crear(5);
delete rViejo.modo;
delete rViejo.bloquesCerrados;
igual(Ruta.porBloques(), false, 'un recorrido sin modo no tiene puertas aunque la norma este activada');

/* ---- apagar la norma con el recorrido en marcha quita las puertas ---- */
reiniciar();
D.ajustes.porBloques = true;
Ruta.crear(5, ['Pediatría', 'Cirugía']);
igual(Ruta.porBloques(), true, 'con la norma activada hay puertas');
D.ajustes.porBloques = false;
igual(Ruta.porBloques(), false, 'apagar la norma las quita al instante');
igual(Ruta.activa().modo, 'bloques', 'pero no reescribe el orden ya creado');

/* ---- las tandas se reparten DENTRO de cada bloque ---- */
reiniciar();
D.ajustes.porBloques = true;
const rF = Ruta.crear(5, ['Pediatría', 'Cirugía']);
igual(rF.tandasN.reduce(function (a, c) { return a + c; }, 0), 39,
      'las tandas suman los 39 temas de los dos bloques');
let acumF = 0; const fronteras = [];
rF.tandasN.forEach(function (n) { acumF += n; fronteras.push(acumF); });
ok(fronteras.indexOf(20) >= 0, 'el final de Pediatria (tema 20) es frontera de tanda');
igual(rF.tandasN.length, Ruta._tandas(20, 5).length + Ruta._tandas(19, 5).length,
      'el numero de tandas es la suma de las de cada bloque');

/* ---- los temas de un bloque ---- */
igual(Ruta.temasDeBloque('Pediatría').length, 20, 'Pediatria tiene 20 temas');
igual(Ruta.temasDeBloque('Medicina Interna').length, 41, 'Medicina Interna tiene 41');
igual(Ruta.temasDeBloque('No existe').length, 0, 'un bloque inexistente no tiene temas');

/* ============================================================
   16. Las puertas entre bloques
   ============================================================ */
titulo('Puertas entre bloques');

function estudiarBloque(nombre){
  Ruta.temasDeBloque(nombre).forEach(estudiarTema);
  Ruta.invalidar();
}

reiniciar();
D.ajustes.porBloques = true;
Ruta.crear(5, ['Pediatría', 'Cirugía']);

igual(Ruta.bloqueActual(), 'Pediatría', 'el bloque actual es el primero elegido');
igual(Ruta.bloqueDisponible('Pediatría'), true, 'el actual esta disponible');
igual(Ruta.bloqueDisponible('Cirugía'), false, 'el siguiente esta cerrado con llave');

let eB = Ruta.estadoBloque('Pediatría');
igual(eB.total, 20, 'Pediatria tiene 20 temas');
igual(eB.hechos, 0, 'sin estudiar nada lleva 0');
igual(eB.completo, false, 'no esta completo');
igual(eB.cerrado, false, 'ni cerrado');

/* Con TODOS los temas hechos pero sin examen, el bloque sigue abierto:
   esa es la diferencia entre "hice los deberes" y "esto lo se". */
estudiarBloque('Pediatría');
eB = Ruta.estadoBloque('Pediatría');
igual(eB.hechos, 20, 'los 20 temas quedan hechos');
igual(eB.completo, true, 'el bloque esta completo de temas');
igual(eB.cerrado, false, 'pero NO cerrado: falta el examen');
igual(Ruta.bloqueDisponible('Cirugía'), false, 'y el siguiente sigue con llave');
igual(Ruta.bloqueActual(), 'Pediatría', 'el bloque actual no avanza sin aprobar');

const exB = Ruta.examenDeBloque('Pediatría');
ok(exB.length > 0, 'el examen de bloque trae preguntas');
ok(exB.length <= 40, 'como mucho 40 (salieron ' + exB.length + ')');
const vistosB = {};
let dupsB = 0;
exB.forEach(function (q) { if (vistosB[q.id]) dupsB++; vistosB[q.id] = 1; });
igual(dupsB, 0, 'sin preguntas repetidas');
const idsPed = {};
Ruta.temasDeBloque('Pediatría').forEach(function (t) {
  Ruta.preguntasDe(t).forEach(function (q) { idsPed[q.id] = 1; });
});
ok(exB.every(function (q) { return idsPed[q.id]; }), 'todas las preguntas son del bloque');
ok(Ruta.minutosDeBloque('Pediatría') > 0, 'el examen tiene tiempo asignado');

const malB = Ruta.cerrarExamenDeBloque('Pediatría', {
  respuestas: exB.map(function (q) { return { qid:q.id, ok:false }; })
});
igual(malB.pct, 0, 'un examen fallado da 0%');
igual(malB.aprobado, false, 'y no aprueba');
igual(Ruta.estadoBloque('Pediatría').cerrado, false, 'el bloque sigue abierto');
igual(Ruta.bloqueDisponible('Cirugía'), false, 'y el siguiente con llave');
ok(Ruta.examenDeBloque('Pediatría').length > 0, 'se puede repetir el examen');

const exB2 = Ruta.examenDeBloque('Pediatría');
const bienB = Ruta.cerrarExamenDeBloque('Pediatría', {
  respuestas: exB2.map(function (q) { return { qid:q.id, ok:true }; })
});
igual(bienB.pct, 100, 'un examen perfecto da 100%');
igual(bienB.aprobado, true, 'y aprueba');
igual(Ruta.estadoBloque('Pediatría').cerrado, true, 'el bloque queda cerrado');
igual(Ruta.estadoBloque('Pediatría').pct, 100, 'con su nota');
igual(Ruta.bloqueActual(), 'Cirugía', 'el bloque actual pasa al siguiente');
igual(Ruta.bloqueDisponible('Cirugía'), true, 'que ya esta disponible');
igual(Ruta.bloqueDisponible('Pediatría'), true, 'y el cerrado sigue accesible');

/* El cursor salta al primer tema del bloque siguiente, en frontera de
   tanda: sin esto el recorrido se encalla en la ultima tanda de un
   bloque ya cerrado. */
igual(Ruta.activa().cursor, 20, 'el cursor salta al primer tema de Cirugia');
igual(Ruta.temaPorNombre(Ruta.activa().orden[Ruta.activa().cursor]).bloque, 'Cirugía',
      'y ese tema es del bloque siguiente');
const taTrasCierre = Ruta.tandaActual();
ok(!!taTrasCierre && taTrasCierre.temas.length > 0, 'hay tanda en curso despues de cerrar');
ok(taTrasCierre.temas.every(function (f) {
     return Ruta.temaPorNombre(f.tema).bloque === 'Cirugía';
   }), 'y todos sus temas son del bloque nuevo');

/* Justo en el corte: 60% aprueba. */
reiniciar();
D.ajustes.porBloques = true;
Ruta.crear(5, ['Pediatría', 'Cirugía']);
estudiarBloque('Pediatría');
const ex60 = Ruta.examenDeBloque('Pediatría');
const justo = Math.round(ex60.length * 0.6);
const r60 = Ruta.cerrarExamenDeBloque('Pediatría', {
  respuestas: ex60.map(function (q, i) { return { qid:q.id, ok: i < justo }; })
});
ok(r60.pct >= 60, 'el examen al 60% da ' + r60.pct + '%');
igual(r60.aprobado, true, 'y con 60% se aprueba');

D.ajustes.porBloques = false;
igual(Ruta.bloqueDisponible('Cirugía'), true, 'sin norma todos los bloques estan disponibles');

/* ============================================================
   17. Que se puede entrenar
   ============================================================ */
titulo('Pool disponible');

reiniciar();
D.ajustes.porBloques = true;
Ruta.crear(5, ['Pediatría', 'Cirugía']);

/* Las transversales nunca se cierran: no estan en ningun bloque del
   temario y atraviesan todos. Ponerlas tras una puerta dejaria al
   estudiante sin poder estudiarlas nunca. */
igual(Ruta.esTransversal('Farmacología'), true, 'Farmacologia es transversal');
igual(Ruta.esTransversal('Ciencias Básicas'), true, 'Ciencias Basicas es transversal');
igual(Ruta.esTransversal('Epidemiología'), true, 'Epidemiologia es transversal');
igual(Ruta.esTransversal('Pediatría'), false, 'Pediatria NO es transversal, es un bloque');
igual(Ruta.esTransversal('Medicina Interna'), false, 'Medicina Interna tampoco');

igual(Ruta.espDisponible('Pediatría'), true, 'el bloque actual esta disponible');
igual(Ruta.espDisponible('Cirugía'), false, 'el bloque siguiente no');
igual(Ruta.espDisponible('Medicina Interna'), false, 'un bloque no elegido tampoco');
igual(Ruta.espDisponible('Farmacología'), true, 'las transversales siempre');

const pool = Ruta.preguntasDisponibles();
ok(pool.length > 0, 'hay preguntas disponibles');
igual(pool.filter(function (q) { return q.esp === 'Cirugía'; }).length, 0,
      'ninguna de un bloque con llave');
ok(pool.filter(function (q) { return q.esp === 'Pediatría'; }).length > 0,
   'si las del bloque actual');
ok(pool.filter(function (q) { return q.esp === 'Farmacología'; }).length > 0,
   'y las transversales');
ok(pool.length < Motor.bancoActivo().length, 'el pool es menor que el banco entero');

/* Al cerrar Pediatria entran las de Cirugia. */
Ruta.temasDeBloque('Pediatría').forEach(estudiarTema);
Ruta.invalidar();
const exPed = Ruta.examenDeBloque('Pediatría');
Ruta.cerrarExamenDeBloque('Pediatría', {
  respuestas: exPed.map(function (q) { return { qid:q.id, ok:true }; })
});
const pool2 = Ruta.preguntasDisponibles();
ok(pool2.filter(function (q) { return q.esp === 'Cirugía'; }).length > 0,
   'cerrado Pediatria, entran las de Cirugia');
ok(pool2.filter(function (q) { return q.esp === 'Pediatría'; }).length > 0,
   'y las de Pediatria siguen');
ok(pool2.length > pool.length, 'el pool crece al avanzar');

D.ajustes.porBloques = false;
igual(Ruta.preguntasDisponibles().length, Motor.bancoActivo().length,
      'sin norma el pool es el banco activo entero');
igual(Ruta.espDisponible('Medicina Interna'), true, 'y todo esta disponible');

reiniciar();
igual(Ruta.preguntasDisponibles().length, Motor.bancoActivo().length,
      'sin recorrido el pool es el banco entero');

/* ============================================================
   18. El memo por tema no puede sobrevivir a un cambio de banco
   ============================================================ */
titulo('Memoria del emparejamiento');

reiniciar();
D.ajustes.bancoExtendido = true;
const bancoCon = Motor.bancoActivo().length;
const conMir = Ruta.preguntasDe('Insuficiencia cardíaca')
  .filter(function (q) { return q.fuente === 'MIR'; }).length;

D.ajustes.bancoExtendido = false;
const bancoSin = Motor.bancoActivo().length;
const sinMir = Ruta.preguntasDe('Insuficiencia cardíaca')
  .filter(function (q) { return q.fuente === 'MIR'; }).length;

ok(bancoCon > bancoSin, 'apagar el banco extendido reduce el banco activo');
ok(conMir > 0, 'con el banco extendido el tema trae preguntas del MIR');
/* El memo por tema cuelga del indice, y el indice se rehace cuando
   cambia el tamano del banco. Si el memo se consultara ANTES que el
   indice, cortocircuitaria esa comprobacion y un estudiante que apagara
   el banco extendido seguiria viendo preguntas del MIR en sus temas. */
igual(sinMir, 0, 'apagado, el tema no trae ninguna del MIR');

D.ajustes.bancoExtendido = true;
const otraVez = Ruta.preguntasDe('Insuficiencia cardíaca')
  .filter(function (q) { return q.fuente === 'MIR'; }).length;
igual(otraVez, conMir, 'y al volver a encenderlo vuelven las mismas');

fin();
