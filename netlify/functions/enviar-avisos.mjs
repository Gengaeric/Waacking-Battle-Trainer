// Cada media hora manda los avisos que tocan
import { abrir, borrarPersona, enviar, guardarPersona, leerAgenda, leerSesiones, llaves } from "../lib/datos.mjs";
import { elegirMensaje } from "../lib/agenda.mjs";
import { redactar } from "../lib/mensajes.mjs";

const DEMASIADO_TARDE = 90 * 60000;

export async function revisar(datos, ahora, mandar = enviar) {
  const pendientes = await leerAgenda(datos, ahora);
  const sesiones = await leerSesiones(datos);
  const viejas = sesiones.filter((s) => ahora - s.cuando > 8 * 86400000);
  await Promise.all(viejas.slice(0, 200).map((s) => datos.delete(s.key)));
  const claves = pendientes.length ? await llaves(datos) : null;
  let enviados = 0;

  const atender = async ({ key, cuando, id }) => {
    const persona = await datos.get(`p/${id}`, { type: "json" });
    // Un turno viejo: la persona cambió su horario o se fue
    if (persona?.proximo?.cuando !== cuando) return datos.delete(key);
    const aTiempo = ahora - cuando < DEMASIADO_TARDE;
    const contenido = aTiempo && redactar(...ordenar(elegirMensaje(persona, sesiones, ahora), persona.idioma));
    // Primero se agenda el siguiente: ante una falla se pierde un aviso, pero nunca se repite
    await guardarPersona(datos, persona, ahora);
    if (!contenido) return;
    if (await mandar(claves, persona, contenido)) enviados++;
    else await borrarPersona(datos, id);
  };
  for (let i = 0; i < pendientes.length; i += 20)
    await Promise.all(
      pendientes.slice(i, i + 20).map((turno) => atender(turno).catch((error) => console.error("[Avisos]", error.statusCode || error.message))),
    );
  await datos.setJSON("revisado", { cuando: ahora, enviados });
  return enviados;
}
const ordenar = ([mensaje, extra], idioma) => [mensaje, idioma, extra];

export default async (req, context) => {
  await revisar(abrir(context), Date.now());
};

export const config = { schedule: "*/30 * * * *" };
