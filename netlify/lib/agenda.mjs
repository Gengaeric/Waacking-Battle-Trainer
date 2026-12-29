// Cuándo le toca el próximo aviso a cada persona y cuál es. Sin red: se puede simular.
import { mensajes, sociales, estilos } from "./mensajes.mjs";

const DIA = 86400000;
// Días como en JavaScript: 0 domingo … 6 sábado
export const horaIdea = { 1: "18:30", 2: "19:00", 3: "19:00", 4: "18:30", 5: "19:00", 6: "12:30", 0: "12:30" };
const temasDelDia = {
  1: ["arranca"],
  2: ["arranca"],
  3: ["arranca", "desafio"],
  4: ["cipher", "desafio"],
  5: ["jam", "desafio"],
  6: ["desafio", "afuera"],
  0: ["afuera", "desafio"],
};
// Una fila por semana, en orden de lunes a domingo: dos o tres ideas
const semanas = [[1, 4, 6], [2, 5, 0], [3, 6], [1, 5, 0], [4, 6], [2, 4, 0], [5, 0]];
const semanasConRecordatorio = [6, 4, 0, 2, 5];

const formatos = new Map();
function partes(ms, zona) {
  if (!formatos.has(zona))
    formatos.set(
      zona,
      new Intl.DateTimeFormat("en-CA", { timeZone: zona, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }),
    );
  return Object.fromEntries(formatos.get(zona).formatToParts(ms).map((p) => [p.type, Number(p.value)]));
}
// La fecha local, como medianoche UTC: sirve para contar días sin líos de horario
function fechaLocal(ms, zona) {
  const p = partes(ms, zona);
  return Date.UTC(p.year, p.month - 1, p.day);
}
function aUtc(fecha, hora, zona) {
  const [h, m] = hora.split(":").map(Number);
  const buscado = fecha + (h * 60 + m) * 60000;
  let ms = buscado;
  for (let i = 0; i < 2; i++) {
    const p = partes(ms, zona);
    ms += buscado - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
  }
  return ms;
}
export const inicioDelDia = (ms, zona) => aUtc(fechaLocal(ms, zona), "00:00", zona);

const posicion = (dia) => (dia + 6) % 7; // lunes primero
function ideasDeLaSemana(persona, lunes) {
  const semana = Math.round((lunes - Date.UTC(1970, 0, 5)) / (7 * DIA)) + (persona.semilla || 0);
  const inicioDeMes = new Date(lunes).getUTCDate() <= 7;
  let dias;
  if (persona.dias.length) {
    // Con recordatorio propio: una sola idea, en un día sin recordatorio
    dias = semanasConRecordatorio.map((_, i, lista) => lista[(semana + i) % lista.length]);
    if (inicioDeMes) dias.unshift(1);
    dias = dias.filter((dia) => !persona.dias.includes(dia)).slice(0, 1);
  } else {
    dias = [...semanas[semana % semanas.length]];
    if (inicioDeMes) dias[0] = 1;
  }
  return { dias, diaCompe: inicioDeMes ? dias[0] : null };
}

// El primer aviso después de "desde"
export function proximo(persona, desde) {
  const hoy = fechaLocal(desde, persona.zona);
  for (let i = 0; i < 15; i++) {
    const fecha = hoy + i * DIA;
    const dia = new Date(fecha).getUTCDay();
    const opciones = [];
    if (persona.dias.includes(dia)) opciones.push({ tipo: "momento", hora: persona.hora });
    if (persona.ideas) {
      const { dias, diaCompe } = ideasDeLaSemana(persona, fecha - posicion(dia) * DIA);
      if (dias.includes(dia)) opciones.push({ tipo: dia === diaCompe ? "compe" : "idea", hora: horaIdea[dia], dia });
    }
    const elegida = opciones
      .map(({ hora, ...resto }) => ({ ...resto, cuando: aUtc(fecha, hora, persona.zona) }))
      .filter(({ cuando }) => cuando > desde)
      .sort((a, b) => a.cuando - b.cuando)[0];
    if (elegida) return elegida;
  }
  return null;
}

// sesiones: [{ cuando, estilo, quien }] de los últimos días
function elegirSocial(persona, sesiones, ahora) {
  const ajenas = sesiones.filter((s) => s.quien !== persona.id && s.cuando <= ahora);
  const recientes = ajenas.filter((s) => ahora - s.cuando < 2 * 3600000).sort((a, b) => b.cuando - a.cuando);
  if (recientes.length) {
    const conEstilo = recientes.find((s) => estilos[s.estilo]);
    return conEstilo
      ? [sociales.recienEstilo, { id: conEstilo.estilo, estilo: estilos[conEstilo.estilo] }]
      : [sociales.recien, {}];
  }
  const hoy = inicioDelDia(ahora, persona.zona);
  if (new Set(ajenas.filter((s) => s.cuando >= hoy).map((s) => s.quien)).size >= 2) return [sociales.hoy, {}];
  const cantidad = sesiones.filter((s) => ahora - s.cuando < 7 * DIA && s.cuando <= ahora).length;
  return cantidad >= 10 ? [sociales.semana, { cantidad }] : null;
}

// Devuelve [mensaje, datos] y anota en "persona" lo usado, para no repetir
export function elegirMensaje(persona, sesiones, ahora) {
  const { tipo, dia } = persona.proximo;
  if (tipo !== "idea") return [mensajes[tipo][0], {}];
  const social = persona.ultimaSocial ? null : elegirSocial(persona, sesiones, ahora);
  persona.ultimaSocial = !!social;
  if (social) return social;
  const usados = (persona.usados ||= {});
  const siguiente = (clave, lista) => {
    const i = usados[clave] || 0;
    usados[clave] = i + 1;
    return lista[i % lista.length];
  };
  let tema = siguiente(`dia${dia}`, temasDelDia[dia]);
  if (dia === 1 && !persona.dias.length && siguiente("lunes", [true, false])) tema = "semana";
  return [siguiente(tema, mensajes[tema]), {}];
}
