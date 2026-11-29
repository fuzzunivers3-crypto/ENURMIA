/* ============================================================
   PAYPAL-PAGO — cobra la membresia con PayPal y la activa sola
   La llama assets/js/paypal.js (index.html y la pantalla de membresia
   vencida). Tres acciones:

     config    -> client-id publico, modo y precios en dolares.
                  No pide sesion: los precios son publicos.
     crear     -> {plan}. Crea la orden en PayPal con el precio de AQUI
                  (nunca el del navegador) y la anota en pagos_paypal.
     capturar  -> {orden}. Cobra la orden, comprueba con PayPal que entro
                  el monto exacto en USD y activa la membresia con
                  activar_pago_paypal(). Es idempotente.

   Solo para cuentas ENURMIA: el programa se lee de perfiles.programa, no
   de lo que diga el navegador.

   Secretos: PAYPAL_CLIENT_ID, PAYPAL_SECRET y PAYPAL_MODO ('sandbox' o
   'live'; por defecto sandbox, para no cobrar de verdad sin querer).
   Aviso por correo al admin con BREVO_API_KEY (el mismo de aviso-correo).
   Va con verify_jwt = false: la sesion se comprueba aqui dentro.
   ============================================================ */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (cuerpo: unknown, status = 200) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

/* Precios en dolares (PayPal no cobra en pesos dominicanos).
   SOLO ENURMIA: UNIRMIA sigue pagando por WhatsApp (decision de shael,
   28/11/2026). Calculados desde los precios en RD$ (450 / 1.200 / 2.500 /
   3.200 el anual con su 20 %) a ~RD$63.5 por dolar, sumando la comision
   de PayPal (~5.4 % + US$0.30) y redondeando a .99.
   ESTE es el unico sitio donde se cambian: la pagina los lee de aqui. */
const PRECIOS_USD: Record<string, number> = { mensual: 7.99, trimestral: 20.99, semestral: 41.99, anual: 53.99 };
/* Solo para ensenar la equivalencia en pesos en el ticket de pago (no se
   cobra con ellos). Mismos numeros que PRECIOS y DESCUENTO de index.html. */
const PRECIOS_RD: Record<string, number> = { mensual: 450, trimestral: 1200, semestral: 2500, anual: 3200 };
const PRECIOS_RD_LISTA: Record<string, number> = { anual: 4000 };
const MESES: Record<string, number> = { mensual: 1, trimestral: 3, semestral: 6, anual: 12 };
const NOMBRE: Record<string, string> = { mensual: '1 mes', trimestral: '3 meses', semestral: '6 meses', anual: '12 meses' };

const MODO = (Deno.env.get('PAYPAL_MODO') || 'sandbox') === 'live' ? 'live' : 'sandbox';
const API = MODO === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
const CLIENT_ID = Deno.env.get('PAYPAL_CLIENT_ID') || '';
const SECRETO = Deno.env.get('PAYPAL_SECRET') || '';

