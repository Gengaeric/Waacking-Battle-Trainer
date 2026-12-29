// Lo guardado: p/<id> cada persona, a/<cuándo>/<id> la agenda, s/<cuándo>/… las sesiones
import { createHash } from "node:crypto";
import { getStore } from "@netlify/blobs";
import * as webpush from "web-push";
import { proximo } from "./agenda.mjs";

// Las pruebas de una vista previa no se mezclan con la app publicada
export const abrir = (context) =>
  getStore({ name: `avisos-${context.deploy?.context || "production"}`, consistency: "strong" });

export const idDe = (endpoint) => createHash("sha256").update(endpoint).digest("hex").slice(0, 32);
const claveAgenda = (ms, id) => `a/${String(ms).padStart(14, "0")}/${id}`;

// Las llaves con las que se firman los avisos se crean solas la primera vez
export async function llaves(datos) {
  let guardadas = await datos.get("llaves", { type: "json" });
  if (!guardadas) {
    await datos.setJSON("llaves", webpush.generateVAPIDKeys(), { onlyIfNew: true });
    guardadas = await datos.get("llaves", { type: "json" });
  }
  return guardadas;
}

export async function guardarPersona(datos, persona, desde) {
  const anterior = persona.proximo?.cuando;
  persona.proximo = proximo(persona, desde);
  await datos.setJSON(`p/${persona.id}`, persona);
  const cuando = persona.proximo?.cuando;
  if (cuando) await datos.set(claveAgenda(cuando, persona.id), "1");
  if (anterior && anterior !== cuando) await datos.delete(claveAgenda(anterior, persona.id));
}

export async function borrarPersona(datos, id) {
  const persona = await datos.get(`p/${id}`, { type: "json" });
  if (persona?.proximo) await datos.delete(claveAgenda(persona.proximo.cuando, id));
  await datos.delete(`p/${id}`);
}

export async function leerAgenda(datos, hasta) {
  const { blobs } = await datos.list({ prefix: "a/" });
  return blobs
    .map(({ key }) => ({ key, cuando: Number(key.split("/")[1]), id: key.split("/")[2] }))
    .filter(({ cuando }) => cuando <= hasta);
}

export const anotarSesion = (datos, estilo, quien, ahora) =>
  datos.set(`s/${ahora}/${estilo}/${quien}`, "1");

export async function leerSesiones(datos) {
  const { blobs } = await datos.list({ prefix: "s/" });
  return blobs.map(({ key }) => {
    const [, cuando, estilo, quien] = key.split("/");
    return { key, cuando: Number(cuando), estilo, quien };
  });
}

// Devuelve false si esa persona ya no recibe avisos
export async function enviar(claves, persona, contenido) {
  try {
    await webpush.sendNotification(persona.sub, JSON.stringify(contenido), {
      vapidDetails: { subject: "https://whackingbattletrainer.netlify.app", ...claves },
      TTL: 2 * 3600,
      timeout: 8000,
    });
    return true;
  } catch (error) {
    if (error.statusCode === 404 || error.statusCode === 410) return false;
    throw error;
  }
}
