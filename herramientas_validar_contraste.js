/* ============================================================
   VALIDADOR DE CONTRASTE DEL MODO OSCURO ("carbon neutro")
   Se ejecuta con:   node herramientas_validar_contraste.js
   Comprueba pares (texto, fondo) con la formula de luminancia
   relativa de WCAG 2.x. Umbral: 4,5:1 en texto normal y 3:1 en
   texto grande o iconos (marcados con grande:true).
   Los colores translucidos (rgba) se mezclan primero sobre el
   fondo que tienen debajo ("sobre"), como los pinta el navegador.
   Si cambias un color en assets/css/oscuro.css, cambialo aqui.
   ============================================================ */

/* ---------- la paleta del oscuro (copiada de oscuro.css) ---------- */
const P = {
  fondo: '#111113',        // fondo de la pagina (body)
  tarjeta: '#1D1D21',      // tarjeta, arriba del degradado (y --papel)
  tarjeta2: '#18181B',     // tarjeta, abajo del degradado
  hueso: '#141417',        // --hueso: paneles hundidos dentro de tarjetas
  hondo: '#26262B',        // --hueso-hondo: chips, pistas, pestanas
  carbon: '#2A2A30',       // --carbon: tostada, cabecera, boton carbon
  recordar: '#232328',     // caja "recordar"
  rail: '#141416',         // menu lateral
  texto: '#EDEDEF',        // --tinta
  texto2: '#9C9CA3',       // --tinta-60
  texto3: '#8E8E96',       // --tinta-40
  lectura: '#CFCFD4',      // parrafos largos
  alarma: '#E0707F',       // sangria para texto sobre oscuro
  rosaTxt: '#F0A7B2',      // texto de las etiquetas sangria
  fuerte: '#F3C9D0',       // <strong> en la lectura
  enfasis: '#E88E9B',      // <em> en la lectura
  verdeTxt: '#7FBFA4',     // quirofano para texto
  sangriaLuz: 'rgba(224,112,127,.14)',
  quirofanoLuz: 'rgba(78,140,116,.18)',
  yodoLuz: 'rgba(200,135,58,.15)',
  sueroLuz: 'rgba(127,168,196,.15)',
  lilaLuz: 'rgba(142,123,176,.18)',
  alarmaFondo: 'rgba(224,112,127,.08)',
  falloFondo: 'rgba(224,112,127,.10)',
  tinta40Tinte: '#9C9CA3',  // --tinta-40 dentro de tintes y carbon
  eyebrowVino: 'rgba(255,255,255,.7)',
  secundarioVino: 'rgba(255,255,255,.78)'
};

/* ---------- los pares ---------- */
const pares = [];
function par(nombre, texto, fondo, sobre, grande, debeFallar){ pares.push({ nombre, texto, fondo, sobre, grande: !!grande, debeFallar: !!debeFallar }); }

// texto, secundario y lectura sobre tarjeta y fondo (brief)
for (const [n, c] of [['texto', P.texto], ['secundario', P.texto2], ['lectura', P.lectura], ['tinta-40', P.texto3]]) {
  par(n + ' / tarjeta', c, P.tarjeta);
  par(n + ' / tarjeta abajo', c, P.tarjeta2);
  par(n + ' / fondo', c, P.fondo);
  par(n + ' / hueso', c, P.hueso);
  par(n + ' / hueso-hondo', c, P.hondo);
}
par('boton principal', '#6E0F1F', '#F3DDE0');
par('alarma / tarjeta abajo', P.alarma, P.tarjeta2);
par('alarma / tarjeta', P.alarma, P.tarjeta);
par('alarma / fondo', P.alarma, P.fondo);
par('secundario / fondo de alarma', P.texto2, P.alarmaFondo, P.tarjeta);
par('texto / fondo de alarma', P.texto, P.alarmaFondo, P.tarjeta);
par('titulo alarma / fondo de alarma', P.rosaTxt, P.alarmaFondo, P.tarjeta);
par('strong de lectura / tarjeta', P.fuerte, P.tarjeta);
par('em de lectura / tarjeta', P.enfasis, P.tarjeta);
par('verde texto / tarjeta', P.verdeTxt, P.tarjeta);
par('verde texto / fondo', P.verdeTxt, P.fondo);