let tokenCache: { valor: string; caduca: number } | null = null;
async function tokenPayPal(): Promise<string> {
  if (tokenCache && tokenCache.caduca > Date.now() + 60_000) return tokenCache.valor;
  const r = await fetch(`${API}/v1/oauth2/token`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(`${CLIENT_ID}:${SECRETO}`), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  const t = await r.json().catch(() => ({}));
  if (!r.ok || !t.access_token) {
    console.error('PayPal token', r.status, JSON.stringify(t));
    throw new Error('PayPal no aceptó las credenciales');
  }
  tokenCache = { valor: t.access_token, caduca: Date.now() + (t.expires_in || 300) * 1000 };
  return t.access_token;
}

async function paypal(ruta: string, metodo: 'GET' | 'POST', cuerpo?: unknown, idem?: string) {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${await tokenPayPal()}`, 'Content-Type': 'application/json',
  };
  if (idem) headers['PayPal-Request-Id'] = idem;
  const r = await fetch(`${API}${ruta}`, { method: metodo, headers, body: cuerpo ? JSON.stringify(cuerpo) : undefined });
  const datos = await r.json().catch(() => ({}));
  if (!r.ok) console.error('PayPal', metodo, ruta, r.status, JSON.stringify(datos));
  return { ok: r.ok, status: r.status, datos };
}

/* El correo al admin no debe hacer esperar al estudiante: se manda en
   segundo plano (EdgeRuntime.waitUntil mantiene viva la funcion hasta que
   sale). Antes la respuesta del pago esperaba a Brevo. */
function enSegundoPlano(p: Promise<unknown>) {
  // deno-lint-ignore no-explicit-any
  const rt = (globalThis as any).EdgeRuntime;
  if (rt?.waitUntil) rt.waitUntil(p); else p.catch(() => {});
}

async function avisarAdmin(asunto: string, texto: string) {
  const clave = Deno.env.get('BREVO_API_KEY');
  if (!clave) return;
  const para = Deno.env.get('TICKET_CORREO_DESTINO') || 'fuzzunivers.3@gmail.com';
  try {
    await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', accept: 'application/json', 'api-key': clave },
      body: JSON.stringify({
        sender: { name: 'ENURMIA', email: Deno.env.get('BREVO_FROM') || 'enurmia.rd@gmail.com' },
        to: [{ email: para }], subject: asunto, textContent: texto,
      }),
    });
  } catch (e) { console.error('Aviso admin', String(e)); }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Método no permitido' }, 405);

  const cuerpo = await req.json().catch(() => ({}));
  const accion = String(cuerpo.accion || '');

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const jwt = (req.headers.get('Authorization') || '').replace('Bearer ', '');
  // En live, 'config' no necesita saber quien es: se ahorra la consulta a Auth.
  const hacePalta = !(accion === 'config' && MODO === 'live');
  const { data: quien } = (jwt && hacePalta) ? await db.auth.getUser(jwt) : { data: null };
  const usuario = quien?.user ?? null;

  /* En sandbox, PayPal solo funciona para las cuentas de PAYPAL_SANDBOX_IDS
     (ids de usuario de Supabase separados por comas, en los secretos). Si no,
     cualquiera que conozca las tarjetas de prueba (publicas) se activaria una
     membresia real gratis. Se decide por el id de la sesion verificada: no
     por cabeceras como Origin (se falsifican) ni por el correo (si la cuenta
     se borra, otro podria registrarse con el mismo). Con PAYPAL_MODO=live no aplica. */
  const probadores = (Deno.env.get('PAYPAL_SANDBOX_IDS') || '')
    .split(',').map(c => c.trim().toLowerCase()).filter(Boolean);
  const permitido = MODO === 'live' || (!!usuario && probadores.includes(usuario.id.toLowerCase()));

  if (accion === 'config') {
    return json({ disponible: !!(CLIENT_ID && SECRETO) && permitido, clientId: CLIENT_ID, modo: MODO, moneda: 'USD', precios: PRECIOS_USD, preciosRD: PRECIOS_RD, preciosRDLista: PRECIOS_RD_LISTA });
  }
  if (!CLIENT_ID || !SECRETO) return json({ error: 'El pago con PayPal todavía no está configurado.' }, 503);

  if (!usuario) return json({ error: 'Entra en tu cuenta para pagar.' }, 401);
  if (!permitido) return json({ error: 'El pago con PayPal todavía no está disponible. Escríbenos por WhatsApp.' }, 503);

  /* ---------- crear la orden ---------- */
  if (accion === 'crear') {
    const plan = String(cuerpo.plan || '');
    if (!MESES[plan]) return json({ error: 'Plan no válido.' }, 400);

    // El programa sale de la cuenta, no del navegador: una cuenta UNIRMIA no paga aqui.
    const { data: per } = await db.from('perfiles').select('programa').eq('user_id', usuario.id).maybeSingle();
    if (per?.programa === 'unirm') return json({ error: 'El pago con PayPal es solo para ENURMIA. Para UNIRMIA escríbenos por WhatsApp.' }, 403);
    const programa = 'enurm';
    const monto = PRECIOS_USD[plan];
    const raiz = 'ENURMIA';

    const r = await paypal('/v2/checkout/orders', 'POST', {
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: plan,
        custom_id: usuario.id,
        description: `${raiz} — membresía de ${NOMBRE[plan]}`,
        amount: { currency_code: 'USD', value: monto.toFixed(2) },
      }],
      /* application_context y no payment_source.paypal: con payment_source
         la orden queda atada a "cuenta PayPal" y el boton de tarjeta de
         debito/credito (sin cuenta PayPal) dejaria de funcionar. */
      application_context: { brand_name: raiz, shipping_preference: 'NO_SHIPPING', user_action: 'PAY_NOW', locale: 'es-ES' },
    }, crypto.randomUUID());
    if (!r.ok || !r.datos?.id) return json({ error: 'PayPal no pudo crear el pago. Inténtalo de nuevo.' }, 502);

    const { error } = await db.from('pagos_paypal').insert({
      orden_id: r.datos.id, user_id: usuario.id, programa, plan, meses: MESES[plan],
      monto, moneda: 'USD', modo: MODO,
    });
    if (error) { console.error('Insert pago', error.message); return json({ error: 'No se pudo anotar el pago.' }, 500); }
    return json({ orden: r.datos.id });
  }

  /* ---------- cobrar y activar ---------- */
  if (accion === 'capturar') {
    const orden = String(cuerpo.orden || '');
    if (!/^[A-Z0-9]{5,40}$/.test(orden)) return json({ error: 'Orden no válida.' }, 400);

    const { data: pago } = await db.from('pagos_paypal').select('*').eq('orden_id', orden).maybeSingle();
    // Solo el dueño de la orden la cierra (otro usuario no puede "robarse" un pago ajeno).
    if (!pago || pago.user_id !== usuario.id) return json({ error: 'Ese pago no es de esta cuenta.' }, 403);
    if (pago.estado === 'pagada') return json({ ok: true, plan: pago.plan, vence: pago.vence });

    // La misma clave de idempotencia por orden: si se reintenta, PayPal no cobra dos veces.
    let r = await paypal(`/v2/checkout/orders/${orden}/capture`, 'POST', {}, 'cap-' + orden);
    const problema = r.datos?.details?.[0]?.issue;
    if (!r.ok && problema === 'ORDER_ALREADY_CAPTURED') r = await paypal(`/v2/checkout/orders/${orden}`, 'GET');
    if (!r.ok) {
      // INSTRUMENT_DECLINED: la tarjeta fue rechazada; la pagina deja elegir otra.
      if (problema === 'INSTRUMENT_DECLINED') return json({ error: 'PayPal rechazó ese método de pago. Prueba con otra tarjeta o cuenta.', reintentar: true }, 402);
      return json({ error: 'PayPal no completó el cobro. No se te cobró nada.' }, 502);
    }

    const cap = r.datos?.purchase_units?.[0]?.payments?.captures?.[0];
    const valor = Number(cap?.amount?.value);
    const moneda = cap?.amount?.currency_code;
    const pagado = r.datos?.status === 'COMPLETED' && cap?.status === 'COMPLETED';
    if (!pagado || moneda !== 'USD' || Math.abs(valor - Number(pago.monto)) > 0.001) {
      // PENDING pasa con eCheck o revision de PayPal: no se activa hasta que entre.
      console.error('Cobro raro', orden, r.datos?.status, cap?.status, valor, moneda);
      await avisarAdmin(`PayPal: revisar orden ${orden}`,
        `La orden ${orden} de ${usuario.email} quedó en estado ${cap?.status || r.datos?.status} (${valor} ${moneda}). No se activó la membresía. Revísala en PayPal.`);
      return json({ error: 'PayPal tiene tu pago en revisión. En cuanto se confirme te activamos la membresía; si tienes dudas, escríbenos por WhatsApp.' }, 202);
    }

    const pagador = r.datos?.payer?.email_address || null;
    const { data: act, error } = await db.rpc('activar_pago_paypal', { p_orden: orden, p_captura: cap.id, p_pagador: pagador });
    if (error || !act?.ok) {
      console.error('Activar', orden, error?.message, JSON.stringify(act));
      await avisarAdmin(`PayPal: COBRADO pero sin activar ${orden}`,
        `Se cobró la orden ${orden} (${valor} USD) de ${usuario.email} pero no se pudo activar la membresía. Actívala a mano en el panel.`);
      return json({ error: 'Tu pago entró, pero no pudimos activar la membresía. Ya nos llegó el aviso; escríbenos por WhatsApp y lo resolvemos al momento.' }, 500);
    }

    if (!act.repetida) {
      enSegundoPlano(avisarAdmin(`Nuevo pago PayPal — ENURMIA ${NOMBRE[pago.plan]}`,
        `${usuario.email} pagó US$${valor.toFixed(2)} con PayPal (${pagador || 'sin correo'}).\n` +
        `Plan: ${NOMBRE[pago.plan]} · vence el ${act.vence}.\nOrden: ${orden} · cobro: ${cap.id} · modo: ${MODO}`));
    }
    return json({ ok: true, plan: act.plan, vence: act.vence });
  }

  return json({ error: 'acción' }, 400);
});
