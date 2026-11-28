/* ============================================================
   WHATSAPP-ALTA — conecta el numero de WhatsApp Business al bot
   La llama la pagina herramientas/conectar-whatsapp.html cuando
   termina el registro insertado de Meta (coexistencia: el numero sigue
   en la app WhatsApp Business del telefono). Recibe el "code" de Meta,
   lo cambia por el token del numero, suscribe la app a la cuenta de
   WhatsApp y lo guarda todo en whatsapp_config. El token nunca pasa
   por el navegador ni por nadie: solo lo leen las funciones.

   Secretos: WHATSAPP_APP_ID, WHATSAPP_APP_SECRET (de la app de Meta) y
   WHATSAPP_NUMERO (opcional, por defecto 18493712222). Solo se acepta
   ese numero: para conectar otro habria que tenerlo en el telefono y
   pasar el registro de Meta con el, asi que nadie puede cambiar el
   numero del bot por el suyo.
   Va con verify_jwt = false.
   ============================================================ */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const GRAPH = 'https://graph.facebook.com/v23.0';
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

async function graph(ruta: string, token: string, cuerpo?: unknown) {
  const r = await fetch(`${GRAPH}/${ruta}`, {
    method: cuerpo ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) console.error('Graph', ruta, r.status, JSON.stringify(datos));
  return { ok: r.ok, datos };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);

  const appId = Deno.env.get('WHATSAPP_APP_ID');
  const secreto = Deno.env.get('WHATSAPP_APP_SECRET');
  if (!appId || !secreto) return json({ error: 'Faltan WHATSAPP_APP_ID o WHATSAPP_APP_SECRET en los secretos de Supabase' }, 503);

  /* Solo el admin de ENURMIA puede cambiar el numero del asistente. Sin
     esto, cualquiera que hiciera el registro de Meta con SU propia cuenta
     y llamara aqui reemplazaba la fila de whatsapp_config y se quedaba con
     el bot. La pagina conectar-whatsapp.html manda la sesion de la app. */
  {
    const token = (req.headers.get('Authorization') || '').replace('Bearer ', '');
    const dbAuth = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const { data: quien } = await dbAuth.auth.getUser(token);
    if (!quien?.user) return json({ error: 'Entra primero en ENURMIA con la cuenta de administración y vuelve a abrir esta página.' }, 401);
    const { data: yo } = await dbAuth.from('perfiles').select('rol').eq('user_id', quien.user.id).maybeSingle();
    if (yo?.rol !== 'admin') return json({ error: 'Solo la cuenta de administración puede conectar el WhatsApp.' }, 403);
  }

  const { code, waba_id, phone_number_id } = await req.json().catch(() => ({}));
  if (!code || !/^\d+$/.test(String(waba_id)) || !/^\d+$/.test(String(phone_number_id))) {
    return json({ error: 'Faltan datos del registro (code, waba_id, phone_number_id)' }, 400);
  }

  // 1. code -> token (de usuario del sistema de integracion, sin caducidad corta)
  const u = new URL(`${GRAPH}/oauth/access_token`);
  u.searchParams.set('client_id', appId);
  u.searchParams.set('client_secret', secreto);
  u.searchParams.set('code', code);
  const rt = await fetch(u);
  const t = await rt.json().catch(() => ({}));
  if (!rt.ok || !t.access_token) {
    console.error('Intercambio de code', rt.status, JSON.stringify(t?.error ?? t));
    return json({ error: 'Meta no aceptó el código: ' + (t?.error?.message ?? rt.status) }, 502);
  }
  const token: string = t.access_token;

  // 2. Comprobar que es el numero de ENURMIA
  const tel = await graph(`${phone_number_id}?fields=display_phone_number,verified_name`, token);
  const esperado = (Deno.env.get('WHATSAPP_NUMERO') || '18493712222').replace(/\D/g, '');
  const conectado = String(tel.datos?.display_phone_number ?? '').replace(/\D/g, '');
  if (!conectado || conectado !== esperado) {
    console.error('Alta rechazada: numero', conectado, 'esperado', esperado);
    return json({ error: `Este no es el número del asistente (se conectó ${tel.datos?.display_phone_number ?? 'otro número'}).` }, 403);
  }

  // 3. Suscribir la app a la cuenta de WhatsApp (sin esto no llegan los mensajes al webhook)
  const sub = await graph(`${waba_id}/subscribed_apps`, token, {});
  if (!sub.ok) return json({ error: 'No se pudo suscribir la app a la cuenta de WhatsApp: ' + (sub.datos?.error?.message ?? '') }, 502);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { error } = await db.from('whatsapp_config').upsert({
    id: 1, waba_id: String(waba_id), phone_id: String(phone_number_id), token,
    telefono: tel.datos?.display_phone_number ?? null, actualizado: new Date().toISOString(),
  });
  if (error) return json({ error: 'No se pudo guardar la conexión: ' + error.message }, 500);

  // 4. Coexistencia: Meta pide iniciar la sincronizacion en las primeras 24 h (contactos e historial).
  //    Si el numero no es de coexistencia, Meta lo rechaza y no pasa nada.
  for (const sync_type of ['smb_app_state_sync', 'history']) {
    await graph(`${phone_number_id}/smb_app_data`, token, { messaging_product: 'whatsapp', sync_type });
  }

  return json({ ok: true, telefono: tel.datos?.display_phone_number ?? null, nombre: tel.datos?.verified_name ?? null });
});
