// Lo que la app le pide al servicio de notificaciones
import { abrir, anotarSesion, borrarPersona, enviar, guardarPersona, idDe, llaves } from "../lib/datos.mjs";
import { bienvenida, estilos, mensajes, redactar } from "../lib/mensajes.mjs";

const servicios = /^(fcm\.googleapis\.com|([\w-]+\.)*push\.services\.mozilla\.com|([\w-]+\.)*notify\.windows\.com|([\w-]+\.)*push\.apple\.com)$/;
const mal = (motivo) => Response.json({ error: motivo }, { status: 400 });

function leerSuscripcion(sub) {
  try {
    const { endpoint, keys } = sub;
    const url = new URL(endpoint);
    if (url.protocol !== "https:" || url.port || !servicios.test(url.hostname)) return null;
    if (!/^[\w-]{80,100}=*$/.test(keys.p256dh) || !/^[\w-]{16,32}=*$/.test(keys.auth)) return null;
    return { endpoint, keys: { p256dh: keys.p256dh, auth: keys.auth } };
  } catch {
    return null;
  }
}
function zonaValida(zona) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: zona });
    return typeof zona === "string";
  } catch {
    return false;
  }
}

export default async (req, context) => {
  const datos = abrir(context);
  if (req.method === "GET") {
    const { publicKey } = await llaves(datos);
    // "revisado": última vez que corrió el envío programado
    return Response.json({ clave: publicKey, revisado: await datos.get("revisado", { type: "json" }) });
  }
  if (req.method !== "POST") return new Response(null, { status: 405 });

  const texto = await req.text();
  if (texto.length > 4000) return mal("demasiado largo");
  let pedido;
  try {
    pedido = JSON.parse(texto);
  } catch {
    return mal("formato");
  }
  const ahora = Date.now();

  if (pedido?.accion === "sesion") {
    if (!/^[a-f0-9]{16,32}$/.test(pedido.quien)) return mal("quien");
    await anotarSesion(datos, estilos[pedido.estilo] ? pedido.estilo : "otro", pedido.quien, ahora);
    return Response.json({ ok: true });
  }

  const sub = leerSuscripcion(pedido?.sub);
  if (!sub) return mal("suscripción");
  const id = idDe(sub.endpoint);
  if (pedido.accion === "borrar") {
    await borrarPersona(datos, id);
    return Response.json({ ok: true });
  }

  const persona = await datos.get(`p/${id}`, { type: "json" });
  if (pedido.accion === "probar") {
    if (!persona) return Response.json({ error: "no está" }, { status: 404 });
    // Cada prueba muestra el mensaje siguiente del banco
    const banco = Object.values(mensajes).flat();
    const mensaje = banco[(persona.pruebas || 0) % banco.length];
    persona.pruebas = (persona.pruebas || 0) + 1;
    await datos.setJSON(`p/${id}`, persona);
    const llego = await enviar(await llaves(datos), persona, redactar(mensaje, persona.idioma));
    if (!llego) await borrarPersona(datos, id);
    return Response.json({ ok: llego }, { status: llego ? 200 : 410 });
  }
  if (pedido.accion !== "guardar") return mal("acción");

  const { dias, hora, ideas, zona, idioma } = pedido;
  if (!Array.isArray(dias) || dias.length > 7 || dias.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return mal("días");
  if (!/^([01]\d|2[0-3]):[03]0$/.test(hora)) return mal("hora");
  if (!zonaValida(zona)) return mal("zona");
  const nueva = {
    semilla: parseInt(id.slice(0, 4), 16), // Reparte los días de las ideas entre la gente
    ...persona,
    id,
    sub,
    dias: [...new Set(dias)],
    hora,
    ideas: !!ideas,
    zona,
    idioma: idioma === "en" ? "en" : "es",
  };
  await guardarPersona(datos, nueva, ahora);
  if (!persona) {
    const llego = await enviar(await llaves(datos), nueva, redactar(bienvenida, nueva.idioma));
    if (!llego) return Response.json({ error: "no llega" }, { status: 410 });
  }
  return Response.json({ ok: true, id, proximo: nueva.proximo?.cuando || null });
};

export const config = {
  path: "/api/avisos",
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ["ip", "domain"] },
};
