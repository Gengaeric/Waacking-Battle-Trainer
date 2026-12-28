// ##### Azar inteligente: elige desde dónde arranca cada tema #####
// Los datos se buscan ANTES de que le toque sonar al tema (preparar) y elegir()
// responde al instante con lo que haya. La música nunca espera a la red.
// Primero Songle (inicio real de una sección); si no tiene el tema, frases a 120 BPM.
(function (root) {
  const SONGLE = "https://widget.songle.jp/api/v1/";
  const CACHE_PREFIX = "azar3_";
  const CACHE_MAX = 300;
  const CACHE_DAYS = 60;
  const TIMEOUT_MS = 8000;
  const TOLERANCIA_SEG = 2; // Diferencia de duración para considerarla la misma versión
  const BPM_BASE = 120;
  const TIEMPOS_POR_FRASE = 32;
  // Compases que suenan antes de la sección, mientras sube el volumen (2 s):
  // así la sección entra con el volumen completo
  const anticipo = 1;

  const memoria = new Map(); // clave -> datos listos
  const enCurso = new Map(); // clave -> promesa
  const cola = [];
  let activos = 0;

  const claveDe = (song) => `${song.type}_${song.id}`;

  // --- Texto: comparar títulos y artistas ---
  const norm = (s) =>
    (s || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]/gu, "");
  const limpiar = (s) =>
    (s || "")
      .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
      .replace(
        /\s[-–|]\s[^-–|]*\b(remaster(ed)?|version|mix|edit|mono|stereo|live|single|video|audio|lyrics?|hd|hq)\b.*$/i,
        "",
      )
      .replace(/\b(official|music video|lyrics?|audio|hd|hq|4k)\b/gi, " ")
      .replace(/["“”]/g, "")
      .replace(/\s+/g, " ")
      .trim();

  function identificar(song) {
    if (song.title && song.artist) {
      return { partes: [limpiar(song.title) || song.title, song.artist] };
    }
    const partes = limpiar(song.name)
      .split(/\s[-–|]\s/)
      .map((x) => x.trim())
      .filter(Boolean);
    return { partes: partes.slice(0, 2) };
  }

  function esElMismoTema(partes, titulo, artista) {
    const candidato = norm(titulo) + "|" + norm(artista);
    const buscadas = partes.map(norm).filter((x) => x.length >= 2);
    if (buscadas.length >= 2 && buscadas.every((x) => candidato.includes(x))) {
      return true;
    }
    const todo = buscadas.join("|");
    const t = norm(limpiar(titulo));
    const a = norm(artista);
    return t.length >= 3 && a.length >= 2 && todo.includes(t) && todo.includes(a);
  }

  // Un remix, un vivo o una regrabación no sirven de referencia del original
  const esOtraGrabacion = (titulo) =>
    /\b(remix|mix|live|en vivo|re-?recorded|cover|karaoke|acoustic|instrumental|medley|sped up|slowed)\b/i.test(
      titulo || "",
    );

  // --- Red: null = no existe; un error de red se propaga para reintentar después ---
  async function pedir(url) {
    const control = new AbortController();
    const timer = setTimeout(() => control.abort(), TIMEOUT_MS);
    try {
      const r = await fetch(url, { signal: control.signal });
      if (r.status === 404 || r.status === 400) return null;
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } finally {
      clearTimeout(timer);
    }
  }

  // --- Songle ---
  const redondear = (x) => Math.round(x * 100) / 100;
  const mediana = (l) => [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)];
  function puntosDeSongle(beats, estructura) {
    const unos = beats
      .filter((b) => b.position === 1 && b.count > 2)
      .map((b) => b.start / 1000);
    if (unos.length < 8) return { p: [] };
    const cercano = (seg) =>
      unos.reduce((m, x) => (Math.abs(x - seg) < Math.abs(m - seg) ? x : m));
    const compas = mediana(unos.slice(1).map((x, i) => x - unos[i]));
    // Un comienzo es genuino si no es la repetición pegada de lo que venía
    // sonando (la 2.ª, 3.ª o 4.ª vuelta seguida de un mismo arreglo).
    // Manda la sección más larga que empieza en ese punto.
    const comienzos = new Map();
    for (const s of [
      ...(estructura.chorusSegments || []),
      ...(estructura.repeatSegments || []),
    ]) {
      const vueltas = (s.repeats || []).map((r) => ({
        t: r.start / 1000,
        d: r.duration / 1000,
      }));
      for (const v of vueltas) {
        if (v.d / compas < 3.5) continue;
        const pegada = vueltas.some(
          (o) => o.t < v.t && Math.abs(o.t + o.d - v.t) <= compas,
        );
        const t = cercano(v.t);
        const previa = comienzos.get(t);
        if (!previa || v.d > previa.d) comienzos.set(t, { d: v.d, pegada });
      }
    }
    // Songle suele dar secciones encimadas a pocos segundos: gana la más larga
    // y se descartan las que empiezan a menos de 7 compases de otra elegida
    let puntos = [];
    [...comienzos]
      .filter(([, x]) => !x.pegada)
      .sort((a, b) => b[1].d - a[1].d)
      .forEach(([t]) => {
        if (puntos.every((p) => Math.abs(p - t) >= compas * 7)) puntos.push(t);
      });
    // El principio del tema siempre es una entrada válida
    if (puntos.length < 3) puntos = [...new Set([0, ...puntos])];
    if (puntos.length < 2) return { p: [] };
    return { p: puntos.sort((a, b) => a - b).map(redondear), k: redondear(compas) };
  }

  async function analizarEnSongle(url) {
    const p = encodeURIComponent(url);
    const [b, c] = await Promise.all([
      pedir(`${SONGLE}song/beat.json?url=${p}`),
      pedir(`${SONGLE}song/chorus.json?url=${p}`),
    ]);
    return puntosDeSongle((b && b.beats) || [], c || {});
  }

  async function buscarSongle(song, partes) {
    if (song.type === "youtube") {
      const analisis = await analizarEnSongle(
        `https://www.youtube.com/watch?v=${song.id}`,
      );
      if (analisis.p.length) return [{ d: null, ...analisis }];
    }
    if (partes.length < 2) return [];
    const listas = await Promise.all(
      [partes.join(" "), partes[0], partes[1]].map((q) =>
        pedir(`${SONGLE}songs/search.json?q=${encodeURIComponent(q)}`),
      ),
    );
    const lista = [
      ...new Map(listas.flatMap((l) => l || []).map((x) => [x.id, x])).values(),
    ];
    const dur = song.durationMs ? song.durationMs / 1000 : null;
    const elegidos = lista
      .map((x) => ({ x, d: x.duration / 1000 }))
      .filter(
        ({ x, d }) =>
          esElMismoTema(partes, x.title, x.artist && x.artist.name) &&
          esOtraGrabacion(x.title) === esOtraGrabacion(song.title || song.name) &&
          (dur === null || Math.abs(d - dur) <= TOLERANCIA_SEG),
      )
      .sort((a, b) => (dur === null ? 0 : Math.abs(a.d - dur) - Math.abs(b.d - dur)))
      .slice(0, dur === null ? 3 : 2);
    const res = await Promise.all(
      elegidos.map(async ({ x, d }) => ({
        d,
        ...(await analizarEnSongle(x.permalink)),
      })),
    );
    return res.filter((c) => c.p.length);
  }

  // --- Guardado en el dispositivo ---
  function leer(clave) {
    try {
      const d = JSON.parse(localStorage.getItem(CACHE_PREFIX + clave));
      if (d && Date.now() - d.t < CACHE_DAYS * 864e5) return d;
    } catch (e) {}
    return null;
  }
  function guardar(clave, datos) {
    try {
      const claves = Object.keys(localStorage).filter((k) =>
        k.startsWith(CACHE_PREFIX),
      );
      if (claves.length >= CACHE_MAX) {
        claves
          .map((k) => [k, (leer(k.slice(CACHE_PREFIX.length)) || { t: 0 }).t])
          .sort((a, b) => a[1] - b[1])
          .slice(0, 50)
          .forEach(([k]) => localStorage.removeItem(k));
      }
      localStorage.setItem(CACHE_PREFIX + clave, JSON.stringify(datos));
    } catch (e) {} // Sin espacio: queda solo en memoria
  }

  // --- Preparación en segundo plano ---
  async function buscar(song) {
    const { partes } = identificar(song);
    const datos = { t: Date.now(), c: [] };
    try {
      datos.c = await buscarSongle(song, partes);
      guardar(claveDe(song), datos);
    } catch (e) {
      datos.parcial = true; // Falló la red: se reintentará más tarde
    }
    memoria.set(claveDe(song), datos);
  }

  function avanzarCola() {
    while (activos < 2 && cola.length) {
      const { song, listo } = cola.shift();
      activos += 1;
      buscar(song)
        .catch(() => {})
        .then(() => {
          activos -= 1;
          enCurso.delete(claveDe(song));
          listo();
          avanzarCola();
        });
    }
  }

  function preparar(song) {
    if (!song || !song.id || !["spotify", "youtube"].includes(song.type)) {
      return Promise.resolve();
    }
    const clave = claveDe(song);
    if (enCurso.has(clave)) return enCurso.get(clave);
    const listos = memoria.get(clave);
    // Si falló la red, se reintenta, pero no más de una vez por minuto
    if (listos && (!listos.parcial || Date.now() - listos.t < 60000)) {
      return Promise.resolve();
    }
    const guardados = leer(clave);
    if (guardados) {
      memoria.set(clave, guardados);
      return Promise.resolve();
    }
    const promesa = new Promise((listo) => cola.push({ song, listo }));
    enCurso.set(clave, promesa);
    avanzarCola();
    return promesa;
  }

  // --- Elección: siempre inmediata ---
  function elegir(song, duracionTotal, ultimoInicio) {
    const alAzar = (lista) => lista[Math.floor(Math.random() * lista.length)];
    const datos = (song && memoria.get(claveDe(song))) || { c: [] };
    const candidatos = datos.c
      .filter(
        (c) => c.d === null || Math.abs(c.d - duracionTotal) <= TOLERANCIA_SEG,
      )
      .sort((a, b) => Math.abs(a.d - duracionTotal) - Math.abs(b.d - duracionTotal));
    for (const c of candidatos) {
      const previo = c.k * anticipo;
      const validos = c.p.filter((x) => x - previo <= ultimoInicio);
      // Con un solo punto el tema arrancaría siempre igual
      if (validos.length >= 2) return resultado(alAzar(validos), previo, "songle");
    }
    const tiempo = 60 / BPM_BASE;
    const frase = TIEMPOS_POR_FRASE * tiempo;
    const previo = 4 * tiempo * anticipo;
    const frases = Math.floor((ultimoInicio + previo) / frase);
    return resultado(
      Math.floor(Math.random() * (frases + 1)) * frase,
      previo,
      "120",
    );
  }
  // inicio: desde dónde se reproduce; entrada: dónde empieza la sección
  const resultado = (entrada, previo, fuente) => ({
    inicio: Math.max(0, entrada - previo),
    entrada,
    fuente,
  });

  try {
    // Datos de versiones anteriores del Azar
    Object.keys(localStorage)
      .filter((k) => /^azar[12]_/.test(k))
      .forEach((k) => localStorage.removeItem(k));
  } catch (e) {}

  root.Azar = {
    preparar,
    elegir,
  };
})(window);
