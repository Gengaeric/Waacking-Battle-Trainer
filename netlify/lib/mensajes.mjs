// Banco de mensajes. Para cambiar un texto o sumar uno, editá solo este archivo.
// "aviso" es lo que la app deja preparado al tocar la notificación (ver avisos.js).
export const mensajes = {
  // El recordatorio que eligió la persona
  momento: [
    { aviso: "momento", es: ["Es tu momento ⚡", "Tengo tu sesión lista. Arrancá ahora."], en: ["It's your time ⚡", "I have your session ready. Start now."] },
  ],
  // Primera semana del mes
  compe: [
    { aviso: "plan", es: ["¿Tenés compe este mes? 📅", "Elegí hoy qué días vas a entrenar."], en: ["Got a battle this month? 📅", "Choose today which days you will train."] },
  ],
  // Lunes, para quien todavía no eligió días
  semana: [
    { aviso: "plan", es: ["Arranca la semana 📅", "Decidí tranqui qué día querés entrenar. Yo te recuerdo."], en: ["A new week starts 📅", "Take a moment to choose your training day. I'll remind you."] },
  ],
  arranca: [
    { aviso: "rapida", es: ["Dale play ▶️", "Tengo una sesión de 10 minutos lista para vos."], en: ["Press play ▶️", "I have a 10-minute session ready for you."] },
    { aviso: "sorpresa", es: ["¿No sabés qué entrenar? 🎲", "Tocá acá y yo elijo por vos."], en: ["Not sure what to train? 🎲", "Tap here and I'll choose for you."] },
  ],
  desafio: [
    { aviso: "abandonado", es: ["Desafío de hoy 👀", "Entrená 10 minutos del estilo que más abandonado tenés."], en: ["Today's challenge 👀", "Train 10 minutes of the style you have left aside the most."] },
    { aviso: "sinpausas", es: ["Hoy sin pausas 🔥", "Entrená sin segundos de descanso. ¿Hasta dónde llegás?"], en: ["No breaks today 🔥", "Train with zero seconds of rest. How far can you go?"] },
    { aviso: "mejor", es: ["Elegí tu mejor estilo 🔥", "Entrená 10 minutos y probá algo que nunca hiciste."], en: ["Pick your best style 🔥", "Train 10 minutes and try something you have never done."] },
    { aviso: "entera", es: ["Un solo estilo 📼", "Poné una playlist y bailala entera."], en: ["One style only 📼", "Put on a playlist and dance all of it."] },
  ],
  cipher: [
    { aviso: "crew", es: ["Hoy da para una cipher en la plaza 🤝", "Escribile a tu crew y entrenen juntos."], en: ["Good day for a cypher in the park 🤝", "Text your crew and train together."] },
  ],
  jam: [
    { aviso: "calentar", es: ["¿Hay jam esta noche? 🔥", "Entrá en calor con 3 rounds."], en: ["Is there a jam tonight? 🔥", "Warm up with 3 rounds."] },
  ],
  afuera: [
    { aviso: "momento", es: ["Entrená al aire libre 🔊", "Llevá el parlante a la plaza. Yo pongo la música."], en: ["Train outdoors 🔊", "Take the speaker to the park. I'll bring the music."] },
  ],
};

// Mensajes sociales: salen solo si las sesiones contadas los hacen verdaderos.
export const sociales = {
  recienEstilo: { aviso: "estilo", es: ["Alguien acaba de entrenar {estilo} 👀", "¿Te sumás? Arrancá ahora."], en: ["Someone just trained {estilo} 👀", "Want to join? Start now."] },
  recien: { aviso: "rapida", es: ["Alguien acaba de entrenar 👀", "¿Te sumás? Tengo 10 minutos listos para vos."], en: ["Someone just trained 👀", "Want to join? I have 10 minutes ready for you."] },
  hoy: { aviso: "rapida", es: ["Ya hay gente entrenando hoy 🔥", "No te quedes afuera."], en: ["People are already training today 🔥", "Don't miss out."] },
  semana: { aviso: "rapida", es: ["{cantidad} sesiones en 7 días 🔥", "Eso se entrenó en Battle Trainer. Sumá la tuya."], en: ["{cantidad} sessions in 7 days 🔥", "That's how much was trained on Battle Trainer. Add yours."] },
};

export const bienvenida = { aviso: "momento", es: ["Listo ⚡", "Así te voy a avisar."], en: ["All set ⚡", "This is how I'll remind you."] };

export const estilos = { waacking: "waacking", popping: "popping", locking: "locking", hiphop: "hip hop", house: "house", electro: "electro" };

export function redactar(mensaje, idioma, datos = {}) {
  const [title, body] = mensaje[idioma === "en" ? "en" : "es"].map((texto) =>
    texto.replace(/\{(\w+)\}/g, (_, clave) => datos[clave] ?? ""),
  );
  const estilo = mensaje.aviso === "estilo" ? `&estilo=${datos.id}` : "";
  return { title, body, url: `/#aviso=${mensaje.aviso}${estilo}` };
}