// variantes -luz: su texto y el texto normal, sobre tarjeta y sobre fondo
const luces = [
  ['sangria-luz', P.sangriaLuz, P.rosaTxt],
  ['quirofano-luz', P.quirofanoLuz, '#8FCFB3'],
  ['yodo-luz', P.yodoLuz, '#E7B57A'],
  ['suero-luz', P.sueroLuz, '#A9CBE3'],
  ['lila-luz', P.lilaLuz, '#C3B3E0']
];
for (const [n, f, t] of luces) for (const [bn, b] of [['tarjeta', P.tarjeta], ['fondo', P.fondo]]) {
  par('texto de ' + n + ' / ' + bn, t, f, b);
  par('texto / ' + n + ' sobre ' + bn, P.texto, f, b);
  par('secundario / ' + n + ' sobre ' + bn, P.texto2, f, b);
  // sobre los tintes, --tinta-40 pasa a valer --tinta-60 (oscuro.css): eyebrows y notas
  par('tinta-40 (= secundario) / ' + n + ' sobre ' + bn, P.tinta40Tinte, f, b);
  par('lectura / ' + n + ' sobre ' + bn, P.lectura, f, b);
}
// lo que sigue a mano con su tinte
par('tinta-40 SIN ajustar / suero-luz (por eso se ajusta)', P.texto3, P.sueroLuz, P.tarjeta, false, true);
par('lectura / fondo de alarma sobre tarjeta', P.lectura, P.alarmaFondo, P.tarjeta);
par('lectura / fondo de alarma sobre fondo', P.lectura, P.alarmaFondo, P.fondo);
par('rosa texto / fallo .10 (veredicto, cl-trampa) sobre tarjeta', P.rosaTxt, P.falloFondo, P.tarjeta);
par('texto / fallo .10 sobre tarjeta', P.texto, P.falloFondo, P.tarjeta);
par('secundario / fallo .10 sobre tarjeta', P.texto2, P.falloFondo, P.tarjeta);
// superficies vino: --tinta-40 y --tinta-60 pasan a blanco translucido
for (const [bn, b] of [['arriba', '#7A1426'], ['abajo', '#4A0812']]) {
  par('eyebrow / tarjeta sangria ' + bn, P.eyebrowVino, b);
  par('secundario / tarjeta sangria ' + bn, P.secundarioVino, b);
}
// superficies carbon: --tinta-40 pasa a --tinta-60
for (const [bn, b] of [['card--carbon arriba', '#2A2A30'], ['card--carbon abajo', '#222227'], ['recordar', P.recordar]]) {
  par('tinta-40 (= secundario) / ' + bn, P.tinta40Tinte, b);
  par('eyebrow en linea (blanco .6) / ' + bn, 'rgba(255,255,255,.6)', b);
}

// superficies de color
par('blanco / tarjeta sangria arriba', '#FFFFFF', '#7A1426');
par('blanco / tarjeta sangria abajo', '#FFFFFF', '#4A0812');
par('subtitulo / tarjeta sangria', '#E2B4BC', '#7A1426');
par('parrafo .accion / tarjeta sangria', 'rgba(255,255,255,.76)', '#7A1426');
par('blanco / sangria-vivo', '#FFFFFF', '#B31331');
par('blanco / carbon', '#FFFFFF', P.carbon);
par('recordar texto', '#F3EAE6', P.recordar);
par('recordar titulo (yodo)', '#C8873A', P.recordar);
par('chip activo', '#17171A', P.texto);
par('menu lateral, enlace', 'rgba(255,255,255,.62)', P.rail);
par('menu lateral, pie', P.texto2, 'rgba(255,255,255,.06)', P.rail);
par('rosa texto / tarjeta (pestana, titulo de clase)', P.rosaTxt, P.tarjeta);
par('rosa texto / fondo (indice de lectura)', P.rosaTxt, P.fondo);
par('texto / opcion al pasar', P.texto, '#222227');
par('blanco / verde de tostada y boton', '#FFFFFF', '#3F7A63');
par('placeholder / campo', P.texto3, '#141417');

