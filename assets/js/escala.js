/* ============================================================
   ESCALA PARA MONITORES ANCHOS
   ENURMIA esta disenada para unos 1.680 px de ancho. En monitores mas
   anchos (2K, 4K, ultra panoramicos) todo se quedaba a ese tamano pegado
   a la izquierda con un hueco en blanco a la derecha. Aqui se escala la
   pagina entera en proporcion (CSS zoom) para que ocupe todo el ancho,
   como si el monitor tuviera el ancho del diseno: texto, tarjetas y
   botones crecen juntos y nada se descoloca.

   --zoom queda en :root porque las unidades vh/vw tambien se escalan
   con el zoom; el CSS las divide por var(--zoom) para que 100vh siga
   siendo exactamente el alto de la ventana.
   Por debajo de 1.800 px no se toca nada (portatiles, tabletas, moviles).
   Va en el <head>, antes de pintar, para que no haya salto.
   ============================================================ */
(function(){
  var DISENO = 1680, DESDE = 1800, MAXIMO = 2.2;
  var raiz = document.documentElement;
  function ajustar(){
    var w = window.innerWidth || raiz.clientWidth;
    var z = w >= DESDE ? Math.min(w / DISENO, MAXIMO) : 1;
    z = Math.round(z * 100) / 100;
    raiz.style.zoom = z === 1 ? '' : String(z);
    raiz.style.setProperty('--zoom', String(z));
  }
  ajustar();
  var t;
  window.addEventListener('resize', function(){ clearTimeout(t); t = setTimeout(ajustar, 60); });
})();
