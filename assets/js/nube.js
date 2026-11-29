/* ============================================================
   NUBE — cuenta real y sincronizacion con Supabase
   ------------------------------------------------------------
   Principio de diseno: la nube NO manda durante el estudio.
   El estudio sigue leyendo y escribiendo en localStorage de
   forma sincrona, igual que siempre, porque `Almacen.datos()`
   se llama en decenas de sitios y es sincrono. La nube es un
   ESPEJO: se baja al entrar y se sube (con retardo) al guardar.

   Consecuencia buscada: sin internet la app funciona entera.
   Si el SDK no carga o falla la red, `Nube.disponible()` es
   false y todo sigue como antes, en local.
   ============================================================ */
window.Nube = (function () {

  /* Clave PUBLICA (publishable). Va en el navegador a proposito:
     no da acceso a nada por si sola. Lo que protege los datos es
     la politica RLS de la tabla `progreso`, que solo deja ver y
     escribir la fila cuyo user_id coincide con quien ha entrado.
     La clave secreta (service_role) NO debe aparecer nunca aqui. */
  const URL_PROYECTO = 'https://msxvpyddpqxmnhosgxnw.supabase.co';
  const CLAVE_PUBLICA = 'sb_publishable_gjn7bnD6_HhBNeke0h0z5A_nt9f4ig2';

  let cliente = null;
  let ultimoError = null;

  function iniciar(){
    if (cliente) return true;
    if (!window.supabase || !window.supabase.createClient) return false;
    try {
      cliente = window.supabase.createClient(URL_PROYECTO, CLAVE_PUBLICA, {
        auth: { persistSession: true, autoRefreshToken: true, storageKey: 'enurm.nube.auth' }
      });
      return true;
    } catch (e) {
      ultimoError = e;
      return false;
    }
  }

  function disponible(){ return iniciar(); }

  /* ---------- traduccion de errores a algo legible ---------- */
  function legible(e){
    const m = (e && (e.message || e.error_description || '')) || '';
    if (/Invalid login credentials/i.test(m)) return 'El correo o la contraseña no coinciden.';
    if (/Email not confirmed/i.test(m))      return 'Falta confirmar el correo. Abre el enlace que te enviamos y vuelve a entrar.';
    if (/User already registered/i.test(m))  return 'Ese correo ya tiene cuenta. Entra en lugar de crearla.';
    if (/Password should be at least/i.test(m)) return 'La contraseña es demasiado corta: usa al menos 6 caracteres.';
    if (/provider is not enabled|Unsupported provider/i.test(m)) return 'El acceso con Google todavía no está activado. Usa tu correo y contraseña.';
    if (/rate limit|too many/i.test(m))     return 'Demasiados intentos seguidos. Espera un minuto.';
    if (/fetch|network|Failed to fetch/i.test(m)) return 'No hay conexión con el servidor. Puedes seguir estudiando sin conexión.';
    return m || 'No se pudo completar la operación.';
  }

  /* ---------- cuenta ---------- */
  async function registrar(correo, clave, nombre, programa, aceptaCorreos){
    if (!iniciar()) return { ok:false, error:'La sincronización no está disponible sin conexión.' };
    /* El programa (ENURMIA o UNIRMIA) viaja en los metadatos del registro.
       Un disparador del servidor lo copia a `perfiles.programa` y valida
       que sea uno de los dos: lo que llegue de aqui no se cree a ciegas. */
    const { data, error } = await cliente.auth.signUp({
      email: correo, password: clave,
      options: { data: { nombre: nombre || correo.split('@')[0],
                         programa: (programa === 'unirm' ? 'unirm' : 'enurm'),
                         acepta_correos: !!aceptaCorreos } }
    });
    if (error) return { ok:false, error: legible(error) };
    // Si el proyecto exige confirmar el correo, aun no hay sesion abierta.
    const confirmar = !data.session;
    return { ok:true, confirmar:confirmar, usuario:data.user };
  }

  async function entrar(correo, clave){
    if (!iniciar()) return { ok:false, error:'La sincronización no está disponible sin conexión.' };
    const { data, error } = await cliente.auth.signInWithPassword({ email: correo, password: clave });
    if (error) return { ok:false, error: legible(error) };
    return { ok:true, usuario:data.user };
  }

  /* Entrar (o crear la cuenta, es el mismo boton) con Google. El navegador
     sale hacia Google y vuelve a `destino` con la sesion en el fragmento
     (#access_token=...); el SDK la lee solo al crear el cliente. La
     direccion de vuelta debe estar en Authentication > URL Configuration
     de Supabase; si no esta, Supabase devuelve a la Site URL. */
  async function entrarConGoogle(destino){
    if (!iniciar()) return { ok:false, error:'Sin conexión con el servidor.' };
    const { error } = await cliente.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: destino, queryParams: { prompt: 'select_account' } }
    });
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  /* Google no deja mandar el programa al crear la cuenta, asi que se fija
     justo despues. El servidor solo lo acepta en cuentas recien nacidas y
     sin suscripcion (ver MIGRACION_GOOGLE.sql). */
  async function fijarProgramaInicial(programa, nombre){
    if (!iniciar()) return { ok:false };
    const { data, error } = await cliente.rpc('fijar_programa_inicial',
      { p_programa: programa === 'unirm' ? 'unirm' : 'enurm', p_nombre: nombre || null });
    if (error) return { ok:false, error: legible(error) };
    return data || { ok:false };
  }

  async function salir(){
    if (!iniciar()) return;
    try { await cliente.auth.signOut(); } catch (e) {}
  }

  async function usuario(){
    if (!iniciar()) return null;
    try {
      const { data } = await cliente.auth.getSession();
      return (data && data.session) ? data.session.user : null;
    } catch (e) { return null; }
  }

  /* `destino` es la pagina a la que vuelve el enlace del correo (la de
     entrada). Alli se detecta type=recovery y se pide la contraseña nueva
     con nuevaClave(). Sin ese paso el enlace abria sesion pero nunca dejaba
     poner la contraseña: recuperar la cuenta era imposible. */
  async function recuperar(correo, destino){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const op = destino ? { redirectTo: destino } : undefined;
    const { error } = await cliente.auth.resetPasswordForEmail(correo, op);
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  async function nuevaClave(clave){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const { data, error } = await cliente.auth.updateUser({ password: clave });
    if (error) return { ok:false, error: legible(error) };
    return { ok:true, usuario: data && data.user };
  }

  /* ---------- progreso ---------- */
  async function bajar(){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const u = await usuario();
    if (!u) return { ok:false, error:'No hay sesión en la nube.' };
    const { data, error } = await cliente
      .from('progreso').select('datos, nombre, actualizado')
      .eq('user_id', u.id).maybeSingle();
    if (error) return { ok:false, error: legible(error) };
    return { ok:true, fila: data || null };
  }

  async function subir(datos, nombre){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const u = await usuario();
    if (!u) return { ok:false, error:'No hay sesión en la nube.' };
    const { error } = await cliente.from('progreso')
      .upsert({ user_id:u.id, datos:datos, nombre:nombre || null }, { onConflict:'user_id' });
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  /* ---------- perfil y rol ---------- */
  async function perfil(){
    if (!iniciar()) return null;
    const u = await usuario(); if (!u) return null;
    const { data } = await cliente.from('perfiles')
      .select('user_id, correo, nombre, rol, programa, creado').eq('user_id', u.id).maybeSingle();
    return data || null;
  }

  async function miSuscripcion(){
    if (!iniciar()) return null;
    const u = await usuario(); if (!u) return null;
    const { data } = await cliente.from('suscripciones')
      .select('plan, estado, inicia, vence, notas').eq('user_id', u.id).maybeSingle();
    return data || null;
  }

  /* Pagos con PayPal del propio estudiante (RLS: solo ve los suyos).
     Solo los cobrados; las ordenes abandonadas no interesan. */
  async function misPagos(){
    if (!iniciar()) return [];
    const u = await usuario(); if (!u) return [];
    const { data } = await cliente.from('pagos_paypal')
      .select('orden_id, plan, monto, moneda, modo, vence, pagado_en')
      .eq('user_id', u.id).eq('estado', 'pagada')
      .order('pagado_en', { ascending:false }).limit(24);
    return data || [];
  }

  /* ---------- membresia ----------
     Las dos entran por funciones del servidor (SECURITY DEFINER), no por
     un update normal. La tabla de codigos no deja leerse desde el cliente:
     si dejara, cualquiera listaria los codigos sin usar y se activaria
     gratis. Ver MIGRACION_MEMBRESIAS.sql. */

  async function abrirPrueba(){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const u = await usuario(); if (!u) return { ok:false, error:'No hay sesión en la nube.' };
    const { data, error } = await cliente.rpc('abrir_prueba');
    if (error) return { ok:false, error: legible(error) };
    if (data && data.ok === false){
      const porque = {
        sin_sesion: 'No hay sesión en la nube.',
        ya_tuvo:    'Esta cuenta ya usó su prueba gratis.'
      };
      return { ok:false, error: porque[data.motivo] || 'No se pudo abrir la prueba.',
               motivo: data.motivo, vence: data.vence };
    }
    return { ok:true, plan:(data && data.plan) || 'prueba', vence: data && data.vence };
  }

  async function canjearCodigo(codigo){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const u = await usuario(); if (!u) return { ok:false, error:'No hay sesión en la nube.' };
    const { data, error } = await cliente.rpc('canjear_codigo', { p_codigo: String(codigo || '') });
    if (error) return { ok:false, error: legible(error) };
    if (data && data.ok === false){
      const porque = {
        sin_sesion:  'No hay sesión en la nube.',
        formato:     'Ese código está incompleto. Revísalo y vuelve a escribirlo.',
        inexistente: 'Ese código no existe. Comprueba que lo copiaste bien.',
        usado:       'Ese código ya se usó en otra cuenta.',
        ya_aplicado: 'Ese código ya está aplicado en tu cuenta.'
      };
      return { ok:false, error: porque[data.motivo] || 'No se pudo canjear el código.',
               motivo: data.motivo };
    }
    return { ok:true, plan: data && data.plan, vence: data && data.vence };
  }

  /* Generar codigos (solo admin: la funcion del servidor lo comprueba y
     lanza excepcion si no lo eres, asi que esto no se puede forzar desde
     la consola del navegador). */
  async function generarCodigos(plan, meses, cuantos, nota){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const { data, error } = await cliente.rpc('generar_codigos', {
      p_plan: plan, p_meses: meses, p_cuantos: cuantos || 1, p_nota: nota || null
    });
    if (error) return { ok:false, error: legible(error) };
    // La funcion devuelve un setof text: llega como array de strings u objetos
    const codigos = (data || []).map(x => (typeof x === 'string' ? x : x.generar_codigos));
    return { ok:true, codigos };
  }

  /* ---------- ranking de desafios ----------
     Aparecer en la clasificacion es OPCIONAL y esta apagado de fabrica:
     la columna `publico` nace en false y solo la cambia el propio
     estudiante desde Ajustes. Mientras este en false su fila existe (se
     le guarda su marca) pero nadie mas la ve, porque la politica de
     lectura solo deja pasar `publico = true`, la fila propia y el admin.

     Los puntos NO se escriben con un update normal: la tabla no tiene
     politica de insert ni de update a proposito. Se entra por estas dos
     funciones, que corren en el servidor con SECURITY DEFINER y validan
     el rango. Asi nadie se pone diez millones de puntos desde la consola
     del navegador. */
  async function registrarDesafio(puntos){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const u = await usuario(); if (!u) return { ok:false, error:'No hay sesión en la nube.' };
    const n = Math.max(0, Math.round(Number(puntos) || 0));
    const { error } = await cliente.rpc('registrar_desafio', { p_puntos: n });
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  async function configurarRanking(alias, publico){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const u = await usuario(); if (!u) return { ok:false, error:'No hay sesión en la nube.' };
    const { error } = await cliente.rpc('configurar_ranking',
      { p_alias: (alias || '').slice(0, 24), p_publico: !!publico });
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  async function miRanking(){
    if (!iniciar()) return null;
    const u = await usuario(); if (!u) return null;
    const { data } = await cliente.from('ranking')
      .select('alias, publico, mejor_historico, mejor_mes, mes, partidas')
      .eq('user_id', u.id).maybeSingle();
    return data || null;
  }

  /* `tabla` = 'mes' o 'historico'. El mes se filtra en el servidor para
     que la marca del mes pasado no se cuele en la clasificacion de este. */
  async function clasificacion(programa, tabla, limite){
    if (!iniciar()) return { ok:false, error:'Sin conexión.', filas:[], yo:null };
    const u = await usuario();
    const col = tabla === 'mes' ? 'mejor_mes' : 'mejor_historico';
    let q = cliente.from('ranking')
      .select('user_id, alias, mejor_historico, mejor_mes, mes, partidas')
      .eq('programa', programa || 'enurm')
      .gt(col, 0)
      .order(col, { ascending:false })
      .limit(limite || 50);
    if (tabla === 'mes') q = q.eq('mes', mesActual());
    const { data, error } = await q;
    if (error) return { ok:false, error: legible(error), filas:[], yo:null };
    const filas = data || [];
    const yo = u ? filas.findIndex(f => f.user_id === u.id) : -1;
    return { ok:true, filas: filas, miPuesto: yo >= 0 ? yo + 1 : null, miId: u ? u.id : null };
  }

  function mesActual(){
    const d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }

  /* ---------- administracion ----------
     Todo lo de abajo lo permite o lo bloquea el RLS del servidor, no el
     navegador: si un estudiante llamara a estas funciones, Postgres le
     devolveria cero filas o un error de permisos. La comprobacion del
     rol en la interfaz es solo para no ensenar botones inutiles. */
  async function listarUsuarios(){
    if (!iniciar()) return { ok:false, error:'Sin conexión.', filas:[] };
    const { data, error } = await cliente.from('panel_usuarios')
      .select('*').order('creado', { ascending:false });
    if (error) return { ok:false, error: legible(error), filas:[] };
    return { ok:true, filas: data || [] };
  }

  /* La vista `panel_usuarios` no trae `programa` (se creo antes de que
     existiera UNIRMIA y nadie la volvio a tocar), asi que se completa
     aparte leyendo `perfiles` directo -el admin ya puede ver todas sus
     filas por RLS- y el panel arma el mapa user_id -> programa el mismo.
     Mas simple y menos riesgoso que reescribir la vista a ciegas sin ver
     su SQL actual. */
  async function listarProgramas(){
    if (!iniciar()) return { ok:false, error:'Sin conexión.', mapa:{} };
    const { data, error } = await cliente.from('perfiles').select('user_id, programa');
    if (error) return { ok:false, error: legible(error), mapa:{} };
    const mapa = {};
    (data || []).forEach(f => { mapa[f.user_id] = f.programa; });
    return { ok:true, mapa };
  }

  /* Quien acepto promociones al registrarse. Lo usa el redactor de
     correos de "Te escuchamos": las promociones solo pueden ir a ellos. */
  async function listarConsentimientos(){
    if (!iniciar()) return { ok:false, error:'Sin conexión.', mapa:{} };
    const { data, error } = await cliente.from('perfiles').select('user_id, acepta_correos');
    if (error) return { ok:false, error: legible(error), mapa:{} };
    const mapa = {};
    (data || []).forEach(f => { mapa[f.user_id] = !!f.acepta_correos; });
    return { ok:true, mapa };
  }

  async function guardarSuscripcion(userId, cambios){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const fila = Object.assign({ user_id:userId }, cambios);
    const { error } = await cliente.from('suscripciones').upsert(fila, { onConflict:'user_id' });
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  async function cambiarRol(userId, rol){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const { error } = await cliente.from('perfiles').update({ rol:rol }).eq('user_id', userId);
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  async function progresoDe(userId){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const { data, error } = await cliente.from('progreso')
      .select('datos, actualizado').eq('user_id', userId).maybeSingle();
    if (error) return { ok:false, error: legible(error) };
    return { ok:true, fila: data || null };
  }

  /* ---------- examenes generados por IA ----------
     La fila la crea la Edge Function `examinar-generar` (con service_role,
     tras cobrar la cuota). Desde aqui solo se lista, se guarda el ultimo
     intento y se borra la propia: la politica RLS ya limita todo esto al
     user_id de quien pregunta. */
  async function misExamenes(){
    if (!iniciar()) return { ok:false, error:'Sin conexión.', filas:[] };
    const u = await usuario(); if (!u) return { ok:false, error:'No hay sesión en la nube.', filas:[] };
    const { data, error } = await cliente.from('examenes_generados')
      .select('id, titulo, programa, preguntas, creado, ultimo_intento')
      .eq('user_id', u.id).order('creado', { ascending:false });
    if (error) return { ok:false, error: legible(error), filas:[] };
    return { ok:true, filas: data || [] };
  }

  async function guardarIntentoExamen(id, intento){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const { error } = await cliente.from('examenes_generados')
      .update({ ultimo_intento: intento }).eq('id', id);
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  async function borrarExamen(id){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const { error } = await cliente.from('examenes_generados').delete().eq('id', id);
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  /* ---------- tickets ("Te escuchamos") ----------
     La fila la crea la Edge Function `ticket-crear` (service_role): asi
     el aviso por correo sale siempre que se guarda un ticket. Desde aqui
     solo se lee lo propio (o todo, si es admin) y se responde (solo
     admin), igual que examenes_generados. */
  async function crearTicket(op){
    return invocar('ticket-crear', op);
  }

  async function misTickets(){
    if (!iniciar()) return { ok:false, error:'Sin conexión.', filas:[] };
    const u = await usuario(); if (!u) return { ok:false, error:'No hay sesión en la nube.', filas:[] };
    const { data, error } = await cliente.from('tickets')
      .select('id, programa, tipo, asunto, mensaje, estado, respuesta, creado, respondido_en')
      .eq('user_id', u.id).order('creado', { ascending:false });
    if (error) return { ok:false, error: legible(error), filas:[] };
    return { ok:true, filas: data || [] };
  }

  async function listarTickets(){
    if (!iniciar()) return { ok:false, error:'Sin conexión.', filas:[] };
    const { data, error } = await cliente.from('tickets')
      .select('*').order('creado', { ascending:false });
    if (error) return { ok:false, error: legible(error), filas:[] };
    return { ok:true, filas: data || [] };
  }

  async function responderTicket(id, respuesta, estado){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const cambios = { estado: estado || 'respondido', respondido_en: new Date().toISOString() };
    if (respuesta !== undefined) cambios.respuesta = respuesta;
    const { error } = await cliente.from('tickets').update(cambios).eq('id', id);
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  /* ---------- "Próximos cursos" (UNIRMIA) ----------
     Cursos, certificados y diplomados que publica el admin. El RLS ya
     filtra: un estudiante solo ve `activo=true`, el admin los ve todos
     (para poder reactivar uno viejo sin tener que volver a escribirlo). */
  async function eventosUnirm(){
    if (!iniciar()) return { ok:false, error:'Sin conexión.', filas:[] };
    const { data, error } = await cliente.from('eventos_unirm')
      .select('*').order('fecha', { ascending:true, nullsFirst:false });
    if (error) return { ok:false, error: legible(error), filas:[] };
    return { ok:true, filas: data || [] };
  }

  async function guardarEventoUnirm(evento){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const { error } = await cliente.from('eventos_unirm').upsert(evento);
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  async function borrarEventoUnirm(id){
    if (!iniciar()) return { ok:false, error:'Sin conexión.' };
    const { error } = await cliente.from('eventos_unirm').delete().eq('id', id);
    if (error) return { ok:false, error: legible(error) };
    return { ok:true };
  }

  /* ---------- canal en vivo (Duelo) ----------
     Sin RLS de por medio: quien conoce el nombre del canal (el codigo del
     duelo) puede unirse. Aceptable aqui porque no viaja nada sensible, solo
     el progreso de un juego entre dos personas que ya se pusieron de
     acuerdo por fuera (WhatsApp, etc.) para compartirse el codigo. */
  function canal(nombre, opciones){
    if (!iniciar()) return null;
    return cliente.channel(nombre, opciones);
  }

  /* ---------- Edge Functions ---------- */
  /* El cliente de Supabase adjunta solo la sesion del estudiante, asi que
     la funcion sabe quien llama sin que nosotros mandemos nada. */
  async function invocar(nombre, cuerpo){
    if (!iniciar()) throw new Error('sin-conexion');
    const { data, error } = await cliente.functions.invoke(nombre, { body: cuerpo });
    if (error){
      /* Un 429 llega como error pero su cuerpo trae el motivo. */
      try {
        const t = await error.context.json();
        if (t && t.error) return t;
      } catch (e) {}
      throw error;
    }
    return data;
  }

  return { disponible, registrar, entrar, entrarConGoogle, fijarProgramaInicial, salir, usuario, recuperar, nuevaClave, bajar, subir,
           perfil, miSuscripcion, misPagos, abrirPrueba, canjearCodigo, generarCodigos, invocar,
           registrarDesafio, configurarRanking, miRanking, clasificacion, mesActual,
           listarUsuarios, listarProgramas, listarConsentimientos, guardarSuscripcion, cambiarRol, progresoDe,
           misExamenes, guardarIntentoExamen, borrarExamen, canal,
           crearTicket, misTickets, listarTickets, responderTicket,
           eventosUnirm, guardarEventoUnirm, borrarEventoUnirm,
           URL_PROYECTO: URL_PROYECTO };
})();
