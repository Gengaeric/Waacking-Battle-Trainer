// ##### Azar inteligente: elige desde dónde arranca cada tema #####
// Los datos se buscan ANTES de que le toque sonar al tema (preparar) y elegir()
// responde al instante con lo que haya. La música nunca espera a la red.
// Orden: Songle (el "1" de una sección) > letra (estrofa) > BPM > 120 BPM.
(function (root) {
  const SONGLE = "https://widget.songle.jp/api/v1/";
  const LRCLIB = "https://lrclib.net/api/";
  const CACHE_PREFIX = "azar2_";
  const CACHE_MAX = 300;
  const CACHE_DAYS = 60;
  const TIMEOUT_MS = 8000;
  const TOLERANCIA_SEG = 2; // Diferencia de duración para considerarla la misma versión
  const BPM_BASE = 120;
  const TIEMPOS_POR_FRASE = 32;
  // Compases que suenan antes de la sección, mientras sube el volumen (2 s):
  // así la sección entra con el volumen completo
  let anticipo = 1;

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

  let jsonpId = 0;
  function pedirDeezer(ruta) {
    // Deezer no habilita fetch desde otros sitios; su API ofrece JSONP
    return new Promise((resolve, reject) => {
      const cb = `__azarDeezer${++jsonpId}`;
      const script = document.createElement("script");
      const fin = (accion, valor) => {
        clearTimeout(timer);
        script.remove();
        root[cb] = () => {}; // Por si la respuesta llega tarde
        accion(valor);
      };
      const timer = setTimeout(() => fin(reject, new Error("timeout")), TIMEOUT_MS);
      root[cb] = (datos) =>
        datos && datos.error
          ? fin(reject, new Error("Deezer"))
          : fin(resolve, datos);
      script.onerror = () => fin(reject, new Error("Deezer"));
      script.src = `https://api.deezer.com/${ruta}${ruta.includes("?") ? "&" : "?"}output=jsonp&callback=${cb}`;
      document.head.appendChild(script);
    });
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
    const secciones = [
      ...(estructura.chorusSegments || []),
      ...(estructura.repeatSegments || []),
    ].flatMap((s) =>
      (s.repeats || []).map((r) => ({
        t: cercano(r.start / 1000),
        compases: (r.duration || s.duration || 0) / 1000 / compas,
      })),
    );
    // Primero las secciones largas (estribillos, estrofas); los fragmentos
    // cortos que se repiten suelen caer en mitad de una frase
    let puntos = [
      ...new Set(secciones.filter((x) => x.compases >= 6.5).map((x) => x.t)),
    ];
    if (puntos.length < 3) {
      // Pocas secciones: sumar una entrada cada 8 compases a partir de la primera
      const base = puntos.length ? unos.indexOf(Math.min(...puntos)) % 8 : 0;
      puntos = [...new Set([...puntos, ...unos.filter((_, i) => i % 8 === base)])];
    }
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
      if (analisis.p.length) return [{ f: "songle", d: null, ...analisis }];
    }
    if (partes.length < 2) return [];
    const lista = await pedir(
      `${SONGLE}songs/search.json?q=${encodeURIComponent(partes.join(" "))}`,
    );
    const dur = song.durationMs ? song.durationMs / 1000 : null;
    const elegidos = (Array.isArray(lista) ? lista : [])
      .map((x) => ({ x, d: x.duration / 1000 }))
      .filter(
        ({ x, d }) =>
          esElMismoTema(partes, x.title, x.artist && x.artist.name) &&
          (dur === null || Math.abs(d - dur) <= TOLERANCIA_SEG),
      )
      .sort((a, b) => (dur === null ? 0 : Math.abs(a.d - dur) - Math.abs(b.d - dur)))
      .slice(0, dur === null ? 3 : 1);
    const res = await Promise.all(
      elegidos.map(async ({ x, d }) => ({
        f: "songle",
        d,
        ...(await analizarEnSongle(x.permalink)),
      })),
    );
    return res.filter((c) => c.p.length);
  }

  // --- Letras sincronizadas ---
  function puntosDeLetra(lrc) {
    const lineas = [...lrc.matchAll(/^\[(\d+):([\d.]+)\](.*)$/gm)].map((m) => ({
      t: Number(m[1]) * 60 + Number(m[2]),
      texto: m[3].trim(),
    }));
    return lineas
      .filter(
        (l, i) =>
          l.texto &&
          (i === 0 || !lineas[i - 1].texto || l.t - lineas[i - 1].t >= 8),
      )
      .map((l) => redondear(l.t));
  }

  async function buscarLetra(song, partes) {
    if (partes.length < 2) return [];
    let lista;
    if (song.durationMs) {
      const q = new URLSearchParams({
        track_name: partes[0],
        artist_name: partes[1],
        duration: Math.round(song.durationMs / 1000),
      });
      lista = [await pedir(`${LRCLIB}get?${q}`)];
    } else {
      const q = new URLSearchParams({ q: partes.join(" ") });
      lista = (await pedir(`${LRCLIB}search?${q}`)) || [];
    }
    const vistas = new Set();
    return lista
      .filter(
        (x) =>
          x && x.syncedLyrics && esElMismoTema(partes, x.trackName, x.artistName),
      )
      .map((x) => ({ f: "letra", d: x.duration, p: puntosDeLetra(x.syncedLyrics) }))
      .filter((c) => {
        const k = Math.round(c.d);
        if (c.p.length < 2 || vistas.has(k)) return false;
        vistas.add(k);
        return true;
      })
      .slice(0, 6);
  }

  // --- BPM ---
  async function buscarBpm(song, partes) {
    if (partes.length < 2) return null;
    const r = await pedirDeezer(
      `search?limit=10&q=${encodeURIComponent(partes.join(" "))}`,
    );
    const dur = song.durationMs ? song.durationMs / 1000 : null;
    const iguales = ((r && r.data) || [])
      .filter(
        (x) =>
          esElMismoTema(partes, x.title, x.artist && x.artist.name) &&
          (dur === null || Math.abs(x.duration - dur) <= TOLERANCIA_SEG),
      )
      .slice(0, 2);
    for (const x of iguales) {
      const t = await pedirDeezer(`track/${x.id}`);
      let bpm = Number(t && t.bpm);
      if (bpm > 0) {
        if (bpm < 80) bpm *= 2;
        if (bpm > 170) bpm /= 2;
        return bpm;
      }
    }
    return null;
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
    const datos = { t: Date.now(), c: [], b: null };
    let completo = true;
    const intentar = async (fn, vacio) => {
      try {
        return await fn(song, partes);
      } catch (e) {
        completo = false;
        return vacio;
      }
    };
    // Alcanza con la primera fuente que seguro corresponde a esta versión
    const resuelto = () =>
      datos.c.some((c) => c.d === null || (song.durationMs && c.p.length >= 2));
    // Lo encontrado se publica en cada paso, por si al tema le toca sonar antes
    memoria.set(claveDe(song), datos);
    datos.c.push(...(await intentar(buscarSongle, [])));
    if (!resuelto()) datos.c.push(...(await intentar(buscarLetra, [])));
    if (!resuelto()) datos.b = await intentar(buscarBpm, null);
    if (completo) guardar(claveDe(song), datos);
    else datos.parcial = true;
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
    const datos = (song && memoria.get(claveDe(song))) || { c: [], b: null };
    for (const fuente of ["songle", "letra"]) {
      const candidatos = datos.c
        .filter(
          (c) =>
            c.f === fuente &&
            (c.d === null || Math.abs(c.d - duracionTotal) <= TOLERANCIA_SEG),
        )
        .sort((a, b) => Math.abs(a.d - duracionTotal) - Math.abs(b.d - duracionTotal));
      for (const c of candidatos) {
        const previo = (c.k || (4 * 60) / BPM_BASE) * anticipo;
        const validos = c.p.filter((x) => x - previo <= ultimoInicio);
        // Con un solo punto el tema arrancaría siempre igual
        if (validos.length >= 2) return resultado(alAzar(validos), previo, fuente);
      }
    }
    const tiempo = 60 / (datos.b || BPM_BASE);
    const frase = TIEMPOS_POR_FRASE * tiempo;
    const previo = 4 * tiempo * anticipo;
    const frases = Math.floor((ultimoInicio + previo) / frase);
    return resultado(
      Math.floor(Math.random() * (frases + 1)) * frase,
      previo,
      datos.b ? "bpm" : "120",
    );
  }
  // inicio: desde dónde se reproduce; entrada: dónde empieza la sección
  const resultado = (entrada, previo, fuente) => ({
    inicio: Math.max(0, entrada - previo),
    entrada,
    fuente,
  });

  root.Azar = {
    preparar,
    elegir,
    ajustarAnticipo: (compases) => {
      anticipo = compases;
    },
  };
})(window);
