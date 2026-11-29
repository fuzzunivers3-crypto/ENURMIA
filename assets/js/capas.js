/* ============================================================
   CAPAS DE ESTUDIO
   Cada tema de Estudiar se lee en capas apiladas: lo esencial,
   el porqué, un caso real y ponte a prueba. Aquí solo está la
   lógica (sin DOM); la pantalla la pinta vistas/apuntes.js.
   ============================================================ */
window.Capas = (function(){

  function porId(a, b){
    const x = String(a.id), y = String(b.id);
    return x < y ? -1 : x > y ? 1 : 0;
  }

  /* El caso del tema: el propio del apunte, o el de una pregunta del banco
     (mejor una que traiga explicación). Orden estable por id. */
  function casoDe(ap, preguntas){
    if (ap && ap.caso) return { texto: ap.caso, fuente: 'propio', qid: null };
    const conCaso = (preguntas || []).filter(q => q && q.caso).slice().sort(porId);
    const q = conCaso.find(x => x.exp) || conCaso[0];
    return q ? { texto: q.caso, fuente: 'banco', qid: q.id } : null;
  }

  /* Hasta 3 preguntas: las explicadas primero y luego por id; sin la del caso. */
  function pruebas(preguntas, qidExcluida){
    const lista = (preguntas || []).filter(q => q && q.id !== qidExcluida).sort(porId);
    return lista.filter(q => q.exp).concat(lista.filter(q => !q.exp)).slice(0, 3);
  }

  function construir(ap, preguntas){
    const capas = [
      { id: 'esencial', titulo: 'Lo esencial' },
      { id: 'porque', titulo: 'El porqué' }
    ];
    if (casoDe(ap, preguntas)) capas.push({ id: 'caso', titulo: 'Un caso real' });
    if (preguntas && preguntas.length) capas.push({ id: 'prueba', titulo: 'Ponte a prueba' });
    return capas;
  }

  /* Capa con la que se abre el tema: 0 si no hay nada guardado. */
  function nivelInicial(guardado, total){
    if (typeof guardado !== 'number' || isNaN(guardado)) return 0;
    return Math.max(0, Math.min(guardado, total - 1));
  }

  return { casoDe, pruebas, construir, nivelInicial };
})();
