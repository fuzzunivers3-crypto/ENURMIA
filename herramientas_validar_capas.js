/* ============================================================
   VALIDADOR DE LAS CAPAS DE ESTUDIO
   Se ejecuta con:   node herramientas_validar_capas.js
   ============================================================ */
const fs = require('fs');
const path = require('path');
const assert = require('assert');

global.window = global;

function cargar(rel){
  const src = fs.readFileSync(path.join(__dirname, rel), 'utf8');
  (0, eval)(src);
}

const dir = fs.readdirSync(path.join(__dirname, 'datos')).filter(f => f.endsWith('.js'));
dir.filter(f => /^apuntes-/.test(f)).sort().forEach(f => cargar('datos/' + f));
dir.filter(f => /^unirm-.*-apuntes.*\.js$/.test(f)).sort().forEach(f => cargar('datos/' + f));
cargar('assets/js/capas.js');

const ids = l => l.map(c => c.id);

/* fixture sin preguntas */
const ap = { tema:'X', idea:'i', secciones:[{ t:'a', p:['p'] }], recordar:['r'] };
assert.deepStrictEqual(ids(Capas.construir(ap, [])), ['esencial', 'porque']);

/* con preguntas y caso del banco salen las 4 capas, con sus títulos */
const cuatro = Capas.construir(ap, [{ id:'A', caso:'c', exp:'e' }, { id:'B', enunciado:'x' }]);
assert.deepStrictEqual(cuatro.map(c => c.titulo),
  ['Lo esencial', 'El porqué', 'Un caso real', 'Ponte a prueba']);
/* sin caso en ninguna pregunta: no hay capa de caso pero sí de prueba */
assert.deepStrictEqual(ids(Capas.construir(ap, [{ id:'B' }])), ['esencial', 'porque', 'prueba']);

/* caso propio */
const conCaso = Object.assign({}, ap, { caso:'Don Ramón…' });
const cp = Capas.casoDe(conCaso, []);
assert.strictEqual(cp.fuente, 'propio');
assert.strictEqual(cp.qid, null);
assert.strictEqual(Capas.casoDe(ap, []), null);

/* la explicada gana a la de id menor */
const cb = Capas.casoDe(ap, [{ id:'B', caso:'c2', exp:'e' }, { id:'A', caso:'c1' }]);
assert.strictEqual(cb.qid, 'B');
assert.strictEqual(cb.fuente, 'banco');
/* sin ninguna explicada: la primera por id */
assert.strictEqual(Capas.casoDe(ap, [{ id:'B', caso:'c2' }, { id:'A', caso:'c1' }]).qid, 'A');

/* pruebas */
const cinco = ['A','B','C','D','E'].map(id => ({ id }));
const pr = Capas.pruebas(cinco, 'B');
assert.strictEqual(pr.length, 3);
assert.ok(pr.every(q => q.id !== 'B'));
/* las explicadas primero */
const pe = Capas.pruebas([{ id:'A' }, { id:'B', exp:'e' }, { id:'C' }, { id:'D' }], null);
assert.strictEqual(pe[0].id, 'B');

/* nivelInicial */
assert.strictEqual(Capas.nivelInicial(undefined, 4), 0);
assert.strictEqual(Capas.nivelInicial(3, 2), 1);
assert.strictEqual(Capas.nivelInicial(-1, 3), 0);
assert.strictEqual(Capas.nivelInicial(2, 4), 2);

/* todos los apuntes reales */
let n = 0;
Object.keys(window.APUNTES || {}).forEach(k => {
  const c = Capas.construir(window.APUNTES[k], []);
  assert.ok(c.length >= 2 && c[0].id === 'esencial' && c[1].id === 'porque', 'apunte ' + k);
  n++;
});
assert.ok(n > 0, 'no se cargó ningún apunte');
console.log(n + ' apuntes validados');