// ---------- tarea 4: otras hojas, colores desde JS y dibujos ----------
// eyebrows blancos (clases eyebrow--b45/b50/b55): sobre la pantalla de entrada (vino propio)
for (const [bn, b] of [['arriba', '#7A1426'], ['medio', '#5A0C1A'], ['abajo', '#3A0610']]) par('eyebrow .7 / acceso__arte ' + bn, P.eyebrowVino, b);
// juego: cartas y temas grafito dentro de la zona vino
par('juego: subtitulo de carta / tarjeta', P.rosaTxt, P.tarjeta);
par('juego: subtitulo de carta / tarjeta abajo', P.rosaTxt, P.tarjeta2);
par('juego: sello izquierdo / tarjeta', '#9FB0C0', P.tarjeta);
par('juego: sello derecho (jg-rosa) / tarjeta', '#F96F89', P.tarjeta);
par('juego: tema hecho, texto', P.texto, '#3A1F28');
par('juego: tema hecho, small (jg-rosa-300)', '#FFB3C1', '#3A1F28');
par('juego: tema, small (rosa texto) / papel', P.rosaTxt, P.tarjeta);
par('leccion: paso (cl-orden li)', P.texto, '#222227');
par('leccion: paso en curso', P.texto, 'rgba(249,111,137,.16)', P.tarjeta);
par('leccion: resultado grande (cl-res b)', '#FFB3C1', 'rgba(249,111,137,.14)', P.tarjeta, true);
par('leccion: resultado, texto', P.texto, 'rgba(249,111,137,.14)', P.tarjeta);
par('leccion: tu respuesta (jg-rosa)', '#F96F89', 'rgba(249,111,137,.14)', P.tarjeta);
par('leccion: marca de mal (jg-rosa)', '#F96F89', P.tarjeta, null, true);
// pago: fichas de plan, espera, garantias
par('cobro: plan, nombre / ficha arriba', P.texto, '#26262B');
par('cobro: plan, precio / ficha abajo', P.texto2, '#1F1F24');
par('cobro: icono de garantia / hueso', P.alarma, P.hueso, null, true);
par('cobro: aviso de espera', P.rosaTxt, 'rgba(20,20,23,.85)', P.hueso);
// entrada (index.html)
par('planes: "mejor precio" / caja', '#8FCFB3', P.tarjeta);
par('selector de programa elegido / panel', P.texto, 'rgba(224,112,127,.08)', P.hueso);
par('volver y enlace de privacidad / caja', P.alarma, P.tarjeta);
// colores en linea del JS (--tx-*)
par('indice alto (--tx-verde) / carbon', P.verdeTxt, P.carbon, null, true);
par('indice bajo (--tx-vivo) / carbon', P.alarma, P.carbon);
par('texto vivo en linea (--tx-vivo) / tarjeta', P.alarma, P.tarjeta);
par('texto tenue en linea (--tx-tenue) / tarjeta', P.texto2, P.tarjeta);
par('barra llena de flashcards / pista', P.texto, P.hondo, null, true);
// dibujos: trazos de grafico y anillo, antena de R2D2
par('grafico y anillo (alarma) / tarjeta', P.alarma, P.tarjeta, null, true);
par('antena de R2D2 / tarjeta', '#9C918C', P.tarjeta, null, true);
// privacidad.html (su propio <style>, el fondo lo pone oscuro.css)
par('privacidad: texto', '#ECECEE', P.fondo);
par('privacidad: fecha (--suave)', '#A9A9B2', P.fondo);
par('privacidad: enlace (--sangria)', '#E2788A', P.fondo);
par('privacidad: fecha / degradado de arriba', '#A9A9B2', '#1A1A1D');

/* ---------- WCAG ---------- */
function rgba(c){
  c = c.trim();
  let m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    let h = m[1]; if (h.length === 3) h = h.split('').map(x => x + x).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
  }
  m = c.match(/^rgba?\(([^)]+)\)$/i);
  if (m) { const v = m[1].split(',').map(Number); return [v[0], v[1], v[2], v.length > 3 ? v[3] : 1]; }
  throw new Error('color no reconocido: ' + c);
}
function mezclar(arriba, abajo){ // alfa sobre opaco
  const a = rgba(arriba), b = typeof abajo === 'string' ? rgba(abajo) : abajo;
  return [0, 1, 2].map(i => a[i] * a[3] + b[i] * (1 - a[3])).concat(1);
}
function lum(c){
  const [r, g, b] = c.map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contraste(t, f){ const a = lum(t), b = lum(f); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05); }

let fallos = 0;
for (const p of pares) {
  const fondo = rgba(p.fondo)[3] < 1 ? mezclar(p.fondo, p.sobre || P.tarjeta) : rgba(p.fondo);
  const texto = rgba(p.texto)[3] < 1 ? mezclar(p.texto, fondo) : rgba(p.texto);
  const r = contraste(texto, fondo), umbral = p.grande ? 3 : 4.5, pasa = r >= umbral;
  const ok = p.debeFallar ? !pasa : pasa; // los "debeFallar" documentan por que un color se ajusta
  if (!ok) fallos++;
  console.log((ok ? 'OK    ' : 'FALLA ') + r.toFixed(2).padStart(5) + ':1  (min ' + umbral + ')  ' + p.nombre + (p.debeFallar ? '  [no se usa: debe quedar por debajo]' : ''));
}
console.log('');
if (fallos) { console.log(pares.length + ' pares, ' + fallos + ' por debajo del umbral.'); process.exit(1); }
console.log(pares.length + ' pares, todos ≥ umbral');
