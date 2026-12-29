// Notificaciones: la ventana para elegirlas y lo que pasa al tocar una.
// Cuándo y qué se manda lo decide el servicio de la carpeta "netlify".
window.Avisos = (() => {
  const API = "/api/avisos";
  const GUARDADO = "avisos"; // { activos, dias, hora, ideas, id, enviado }
  const CLAVE = "avisos_clave";
  const UNA_SEMANA = 7 * 86400000;
  let app = null; // Funciones que presta script.js
  let ajustes = { activos: false, dias: [], hora: "19:00", ideas: true };
  let clave = localStorage.getItem(CLAVE);
  let espera = null;
  const $ = (id) => document.getElementById(id);
  const disponible = () =>
    "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  const esIphone = () =>
    /iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

  async function pedir(datos) {
    const respuesta = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!respuesta.ok) throw Object.assign(new Error(`Error ${respuesta.status}`), { estado: respuesta.status });
    return respuesta.json();
  }
  async function traerClave() {
    const respuesta = await fetch(API);
    if (!respuesta.ok) throw new Error(`Error ${respuesta.status}`);
    clave = (await respuesta.json()).clave;
    localStorage.setItem(CLAVE, clave);
  }
  const aBytes = (texto) =>
    Uint8Array.from(atob(texto.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  async function suscripcion(crear) {
    const registro = await navigator.serviceWorker.ready;
    const actual = await registro.pushManager.getSubscription();
    if (actual || !crear) return actual;
    return registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(clave) });
  }
  function guardar(cambios) {
    ajustes = { ...ajustes, ...cambios };
    localStorage.setItem(GUARDADO, JSON.stringify(ajustes));
  }
  async function enviarAjustes(crear = false) {
    const sub = await suscripcion(crear);
    if (!sub) throw new Error("Sin suscripción");
    const { dias, hora, ideas } = ajustes;
    const zona = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const idioma = app.idioma();
    const { id } = await pedir({ accion: "guardar", sub: sub.toJSON(), dias, hora, ideas, zona, idioma });
    guardar({ activos: true, id, enviado: { cuando: Date.now(), zona, idioma, sitio: sub.endpoint } });
  }

  function dibujar() {
    const { t } = app;
    const bloqueadas = disponible() && Notification.permission === "denied";
    const usable = disponible() && !bloqueadas;
    const activos = ajustes.activos && usable;
    $("avisos-instalar").hidden = disponible();
    $("avisos-instalar-texto").textContent = t(esIphone() ? "avisosIphone" : "avisosNavegador");
    $("avisos-instalar-btn").hidden = app.instalada();
    $("avisos-bloqueadas").hidden = !bloqueadas;
    $("avisos-opciones").hidden = !usable;
    $("avisos-activar").hidden = activos;
    $("avisos-activos").hidden = !activos;
    $("avisos-dias").querySelectorAll("button").forEach((btn) => {
      const dia = Number(btn.dataset.dia);
      const elegido = ajustes.dias.includes(dia);
      // 4 de enero de 2026 fue domingo: da el nombre de cada día en el idioma elegido
      const nombre = new Date(2026, 0, 4 + dia).toLocaleDateString(app.idioma(), { weekday: "long" });
      btn.textContent = nombre[0].toUpperCase() + nombre[1];
      btn.setAttribute("aria-label", nombre);
      btn.setAttribute("aria-pressed", elegido);
      btn.classList.toggle("active", elegido);
    });
    $("avisos-hora").value = ajustes.hora;
    $("avisos-ideas").checked = ajustes.ideas;
    $("avisos-ideas-texto").textContent = t(ajustes.dias.length ? "avisosIdeasUna" : "avisosIdeasVarias");
    $("avisos-oferta").hidden = ajustes.activos || bloqueadas || !$("avisos-nube").hidden;
  }

  async function activar() {
    const boton = $("avisos-activar");
    boton.disabled = true;
    try {
      // El permiso va primero: el iPhone solo lo muestra justo después del toque
      if ((await Notification.requestPermission()) !== "granted") return;
      if (!clave) await traerClave();
      try {
        await enviarAjustes(true);
      } catch (error) {
        // Una suscripción vencida o hecha con otra clave: se rehace una vez
        const vieja = await suscripcion(false);
        if (!vieja || (error.estado && error.estado !== 410)) throw error;
        await vieja.unsubscribe();
        await traerClave();
        await enviarAjustes(true);
      }
      app.avisar(app.t("avisosListo"), "success");
    } catch (error) {
      console.error("[Avisos] No se pudieron activar:", error);
      app.avisar(app.t("avisosError"), "error");
    } finally {
      boton.disabled = false;
      dibujar();
    }
  }
  async function apagar() {
    try {
      const sub = await suscripcion(false);
      if (sub) {
        await pedir({ accion: "borrar", sub: sub.toJSON() }).catch(() => {});
        await sub.unsubscribe(); // Aunque falle lo anterior, ya no llegan
      }
      guardar({ activos: false, id: null });
      app.avisar(app.t("avisosApagados"), "info");
    } catch (error) {
      console.error("[Avisos] No se pudieron apagar:", error);
      app.avisar(app.t("avisosError"), "error");
    }
    dibujar();
  }
  async function probar() {
    const boton = $("avisos-probar");
    boton.disabled = true;
    try {
      await pedir({ accion: "probar", sub: (await suscripcion(false)).toJSON() });
    } catch (error) {
      console.error("[Avisos] Falló la prueba:", error);
      app.avisar(app.t("avisosError"), "error");
    }
    boton.disabled = false;
  }
  // Los cambios se guardan solos, un momento después del último toque
  function cambiar(cambios) {
    guardar(cambios);
    dibujar();
    if (!ajustes.activos) return;
    clearTimeout(espera);
    espera = setTimeout(async () => {
      try {
        await enviarAjustes();
        app.avisar(app.t("avisosGuardado"), "success");
      } catch (error) {
        console.error("[Avisos] No se pudo guardar:", error);
        guardar({ enviado: null }); // Se reintenta al abrir la app
        app.avisar(app.t("avisosError"), "error");
      }
    }, 700);
  }
  // Al abrir la app: renueva lo guardado si algo cambió
  async function sincronizar() {
    dibujar();
    if (!ajustes.activos || !disponible()) return;
    try {
      const sub = await suscripcion(false);
      if (!sub) {
        guardar({ activos: false, id: null });
        dibujar();
        return;
      }
      const { cuando = 0, zona, idioma, sitio } = ajustes.enviado || {};
      if (
        Date.now() - cuando > UNA_SEMANA ||
        zona !== Intl.DateTimeFormat().resolvedOptions().timeZone ||
        idioma !== app.idioma() ||
        sitio !== sub.endpoint
      )
        await enviarAjustes();
    } catch (error) {
      console.warn("[Avisos] No se pudo actualizar:", error);
    }
  }

  // Suma una sesión al conteo. Sin nombre: un número al azar que cambia cada día
  function contarSesion(estilo) {
    const hoy = new Date().toDateString();
    let azar = JSON.parse(localStorage.getItem("sesion_azar") || "null");
    if (azar?.dia !== hoy) {
      const bytes = crypto.getRandomValues(new Uint8Array(8));
      azar = { dia: hoy, valor: [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("") };
      localStorage.setItem("sesion_azar", JSON.stringify(azar));
    }
    pedir({ accion: "sesion", estilo, quien: ajustes.id || azar.valor }).catch(() => {});
  }

  // La nube aparece una sola vez, al terminar la primera sesión
  function ocultarNube() {
    if ($("avisos-nube").hidden) return;
    $("avisos-nube").hidden = true;
    dibujar(); // Vuelve el enlace chico
  }
  function ofrecer() {
    const sirve = disponible() ? Notification.permission !== "denied" : esIphone();
    if (ajustes.activos || !sirve || localStorage.getItem("avisos_ofrecidos")) return;
    localStorage.setItem("avisos_ofrecidos", "si");
    $("avisos-nube").hidden = false;
    $("avisos-oferta").hidden = true; // Con la nube alcanza
  }

  function abrir() {
    ocultarNube();
    dibujar();
    app.abrirVentana("avisos-modal");
    if (!clave && disponible()) traerClave().catch(() => {});
  }
  // Las notificaciones abren la app en "#aviso=…"
  function leerAviso(direccion) {
    const datos = new URLSearchParams(new URL(direccion, location.href).hash.slice(1));
    if (!datos.has("aviso")) return;
    history.replaceState({}, "", location.pathname + location.search);
    if (datos.get("aviso") === "plan") abrir();
    else app.preparar(datos.get("aviso"), datos.get("estilo"));
  }

  function iniciar(funciones) {
    app = funciones;
    try {
      ajustes = { ...ajustes, ...JSON.parse(localStorage.getItem(GUARDADO)) };
    } catch (error) {
      console.warn("[Avisos] Ajustes ilegibles:", error);
    }
    for (let i = 12; i < 48; i++) {
      const hora = `${String(i >> 1).padStart(2, "0")}:${i % 2 ? "30" : "00"}`;
      $("avisos-hora").add(new Option(hora, hora));
    }
    document.querySelectorAll("[data-avisos]").forEach((btn) => btn.addEventListener("click", abrir));
    $("avisos-dias").addEventListener("click", (e) => {
      if (!e.target.dataset.dia) return;
      const dia = Number(e.target.dataset.dia);
      const { dias } = ajustes;
      cambiar({ dias: dias.includes(dia) ? dias.filter((d) => d !== dia) : [...dias, dia] });
    });
    $("avisos-hora").addEventListener("change", (e) => cambiar({ hora: e.target.value }));
    $("avisos-ideas").addEventListener("change", (e) => cambiar({ ideas: e.target.checked }));
    $("avisos-activar").addEventListener("click", activar);
    $("avisos-apagar").addEventListener("click", apagar);
    $("avisos-probar").addEventListener("click", probar);
    $("avisos-instalar-btn").addEventListener("click", app.instalar);
    sincronizar();
    navigator.serviceWorker?.addEventListener("message", (e) => {
      if (e.data?.aviso) leerAviso(e.data.aviso);
    });
    window.addEventListener("hashchange", () => leerAviso(location.href));
    leerAviso(location.href);
  }

  return { iniciar, sincronizar, contarSesion, ofrecer, ocultarNube };
})();
