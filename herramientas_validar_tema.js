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

/* ---------- poner() y sincronizarCuenta() con un Almacen falso ---------- */
const memoria = {};
global.localStorage = { getItem: k => (k in memoria ? memoria[k] : null), setItem: (k, v) => { memoria[k] = String(v); } };
let guardados = 0;
const datosFalsos = { ajustes: {} };
global.Almacen = { datos: () => datosFalsos, guardar: () => { guardados++; } };
T.poner('oscuro');
igual("poner('oscuro') -> ajustes.tema", datosFalsos.ajustes.tema, 'oscuro');
igual("poner('oscuro') -> localStorage", memoria['enurmia-tema'], 'oscuro');
igual("poner('oscuro') guarda una vez", guardados, 1);
datosFalsos.ajustes.tema = 'claro';
memoria['enurmia-tema'] = 'oscuro';
T.sincronizarCuenta();
igual("sincronizarCuenta: la cuenta 'claro' manda sobre local", memoria['enurmia-tema'], 'claro');
delete datosFalsos.ajustes.tema;
memoria['enurmia-tema'] = 'oscuro';
T.sincronizarCuenta();
igual("sincronizarCuenta: cuenta sin tema conserva el local", memoria['enurmia-tema'], 'oscuro');

/* cuenta sin preferencia + local 'oscuro': gana la local y se copia a la cuenta */
const antes = guardados;
delete datosFalsos.ajustes.tema;
memoria['enurmia-tema'] = 'oscuro';
T.sincronizarCuenta();
igual("cuenta sin tema + local oscuro -> local", memoria['enurmia-tema'], 'oscuro');
igual("la cuenta recibe la preferencia local", datosFalsos.ajustes.tema, 'oscuro');
igual("y se guarda una vez", guardados - antes, 1);
/* datos viejos sin ajustes.tema ni ajustes */
Almacen.datos = () => ({});
let error = null;
try { T.sincronizarCuenta(); } catch (e) { error = e; }
igual("datos viejos sin ajustes no fallan", error, null);

/* ---------- el fundido: poner() marca <html> un momento ---------- */
const clases = new Set(); const attrs = {};
global.document = { documentElement: { classList: { add: c => clases.add(c), remove: c => clases.delete(c) }, setAttribute: (k, v) => { attrs[k] = v; }, getAttribute: k => attrs[k] || null }, querySelector: () => null };
T.poner('claro');
igual("poner() activa tema-cambiando", clases.has('tema-cambiando'), true);
setTimeout(() => {
  igual("tema-cambiando se quita solo", clases.has('tema-cambiando'), false);
  console.log(fallos ? '\n' + fallos + ' fallo(s)' : '\nTodo bien.');
  process.exit(fallos ? 1 : 0);
}, 600);
