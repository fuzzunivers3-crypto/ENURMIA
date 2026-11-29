/* ============================================================
   VALIDADOR DEL TEMA (claro / oscuro / automatico)
   Se ejecuta con:   node herramientas_validar_tema.js
   Carga assets/js/tema.js en Node (sin navegador) y prueba la
   logica pura: resolver() y elegir().
   ============================================================ */

const fs = require('fs');
const path = require('path');

global.window = global;
(0, eval)(fs.readFileSync(path.join(__dirname, 'assets/js/tema.js'), 'utf8'));

let fallos = 0;
function igual(nombre, real, esperado){
  const ok = real === esperado;
  if (!ok) fallos++;
  console.log((ok ? 'OK    ' : 'FALLA ') + nombre + (ok ? '' : '  -> ' + JSON.stringify(real) + ' (esperado ' + JSON.stringify(esperado) + ')'));
}

const T = window.Tema;
igual("resolver('auto',true)", T.resolver('auto', true), 'oscuro');
igual("resolver('auto',false)", T.resolver('auto', false), 'claro');
igual("resolver('oscuro',false)", T.resolver('oscuro', false), 'oscuro');
igual("resolver('claro',true)", T.resolver('claro', true), 'claro');
igual("resolver('xyz',true)", T.resolver('xyz', true), 'oscuro');
igual("resolver(undefined,false)", T.resolver(undefined, false), 'claro');
igual("elegir('oscuro','claro')", T.elegir('oscuro', 'claro'), 'oscuro');
igual("elegir(undefined,'claro')", T.elegir(undefined, 'claro'), 'claro');
igual("elegir('basura',undefined)", T.elegir('basura', undefined), 'auto');
igual("elegir('basura','oscuro')", T.elegir('basura', 'oscuro'), 'oscuro');
igual("elegir('auto','oscuro')", T.elegir('auto', 'oscuro'), 'auto');

console.log(fallos ? '\n' + fallos + ' fallo(s)' : '\nTodo bien.');
process.exit(fallos ? 1 : 0);
