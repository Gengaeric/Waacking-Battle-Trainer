// Chrome y Edge avisan que la app se puede instalar; se guarda para el botón
let installPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
});

document.addEventListener("DOMContentLoaded", async () => {
  const YOUTUBE_API_KEY = "AIzaSyA6wF3-pNvpehYHxvN-6inVEGTsNTzWEic";

  // Definición de la Base de Datos con Dexie.js
  const db = new Dexie("whackingTrainerDB");
  db.version(1).stores({
    mp3Files: "++id,name", // Tabla para guardar los archivos MP3
  });

  // --- Referencias a Elementos del DOM ---
  const toastContainer = document.getElementById("toast-container");
  const addMp3Input = document.getElementById("add-mp3-input");
  const playlistUl = document.getElementById("playlist-ul");
  const countdownDisplay = document.getElementById("countdown-display");
  const roundLabel = document.getElementById("round-label");
  const currentSongTitle = document.getElementById("current-song-title");
  const prevBtn = document.getElementById("prev-btn");
  const playPauseBtn = document.getElementById("play-pause-btn");
  const nextBtn = document.getElementById("next-btn");
  const startSessionBtn = document.getElementById("start-session-btn");
  const endSessionBtn = document.getElementById("end-session-btn");
  const duration45Btn = document.getElementById("duration-45");
  const duration60Btn = document.getElementById("duration-60");
  const orderSequentialBtn = document.getElementById("order-sequential");
  const orderRandomBtn = document.getElementById("order-random");
  const trainPartnerNoBtn = document.getElementById("train-partner-no");
  const trainPartnerYesBtn = document.getElementById("train-partner-yes");
  const segmentBtns = document.querySelectorAll("[data-segment]");
  const gapInput = document.getElementById("gap-input");
  const addYoutubeBtn = document.getElementById("add-youtube-btn");
  const sfxPlayer = document.getElementById("sfx-player");
  const playlistProgress = document.getElementById("playlist-progress");
  const sessionTimer = document.getElementById("session-timer");
  const modalOverlay = document.getElementById("modal-overlay");
  const infoBtns = document.querySelectorAll("[data-modal]");
  const closeBtns = document.querySelectorAll(".close-modal-btn");
  const languageButtons = document.querySelectorAll(".language-btn");
  const restartAppBtn = document.getElementById("restart-app-btn");

  const translations = {
    es: {
      ytVacia: 'Esa playlist no tiene videos que pueda ver. Si es tuya, ponela como pública o no listada.',
      ytLinkRoto: 'Ese link parece incompleto. Copialo de nuevo desde YouTube.',
      ytLimite: 'Hoy se llegó al límite de búsquedas en YouTube. Probá de nuevo mañana.',
      ytDireccion: 'YouTube no me deja entrar desde esta dirección. Abrí la app en battletrainer.netlify.app',
      ytSinConexion: 'No pude conectarme con YouTube. Revisá tu conexión y probá de nuevo.',
      shareApp: 'Compartir la app',
      shareIntro: 'Enviale esto a quien quieras invitar a entrenar:',
      shareText: 'Mirá esta app para entrenar batallas de baile ⚡ Ponés música y te va marcando los rounds. Es gratis.',
      shareWhatsapp: 'Enviar por WhatsApp',
      shareCopy: 'Copiar mensaje',
      shareOther: 'Otras apps',
      toastCopied: 'Mensaje copiado. Pegalo donde quieras.',
      toastCopyError: 'No pude copiarlo. Mantené apretado el texto para copiarlo.',
      playlistOptions: 'Opciones de {name}',
      playlistOptionsTitle: 'Tu cassette',
      playlistNameLabel: 'Nombre',
      save: 'Guardar',
      editSongs: 'Editar canciones',
      toastRenamed: 'Nombre guardado.',
      ytAyudaTitulo: '¿Cómo encuentro el link?',
      ytAyudaIntro: 'Tiene que ser una playlist: una lista de videos, un tema en cada uno. Un video largo con varios temas cuenta como uno solo.',
      ytPaso1: 'En YouTube, buscá una lista. Se reconoce porque dice <strong>Playlist</strong> o <strong>Lista de reproducción</strong> y cuántos videos tiene.',
      ytPaso2: 'Abrila y tocá <strong>Compartir</strong> en la lista, no en un video. Después, copiá el link.',
      ytPaso3: 'Fijate que el link diga <strong>list=</strong> en alguna parte. ¡Es ese!',
      ytUnVideo: 'Ese link es de un solo video. Para entrenar con varios temas, compartí la playlist entera.',
      ytMix: 'Ese es un Mix que YouTube arma para vos, y no lo puedo abrir. Buscá una playlist creada por alguien.',
      ytPrivada: 'No pude abrir esa playlist. Si es tuya, ponela como pública o no listada.',
      ytNoEs: 'Ese link no es de una playlist de YouTube. Abajo te muestro cómo encontrarlo.',
      ytIgual: 'Agregar solo ese video',
      restartHelp: '¿Algo no funciona? Probá con esto:',
      installIos2b: 'Elegí <strong>Agregar a inicio</strong>. Si ya lo veías antes, tocalo directamente.',
      avisosNube: '¿Te recuerdo la próxima?',
      goHome: 'Battle Trainer: volver al inicio',
      confirmGoHome: '¿Terminar la sesión y volver al inicio?',
      myCassettes: 'Mis cassettes',
      readyCassettes: 'Listos para usar',
      avisos: 'Notificaciones',
      avisosTitulo: 'Elegí tu momento',
      avisosTexto: 'Decidí tranqui qué día y a qué hora querés entrenar. Yo te recuerdo. Así, cuando llegue la fiaca, la decisión ya está tomada.',
      avisosHora: 'Hora',
      avisosIdeas: 'Ideas y desafíos',
      avisosIdeasVarias: 'Dos o tres por semana. Si elegís tus días, baja a una.',
      avisosIdeasUna: 'Una por semana, además de tus días.',
      avisosActivar: 'Activar notificaciones',
      avisosPrivacidad: 'Guardo solo tus días, tu horario y una dirección para poder avisarte. También cuento cuántas sesiones se entrenan, sin nombres.',
      avisosProbar: 'Mandame una de prueba',
      avisosApagar: 'Apagar todas',
      avisosBloqueadas: 'Las notificaciones están bloqueadas para Battle Trainer. Permitilas en los ajustes del celular o del navegador y volvé a abrir la app.',
      avisosIphone: 'En iPhone, las notificaciones llegan solo con la app instalada. Instalala, abrila desde su ícono y volvé a entrar acá.',
      avisosNavegador: 'Este navegador no permite notificaciones. Abrí la app en Chrome o instalala.',
      avisosListo: '¡Listo! Te mandé una de prueba.',
      avisosGuardado: 'Guardado.',
      avisosApagados: 'Notificaciones apagadas.',
      avisosError: 'No se pudo. Revisá tu conexión y probá de nuevo.',
      avisosOferta: 'Elegí cuándo entrenar la próxima',
      planNote: 'Te preparé {count} temas: unos {minutes} minutos.',
      planRounds: 'Te preparé 3 rounds para entrar en calor.',
      planNoGap: 'Te preparé una sesión sin pausas.',
      planFull: 'Hacerla completa',
      tutorialStep6: '<strong>Elegí tu momento:</strong> en el menú, "Notificaciones" te deja decidir qué días y a qué hora querés que te recuerde entrenar. También llegan ideas y desafíos, y los podés apagar.',
      macFile: 'Archivo',
      macDock: 'Agregar al Dock',
      installBubble: '¡Instalame!',
      installIntroDesktop: 'Vas a tener Battle Trainer como un programa más de tu computadora: con su ícono y en su propia ventana.',
      installChrome1: 'Mirá arriba de todo, donde está la dirección de la página. A la derecha hay un dibujito de <strong>una pantalla con una flecha</strong>. Tocalo.',
      installEdge1: 'Mirá arriba de todo, donde está la dirección de la página. A la derecha hay un dibujito de <strong>tres cuadraditos y un signo más</strong>. Tocalo.',
      installDesktop2: 'Se abre un cartelito: tocá <strong>Instalar</strong>. ¡Listo!',
      installDesktopHint: '¿No ves el dibujito? Fijate que no estés en una ventana de incógnito. Si ya la instalaste, tampoco aparece.',
      installSafari1: 'Arriba de todo en la pantalla, tocá <strong>Archivo</strong>.',
      installSafari2: 'Elegí <strong>Agregar al Dock</strong> y después <strong>Agregar</strong>. ¡Listo!',
      installOther: 'Lo más simple es instalarla desde Chrome o Edge. Abrí esta misma página ahí y volvé a tocar este botón.',
      installDone: 'Ya la instalé',
      installApp: 'Instalar Battle Trainer',
      installIntro: 'Vas a tener el cassette con el rayo en tu pantalla de inicio y se abre a pantalla completa, sin pasar por el navegador.',
      installIos1: 'Tocá <strong>Compartir</strong>, en la barra del navegador. Si no lo ves, está adentro de los tres puntos.',
      installIos2: 'Bajá por la lista y tocá <strong>Ver más</strong>.',
      installIos3: 'Tocá <strong>Agregar</strong>, arriba a la derecha. ¡Listo!',
      installAndroid1: 'Abrí el menú del navegador, el de los <strong>tres puntos</strong>.',
      installAndroid2: 'Elegí <strong>Instalar app</strong> o <strong>Agregar a la pantalla principal</strong>, y confirmá.',
      installInApp: 'Estás adentro de otra app, como Instagram, y desde acá no se puede instalar. Tocá los tres puntos de arriba, elegí abrir en el navegador y volvé a tocar este botón.',
      installOwnMusic: 'La app instalada en iPhone empieza de cero: las playlists que armaste en el navegador quedan en el navegador.',
      toastInstalled: 'App instalada. Buscala en tu pantalla de inicio.',
      tutorialStep5: '<strong>Instalala:</strong> en el menú, tocá "Instalar Battle Trainer". Vas a tenerla con su propio ícono, en el celular o en la computadora.',
      youtubeUrlSongs: 'Link de un video o una playlist de YouTube',
      addTitleYoutube: 'Agregar playlist de YouTube',
      addTitleFiles: 'Agregar archivos MP3',
      addTitleSpotify: 'Agregar playlist de Spotify',
      useSpotify: '¿Usás Spotify? Conectalo o pedí acceso',
      addFromLink: 'Agregar playlist',
      addFromFiles: 'Agregar archivos',
      partnerHelper: 'Cuando termina tu round, el tema sigue sonando otros {seconds} segundos para que la otra persona te responda.',
      editsSaved: 'Los cambios se guardan solos.',
      confirmRestore: '¿Volver a la lista original? Se van a quitar las canciones que agregaste.',
      menu: 'Menú',
      emptyTitle: 'Cargá tu música',
      emptyText: 'Empezá por acá: elegí tu playlist y después ajustás la sesión a tu gusto.',
      emptyCassette: 'Vacío',
      changePlaylist: 'Cambiar',
      changeCassette: 'Cambiar cassette',
      chooseCassette: 'Elegí tu cassette',
      lastUsed: 'Último cassette usado',
      moreOptions: 'Más opciones',
      seeSongs: 'Ver canciones ({count})',
      gapLess: 'Menos pausa',
      gapMore: 'Más pausa',
      previousSong: 'Tema anterior',
      nextSong: 'Tema siguiente',
      play: 'Reanudar',
      pause: 'Pausar',
      roundPrepare: 'Preparate',
      roundName: 'Round {n}',
      roundTurn: 'Round {n}, salida {turn}',
      roundFinal: '¡Cerrá fuerte!',
      roundRest: 'Respirá',
      roundPaused: 'En pausa',
      wordGo: '¡Va!',
      wordSwitch: '¡Cambio!',
      wordEnd: '¡Eso!',
      doneTitle: 'Sesión completa',
      doneSummary: '{count} temas en {time}. Tomá agua y, si te queda energía, dale otra vuelta.',
      again: 'Otra vuelta',
      tutorialStep2: '<strong>Ajustá la sesión:</strong> elegí cuánto dura el round, desde qué parte arranca cada tema y si entrenás en solitario o con alguien. Con alguien, primero bailás vos y, cuando termina tu round, el mismo tema sigue sonando el mismo tiempo para que la otra persona responda. En "Más opciones" están el orden, la pausa entre temas y el volumen del pip.',
      tutorialStep4: '<strong>Pausar o terminar:</strong> usá las teclas de la radio para pausar, cambiar de tema o finalizar. La cinta del cassette te muestra cuánto falta de la sesión. Tocando el logo volvés al inicio.',
      infoPresentation: "Presentación",
      infoTutorial: "Tutorial de uso",
      infoContact: "Contacto",
      choosePlaylist: 'Elegir playlist',
      addPlaylist: 'Agregar playlist',
      addSongs: 'Agregar canciones',
      addSongsTo: 'Agregar canciones a "{name}"',
      songCount: '{count} temas',
      songCountOne: '1 tema',
      edit: 'Editar',
      doneEditing: 'Listo',
      rename: 'Cambiar nombre',
      deletePlaylist: 'Borrar playlist',
      restorePlaylist: 'Volver a la original',
      playlistName: 'Nombre (opcional)',
      emptyList: 'Elegí una playlist para empezar.',
      tabFiles: 'Mis archivos',
      youtubeUrl: 'Link de una playlist de YouTube',
      filesHelp: 'Elegí uno o varios temas de este dispositivo. No se suben a internet: quedan guardados acá.',
      spotifyUrl: 'Link de una playlist de Spotify',
      moveUp: 'Subir',
      moveDown: 'Bajar',
      remove: 'Quitar',
      defaultFilesName: 'Mis temas',
      defaultPlaylistName: 'Mi playlist {count}',
      toastPlaylistReady: '"{name}" lista para usar.',
      toastSaveError: 'No se pudo guardar el cambio en este dispositivo.',
      beepVolume: 'Volumen del pip',
      beepLow: 'Bajo',
      beepMedium: 'Medio',
      beepHigh: 'Alto',
      addMp3: 'Elegir archivos',
      addYoutube: 'Agregar',
      addSpotifyPlaylist: 'Agregar',
      connectSpotify: "Conectar con Spotify",
      spotifyTitle: 'Spotify (con invitación)',
      spotifyNote: 'Spotify solo permite unas pocas cuentas por app. Si te interesa, pedí acceso.',
      requestAccess: 'Pedir acceso',
      accessTitle: 'Pedir acceso a Spotify',
      accessText: 'Los lugares son pocos y no siempre hay disponibles. Dejá tus datos y, si se libera uno, te aviso. Se usan solo para darte acceso.',
      accessName: 'Nombre',
      accessEmail: 'Mail de tu cuenta de Spotify',
      accessMessage: '¿Quién sos y qué bailás? (opcional)',
      accessSend: 'Enviar pedido',
      toastAccessSent: '¡Pedido enviado!',
      toastAccessError: 'No se pudo enviar. Escribime por Instagram: @Genga_eric',
      toastSpotifyNotInvited: 'Esa cuenta de Spotify todavía no tiene acceso.',
      toastAudioBlocked: 'El navegador bloqueó el audio. Tocá "Comenzar sesión" otra vez.',
      connectedAs: "Conectado como:",
      disconnect: "Desconectar",
      roundDuration: 'Round',
      duration45: "45 seg",
      duration60: "1 min",
      trainingMode: 'Modo',
      trainingSolo: "Solitario",
      trainingPartner: "Con alguien",
      restartApp: 'Reiniciar app',
      songSegment: 'Parte del tema',
      segmentStart: "Principio",
      segmentMiddle: "Medio",
      segmentEnd: "Final",
      segmentRandom: "Azar",
      playbackOrder: 'Orden',
      orderSequential: "En orden",
      orderRandom: "Al azar",
      gapBetweenSongs: 'Pausa (seg)',
      startSession: 'Comenzar sesión',
      endSession: "Finalizar Sesión",
      modalPresentationTitle: "Presentación",
      modalPresentationSubtitle: 'Battle Trainer: Tu Sesión de Baile Automatizada.',
      presentationIntro:
        "Esta es una aplicación web diseñada para automatizar tus entrenamientos, replicando la sensación de una batalla o un showcase. Te permite cargar tu música, configurar los rounds y olvidarte del celular para concentrarte 100% en bailar.",
      presentationDetails: "Detalles Pensados para Bailarines:",
      presentationRound:
        "<b>Rounds a Medida:</b> Elegí la duración de tus salidas (45 o 60 segundos) para practicar con los tiempos de una batalla real.",
      presentationPause:
        "<b>Pausa para Respirar:</b> Entre cada round, tenés unos segundos de pausa (que podés configurar) para recuperar el aliento y prepararte para la siguiente canción.",
      presentationTransitions:
        "<b>Transiciones de DJ (Fade-In & Out):</b> La música no te sorprende. Sube y baja suavemente al inicio y final de cada round, dándote tiempo para empezar y terminar tu fraseo sin cortes bruscos.",
      presentationSegments:
        '<b>Entrenamiento por Segmentos:</b> ¿Siempre bailás los mismos 30 segundos de cada tema? Con las opciones de "Principio", "Medio" y "Final", podés forzarte a entrenar con diferentes partes de las canciones.',
      presentationSmartRandom:
        '<b>Modo Azar:</b> ¿Y si el tema arranca donde no lo esperás? Dejá que la app te sorprenda y animate a entrar en cualquier momento de la canción.',
      presentationInstantResponse: '<b>Respuesta instantánea:</b> Si elegís "Con alguien", primero bailás vos. Después del conteo final, el tema sigue sonando sin cortes durante el mismo tiempo, para que la otra persona responda con su entrada, como en una batalla real.',
      presentationFocus:
        "<b>Claridad de enfoque:</b> En “Solitario”, cada tema se reproduce una sola vez para que puedas concentrarte en tu salida y la musicalidad sin cortes extra.",
      presentationNoInterruptions:
        "<b>Cero Interrupciones (Pantalla Activa):</b> Al iniciar una sesión, la app evita que la pantalla de tu celular se apague. Tu única misión es bailar, sin tocar nada.",
      presentationFlow:
        "<b>Flujo Ininterrumpido (Anti-Errores):</b> ¿Un video de YouTube está protegido? La app te avisará con una notificación que no detiene la música y <strong>saltará automáticamente al siguiente tema</strong>. El ritmo nunca para.",
      modalTutorialTitle: "Tutorial de uso",
      modalTutorialSubtitle: "¡Bienvenidxs al Trainer!",
      tutorialIntro: 'Así se usa:',
      tutorialStep1: '<strong>Cargá tu música:</strong> tocá "Elegir playlist". En "Listos para usar", cada cassette es un estilo de baile. En "Mis cassettes", los de borde punteado te dejan sumar tu propia playlist: uno para YouTube y otro para tus archivos MP3. Si conectás Spotify, aparece uno más. En "Ver canciones" podés agregar temas, cambiar el orden y quitar los que no quieras.',
      tutorialStep3: '<strong>Comenzá y olvidate del celular:</strong> el número grande marca lo que queda del round. Los últimos cinco segundos suena un pip y la pantalla se pone naranja; después respirás y arranca el tema siguiente.',
      tutorialTroubleshoot: "Solución a problemas comunes",
      tutorialIssuePremium:
        '<b>"Spotify me dice que necesito Premium":</b> La reproducción dentro de la app requiere una cuenta Spotify Premium.',
      tutorialIssuePlaylist:
        '<b>"No se carga la playlist de Spotify":</b> Asegúrate de estar conectado a internet y de haber iniciado sesión con Spotify en la app. Verifica que el link sea correcto.',
      tutorialIssueAudio:
        '<b>"No se escucha nada":</b> Revisá que el volumen de "multimedia" de tu celular no esté en silencio.',
      modalContactTitle: "Contacto",
      contactSubtitle: "Hola, soy Eric (a.k.a. Genga)",
      contactIntro:
        'Soy estudiante avanzado de Ciencias de la Educación en la Universidad de San Andrés y miembro oficial de la crew <a href="https://www.instagram.com/waackerangers/" target="_blank" rel="noopener noreferrer">@waackerangers</a> ⚡',
      contactWhyTitle: "¿Por qué cree esta herramienta?",
      contactWhyParagraph1:
        "La primera vez que fui a una competencia de Whacking, me sentí como si descubriera un mundo nuevo. La comunidad unida, la energía de divas y el amor por la danza de las batallas me dejaron una huella, y desde ahí supe que quería dedicarme a entrenar para, algún día, poder competir.",
      contactWhyParagraph2:
        'El problema era que no siempre tenía con quién practicar; alguien que regulara el tiempo o cambiara las canciones para simular una batalla real y poder enfocarme en mis entradas. Como no sé nada de programación, empecé a construirme esta aplicación en un largo proceso de idas y vueltas con Gemini (la IA de Google). El resultado es esta herramienta, un "partner digital" que hoy me permite entrenar para una competencia en donde sea.',
      contactWhyParagraph3:
        "Mi objetivo con esta app es simple: compartirla de forma gratuita con todxs lxs whackers que la necesiten, para que puedan entrenar siempre que quieran.",
      contactIdeasTitle: "¿Ideas o Sugerencias?",
      contactIdeasText:
        "Si tenés alguna idea para mejorar la app o simplemente querés conectar, podés encontrarme en:",
      contactDataCredits:
        'Los puntos de inicio del modo Azar usan datos de <a href="https://songle.jp" target="_blank" rel="noopener noreferrer">Songle</a> (AIST).',
      contactInstagram:
        '<strong>Instagram:</strong> <a href="https://www.instagram.com/Genga_eric" target="_blank" rel="noopener noreferrer">@Genga_eric</a>',
      toastSpotifyTokenError: "Error al obtener token: {message}",
      toastSpotifySaveError: "Error al guardar sesión Spotify.",
      toastSpotifyRefreshError: "Error renovando conexión Spotify: {message}",
      toastSpotifyPlayerLoadError: "Error carga Spotify Player.",
      toastSpotifyFatalSdk: "Error fatal SDK Spotify.",
      toastSpotifyNoId:
        "Error grave al iniciar reproductor Spotify (No ID).",
      toastSpotifyPremiumError: "Error Player: ¿Spotify Premium activo?",
      toastSpotifyInitError: "Error init Spotify: {message}",
      toastSpotifyAuthError: "Error auth Spotify. Reconectar.",
      toastSpotifyAccountError: "Error cuenta Spotify: {message}",
      toastSpotifyPlaybackError: "Error playback Spotify: {message}. Saltando...",
      toastSpotifyConnectFail: "Fallo al conectar reproductor Spotify.",
      toastSpotifyCreateError: "Error crítico al crear Player Spotify.",
      toastSpotifyCheckError: "Error verificando conexión Spotify.",
      toastSpotifyClientIdMissing:
        "Error: Client ID de Spotify no configurado.",
      toastSpotifyConnectError: "Error al intentar conectar con Spotify.",
      toastSpotifyChecking: "Verificando conexión Spotify...",
      toastSpotifyTokenFetchError: "Error al obtener token de Spotify.",
      toastSpotifySecurityError: "Error de seguridad (PKCE).",
      toastSpotifyError: "Error de Spotify: {message}",
      toastSpotifyNeedConnect: "Necesitas conectar Spotify.",
      toastSpotifyLoadingPlaylist: "Cargando playlist Spotify...",
      toastSpotifyNoTracks: "No se encontraron canciones.",
      toastSpotifyLoadError: "Error cargar playlist: {message}",
      toastSpotifyInternalError: "Error interno Spotify.",
      toastSpotifyActivateError: "{message}",
      toastSpotifyActivateDefault: "Error activar reproductor.",
      toastTrackUnplayable: '"{song}" no se puede reproducir. Saltando...',
      toastMp3Saving: 'Guardando tus temas...',
      toastMp3SaveError: 'No se pudieron guardar todos los temas. Puede que falte espacio en el dispositivo.',
      toastYoutubeLoading: "Cargando playlist...",
      toastYoutubeApiMissing: "Error: Falta la clave de API.",
      toastYoutubeLoadError: "Error al cargar desde YouTube.",
      confirmDeletePlaylist: '¿Borrar la playlist "{name}"?',
      toastSessionEnded: "La sesión se finalizó.",
      toastWakeLock: "Pantalla activa durante la sesión.",
      toastAddSongs: "¡Añade canciones!",
      toastYoutubeWarning: "Aviso: Videos de YouTube podrían ser omitidos.",
      toastNoSongsAvailable: "No hay canciones disponibles en la playlist.",
      toastYtNotReady: "Conectando con YouTube...",
      toastYtUnavailable: "No se pudo conectar con YouTube. Revisá tu conexión o si tenés un bloqueador activo.",
      toastUnsupportedFile: "Tipo de archivo no soportado: {name}",
      toastStartError: "Error iniciando {name}. Saltando...",
      toastMp3NotFound: 'No se encontró "{name}" en este dispositivo. Saltando...',
      toastMp3PlayError: 'No se pudo reproducir "{name}". Saltando...',
      toastSpotifyNotReady: "Error: Reproductor Spotify no conectado/listo.",
      toastSpotifyStarting: "Spotify no terminó de iniciar. Reintenta.",
      toastSpotifyNoDevice: "Spotify no reportó un dispositivo activo.",
      toastSpotifyPlaybackSkip: "Error Spotify: {message}. Saltando...",
      toastPauseError: "Error al pausar/reanudar.",
      confirmDisconnectSpotify:
        "¿Desconectar tu cuenta de Spotify de esta app?",
      toastSpotifyDisconnected: "Desconectado de Spotify.",
      toastSpotifyConnectFirst: "Primero conecta Spotify.",
      toastSpotifyInvalidPlaylist:
        "El link no parece ser una playlist de Spotify válida.",
    },
    en: {
      ytVacia: 'I cannot see any videos in that playlist. If it is yours, set it to public or unlisted.',
      ytLinkRoto: 'That link looks incomplete. Copy it again from YouTube.',
      ytLimite: 'The daily YouTube limit was reached. Try again tomorrow.',
      ytDireccion: 'YouTube does not let me in from this address. Open the app at battletrainer.netlify.app',
      ytSinConexion: 'I could not reach YouTube. Check your connection and try again.',
      shareApp: 'Share the app',
      shareIntro: 'Send this to anyone you want to invite to train:',
      shareText: 'Check out this app to train for dance battles ⚡ You play music and it calls the rounds for you. It is free.',
      shareWhatsapp: 'Send on WhatsApp',
      shareCopy: 'Copy message',
      shareOther: 'Other apps',
      toastCopied: 'Message copied. Paste it anywhere.',
      toastCopyError: 'I could not copy it. Press and hold the text to copy it.',
      playlistOptions: 'Options for {name}',
      playlistOptionsTitle: 'Your cassette',
      playlistNameLabel: 'Name',
      save: 'Save',
      editSongs: 'Edit songs',
      toastRenamed: 'Name saved.',
      ytAyudaTitulo: 'How do I find the link?',
      ytAyudaIntro: 'It has to be a playlist: a list of videos with one song each. One long video with many songs counts as a single song.',
      ytPaso1: 'On YouTube, look for a list. It says <strong>Playlist</strong> and how many videos it has.',
      ytPaso2: 'Open it and tap <strong>Share</strong> on the list, not on a video. Then copy the link.',
      ytPaso3: 'Check that the link says <strong>list=</strong> somewhere. That is the one!',
      ytUnVideo: 'That link is for a single video. To train with several songs, share the whole playlist.',
      ytMix: 'That is a Mix YouTube makes just for you, and I cannot open it. Look for a playlist someone created.',
      ytPrivada: 'I could not open that playlist. If it is yours, set it to public or unlisted.',
      ytNoEs: 'That is not a YouTube playlist link. See below how to find it.',
      ytIgual: 'Add just that video',
      restartHelp: 'Something not working? Try this:',
      installIos2b: 'Choose <strong>Add to Home Screen</strong>. If you could already see it, just tap it.',
      avisosNube: 'Remind you next time?',
      goHome: 'Battle Trainer: back to the start',
      confirmGoHome: 'End the session and go back to the start?',
      myCassettes: 'My cassettes',
      readyCassettes: 'Ready to use',
      avisos: 'Notifications',
      avisosTitulo: 'Choose your time',
      avisosTexto: 'Take a moment to decide which day and time you want to train. I\'ll remind you. That way, when laziness shows up, the decision is already made.',
      avisosHora: 'Time',
      avisosIdeas: 'Ideas and challenges',
      avisosIdeasVarias: 'Two or three a week. If you choose your days, just one.',
      avisosIdeasUna: 'One a week, on top of your days.',
      avisosActivar: 'Turn on notifications',
      avisosPrivacidad: 'I only keep your days, your time and an address to notify you. I also count how many sessions are trained, without names.',
      avisosProbar: 'Send me a test',
      avisosApagar: 'Turn all off',
      avisosBloqueadas: 'Notifications are blocked for Battle Trainer. Allow them in your phone or browser settings and open the app again.',
      avisosIphone: 'On iPhone, notifications only arrive with the app installed. Install it, open it from its icon and come back here.',
      avisosNavegador: 'This browser does not allow notifications. Open the app in Chrome or install it.',
      avisosListo: 'All set! I sent you a test one.',
      avisosGuardado: 'Saved.',
      avisosApagados: 'Notifications are off.',
      avisosError: 'That did not work. Check your connection and try again.',
      avisosOferta: 'Choose when to train next',
      planNote: 'I prepared {count} songs for you: about {minutes} minutes.',
      planRounds: 'I prepared 3 rounds for you to warm up.',
      planNoGap: 'I prepared a session with no breaks for you.',
      planFull: 'Do all of it',
      tutorialStep6: '<strong>Choose your time:</strong> in the menu, "Notifications" lets you decide the days and time you want a reminder to train. You also get ideas and challenges, and you can turn them off.',
      macFile: 'File',
      macDock: 'Add to Dock',
      installBubble: 'Install me!',
      installIntroDesktop: 'Battle Trainer becomes one more program on your computer, with its own icon and its own window.',
      installChrome1: 'Look at the very top, where the page address is. On the right there is a small drawing of <strong>a screen with an arrow</strong>. Click it.',
      installEdge1: 'Look at the very top, where the page address is. On the right there is a small drawing of <strong>three little squares and a plus sign</strong>. Click it.',
      installDesktop2: 'A small box opens: click <strong>Install</strong>. Done!',
      installDesktopHint: 'Cannot see the drawing? Check that you are not in an incognito window. It does not show either if you already installed it.',
      installSafari1: 'At the very top of the screen, click <strong>File</strong>.',
      installSafari2: 'Choose <strong>Add to Dock</strong> and then <strong>Add</strong>. Done!',
      installOther: 'The simplest way is to install it from Chrome or Edge. Open this same page there and click this button again.',
      installDone: 'I already installed it',
      installApp: 'Install Battle Trainer',
      installIntro: 'You get the cassette with the bolt on your home screen, and it opens full screen without going through the browser.',
      installIos1: 'Tap <strong>Share</strong> in the browser bar. If you do not see it, look inside the three dots.',
      installIos2: 'Scroll down the list and tap <strong>View More</strong>.',
      installIos3: 'Tap <strong>Add</strong>, at the top right. Done!',
      installAndroid1: 'Open the browser menu, the one with the <strong>three dots</strong>.',
      installAndroid2: 'Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>, and confirm.',
      installInApp: 'You are inside another app, like Instagram, and it cannot be installed from here. Tap the three dots at the top, choose to open it in your browser, and tap this button again.',
      installOwnMusic: 'On iPhone the installed app starts from scratch: the playlists you made in the browser stay in the browser.',
      toastInstalled: 'App installed. Look for it on your home screen.',
      tutorialStep5: '<strong>Install it:</strong> in the menu, tap "Install Battle Trainer". You get it with its own icon, on your phone or your computer.',
      youtubeUrlSongs: 'Link to a YouTube video or playlist',
      addTitleYoutube: 'Add a YouTube playlist',
      addTitleFiles: 'Add MP3 files',
      addTitleSpotify: 'Add a Spotify playlist',
      useSpotify: 'Do you use Spotify? Connect it or request access',
      addFromLink: 'Add playlist',
      addFromFiles: 'Add files',
      partnerHelper: 'When your round ends, the song keeps playing for another {seconds} seconds so the other person can answer.',
      editsSaved: 'Changes are saved automatically.',
      confirmRestore: 'Go back to the original list? The songs you added will be removed.',
      menu: 'Menu',
      emptyTitle: 'Load your music',
      emptyText: 'Start here: choose your playlist, then set up the session your way.',
      emptyCassette: 'Empty',
      changePlaylist: 'Change',
      changeCassette: 'Change cassette',
      chooseCassette: 'Choose your cassette',
      lastUsed: 'Last cassette used',
      moreOptions: 'More options',
      seeSongs: 'See songs ({count})',
      gapLess: 'Shorter break',
      gapMore: 'Longer break',
      previousSong: 'Previous song',
      nextSong: 'Next song',
      play: 'Resume',
      pause: 'Pause',
      roundPrepare: 'Get ready',
      roundName: 'Round {n}',
      roundTurn: 'Round {n}, turn {turn}',
      roundFinal: 'Finish strong!',
      roundRest: 'Breathe',
      roundPaused: 'Paused',
      wordGo: 'Go!',
      wordSwitch: 'Switch!',
      wordEnd: 'Yes!',
      doneTitle: 'Session complete',
      doneSummary: '{count} songs in {time}. Grab some water and, if you have energy left, go again.',
      again: 'Go again',
      tutorialStep2: '<strong>Set up the session:</strong> choose the round length, which part of each song plays, and whether you train solo or with someone. With someone, you dance first and, when your round ends, the same song keeps playing for the same time so the other person can answer. "More options" has the order, the break between songs and the beep volume.',
      tutorialStep4: '<strong>Pause or stop:</strong> use the radio keys to pause, change songs or end the session. The cassette tape shows how much of the session is left. Tap the logo to go back to the start.',
      infoPresentation: "Presentation",
      infoTutorial: "How to use",
      infoContact: "Contact",
      choosePlaylist: 'Choose playlist',
      addPlaylist: 'Add playlist',
      addSongs: 'Add songs',
      addSongsTo: 'Add songs to "{name}"',
      songCount: '{count} songs',
      songCountOne: '1 song',
      edit: 'Edit',
      doneEditing: 'Done',
      rename: 'Rename',
      deletePlaylist: 'Delete playlist',
      restorePlaylist: 'Back to the original',
      playlistName: 'Name (optional)',
      emptyList: 'Choose a playlist to start.',
      tabFiles: 'My files',
      youtubeUrl: 'Link to a YouTube playlist',
      filesHelp: 'Pick one or more tracks from this device. They are not uploaded: they stay here.',
      spotifyUrl: 'Link to a Spotify playlist',
      moveUp: 'Move up',
      moveDown: 'Move down',
      remove: 'Remove',
      defaultFilesName: 'My tracks',
      defaultPlaylistName: 'My playlist {count}',
      toastPlaylistReady: '"{name}" is ready.',
      toastSaveError: 'The change could not be saved on this device.',
      beepVolume: 'Beep volume',
      beepLow: 'Low',
      beepMedium: 'Medium',
      beepHigh: 'High',
      addMp3: 'Choose files',
      addYoutube: 'Add',
      addSpotifyPlaylist: 'Add',
      connectSpotify: "Connect with Spotify",
      spotifyTitle: 'Spotify (by invitation)',
      spotifyNote: 'Spotify only allows a few accounts per app. If you are interested, request access.',
      requestAccess: 'Request access',
      accessTitle: 'Request Spotify access',
      accessText: 'Spots are few and not always available. Leave your details and I will let you know if one opens up. They are only used to give you access.',
      accessName: 'Name',
      accessEmail: 'Email of your Spotify account',
      accessMessage: 'Who are you and what do you dance? (optional)',
      accessSend: 'Send request',
      toastAccessSent: 'Request sent!',
      toastAccessError: 'Could not send it. Message me on Instagram: @Genga_eric',
      toastSpotifyNotInvited: 'That Spotify account does not have access yet.',
      toastAudioBlocked: 'The browser blocked the audio. Tap "Start session" again.',
      connectedAs: "Connected as:",
      disconnect: "Disconnect",
      roundDuration: 'Round',
      duration45: "45 sec",
      duration60: "1 min",
      trainingMode: 'Mode',
      trainingSolo: "Solo",
      trainingPartner: "With someone",
      restartApp: 'Restart app',
      songSegment: 'Part of the song',
      segmentStart: "Start",
      segmentMiddle: "Middle",
      segmentEnd: "End",
      segmentRandom: "Random",
      playbackOrder: 'Order',
      orderSequential: "In order",
      orderRandom: "Random",
      gapBetweenSongs: 'Break (sec)',
      startSession: 'Start session',
      endSession: "End Session",
      modalPresentationTitle: "Presentation",
      modalPresentationSubtitle: 'Battle Trainer: Your Automated Dance Session.',
      presentationIntro:
        "This web app automates your training sessions, replicating the feel of a battle or showcase. It lets you load your music, configure rounds, and forget about your phone so you can focus 100% on dancing.",
      presentationDetails: "Details designed for dancers:",
      presentationRound:
        "<b>Custom Rounds:</b> Choose the duration of your rounds (45 or 60 seconds) to practice battle timing.",
      presentationPause:
        "<b>Breathing Break:</b> Between rounds, you get a few seconds of pause (configurable) to catch your breath and prepare for the next song.",
      presentationTransitions:
        "<b>DJ Transitions (Fade-In & Out):</b> The music doesn’t jump at you. It fades in and out at the start and end of each round, giving you time to start and finish your phrasing without harsh cuts.",
      presentationSegments:
        '<b>Segment Training:</b> Always dancing the same 30 seconds? With "Start", "Middle", and "End", you can force yourself to train different parts of each song.',
      presentationSmartRandom:
        '<b>Random mode:</b> What if the track starts where you least expect it? Let the app surprise you and dare to come in at any moment of the song.',
      presentationInstantResponse: '<b>Instant response:</b> If you choose "With someone", you dance first. After the final countdown the song keeps playing without a cut for the same time, so the other person can answer with their round, like in a real battle.',
      presentationFocus:
        "<b>Focus Clarity:</b> In “Solo”, each track plays only once so you can focus on your round and musicality without extra cuts.",
      presentationNoInterruptions:
        "<b>Zero Interruptions (Screen Awake):</b> When you start a session, the app prevents your phone screen from turning off. Your only mission is to dance, without touching anything.",
      presentationFlow:
        "<b>Uninterrupted Flow (Anti-Errors):</b> Is a YouTube video protected? The app will notify you without stopping the music and <strong>automatically skip to the next track</strong>. The rhythm never stops.",
      modalTutorialTitle: "How to use",
      modalTutorialSubtitle: "Welcome to the Trainer!",
      tutorialIntro: 'How it works:',
      tutorialStep1: '<strong>Load your music:</strong> tap "Choose playlist". In "Ready to use", each cassette is a dance style. In "My cassettes", the dashed ones add your own playlist: one for YouTube and one for your MP3 files. If you connect Spotify, one more appears. In "See songs" you can add songs, change the order and remove the ones you do not want.',
      tutorialStep3: '<strong>Start and forget your phone:</strong> the big number shows what is left of the round. In the last five seconds a beep sounds and the screen turns orange; then you breathe and the next song starts.',
      tutorialTroubleshoot: "Troubleshooting",
      tutorialIssuePremium:
        '<b>"Spotify says I need Premium":</b> Playback inside the app requires a Spotify Premium account.',
      tutorialIssuePlaylist:
        '<b>"The Spotify playlist won’t load":</b> Make sure you are connected to the internet and signed in to Spotify in the app. Check that the link is correct.',
      tutorialIssueAudio:
        '<b>"I can’t hear anything":</b> Check that your phone’s media volume isn’t muted.',
      modalContactTitle: "Contact",
      contactSubtitle: "Hi, I'm Eric (a.k.a. Genga)",
      contactIntro:
        'I’m an advanced Education Sciences student at Universidad de San Andrés and an official member of the crew <a href="https://www.instagram.com/waackerangers/" target="_blank" rel="noopener noreferrer">@waackerangers</a> ⚡',
      contactWhyTitle: "Why did I create this tool?",
      contactWhyParagraph1:
        "The first time I went to a Whacking competition, I felt like I discovered a new world. The united community, diva energy, and love for battle dance left a mark on me, and from then on I knew I wanted to train so that, one day, I could compete.",
      contactWhyParagraph2:
        'The problem was that I didn’t always have someone to practice with—someone to keep time or switch songs to simulate a real battle so I could focus on my entries. Since I don’t know programming, I started building this app through a long back-and-forth process with Gemini (Google’s AI). The result is this tool, a "digital partner" that now lets me train for a competition anywhere.',
      contactWhyParagraph3:
        "My goal with this app is simple: share it for free with all whackers who need it so they can train whenever they want.",
      contactIdeasTitle: "Ideas or Suggestions?",
      contactIdeasText:
        "If you have any ideas to improve the app or just want to connect, you can find me at:",
      contactDataCredits:
        'Random mode start points use data from <a href="https://songle.jp" target="_blank" rel="noopener noreferrer">Songle</a> (AIST).',
      contactInstagram:
        '<strong>Instagram:</strong> <a href="https://www.instagram.com/Genga_eric" target="_blank" rel="noopener noreferrer">@Genga_eric</a>',
      toastSpotifyTokenError: "Error getting token: {message}",
      toastSpotifySaveError: "Error saving Spotify session.",
      toastSpotifyRefreshError: "Error refreshing Spotify connection: {message}",
      toastSpotifyPlayerLoadError: "Error loading Spotify Player.",
      toastSpotifyFatalSdk: "Fatal Spotify SDK error.",
      toastSpotifyNoId: "Severe error starting Spotify player (No ID).",
      toastSpotifyPremiumError: "Player error: Spotify Premium active?",
      toastSpotifyInitError: "Spotify init error: {message}",
      toastSpotifyAuthError: "Spotify auth error. Reconnect.",
      toastSpotifyAccountError: "Spotify account error: {message}",
      toastSpotifyPlaybackError:
        "Spotify playback error: {message}. Skipping...",
      toastSpotifyConnectFail: "Failed to connect Spotify player.",
      toastSpotifyCreateError: "Critical error creating Spotify Player.",
      toastSpotifyCheckError: "Error checking Spotify connection.",
      toastSpotifyClientIdMissing: "Error: Spotify Client ID not configured.",
      toastSpotifyConnectError: "Error connecting to Spotify.",
      toastSpotifyChecking: "Checking Spotify connection...",
      toastSpotifyTokenFetchError: "Error getting Spotify token.",
      toastSpotifySecurityError: "Security error (PKCE).",
      toastSpotifyError: "Spotify error: {message}",
      toastSpotifyNeedConnect: "You need to connect Spotify.",
      toastSpotifyLoadingPlaylist: "Loading Spotify playlist...",
      toastSpotifyNoTracks: "No tracks found.",
      toastSpotifyLoadError: "Error loading playlist: {message}",
      toastSpotifyInternalError: "Internal Spotify error.",
      toastSpotifyActivateError: "{message}",
      toastSpotifyActivateDefault: "Error activating player.",
      toastTrackUnplayable: '"{song}" cannot be played. Skipping...',
      toastMp3Saving: 'Saving your tracks...',
      toastMp3SaveError: 'Some tracks could not be saved. The device may be out of space.',
      toastYoutubeLoading: "Loading playlist...",
      toastYoutubeApiMissing: "Error: Missing API key.",
      toastYoutubeLoadError: "Error loading from YouTube.",
      confirmDeletePlaylist: 'Delete the playlist "{name}"?',
      toastSessionEnded: "The session ended.",
      toastWakeLock: "Screen stays awake during the session.",
      toastAddSongs: "Add songs!",
      toastYoutubeWarning: "Warning: YouTube videos might be skipped.",
      toastNoSongsAvailable: "No songs available in the playlist.",
      toastYtNotReady: "Connecting to YouTube...",
      toastYtUnavailable: "Could not connect to YouTube. Check your connection or any active blocker.",
      toastUnsupportedFile: "Unsupported file type: {name}",
      toastStartError: "Error starting {name}. Skipping...",
      toastMp3NotFound: '"{name}" was not found on this device. Skipping...',
      toastMp3PlayError: '"{name}" could not be played. Skipping...',
      toastSpotifyNotReady: "Error: Spotify player not connected/ready.",
      toastSpotifyStarting: "Spotify is still starting. Try again.",
      toastSpotifyNoDevice: "Spotify did not report an active device.",
      toastSpotifyPlaybackSkip: "Spotify error: {message}. Skipping...",
      toastPauseError: "Error pausing/resuming.",
      confirmDisconnectSpotify: "Disconnect your Spotify account from this app?",
      toastSpotifyDisconnected: "Disconnected from Spotify.",
      toastSpotifyConnectFirst: "Connect Spotify first.",
      toastSpotifyInvalidPlaylist:
        "That link doesn't look like a valid Spotify playlist.",
    },
  };

  let currentLang = localStorage.getItem("appLang") || "es";

  const t = (key, vars = {}) => {
    const table = translations[currentLang] || translations.es;
    const template = table[key] || translations.es[key] || key;
    return template.replace(/\{(\w+)\}/g, (_, variable) =>
      Object.prototype.hasOwnProperty.call(vars, variable) ? vars[variable] : "",
    );
  };

  const applyTranslations = () => {
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n);
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      el.innerHTML = t(el.dataset.i18nHtml);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      el.setAttribute("placeholder", t(el.dataset.i18nPlaceholder));
    });
    document.querySelectorAll("[data-i18n-label]").forEach((el) => {
      el.setAttribute("aria-label", t(el.dataset.i18nLabel));
    });
    document.querySelectorAll("[data-i18n-title]").forEach((el) => {
      el.setAttribute("title", t(el.dataset.i18nTitle));
    });
    if (languageButtons.length > 0) {
      languageButtons.forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.lang === currentLang);
      });
    }
  };

  const setLanguage = (lang) => {
    if (!translations[lang]) return;
    currentLang = lang;
    localStorage.setItem("appLang", lang);
    document.documentElement.lang = lang;
    applyTranslations();
    refreshPlaylistTexts();
    updatePlaylistUI();
    updatePlaylistStatus();
    if (avisosStarted) window.Avisos.sincronizar();
  };
  let avisosStarted = false;

  // --- Variables de Estado ---
  function readStored(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem(key)) || fallback;
    } catch (e) {
      return fallback;
    }
  }
  // Playlists del usuario: { id, name, tracks }. Las incluidas salen de musica/lista.json
  let userPlaylists = readStored("mis_playlists", []);
  // Cambios del usuario sobre las incluidas: { [id]: { orden, quitadas } }
  let includedEdits = readStored("incluidas_editadas", {});
  let includedStyles = [];
  let currentPlaylistId = null;
  let playlist = []; // Temas de la playlist elegida
  let isEditingPlaylist = false;
  let addTargetId = null; // Playlist a la que se suman temas (null: crea una nueva)
  let audioRequest = 0; // Cambia con cada tema: descarta cargas de temas ya salteados
  let audioObjectUrl = null;
  let currentTrackIndex = 0;
  const INCLUDED_CACHE = "musica-incluida"; // sw.js no la borra al actualizar
  let playbackOrder = [];
  let currentOrderPosition = 0;
  let sessionStartTimestamp = null;
  let sessionElapsedMs = 0;
  let sessionTimerInterval = null;
  let sessionConfig = {
    duration: 45,
    segment: "principio",
    gap: 3,
    order: "sequential",
    trainWithPartner: false,
  };
  let isSessionActive = false;
  let isPaused = true;
  const audio = new Audio();
  let ytPlayer;
  let ytPlayerReady = false;
  let roundTimeout,
    gapTimeout,
    fadeOutTimeout,
    fadeInterval,
    fadeInInterval,
    countdownStartTimeout,
    fadeOutCompletionTimeout;
  let countdownTimeoutId = null;
  let roundEndTime = null;
  let timeRemainingOnPause = null;
  let gapEndTime = null; // Momento en que termina la pausa entre temas (null si no hay pausa en curso)
  let timersVersion = 0; // Cambia en cada limpieza de timers, para descartar avisos de rounds viejos
  let gapRemainingOnPause = null; // Lo que faltaba de esa pausa cuando se detuvo la sesión
  let transitionGuardInterval = null;
  let pendingNextTrackAt = null;
  let hasShownYoutubeWarning = false;
  let wakeLock = null;
  let beepLevel = readStored("volumen_aviso", "medio"); // bajo, medio o alto
  let spotifyKeepAliveInterval = null;
  let partnerSegmentIndex = 0;
  let currentRoundOptions = null;
  let sessionDone = null; // Resumen de la sesión recién completada
  let roundClockInterval = null;
  // PASO I
  // --- NUEVAS VARIABLES PARA SPOTIFY ---
  let spotifyPlayer = null;
  let spotifyDeviceId = null;
  // (Asegúrate de NO tener 'spotifyPlayer' o 'spotifyDeviceId' declarados en otro lugar)
  // --- FIN VARIABLES SPOTIFY ---

  // El orden se sortea antes de empezar para poder preparar los primeros temas
  let plannedOrder = null;
  function getPlannedOrder() {
    if (
      !plannedOrder ||
      plannedOrder.playlist !== playlist ||
      plannedOrder.mode !== sessionConfig.order ||
      plannedOrder.indexes.length !== playlist.length
    ) {
      const indexes = playlist.map((_, index) => index);
      if (sessionConfig.order === "random") {
        for (let i = indexes.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [indexes[i], indexes[j]] = [indexes[j], indexes[i]];
        }
      }
      plannedOrder = { playlist, mode: sessionConfig.order, indexes };
    }
    return plannedOrder.indexes;
  }

  // Una sesión más corta, preparada por una notificación: { minutes } o { tracks }
  let sessionPlan = null;
  function getSessionTrackCount() {
    if (!sessionPlan) return playlist.length;
    const seconds = getRequiredPlaybackDuration() + getGapSeconds();
    const tracks =
      sessionPlan.tracks ||
      (sessionPlan.minutes && Math.round((sessionPlan.minutes * 60) / seconds)) ||
      Infinity;
    return Math.min(tracks, playlist.length);
  }
  function updatePlanNote() {
    const count = getSessionTrackCount();
    const seconds = getRequiredPlaybackDuration() + getGapSeconds();
    document.getElementById("plan-note").hidden = !sessionPlan;
    if (sessionPlan)
      document.getElementById("plan-note-text").textContent = t(sessionPlan.note, {
        count,
        minutes: Math.max(1, Math.round((count * seconds) / 60)),
      });
    document.getElementById("plan-full-btn").hidden = count === playlist.length;
  }
  document.getElementById("plan-full-btn").addEventListener("click", () => {
    sessionPlan = null;
    updatePlanNote();
  });

  function createPlaybackOrder() {
    playbackOrder = getPlannedOrder().slice(0, getSessionTrackCount());
    plannedOrder = null; // La próxima sesión se sortea de nuevo
  }

  // Busca en segundo plano los puntos de inicio de los próximos temas
  function prepareUpcomingStarts() {
    if (sessionConfig.segment !== "azar" || !window.Azar) return;
    const order = isSessionActive ? playbackOrder : getPlannedOrder();
    const from = isSessionActive ? currentOrderPosition : 0;
    order
      .slice(from, from + 4)
      .forEach((index) => window.Azar.preparar(playlist[index]));
  }

  function playTrackAtOrderPosition(position) {
    if (!isSessionActive) return;
    if (position < 0 || position >= playbackOrder.length) {
      endSession({ completed: true });
      return;
    }
    currentOrderPosition = position;
    const nextIndex = playbackOrder[position];
    playTrack(nextIndex);
  }

  // Al round elegido se le suman 2 segundos de "¡Va!", mientras entra la música,
  // y 3 de cierre: así la cuenta va del número elegido hasta 1
  const ROUND_ENTRY_SECONDS = 2;
  const ROUND_CLOSING_SECONDS = 3;
  const getRoundSeconds = () =>
    ROUND_ENTRY_SECONDS + sessionConfig.duration + ROUND_CLOSING_SECONDS;

  function getRequiredPlaybackDuration() {
    const baseDuration = getRoundSeconds();
    return sessionConfig.trainWithPartner ? baseDuration * 2 : baseDuration;
  }

  function startPartnerFollowUpSegment() {
    if (!isSessionActive || !sessionConfig.trainWithPartner) return;
    partnerSegmentIndex = 1;
    startRoundTimers(getRoundSeconds(), null, { skipFadeIn: true });
  }

  function startTrackTimers(trackTotalDurationSeconds = null) {
    partnerSegmentIndex = 0;
    if (sessionConfig.trainWithPartner) {
      startRoundTimers(getRoundSeconds(), trackTotalDurationSeconds, {
        skipFadeOut: true,
        scheduleNextTrack: false,
        onSegmentComplete: startPartnerFollowUpSegment,
      });
      return;
    }
    startRoundTimers(getRoundSeconds(), trackTotalDurationSeconds);
  }

  function playNextTrack() {
    if (!isSessionActive) return;
    const nextPosition = currentOrderPosition + 1;
    if (nextPosition >= playbackOrder.length) {
      endSession({ completed: true });
      return;
    }
    playTrackAtOrderPosition(nextPosition);
  }

  function playPreviousTrack() {
    if (!isSessionActive) return;
    const previousPosition = currentOrderPosition - 1;
    if (previousPosition < 0) return;
    playTrackAtOrderPosition(previousPosition);
  }
  // --- Lógica de Ventanas Modales ---
  function openModal(modalId) {
    closeModal();
    modalOverlay.classList.remove("hidden");
    document.getElementById(modalId).classList.remove("hidden");
  }
  infoBtns.forEach((btn) => {
    btn.addEventListener("click", () => openModal(btn.dataset.modal));
  });
  const closeModal = () => {
    modalOverlay.classList.add("hidden");
    document
      .querySelectorAll(".modal")
      .forEach((m) => m.classList.add("hidden"));
  };
  closeBtns.forEach((btn) => btn.addEventListener("click", closeModal));
  modalOverlay.addEventListener("click", (e) => {
    if (e.target === modalOverlay) closeModal();
  });

  languageButtons.forEach((btn) => {
    btn.addEventListener("click", () => setLanguage(btn.dataset.lang));
  });
  // --- Compartir la app ---
  const APP_URL = "https://battletrainer.netlify.app";
  const shareOther = document.getElementById("share-other");
  const getShareMessage = () => `${t("shareText")}\n${APP_URL}`;
  shareOther.hidden = !navigator.share;
  document.querySelectorAll("[data-share]").forEach((btn) =>
    btn.addEventListener("click", () => {
      document.getElementById("share-message").textContent = getShareMessage();
      document.getElementById("share-whatsapp").href =
        `https://wa.me/?text=${encodeURIComponent(getShareMessage())}`;
      openModal("compartir-modal");
    }),
  );
  document.getElementById("share-copy").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(getShareMessage());
      showToast(t("toastCopied"), "success");
    } catch (error) {
      console.error("[Compartir] No se pudo copiar:", error);
      showToast(t("toastCopyError"), "error");
    }
  });
  shareOther.addEventListener("click", () => {
    // Si la persona cierra la ventana sin compartir, no es un error
    navigator.share({ text: t("shareText"), url: APP_URL }).catch(() => {});
  });

  if (restartAppBtn) {
    restartAppBtn.addEventListener("click", () => window.location.reload());
  }
  // --- Instalar la app ---
  const installBtn = document.getElementById("install-btn");
  const installBubble = document.getElementById("install-bubble");
  const isInstalled = () =>
    window.matchMedia("(display-mode: standalone)").matches ||
    navigator.standalone === true;
  // "si": instalada. "oculta": la persona dijo que ya la instaló.
  // En iPhone, la app instalada y el navegador no comparten lo guardado.
  const installKey = "app_instalada";
  if (isInstalled()) localStorage.setItem(installKey, "si");
  // Si el navegador ofrece instalarla, es que no está instalada
  else if (installPrompt) localStorage.removeItem(installKey);
  function updateInstallButtons() {
    const state = localStorage.getItem(installKey);
    installBtn.hidden = state === "si";
    installBubble.hidden = !!state;
  }
  updateInstallButtons();
  window.addEventListener("beforeinstallprompt", () => {
    localStorage.removeItem(installKey);
    updateInstallButtons();
  });
  // Qué pasos mostrar cuando el navegador no deja instalar desde un botón
  function getInstallGuide() {
    const ua = navigator.userAgent;
    if (/Instagram|FBAN|FBAV|TikTok|musical_ly/i.test(ua)) return "inapp";
    const isIpad = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
    if (/iPhone|iPad|iPod/.test(ua) || isIpad) return "ios";
    if (/Android/.test(ua)) return "android";
    if (/Edg\//.test(ua)) return "edge";
    if (/Firefox|OPR\//.test(ua)) return "other";
    if (/Chrome\//.test(ua)) return "chrome";
    return /Macintosh/.test(ua) ? "safari" : "other";
  }
  async function installApp() {
    if (installPrompt) {
      const prompt = installPrompt;
      installPrompt = null; // Cada aviso sirve una sola vez
      closeModal();
      try {
        await prompt.prompt();
        return;
      } catch (error) {
        console.warn("[Instalar] El navegador no abrió la instalación:", error);
      }
    }
    const guide = getInstallGuide();
    document.querySelectorAll("[data-install-guide]").forEach((el) => {
      el.hidden = !el.dataset.installGuide.split(" ").includes(guide);
    });
    const hasOwnMusic =
      userPlaylists.length > 0 || Object.keys(includedEdits).length > 0;
    document.getElementById("install-own-music").hidden =
      guide !== "ios" || !hasOwnMusic;
    openModal("instalar-modal");
  }
  installBtn.addEventListener("click", installApp);
  installBubble.addEventListener("click", installApp);
  document.getElementById("install-done-btn").addEventListener("click", () => {
    localStorage.setItem(installKey, "oculta");
    updateInstallButtons();
    closeModal();
  });
  window.addEventListener("appinstalled", () => {
    installPrompt = null;
    localStorage.setItem(installKey, "si");
    updateInstallButtons();
    showToast(t("toastInstalled"), "success");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
  // PASO II
  // ================================================
  // --- LÓGICA SPOTIFY (Auth, Setup, Status, etc.) ---
  // ================================================

  // --- CLAVES SPOTIFY (¡RECUERDA REEMPLAZAR!) ---
  // ⬇️ ⚠️ ¡ATENCIÓN! Pega tu Client ID real AQUÍ, DENTRO de las comillas simples.
  const SPOTIFY_CLIENT_ID = "9ae8db719a0a445fb8822143801ae24c";
  const SPOTIFY_REDIRECT_URI = "https://battletrainer.netlify.app"; // Verifica esta URL

  // --- PKCE Helpers (Necesarios para Spotify Auth) ---
  function generateRandomString(length) {
    let t = "";
    const p = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    for (let i = 0; i < length; i++)
      t += p.charAt(Math.floor(Math.random() * p.length));
    return t;
  }
  async function sha256(plain) {
    const enc = new TextEncoder();
    const data = enc.encode(plain);
    return window.crypto.subtle.digest("SHA-256", data);
  }
  function base64encode(input) {
    return btoa(String.fromCharCode(...new Uint8Array(input)))
      .replace(/=/g, "")
      .replace(/\+/g, "-")
      .replace(/\//g, "_");
  }

  // --- Funciones de Autenticación y Tokens ---
  async function getSpotifyTokenPKCE(code, codeVerifier) {
    try {
      const response = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: SPOTIFY_CLIENT_ID,
          grant_type: "authorization_code",
          code,
          redirect_uri: SPOTIFY_REDIRECT_URI,
          code_verifier: codeVerifier,
        }),
      });
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(
          `Error ${response.status}: ${errData.error_description || response.statusText}`,
        );
      }
      return await response.json();
    } catch (error) {
      console.error("[Spotify Auth] Error getSpotifyTokenPKCE:", error);
      showToast(t("toastSpotifyTokenError", { message: error.message }), "error");
      return null;
    }
  }

  function storeTokens(tokenData) {
    try {
      localStorage.setItem("spotify_access_token", tokenData.access_token);
      if (tokenData.refresh_token)
        localStorage.setItem("spotify_refresh_token", tokenData.refresh_token);
      const expiresAt = Date.now() + tokenData.expires_in * 1000;
      localStorage.setItem("spotify_token_expires_at", expiresAt.toString()); // Guardar como string
      console.log("[Spotify Auth] Tokens guardados.");
    } catch (e) {
      console.error("[Spotify Auth] Error guardando tokens:", e);
      showToast(t("toastSpotifySaveError"), "error");
    }
  }

  async function refreshTokenPKCE() {
    const refreshToken = localStorage.getItem("spotify_refresh_token");
    if (!refreshToken) {
      console.log("[Spotify Auth] No hay refresh token.");
      clearSpotifyTokens();
      return false;
    }
    try {
      const response = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: SPOTIFY_CLIENT_ID,
          grant_type: "refresh_token",
          refresh_token: refreshToken,
        }),
      });
      if (!response.ok) {
        const errData = await response.json();
        if (response.status === 400 && errData.error === "invalid_grant") {
          console.error("[Spotify Auth] Refresh token inválido.");
          clearSpotifyTokens();
        } // Limpiar si el refresh token es malo
        else {
          throw new Error(
            `Error ${response.status}: ${errData.error_description || response.statusText}`,
          );
        }
        return false;
      }
      const data = await response.json();
      storeTokens({
        ...data,
        refresh_token: data.refresh_token || refreshToken,
      }); // Reusar refresh token si no viene uno nuevo
      console.log("[Spotify Auth] Token refrescado.");
      return true;
    } catch (error) {
      console.error("[Spotify Auth] Error refreshTokenPKCE:", error);
      showToast(
        t("toastSpotifyRefreshError", { message: error.message }),
        "error",
      );
      clearSpotifyTokens();
      return false;
    }
  }

  function clearSpotifyTokens() {
    try {
      localStorage.removeItem("spotify_access_token");
      localStorage.removeItem("spotify_refresh_token");
      localStorage.removeItem("spotify_token_expires_at");
      localStorage.removeItem("spotify_pkce_code_verifier"); // Limpiar verifier de PKCE
      localStorage.removeItem("spotify_auth_state"); // Limpiar state de Auth
      console.log("[Spotify Auth] Tokens eliminados.");
    } catch (e) {
      console.error("[Spotify Auth] Error clearSpotifyTokens:", e);
    }
  }

  // --- Funciones de UI de Conexión Spotify ---
  // (Necesitarás añadir elementos HTML para esto: connectSpotifyBtn, disconnectSpotifyBtn, spotifyStatusDiv, spotifyUserSpan)
  const connectSpotifyBtn = document.getElementById("connect-spotify-btn"); // Asegúrate que exista en tu HTML
  const disconnectSpotifyBtn = document.getElementById(
    "disconnect-spotify-btn",
  ); // Asegúrate que exista en tu HTML
  const spotifyStatusDiv = document.getElementById("spotify-status"); // Asegúrate que exista en tu HTML
  const spotifyUserSpan = document.getElementById("spotify-user"); // Asegúrate que exista en tu HTML

  function setSpotifyAccess(connected) {
    const toggle = (id, visible) => {
      const element = document.getElementById(id);
      if (element) element.style.display = visible ? "" : "none";
    };
    toggle("spotify-invitation", !connected);
    toggle("spotify-form", connected);
  }

  function showConnected(userName) {
    try {
      if (connectSpotifyBtn) connectSpotifyBtn.style.display = "none";
      if (spotifyStatusDiv) spotifyStatusDiv.style.display = "block";
      setSpotifyAccess(true);
      if (spotifyUserSpan) spotifyUserSpan.textContent = userName;
      console.log("[Spotify UI] Conectado como", userName);
    } catch (e) {
      console.error("[Spotify UI] Error showConnected:", e);
    }
  }

  function showDisconnected() {
    try {
      if (spotifyPlayer) {
        console.log("[Spotify Player] Desconectando Spotify Player...");
        spotifyPlayer.disconnect();
        spotifyPlayer = null;
        spotifyDeviceId = null;
      }
      if (connectSpotifyBtn) connectSpotifyBtn.style.display = "block";
      if (spotifyStatusDiv) spotifyStatusDiv.style.display = "none";
      setSpotifyAccess(false);
      if (spotifyUserSpan) spotifyUserSpan.textContent = "";
      console.log("[Spotify UI] Desconectado.");
    } catch (e) {
      console.error("[Spotify UI] Err showDisconnected:", e);
    }
  }

  // --- Configuración del Reproductor Web SDK ---
  window.onSpotifyWebPlaybackSDKReady = () => {
    console.log("[Spotify Player] SDK listo.");
    window.spotifySdkReady = true;
    document.dispatchEvent(new Event("spotifySdkReady")); // Notificar que el SDK está listo
  };

  function setupSpotifyPlayer(accessToken) {
    if (spotifyPlayer) {
      console.log("[Spotify Player] setupSpotifyPlayer: Ya existe.");
      return;
    }
    if (!window.Spotify || !window.spotifySdkReady) {
      console.error("[Spotify Player] SDK no listo para setup.");
      showToast(t("toastSpotifyPlayerLoadError"), "error");
      return;
    }
    try {
      if (typeof window.Spotify === "undefined" || !window.Spotify.Player) {
        console.error(
          "[Spotify Player] Error CRÍTICO: window.Spotify o window.Spotify.Player no están definidos al intentar crear Player.",
        );
        showToast(t("toastSpotifyFatalSdk"), "error");
        throw new Error("Spotify SDK no completamente cargado."); // Lanzar error para que lo capture el catch
      }
      console.log("[Spotify Player] Creando Spotify.Player...");
      spotifyPlayer = new Spotify.Player({
        name: "Battle Trainer",
        getOAuthToken: (cb) => {
          const cT = localStorage.getItem("spotify_access_token");
          const eA = localStorage.getItem("spotify_token_expires_at");
          if (cT && eA && Date.now() < parseInt(eA || "0", 10)) {
            cb(cT);
          } else {
            refreshTokenPKCE().then((refreshed) => {
              cb(
                refreshed ? localStorage.getItem("spotify_access_token") : null,
              );
            });
          }
        },
        volume: 0.5,
      });
      // --- Listener 'ready' para capturar device_id ---
      spotifyPlayer.addListener("ready", ({ device_id }) => {
        console.log('[Spotify Player] Evento "ready" recibido.');

        // 1. Verificar si device_id realmente llegó
        if (device_id) {
          console.log("[Spotify Player] Device ID recibido:", device_id);
          spotifyDeviceId = device_id; // Guardar globalmente
          document.dispatchEvent(new Event("spotifyDeviceReady"));

          // 2. Programar la transferencia inicial con un pequeño retraso
          console.log(
            `[Spotify Player] Programando transferencia inicial para ${spotifyDeviceId}...`,
          );
          setTimeout(async () => {
            const currentToken = localStorage.getItem("spotify_access_token");
            // Usar la variable global spotifyDeviceId que ya guardamos
            if (currentToken && spotifyDeviceId) {
              console.log(
                `[Spotify Player] Ejecutando transferencia AHORA para ${spotifyDeviceId}`,
              );
              await transferPlayback(spotifyDeviceId);
            } else {
              console.error(
                "[Spotify Player] No se pudo transferir al inicio (Falta token o spotifyDeviceId).",
                { hasToken: !!currentToken, hasId: !!spotifyDeviceId },
              );
            }
          }, 150); // Aumentamos ligeramente el retraso a 150ms por si acaso
        } else {
          // Si el evento 'ready' no trajo un device_id (muy raro, pero posible error del SDK?)
          console.error(
            '[Spotify Player] ¡ERROR CRÍTICO! Evento "ready" recibido SIN device_id.',
          );
          spotifyDeviceId = null; // Asegurar que no quede un ID viejo
          showToast(t("toastSpotifyNoId"), "error");
          document.dispatchEvent(new Event("spotifyDeviceError"));
          // Considerar desconectar aquí si esto ocurre?
          // clearSpotifyTokens();
          // showDisconnected();
        }
      });

      // --- FIN Listener 'ready' ---
      spotifyPlayer.addListener("not_ready", ({ device_id }) => {
        console.warn("[Spotify Player] Device no listo:", device_id);
        showToast(t("toastSpotifyPremiumError"), "error");
        spotifyDeviceId = null;
      });
      // Listeners de error
      spotifyPlayer.addListener("initialization_error", ({ message }) => {
        console.error("[Spotify Player] Error SDK init:", message);
        showToast(t("toastSpotifyInitError", { message }), "error");
      });
      spotifyPlayer.addListener("authentication_error", ({ message }) => {
        console.error("[Spotify Player] Error SDK auth:", message);
        showToast(t("toastSpotifyAuthError"), "error");
        clearSpotifyTokens();
        showDisconnected();
      });
      spotifyPlayer.addListener("account_error", ({ message }) => {
        console.error("[Spotify Player] Error SDK cuenta:", message);
        showToast(t("toastSpotifyAccountError", { message }), "error");
      });
      spotifyPlayer.addListener("playback_error", ({ message }) => {
        console.error("[Spotify Player] Error SDK playback:", message);
        showToast(t("toastSpotifyPlaybackError", { message }), "error");
        clearAllTimers();
        setTimeout(() => {
          if (isSessionActive) playNextTrack();
        }, 500);
      });
      // Listener de cambio de estado
      spotifyPlayer.addListener("player_state_changed", (state) => {
        if (!state) {
          console.warn("[Spotify Player] State changed: null state.");
          return;
        }
        // Entre temas Spotify está detenido a propósito: no es una pausa del usuario
        if (gapEndTime !== null || gapRemainingOnPause !== null) return;
        isPaused = state.paused;
        showPlaying(!state.paused);
      });
      // Conectar
      spotifyPlayer.connect().then((success) => {
        console.log(
          "[Spotify Player] Conexión SDK inicial:",
          success ? "Éxito" : "Fallo",
        );
        if (!success) {
          showToast(t("toastSpotifyConnectFail"), "error");
        }
      });
    } catch (e) {
      console.error(
        "[Spotify Player] Error creando o conectando Spotify Player:",
        e,
      );
      showToast(t("toastSpotifyCreateError"), "error");
    }
  }

  function initializeSpotifyPlayer(accessToken) {
    const tokenToUse =
      accessToken || localStorage.getItem("spotify_access_token");
    if (!tokenToUse) {
      console.warn(
        "[Spotify Player] initializeSpotifyPlayer: No hay token disponible.",
      );
      return;
    }
    if (spotifyPlayer && spotifyDeviceId) {
      console.log(
        "[Spotify Player] initializeSpotifyPlayer: Player ya inicializado.",
      );
      return;
    }
    const startSetup = () => {
      console.log(
        "[Spotify Player] initializeSpotifyPlayer: Ejecutando setupSpotifyPlayer.",
      );
      setupSpotifyPlayer(tokenToUse);
    };
    if (window.spotifySdkReady) {
      startSetup();
    } else {
      console.log(
        "[Spotify Player] initializeSpotifyPlayer: Esperando a spotifySdkReady.",
      );
      document.addEventListener("spotifySdkReady", startSetup, { once: true });
    }
  }

  async function waitForSpotifyDevice(timeoutMs = 5000) {
    if (spotifyDeviceId) return spotifyDeviceId;
    return new Promise((resolve) => {
      let resolved = false;
      const timer = setTimeout(() => {
        if (!resolved) {
          resolved = true;
          document.removeEventListener("spotifyDeviceReady", onReady);
          resolve(null);
        }
      }, timeoutMs);
      const onReady = () => {
        if (!resolved) {
          resolved = true;
          clearTimeout(timer);
          document.removeEventListener("spotifyDeviceReady", onReady);
          resolve(spotifyDeviceId);
        }
      };
      document.addEventListener("spotifyDeviceReady", onReady, { once: true });
    });
  }

  // --- Actualizar Estado y Llamar Setup Player ---
  async function updateSpotifyStatus() {
    console.log("[Spotify Status] Actualizando estado...");
    let aT = localStorage.getItem("spotify_access_token");
    const eA = localStorage.getItem("spotify_token_expires_at");
    if (!aT || !eA || Date.now() > parseInt(eA || "0", 10)) {
      console.log("[Spotify Status] Token ausente/expirado, refrescando...");
      const refreshed = await refreshTokenPKCE();
      if (refreshed) {
        aT = localStorage.getItem("spotify_access_token");
      } else {
        showDisconnected();
        return;
      }
    }
    if (!aT) {
      console.error("[Spotify Status] No hay token válido.");
      showDisconnected();
      return;
    }

    try {
      const response = await fetch("https://api.spotify.com/v1/me", {
        headers: { Authorization: `Bearer ${aT}` },
      });
      if (!response.ok) {
        if (response.status === 401) {
          console.warn("[Spotify Status] Token inválido (401). Limpiando...");
          clearSpotifyTokens();
          showDisconnected();
          return;
        } else if (response.status === 403) {
          // La cuenta no está en la lista de invitados de Spotify
          clearSpotifyTokens();
          showDisconnected();
          showToast(t("toastSpotifyNotInvited"), "error");
          document.getElementById("request-access-btn")?.click();
          return;
        } else {
          throw new Error(`Error ${response.status}: ${response.statusText}`);
        }
      }
      const userData = await response.json();
      console.log("[Spotify Status] Usuario Spotify:", userData.display_name);
      showConnected(userData.display_name || userData.id);

      // --- LLAMAR A SETUP PLAYER DE FORMA SEGURA (CON RETRASO) ---
      const callSetupPlayer = (token) => {
        console.log("[Spotify Status] Llamando a setupSpotifyPlayer AHORA.");
        if (token) {
          setupSpotifyPlayer(token);
        } else {
          console.error(
            "[Spotify Status] No hay token válido para setupPlayer.",
          );
          showDisconnected();
        }
      };

      // Volver a obtener el token MÁS ACTUAL justo antes de programar la llamada
      const currentTokenForSetup = localStorage.getItem("spotify_access_token");

      if (window.spotifySdkReady) {
        console.log(
          "[Spotify Status] SDK ya listo. Programando setupPlayer con pequeño retraso (100ms)...",
        );
        setTimeout(() => callSetupPlayer(currentTokenForSetup), 100); // <- Pequeño retraso
      } else {
        console.log(
          "[Spotify Status] SDK no listo, esperando evento 'spotifySdkReady'...",
        );
        const sdkReadyListener = () => {
          console.log(
            "[Spotify Status] Evento 'spotifySdkReady' recibido. Programando setupPlayer con pequeño retraso (100ms)...",
          );
          // Volver a obtener token por si refrescó MIENTRAS esperaba el evento
          const tokenAfterEvent = localStorage.getItem("spotify_access_token");
          setTimeout(() => callSetupPlayer(tokenAfterEvent), 100); // <- Pequeño retraso también aquí
        };
        document.addEventListener("spotifySdkReady", sdkReadyListener, {
          once: true,
        });
      }
      // --- FIN LLAMADA SETUP ---
    } catch (error) {
      console.error("[Spotify Status] Error updateSpotifyStatus:", error);
      showToast(t("toastSpotifyCheckError"), "error");
      clearSpotifyTokens();
      showDisconnected();
    }
  }

  // --- Redirección a Spotify para Autorizar ---
  async function redirectToSpotifyAuthorize() {
    console.log("[Spotify Auth] redirectToSpotifyAuthorize INICIADO.");
    try {
      if (
        !SPOTIFY_CLIENT_ID ||
        SPOTIFY_CLIENT_ID === "PÉGALE_AQUÍ_TU_CLIENT_ID_DE_SPOTIFY"
      ) {
        // Usar el placeholder
        showToast(t("toastSpotifyClientIdMissing"), "error");
        console.error("[Spotify Auth] Client ID vacío.");
        return;
      }
      const codeVerifier = generateRandomString(64);
      localStorage.setItem("spotify_pkce_code_verifier", codeVerifier);
      const hashed = await sha256(codeVerifier);
      const codeChallenge = base64encode(hashed);
      const state = generateRandomString(16);
      localStorage.setItem("spotify_auth_state", state);
      const scope =
        "user-read-private user-read-email streaming user-modify-playback-state user-read-playback-state playlist-read-private";
      const args = new URLSearchParams({
        response_type: "code",
        client_id: SPOTIFY_CLIENT_ID,
        scope: scope,
        redirect_uri: SPOTIFY_REDIRECT_URI,
        state: state,
        code_challenge_method: "S256",
        code_challenge: codeChallenge,
      });
      const targetUrl = "https://accounts.spotify.com/authorize?" + args;
      console.log("[Spotify Auth] Redirigiendo AHORA a:", targetUrl);
      window.location.assign(targetUrl); // Usar assign para historial
    } catch (e) {
      console.error(
        "[Spotify Auth] Error DENTRO de redirectToSpotifyAuthorize:",
        e,
      );
      showToast(t("toastSpotifyConnectError"), "error");
    }
  }

  // --- Manejo del Callback de Spotify ---
  const handleSpotifyCallback = async () => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");
    const state = params.get("state");
    const storedState = localStorage.getItem("spotify_auth_state");
    console.log("[Spotify Auth] Verificando callback...");
    if (code && state && state === storedState) {
      // Es un callback válido
      console.log("[Spotify Auth] Callback detectado...");
      localStorage.removeItem("spotify_auth_state"); // Limpiar state usado
      const codeVerifier = localStorage.getItem("spotify_pkce_code_verifier");
      if (codeVerifier) {
        showToast(t("toastSpotifyChecking"), "info");
        const tokenData = await getSpotifyTokenPKCE(code, codeVerifier);
        if (tokenData) {
          storeTokens(tokenData);
          localStorage.removeItem("spotify_pkce_code_verifier"); // Limpiar verifier usado
          // Limpiar URL y actualizar estado
          window.history.replaceState(
            {},
            document.title,
            window.location.pathname,
          );
          await updateSpotifyStatus(); // Actualizar UI y setup player
          if (hasSpotifySession()) openAddModal(null, "spotify");
        } else {
          showToast(t("toastSpotifyTokenFetchError"), "error");
          showDisconnected();
        }
      } else {
        console.error("[Spotify Auth] Falta code_verifier post-callback.");
        showToast(t("toastSpotifySecurityError"), "error");
        showDisconnected();
      }
    } else if (params.has("error")) {
      // Spotify devolvió un error
      console.error(`[Spotify Auth] Error en callback: ${params.get("error")}`);
      showToast(
        t("toastSpotifyError", { message: params.get("error") }),
        "error",
      );
      window.history.replaceState({}, document.title, window.location.pathname); // Limpiar URL
      showDisconnected();
    } else {
      console.log("[Spotify Auth] No es un callback.");
    }
  };

  // --- Carga de Playlist Spotify ---
  function extractSpotifyPlaylistID(url) {
    const regex = /spotify\.com\/playlist\/([a-zA-Z0-9]+)(\?|$)/;
    const match = url.match(regex);
    return match ? match[1] : null;
  }

  async function getSpotifyPlaylistName(playlistId) {
    try {
      const response = await fetch(
        `https://api.spotify.com/v1/playlists/${playlistId}?fields=name`,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("spotify_access_token")}`,
          },
        },
      );
      return response.ok ? (await response.json()).name : null;
    } catch (e) {
      return null;
    }
  }

  async function loadSpotifyPlaylist(playlistId) {
    console.log(`[Spotify Load] Intentando cargar playlist ID: ${playlistId}`);
    const accessToken = localStorage.getItem("spotify_access_token");
    if (!accessToken) {
      showToast(t("toastSpotifyNeedConnect"), "error");
      return;
    }
    let allTracks = [];
    let nextUrl = `https://api.spotify.com/v1/playlists/${playlistId}/tracks?fields=items(track(id,name,duration_ms,artists(name))),next`;
    showToast(t("toastSpotifyLoadingPlaylist"), "info");
    try {
      while (nextUrl) {
        console.log("[Spotify Load] Fetching:", nextUrl);
        let response;
        try {
          response = await fetch(nextUrl, {
            headers: { Authorization: `Bearer ${accessToken}` },
          });
          if (response.status === 401) {
            console.warn("[Spotify Load] Token expirado, refrescando...");
            const refreshed = await refreshTokenPKCE();
            if (refreshed) {
              const newAccessToken = localStorage.getItem(
                "spotify_access_token",
              );
              console.log("[Spotify Load] Reintentando fetch post-refresco...");
              response = await fetch(nextUrl, {
                headers: { Authorization: `Bearer ${newAccessToken}` },
              });
            } else {
              throw new Error("Token expirado, no se pudo refrescar.");
            }
          }
          if (!response.ok) {
            console.warn(`[Spotify Load] Fetch fallido: ${response.status}`);
            const errorData = await response.json().catch(() => ({}));
            if (response.status === 404) {
              throw new Error("Playlist no encontrada (404).");
            }
            throw new Error(
              `Error ${response.status}: ${errorData?.error?.message || response.statusText}`,
            );
          }
          const data = await response.json();
          const tracks = data.items || [];
          tracks.forEach((item) => {
            if (item.track?.id) {
              allTracks.push({
                name: `${item.track.name} - ${item.track.artists.map((a) => a.name).join(", ")}`,
                id: item.track.id,
                type: "spotify",
                title: item.track.name,
                artist: item.track.artists[0]?.name,
                durationMs: item.track.duration_ms,
              });
            }
          });
          nextUrl = data.next;
          console.log(
            `[Spotify Load] ${allTracks.length} tracks. Siguiente: ${nextUrl ? "Sí" : "No"}`,
          );
        } catch (fetchError) {
          console.error("[Spotify Load] Error durante fetch:", fetchError);
          throw fetchError;
        }
      } // Fin while
      if (allTracks.length > 0) {
        await addTracks(
          await getSpotifyPlaylistName(playlistId),
          allTracks,
        );
      } else {
        showToast(t("toastSpotifyNoTracks"), "info");
      }
    } catch (error) {
      console.error("[Spotify Load] Error final:", error);
      showToast(t("toastSpotifyLoadError", { message: error.message }), "error");
      if (error.message.includes("Token expirado")) {
        clearSpotifyTokens();
        showDisconnected();
      }
    }
  }

  // --- Transferir Playback ---
  async function transferPlayback(deviceId, shouldPlay = false) {
    console.log(
      `[Spotify Play] Transfiriendo a device ID: ${deviceId} (play=${shouldPlay})`,
    );
    const accessToken = localStorage.getItem("spotify_access_token");
    if (!accessToken || !deviceId) {
      console.error("[Spotify Play] transferPlayback: Falta token o deviceId.");
      showToast(t("toastSpotifyInternalError"), "error");
      return false;
    }
    try {
      const response = await fetch("https://api.spotify.com/v1/me/player", {
        method: "PUT",
        body: JSON.stringify({ device_ids: [deviceId], play: shouldPlay }),
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
      });
      if (!response.ok) {
        const errData = await response
          .json()
          .catch(() => ({ error: { message: response.statusText } }));
        console.error(
          `[Spotify Play] Error transfer (${response.status}):`,
          errData,
        );
        if (response.status === 401) {
          const r = await refreshTokenPKCE();
          throw new Error(
            r ? "Token refrescado, reintenta." : "Token expirado.",
          );
        }
        if (response.status === 403) {
          throw new Error("Acción no permitida (¿Premium?).");
        }
        if (response.status === 404) {
          throw new Error("Dispositivo no encontrado.");
        }
        throw new Error(
          `Error ${response.status}: ${errData?.error?.message || "al transferir."}`,
        );
      } else {
        console.log("[Spotify Play] Transferencia exitosa.");
        return true;
      }
    } catch (error) {
      console.error("[Spotify Play] Error catch transfer:", error);
      showToast(
        t("toastSpotifyActivateError", {
          message: error.message || t("toastSpotifyActivateDefault"),
        }),
        "error",
      );
      if (error.message.includes("Token expirado")) {
        clearSpotifyTokens();
        showDisconnected();
      }
      return false;
    }
  }

  // --- Obtener Duración Track ---
  async function getSpotifyTrackDuration(trackId) {
    const accessToken = localStorage.getItem("spotify_access_token");
    if (!accessToken || !trackId) {
      console.warn("[Spotify Play] getDuration: Falta token/trackId.");
      return null;
    }
    console.log(`[Spotify Play] Obteniendo duración: ${trackId}`);
    try {
      const response = await fetch(`https://api.spotify.com/v1/tracks/${trackId}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      }); // GET /tracks/{id}
      if (!response.ok) {
        if (response.status === 401) {
          const refreshed = await refreshTokenPKCE();
          if (refreshed) {
            const newToken = localStorage.getItem("spotify_access_token");
            const retry = await fetch(`https://api.spotify.com/v1/tracks/${trackId}`, {
              headers: { Authorization: `Bearer ${newToken}` },
            });
            if (retry.ok) {
              const retryData = await retry.json();
              console.log(
                `[Spotify Play] Duración (retry): ${retryData?.duration_ms}ms`,
              );
              return retryData?.duration_ms;
            }
          } else {
            clearSpotifyTokens();
            showDisconnected();
            return null;
          }
        }
        const eD = await response.json().catch(() => ({}));
        throw new Error(
          `Err ${response.status}: ${eD?.error?.message || response.statusText}`,
        );
      }
      const trackData = await response.json();
      console.log(`[Spotify Play] Duración: ${trackData?.duration_ms}ms`);
      return trackData?.duration_ms;
    } catch (error) {
      console.error("[Spotify Play] Error getDuration:", error);
      return null;
    }
  }

  // ================================================
  // --- Lógica Central de la App (Modificada) ---
  // ================================================
  // --- Lógica Central de la App ---
  function createYoutubePlayer() {
    if (ytPlayer || !window.YT?.Player) return;
    ytPlayer = new YT.Player("youtube-player", {
      height: "100%",
      width: "100%",
      playerVars: { autoplay: 0, controls: 1, rel: 0, fs: 0, playsinline: 1 },
      events: { onError: onPlayerError, onReady: onPlayerReady },
    });
  }
  window.onYouTubeIframeAPIReady = createYoutubePlayer;
  // Si YouTube cargó antes que la app, su aviso ya pasó y no se repite
  createYoutubePlayer();

  // Espera a que YouTube esté listo; si algo falló, lo vuelve a intentar
  async function waitForYoutube(isCurrent, timeoutMs = 15000) {
    const startedAt = Date.now();
    let lastAttempt = startedAt;
    let hasNotified = false;
    while (!ytPlayerReady && isCurrent()) {
      const now = Date.now();
      if (now - startedAt > timeoutMs) return false;
      createYoutubePlayer();
      if (!hasNotified && now - startedAt > 1500) {
        hasNotified = true;
        showToast(t("toastYtNotReady"), "info");
      }
      if (now - lastAttempt > 5000) {
        lastAttempt = now;
        if (ytPlayer) {
          try {
            ytPlayer.destroy();
          } catch (e) {}
          ytPlayer = null;
        } else {
          const script = document.createElement("script");
          script.src = "https://www.youtube.com/iframe_api";
          document.head.appendChild(script);
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return ytPlayerReady;
  }

  function onPlayerReady(event) {
    ytPlayerReady = true;
  }
  function onPlayerError(event) {
    const songName = playlist[currentTrackIndex]?.name || "un video";
    showToast(t("toastTrackUnplayable", { song: songName }), "error");
    setTimeout(() => {
      if (isSessionActive) playNextTrack();
    }, 500);
  }
  function showToast(message, type = "error") {
    const maxToasts = 4;
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.textContent = message;
    while (toastContainer.children.length >= maxToasts) {
      toastContainer.firstElementChild?.remove();
    }
    toastContainer.appendChild(toast);
    setTimeout(() => toast.remove(), 5000);
  }
  const clearAllTimers = () => {
    clearTimeout(roundTimeout);
    clearTimeout(gapTimeout);
    clearTimeout(countdownStartTimeout);
    clearTimeout(fadeOutCompletionTimeout);
    clearInterval(fadeOutTimeout);
    clearTimeout(countdownTimeoutId);
    clearInterval(fadeInterval);
    clearInterval(fadeInInterval);
    clearInterval(transitionGuardInterval);
    roundTimeout = null;
    gapTimeout = null;
    countdownStartTimeout = null;
    fadeOutCompletionTimeout = null;
    fadeOutTimeout = null;
    countdownTimeoutId = null;
    fadeInterval = null;
    fadeInInterval = null;
    transitionGuardInterval = null;
    pendingNextTrackAt = null;
    gapEndTime = null;
    timersVersion += 1;
  };
  // ================================================
  // --- PLAYLISTS ---
  // ================================================
  const hasSpotifySession = () => !!localStorage.getItem("spotify_access_token");
  const trackKey = (track) =>
    `${track.type}:${track.id ?? track.dbKey ?? track.url}`;
  const findUserPlaylist = (id) => userPlaylists.find((p) => p.id === id);
  const findIncluded = (id) => includedStyles.find((s) => s.id === id);

  function getPlaylistName(id) {
    const style = findIncluded(id);
    if (style) return style.nombre[currentLang] || style.nombre.es;
    return findUserPlaylist(id)?.name || "";
  }

  // Aplica el orden y las canciones quitadas por el usuario
  function getIncludedTracks(style) {
    const edits = includedEdits[style.id];
    if (!edits) return [...style.tracks];
    const position = (track) => {
      const index = edits.orden.indexOf(trackKey(track));
      return index === -1 ? Infinity : index; // Las nuevas van al final
    };
    const originals = new Set(style.tracks.map(trackKey));
    const added = (edits.agregadas || []).filter(
      (track) => !originals.has(trackKey(track)),
    );
    return [...style.tracks, ...added]
      .filter((track) => !edits.quitadas.includes(trackKey(track)))
      .sort((a, b) => {
        const [pa, pb] = [position(a), position(b)];
        return pa === pb ? 0 : pa - pb;
      });
  }

  function store(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("[Playlists] No se pudo guardar:", error);
      showToast(t("toastSaveError"), "error");
      return false;
    }
  }

  async function selectPlaylist(id) {
    const style = findIncluded(id);
    const own = findUserPlaylist(id);
    if (!style && !own) return;
    if (isSessionActive) await endSession();
    window.Avisos.ocultarNube();
    currentPlaylistId = id;
    sessionDone = null;
    playlist = style ? getIncludedTracks(style) : [...own.tracks];
    isEditingPlaylist = false;
    store("playlist_elegida", id);
    updatePlaylistUI();
  }

  // El logo vuelve a la pantalla de entrada
  document.getElementById("home-btn").addEventListener("click", async () => {
    if (isSessionActive && !confirm(t("confirmGoHome"))) return;
    await endSession();
    window.Avisos.ocultarNube();
    currentPlaylistId = null;
    playlist = [];
    sessionDone = null;
    sessionPlan = null;
    isEditingPlaylist = false;
    updatePlaylistUI();
    window.scrollTo(0, 0);
  });

  // Guarda los cambios hechos sobre la lista que está en pantalla
  function saveCurrentPlaylist() {
    const own = findUserPlaylist(currentPlaylistId);
    if (own) {
      own.tracks = [...playlist];
      store("mis_playlists", userPlaylists);
    } else {
      const style = findIncluded(currentPlaylistId);
      if (!style) return;
      const orden = playlist.map(trackKey);
      const originals = style.tracks.map(trackKey);
      includedEdits[style.id] = {
        orden,
        quitadas: originals.filter((k) => !orden.includes(k)),
        agregadas: playlist.filter((track) => !originals.includes(trackKey(track))),
      };
      store("incluidas_editadas", includedEdits);
    }
    updatePlaylistUI();
  }

  // Borra del dispositivo los audios que ya no usa ninguna playlist
  function deleteUnusedFiles(tracks) {
    const inUse = new Set(
      [
        ...userPlaylists.map((p) => p.tracks),
        ...Object.values(includedEdits).map((edits) => edits.agregadas || []),
      ].flatMap((list) => list.map((track) => track.dbKey)),
    );
    tracks.forEach(({ dbKey }) => {
      if (dbKey !== undefined && !inUse.has(dbKey))
        db.mp3Files.delete(dbKey).catch((error) => console.error(error));
    });
  }

  function moveTrack(from, to) {
    if (isSessionActive || to < 0 || to >= playlist.length) return;
    const [track] = playlist.splice(from, 1);
    playlist.splice(to, 0, track);
    saveCurrentPlaylist();
  }

  function removeTrack(index) {
    if (isSessionActive) return;
    const removed = playlist.splice(index, 1);
    saveCurrentPlaylist();
    deleteUnusedFiles(removed);
  }

  // Crea una playlist, o suma los temas a la que se está editando
  async function addTracks(suggestedName, tracks) {
    if (isSessionActive) await endSession();
    let target = findUserPlaylist(addTargetId);
    const style = findIncluded(addTargetId);
    if (style) {
      const current = getIncludedTracks(style);
      const existing = new Set(current.map(trackKey));
      await selectPlaylist(style.id);
      playlist = [
        ...current,
        ...tracks.filter((track) => !existing.has(trackKey(track))),
      ];
      saveCurrentPlaylist();
      closeModal();
      showToast(t("toastPlaylistReady", { name: getPlaylistName(style.id) }), "success");
      return;
    }
    if (target) {
      const existing = new Set(target.tracks.map(trackKey));
      target.tracks.push(
        ...tracks.filter((track) => !existing.has(trackKey(track))),
      );
    } else {
      target = {
        id: `u${Date.now()}`,
        name:
          playlistNameField.value.trim() ||
          suggestedName ||
          t("defaultPlaylistName", { count: userPlaylists.length + 1 }),
        tracks,
      };
      userPlaylists.push(target);
    }
    store("mis_playlists", userPlaylists);
    await selectPlaylist(target.id);
    closeModal();
    showToast(t("toastPlaylistReady", { name: target.name }), "success");
  }

  // --- Ventana "Elegir playlist" ---
  const getCassetteColor = (id) =>
    window.Radio.colorDe(
      id,
      userPlaylists.findIndex((p) => p.id === id),
    );
  function renderPlaylistChooser() {
    const lastId = readStored("playlist_elegida", null);
    const makeOption = (name, color, detail, onClick) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "playlist-option";
      button.innerHTML = window.Radio.cassette(name, color);
      button.setAttribute("aria-label", `${name}, ${detail.replace("\n", ", ")}`);
      detail.split("\n").forEach((line) => {
        const small = document.createElement("small");
        small.textContent = line;
        button.appendChild(small);
      });
      button.addEventListener("click", onClick);
      return button;
    };
    // Los cassettes propios suman los tres puntos; con el clic derecho (o
    // manteniendo apretado en Android) se abre lo mismo
    const withOptions = (button, id) => {
      const wrapper = document.createElement("div");
      wrapper.className = "own-cassette";
      const dots = document.createElement("button");
      dots.type = "button";
      dots.className = "options-btn";
      dots.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="4" cy="12" r="2.6"/><circle cx="12" cy="12" r="2.6"/><circle cx="20" cy="12" r="2.6"/></svg>';
      dots.setAttribute(
        "aria-label",
        t("playlistOptions", { name: getPlaylistName(id) }),
      );
      dots.addEventListener("click", () => openPlaylistOptions(id, true));
      wrapper.addEventListener("contextmenu", (e) => {
        e.preventDefault();
        openPlaylistOptions(id, true);
      });
      wrapper.append(button, dots);
      return wrapper;
    };
    const fill = (containerId, items) => {
      const container = document.getElementById(containerId);
      container.innerHTML = "";
      items.forEach(({ id, count }) => {
        const songs = t(count === 1 ? "songCountOne" : "songCount", { count });
        const button = makeOption(
          getPlaylistName(id),
          getCassetteColor(id),
          id === lastId ? `${songs}\n${t("lastUsed")}` : songs,
          async () => {
            if (id !== currentPlaylistId || sessionDone) await selectPlaylist(id);
            closeModal();
          },
        );
        button.classList.toggle("active", id === currentPlaylistId);
        container.appendChild(
          findUserPlaylist(id) ? withOptions(button, id) : button,
        );
      });
      return container;
    };
    fill(
      "playlist-options",
      includedStyles.map((style) => ({
        id: style.id,
        count: getIncludedTracks(style).length,
      })),
    );
    const container = fill(
      "own-options",
      userPlaylists.map(({ id, tracks }) => ({ id, count: tracks.length })),
    );
    const firstOwn = container.firstChild;
    // Los cassettes punteados suman una playlist propia
    const addBlank = (id, label, detailKey, source) => {
      const blank = makeOption(label, null, t(detailKey), () =>
        openAddModal(null, source),
      );
      blank.id = id;
      blank.classList.add("blank");
      container.insertBefore(blank, firstOwn); // Van antes que las propias
    };
    addBlank("add-playlist-btn", "+ YouTube", "addFromLink", "youtube");
    addBlank("add-files-btn", "+ MP3", "addFromFiles", "files");
    // Spotify solo aparece como cassette para quien ya conectó su cuenta
    const hasSpotify = hasSpotifySession();
    if (hasSpotify)
      addBlank("add-spotify-btn", "+ Spotify", "addFromLink", "spotify");
    document.getElementById("use-spotify-btn").hidden = hasSpotify;
  }

  // --- Ventana "Agregar playlist" ---
  const playlistNameField = document.getElementById("playlist-name");
  const sourceTabs = document.querySelectorAll("[data-source-tab]");

  let addSource = "youtube";
  function showSourceTab(source) {
    addSource = source;
    sourceTabs.forEach((tab) =>
      tab.classList.toggle("active", tab.dataset.sourceTab === source),
    );
    document.querySelectorAll("[data-source-pane]").forEach((pane) => {
      pane.style.display = pane.dataset.sourcePane === source ? "" : "none";
    });
  }
  sourceTabs.forEach((tab) =>
    tab.addEventListener("click", () => showSourceTab(tab.dataset.sourceTab)),
  );

  function openAddModal(targetId, source = "youtube") {
    addTargetId = targetId;
    playlistNameField.value = "";
    hideYoutubeNotice();
    youtubeHelp.open = false;
    showSourceTab(source);
    refreshPlaylistTexts();
    openModal("agregar-modal");
  }

  function refreshPlaylistTexts() {
    const isExtending = !!getPlaylistName(addTargetId);
    const hasSpotify = hasSpotifySession();
    // Al crear, el cassette tocado ya dice de dónde sale la música;
    // al sumar canciones a una playlist, se elige acá
    const titleKey = {
      youtube: "addTitleYoutube",
      files: "addTitleFiles",
      spotify: hasSpotify ? "addTitleSpotify" : "connectSpotify",
    }[addSource];
    document.getElementById("add-modal-title").textContent = isExtending
      ? t("addSongsTo", { name: getPlaylistName(addTargetId) })
      : t(titleKey);
    document.getElementById("source-tabs").hidden = !isExtending;
    document.getElementById("youtube-intro").hidden = isExtending;
    document.querySelector('[data-source-tab="spotify"]').hidden = !hasSpotify;
    document.querySelector('label[for="youtube-url"]').textContent = t(
      isExtending ? "youtubeUrlSongs" : "youtubeUrl",
    );
    document.getElementById("playlist-name-group").hidden =
      isExtending || (addSource === "spotify" && !hasSpotify);
    renderPlaylistChooser();
  }

  document
    .getElementById("use-spotify-btn")
    .addEventListener("click", () => openAddModal(null, "spotify"));
  document.querySelectorAll(".choose-playlist").forEach((btn) =>
    btn.addEventListener("click", () => {
      renderPlaylistChooser();
      openModal("elegir-modal");
    }),
  );

  // --- Edición de la playlist en pantalla ---
  const editPlaylistBtn = document.getElementById("edit-playlist-btn");
  editPlaylistBtn.addEventListener("click", () => {
    isEditingPlaylist = !isEditingPlaylist;
    updatePlaylistUI();
  });
  document
    .getElementById("add-songs-btn")
    .addEventListener("click", () => openAddModal(currentPlaylistId));
  // Nombre, canciones y borrado de una playlist propia. Se abre desde su
  // cassette (y al terminar vuelve ahí) o desde la lista de canciones
  let optionsId = null;
  let optionsFromChooser = false;
  function openPlaylistOptions(id, fromChooser = false) {
    const own = findUserPlaylist(id);
    if (!own) return;
    optionsId = id;
    optionsFromChooser = fromChooser;
    document.getElementById("rename-field").value = own.name;
    openModal("opciones-modal");
  }
  function leavePlaylistOptions() {
    updatePlaylistUI();
    if (!optionsFromChooser) return closeModal();
    renderPlaylistChooser();
    openModal("elegir-modal");
  }
  async function deletePlaylist(id) {
    const own = findUserPlaylist(id);
    if (!own || !confirm(t("confirmDeletePlaylist", { name: own.name })))
      return false;
    if (id === currentPlaylistId) {
      if (isSessionActive) await endSession();
      currentPlaylistId = null;
      playlist = [];
      sessionDone = null;
      isEditingPlaylist = false;
    }
    userPlaylists = userPlaylists.filter((p) => p !== own);
    store("mis_playlists", userPlaylists);
    deleteUnusedFiles(own.tracks);
    updatePlaylistUI();
    return true;
  }
  document.getElementById("rename-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const own = findUserPlaylist(optionsId);
    const name = document.getElementById("rename-field").value.trim();
    if (!own || !name) return;
    own.name = name;
    store("mis_playlists", userPlaylists);
    leavePlaylistOptions();
    showToast(t("toastRenamed"), "success");
  });
  document
    .getElementById("options-edit-btn")
    .addEventListener("click", async () => {
      if (optionsId !== currentPlaylistId || sessionDone)
        await selectPlaylist(optionsId);
      isEditingPlaylist = true;
      updatePlaylistUI();
      closeModal();
      const list = document.getElementById("track-list");
      list.open = true;
      list.scrollIntoView({ block: "start" });
    });
  document
    .getElementById("options-delete-btn")
    .addEventListener("click", async () => {
      if (await deletePlaylist(optionsId)) leavePlaylistOptions();
    });
  document
    .getElementById("rename-playlist-btn")
    .addEventListener("click", () => openPlaylistOptions(currentPlaylistId));
  document
    .getElementById("delete-playlist-btn")
    .addEventListener("click", () => deletePlaylist(currentPlaylistId));
  document
    .getElementById("restore-playlist-btn")
    .addEventListener("click", () => {
      const added = includedEdits[currentPlaylistId]?.agregadas || [];
      if (added.length > 0 && !confirm(t("confirmRestore"))) return;
      delete includedEdits[currentPlaylistId];
      store("incluidas_editadas", includedEdits);
      playlist = getIncludedTracks(findIncluded(currentPlaylistId));
      updatePlaylistUI();
      deleteUnusedFiles(added);
    });

  // --- Archivos de este dispositivo ---
  const toDeviceTrack = ({ id, name }) => ({
    name: name.replace(/\.[a-z0-9]{2,5}$/i, ""),
    type: "mp3",
    dbKey: id,
  });
  const isAudioFile = (file) =>
    file.type.startsWith("audio/") ||
    /\.(mp3|m4a|aac|wav|ogg|oga|opus|flac)$/i.test(file.name);

  addMp3Input.addEventListener("change", async (e) => {
    const files = [...e.target.files];
    e.target.value = ""; // Permite volver a elegir el mismo archivo
    if (files.length === 0) return;
    await playlistsReady;
    showToast(t("toastMp3Saving"), "info");
    // Pide al navegador que no borre los temas si falta espacio
    navigator.storage?.persist?.().catch(() => {});
    const tracks = [];
    try {
      for (const file of files) {
        if (!isAudioFile(file)) {
          showToast(t("toastUnsupportedFile", { name: file.name }), "error");
          continue;
        }
        const sameName = await db.mp3Files
          .where("name")
          .equals(file.name)
          .toArray();
        const saved = sameName.find((record) => record.file?.size === file.size);
        const id = saved
          ? saved.id
          : await db.mp3Files.add({ name: file.name, file });
        tracks.push(toDeviceTrack({ id, name: file.name }));
      }
    } catch (error) {
      console.error("[Dispositivo] Error al guardar los temas:", error);
      showToast(t("toastMp3SaveError"), "error");
    }
    if (tracks.length > 0) await addTracks(t("defaultFilesName"), tracks);
  });

  // --- Carga inicial ---
  async function loadIncludedCatalog() {
    const savedKey = "musica_incluida_lista";
    let catalog = null;
    try {
      const response = await fetch("musica/lista.json", { cache: "no-cache" });
      if (!response.ok) throw new Error(`Error ${response.status}`);
      catalog = await response.json();
      localStorage.setItem(savedKey, JSON.stringify(catalog));
    } catch (e) {
      catalog = readStored(savedKey, null); // Sin conexión: la última conocida
    }
    includedStyles = (catalog?.estilos || [])
      .filter((style) => style.temas?.length)
      .map((style) => ({
        ...style,
        tracks: style.temas.map((tema) => ({
          name: tema.autor ? `${tema.autor} - ${tema.titulo}` : tema.titulo,
          ...(tema.youtube
            ? { type: "youtube", id: tema.youtube }
            : {
                type: "mp3",
                url: `musica/${encodeURIComponent(tema.archivo)}`,
              }),
        })),
      }));
  }

  // Los archivos agregados antes de que existieran las playlists
  async function migrateDeviceFiles() {
    if (localStorage.getItem("mis_playlists")) return;
    try {
      const tracks = [];
      await db.mp3Files.each((record) => tracks.push(toDeviceTrack(record)));
      if (tracks.length > 0)
        userPlaylists.push({
          id: `u${Date.now()}`,
          name: t("defaultFilesName"),
          tracks,
        });
      // Se guarda aunque quede vacía: así la migración corre una sola vez
      store("mis_playlists", userPlaylists);
    } catch (error) {
      console.error("[Dispositivo] No se pudieron leer los temas:", error);
    }
  }

  const playlistsReady = (async () => {
    await Promise.all([migrateDeviceFiles(), loadIncludedCatalog()]);
    refreshPlaylistTexts();
  })();

  // --- Pedido de acceso a Spotify (Netlify Forms) ---
  const accessForm = document.getElementById("access-form");
  if (accessForm) {
    accessForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const submitBtn = accessForm.querySelector("[type=submit]");
      submitBtn.disabled = true;
      try {
        const response = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(new FormData(accessForm)).toString(),
        });
        if (!response.ok) throw new Error(`Error ${response.status}`);
        accessForm.reset();
        closeModal();
        showToast(t("toastAccessSent"), "success");
      } catch (error) {
        console.error("[Acceso] No se pudo enviar el pedido:", error);
        showToast(t("toastAccessError"), "error");
      }
      submitBtn.disabled = false;
    });
  }

  // --- Agregar desde YouTube ---
  async function fetchYoutube(resource, params) {
    const query = new URLSearchParams({
      part: "snippet",
      key: YOUTUBE_API_KEY,
      ...params,
    });
    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/${resource}?${query}`,
    );
    const data = await response.json();
    if (data.error) {
      const error = new Error(data.error.message);
      error.code = data.error.code;
      error.reason = data.error.errors?.[0]?.reason;
      throw error;
    }
    return data;
  }

  // Explica qué tiene de raro el link y abre los pasos para encontrar el correcto
  const youtubeNotice = document.getElementById("youtube-aviso");
  const youtubeAnywayBtn = document.getElementById("youtube-igual-btn");
  const youtubeHelp = document.getElementById("youtube-ayuda");
  function showYoutubeNotice(key, canAddVideo = false) {
    youtubeNotice.firstElementChild.textContent = t(key);
    youtubeAnywayBtn.hidden = !canAddVideo;
    youtubeNotice.hidden = false;
    youtubeHelp.open = true;
  }
  const hideYoutubeNotice = () => (youtubeNotice.hidden = true);
  document
    .getElementById("youtube-url")
    .addEventListener("input", hideYoutubeNotice);
  youtubeAnywayBtn.addEventListener("click", () => loadFromYoutube(true));
  document.getElementById("youtube-form").addEventListener("submit", (e) => {
    e.preventDefault();
    loadFromYoutube();
  });

  async function loadFromYoutube(onlyVideo = false) {
    const field = document.getElementById("youtube-url");
    hideYoutubeNotice();
    const videoId = extractVideoID(field.value);
    const playlistId = onlyVideo ? null : extractPlaylistID(field.value);
    if (!videoId && !playlistId) return showYoutubeNotice("ytNoEs");
    // Al sumar temas a una playlist que ya existe, un video suelto está bien
    if (!playlistId && !onlyVideo && !getPlaylistName(addTargetId)) {
      return showYoutubeNotice("ytUnVideo", true);
    }
    showToast(t("toastYoutubeLoading"), "info");
    addYoutubeBtn.disabled = true;
    try {
      const tracks = [];
      let name = null;
      if (playlistId) {
        let pageToken = "";
        do {
          const data = await fetchYoutube("playlistItems", {
            maxResults: 50,
            playlistId,
            pageToken,
          });
          data.items.forEach(({ snippet }) => {
            if (
              snippet.resourceId.videoId &&
              snippet.title !== "Private video" &&
              snippet.title !== "Deleted video"
            ) {
              tracks.push({
                name: snippet.title,
                id: snippet.resourceId.videoId,
                type: "youtube",
              });
            }
          });
          pageToken = data.nextPageToken;
        } while (pageToken);
        name = await fetchYoutube("playlists", { id: playlistId })
          .then((data) => data.items?.[0]?.snippet.title)
          .catch(() => null);
      } else {
        const data = await fetchYoutube("videos", { id: videoId });
        if (!data.items?.length) {
          showYoutubeNotice("ytLinkRoto");
          addYoutubeBtn.disabled = false;
          return;
        }
        name = data.items[0].snippet.title;
        tracks.push({ name, id: videoId, type: "youtube" });
      }
      if (tracks.length === 0) {
        showYoutubeNotice("ytVacia");
        addYoutubeBtn.disabled = false;
        return;
      }
      field.value = "";
      await playlistsReady;
      await addTracks(name, tracks);
    } catch (error) {
      console.error(error);
      const isClosed = error.code === 404 || /^playlist/.test(error.reason);
      if (playlistId && isClosed) {
        // Los Mix automáticos tienen un link que empieza con RD
        const key = /^RD/.test(playlistId) ? "ytMix" : "ytPrivada";
        showYoutubeNotice(key, !!videoId);
      } else if (error.code === 400 && error.reason === "invalid") {
        showYoutubeNotice("ytLinkRoto");
      } else if (/quota|limit/i.test(error.reason)) {
        showToast(t("ytLimite"), "error");
      } else if (error.code === 403) {
        showToast(t("ytDireccion"), "error");
      } else if (error instanceof TypeError && !error.code) {
        showToast(t("ytSinConexion"), "error");
      } else {
        showToast(t("toastYoutubeLoadError"), "error");
      }
    }
    addYoutubeBtn.disabled = false;
  }
  function extractVideoID(url) {
    const regExp =
      /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|live\/|watch\?v=|\&v=)([^#\&\?\s]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  }
  function extractPlaylistID(url) {
    // Solo los caracteres del código: al pegar puede venir un espacio al final
    const regExp = /[&?]list=([\w-]+)/i;
    const match = url.match(regExp);
    return match ? match[1] : null;
  }
  function getPlaylistDisplayOrder() {
    if (
      isSessionActive &&
      sessionConfig.order === "random" &&
      playbackOrder.length === playlist.length
    ) {
      return playbackOrder;
    }
    return playlist.map((_, index) => index);
  }
  function formatSessionTime(totalMs) {
    const totalSeconds = Math.floor(totalMs / 1000);
    const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const seconds = String(totalSeconds % 60).padStart(2, "0");
    return `${minutes}:${seconds}`;
  }
  function updateSessionTimerDisplay() {
    if (!sessionTimer) return;
    const elapsed =
      sessionStartTimestamp != null
        ? sessionElapsedMs + (Date.now() - sessionStartTimestamp)
        : sessionElapsedMs;
    sessionTimer.textContent = formatSessionTime(elapsed);
  }
  function startSessionTimer() {
    if (sessionTimerInterval) return;
    sessionStartTimestamp = Date.now();
    updateSessionTimerDisplay();
    sessionTimerInterval = setInterval(updateSessionTimerDisplay, 1000);
  }
  function stopSessionTimer() {
    if (sessionTimerInterval) {
      clearInterval(sessionTimerInterval);
      sessionTimerInterval = null;
    }
    if (sessionStartTimestamp != null) {
      sessionElapsedMs += Date.now() - sessionStartTimestamp;
      sessionStartTimestamp = null;
    }
    updateSessionTimerDisplay();
  }
  function resetSessionTimer() {
    if (sessionTimerInterval) {
      clearInterval(sessionTimerInterval);
      sessionTimerInterval = null;
    }
    sessionStartTimestamp = null;
    sessionElapsedMs = 0;
    updateSessionTimerDisplay();
  }
  function updatePlaylistStatus() {
    if (!playlistProgress) return;
    const total = isSessionActive ? playbackOrder.length : playlist.length;
    let playedCount = 0;
    if (isSessionActive && total > 0) {
      playedCount = Math.min(Math.max(currentOrderPosition + 1, 0), total);
    }
    playlistProgress.textContent = `${playedCount}/${total}`;
    updateSessionTimerDisplay();
  }
  function updatePlaylistUI() {
    const canEdit = isEditingPlaylist && !isSessionActive;
    playlistUl.innerHTML = "";
    getPlaylistDisplayOrder().forEach((songIndex) => {
      const song = playlist[songIndex];
      const li = document.createElement("li");
      li.dataset.index = songIndex;
      li.draggable = canEdit;
      li.classList.toggle("is-editable", canEdit);
      const isPlaying = isSessionActive && songIndex === currentTrackIndex;
      li.classList.toggle("is-playing", isPlaying);
      const nameSpan = document.createElement("span");
      nameSpan.className = "track-name";
      nameSpan.textContent = song.name;
      nameSpan.title = song.name;
      li.appendChild(nameSpan);
      if (canEdit) {
        const addButton = (text, labelKey, action, disabled = false) => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "track-btn";
          button.textContent = text;
          button.disabled = disabled;
          button.setAttribute("aria-label", `${t(labelKey)}: ${song.name}`);
          button.addEventListener("click", action);
          li.appendChild(button);
        };
        addButton("▲", "moveUp", () => moveTrack(songIndex, songIndex - 1), songIndex === 0);
        addButton("▼", "moveDown", () => moveTrack(songIndex, songIndex + 1), songIndex === playlist.length - 1);
        addButton("✖", "remove", () => removeTrack(songIndex));
      }
      playlistUl.appendChild(li);
      // Deja a la vista el tema que suena, sin mover el resto de la página
      if (isPlaying) playlistUl.scrollTop = li.offsetTop - playlistUl.offsetTop - 40;
    });
    if (playlist.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty-list";
      empty.textContent = t("emptyList");
      playlistUl.appendChild(empty);
    }

    const isOwn = !!findUserPlaylist(currentPlaylistId);
    const setVisible = (id, visible) => {
      document.getElementById(id).style.display = visible ? "" : "none";
    };
    document.getElementById("current-playlist-name").textContent =
      getPlaylistName(currentPlaylistId);
    editPlaylistBtn.textContent = t(canEdit ? "doneEditing" : "edit");
    setVisible("edit-playlist-btn", !!currentPlaylistId && !isSessionActive);
    setVisible("playlist-edit-actions", canEdit);
    setVisible("add-songs-btn", !!currentPlaylistId);
    setVisible("rename-playlist-btn", isOwn);
    setVisible("delete-playlist-btn", isOwn);
    setVisible("restore-playlist-btn", !!includedEdits[currentPlaylistId]);
    updatePlaylistStatus();
    updateView();
    updatePartnerHelper();
    prepareUpcomingStarts();
  }

  // --- Qué se ve: radio vacía, lista para empezar, sesión o sesión completa ---
  function updateView() {
    const view = isSessionActive
      ? "session"
      : sessionDone
        ? "done"
        : currentPlaylistId
          ? "ready"
          : "empty";
    document.body.dataset.view = view;
    const name = getPlaylistName(currentPlaylistId);
    if (name) window.Radio.cargar(name, getCassetteColor(currentPlaylistId));
    else window.Radio.cargar(t("emptyCassette"), null);
    if (!isSessionActive) window.Radio.avance(sessionDone ? 1 : 0);
    document.getElementById("track-list-title").textContent = t("seeSongs", {
      count: playlist.length,
    });
    if (sessionDone)
      document.getElementById("done-summary").textContent = t("doneSummary", sessionDone);
    showPlaying(isSessionActive && !isPaused);
  }

  // Se lee al lado del botón "Con alguien", solo cuando está elegido
  function updatePartnerHelper() {
    const helper = document.getElementById("partner-helper");
    helper.hidden = !sessionConfig.trainWithPartner;
    helper.textContent = t("partnerHelper", { seconds: sessionConfig.duration });
    updatePlanNote();
  }

  function showPlaying(playing) {
    const label = !isSessionActive ? "startSession" : playing ? "pause" : "play";
    playPauseBtn.dataset.playing = playing;
    playPauseBtn.setAttribute("aria-label", t(label));
    playPauseBtn.disabled = !currentPlaylistId;
    [prevBtn, nextBtn, endSessionBtn].forEach((btn) => {
      btn.disabled = !isSessionActive;
    });
  }

  // YouTube exige que el video esté a la vista mientras suena:
  // la radio suma una pantalla solo en los temas de YouTube
  function showScreen(visible) {
    document.body.classList.toggle("with-video", visible);
  }

  // --- El número grande ---
  // El aviso marca "1" cuando empieza a bajar la música, 4 s antes del final
  // del round: el número se cuenta desde ahí para coincidir con los pitidos.
  function getRoundDisplay() {
    const round = playbackOrder.length
      ? sessionConfig.trainWithPartner
        ? t("roundTurn", { n: currentOrderPosition + 1, turn: partnerSegmentIndex + 1 })
        : t("roundName", { n: currentOrderPosition + 1 })
      : "";
    const gapMs =
      gapRemainingOnPause ?? (gapEndTime !== null ? gapEndTime - Date.now() : null);
    if (gapMs !== null)
      return {
        phase: "rest",
        label: t(isPaused ? "roundPaused" : "roundRest"),
        text: Math.max(1, Math.ceil(gapMs / 1000)),
        done: 1,
      };
    if (roundEndTime === null)
      return { phase: "prepare", label: t("roundPrepare"), text: "", done: 0 };
    const leftMs =
      isPaused && timeRemainingOnPause !== null
        ? timeRemainingOnPause
        : roundEndTime - Date.now();
    const totalMs = getRoundSeconds() * 1000;
    const seconds = Math.ceil((leftMs - 100) / 1000) - ROUND_CLOSING_SECONDS;
    const turns = sessionConfig.trainWithPartner ? 2 : 1;
    const done = (partnerSegmentIndex + 1 - Math.max(0, leftMs) / totalMs) / turns;
    if (seconds < 1)
      return { phase: "end", label: round, text: t("wordEnd"), done };
    const isFinal = seconds <= 5;
    const isEntering = totalMs - leftMs < ROUND_ENTRY_SECONDS * 1000;
    return {
      phase: isFinal ? "final" : "round",
      label: isPaused ? t("roundPaused") : isFinal ? t("roundFinal") : round,
      text: isEntering
        ? t(partnerSegmentIndex === 1 ? "wordSwitch" : "wordGo")
        : seconds,
      done,
    };
  }

  function drawRoundClock() {
    if (!isSessionActive) return;
    const { phase, label, text, done } = getRoundDisplay();
    if (roundLabel.textContent !== label) roundLabel.textContent = label;
    if (countdownDisplay.textContent !== String(text)) {
      countdownDisplay.textContent = text;
      countdownDisplay.classList.toggle("is-word", typeof text === "string");
    }
    document.body.dataset.phase = phase;
    window.Radio.avance((currentOrderPosition + done) / playbackOrder.length);
    window.Radio.sonando(!isPaused && ["round", "final", "end"].includes(phase));
  }
  function startRoundClock() {
    clearInterval(roundClockInterval);
    roundClockInterval = setInterval(drawRoundClock, 100);
    drawRoundClock();
  }
  function stopRoundClock() {
    clearInterval(roundClockInterval);
    roundClockInterval = null;
    delete document.body.dataset.phase;
    window.Radio.sonando(false);
  }

  function initializeApp() {
    setLanguage(currentLang); // También dibuja la playlist
  }

  const requestWakeLock = async (showNotification = true) => {
    if ("wakeLock" in navigator) {
      try {
        wakeLock = await navigator.wakeLock.request("screen");
        if (showNotification)
          showToast(t("toastWakeLock"), "info");
      } catch (err) {
        console.error(`${err.name}, ${err.message}`);
      }
    } else {
      console.log("Wake Lock no es soportado.");
    }
  };

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      if (isSessionActive) requestWakeLock(false);
      stopSpotifyKeepAlive();
      if (isSpotifySessionActive() && !isPaused) {
        keepSpotifyPlaybackActive("visible");
      }
    } else if (isSpotifySessionActive() && !isPaused) {
      keepSpotifyPlaybackActive("hidden");
      startSpotifyKeepAlive();
    }
  });

  startSessionBtn.addEventListener("click", () => {
    if (playlist.length === 0) {
      showToast(t("toastAddSongs"));
      return;
    }
    if (playlist.some((s) => s.type === "youtube") && !hasShownYoutubeWarning) {
      showToast(t("toastYoutubeWarning"), "info");
      hasShownYoutubeWarning = true;
    }
    if (playlist.some((s) => s.type === "mp3")) unlockAudio();
    requestWakeLock();
    window.Avisos.ocultarNube();
    isSessionActive = true;
    isPaused = false;
    createPlaybackOrder();
    if (playbackOrder.length === 0) {
      showToast(t("toastNoSongsAvailable"), "error");
      endSession();
      return;
    }
    currentOrderPosition = 0;
    const firstIndex = playbackOrder[0] ?? 0;
    currentTrackIndex = firstIndex;
    resetSessionTimer();
    startSessionTimer();
    sessionDone = null;
    startRoundClock();
    playTrack(firstIndex);
    window.scrollTo(0, 0);
  });
  //PASO III
  async function playTrack(index) {
    console.log(`[App Logic] playTrack(${index})`);
    gapRemainingOnPause = null;
    roundEndTime = null;
    audioRequest += 1;
    clearAllTimers(); // Limpiar timers anteriores

    // Pausar reproductores activos ANTES de empezar el nuevo
    if (audio.duration > 0 && !audio.paused) {
      try {
        audio.pause();
      } catch (e) {}
    }
    if (
      ytPlayerReady &&
      ytPlayer.getPlayerState &&
      ytPlayer.getPlayerState() === YT.PlayerState.PLAYING
    ) {
      try {
        ytPlayer.pauseVideo();
      } catch (e) {}
    }
    if (spotifyPlayer) {
      try {
        await spotifyPlayer.pause();
        console.log("[Spotify Play] Pausado vía playTrack.");
      } catch (e) {}
    }

    // Verificar fin de sesión
    if (index == null || index >= playlist.length || !isSessionActive) {
      console.log("[App Logic] Fin de playlist o sesión inactiva.");
      await endSession();
      return;
    }

    currentTrackIndex = index;
    const orderPos = playbackOrder.indexOf(index);
    if (orderPos !== -1) currentOrderPosition = orderPos;
    partnerSegmentIndex = 0;
    currentRoundOptions = null;
    const song = playlist[index];
    updatePlaylistUI();
    console.log(
      `[App Logic] Reproduciendo [${index}]: ${song.name} (${song.type})`,
    );
    if (currentSongTitle) currentSongTitle.textContent = song.name;

    // Actualizar UI
    // YouTube exige que el video esté a la vista mientras suena
    showScreen(song.type === "youtube");

    if (song.type === "spotify" && document.visibilityState !== "visible") {
      startSpotifyKeepAlive();
    } else {
      stopSpotifyKeepAlive();
    }

    // Reproducir según tipo
    try {
      if (song.type === "mp3") {
        await playAudioTrack(song);
      } else if (song.type === "youtube") {
        const request = audioRequest;
        const isCurrent = () => isSessionActive && request === audioRequest;
        const ready = await waitForYoutube(isCurrent);
        if (!isCurrent()) return;
        if (ready) playYoutube(song);
        else {
          showToast(t("toastYtUnavailable"), "error");
          await endSession();
        }
      } else if (song.type === "spotify") {
        // <--- AÑADIR ESTE CASO
        console.log("[App Logic] Llamando a playSpotifyTrack...");
        await playSpotifyTrack(song); // <-- Llamar a la función de Spotify
      } else {
        console.warn(`[App Logic] Tipo desconocido (${song.type}), saltando.`);
        showToast(t("toastUnsupportedFile", { name: song.name }), "warning");
        setTimeout(() => {
          if (isSessionActive) playNextTrack();
        }, 500); // Saltar
      }
    } catch (error) {
      console.error(`[App Logic] Error GRANDE iniciando ${song.name}:`, error);
      showToast(t("toastStartError", { name: song.name }), "error");
      clearAllTimers();
      setTimeout(() => {
        if (isSessionActive) playNextTrack();
      }, 500); // Saltar en caso de error grave
    }
  }

  function isSpotifySessionActive() {
    const currentSong = playlist[currentTrackIndex];
    return isSessionActive && currentSong?.type === "spotify";
  }

  async function keepSpotifyPlaybackActive(reason = "unknown") {
    if (!isSpotifySessionActive() || isPaused || gapEndTime !== null) return;
    const accessToken = localStorage.getItem("spotify_access_token");
    if (!accessToken) return;
    let playerState = null;
    if (spotifyPlayer && typeof spotifyPlayer.getCurrentState === "function") {
      try {
        playerState = await spotifyPlayer.getCurrentState();
      } catch (e) {
        console.warn("[Spotify KeepAlive] Error obteniendo estado:", e);
      }
    }
    if (playerState && !playerState.paused) {
      console.log(
        `[Spotify KeepAlive] Reproducción activa, sin intervención (${reason}).`,
      );
      return;
    }
    if (!spotifyDeviceId) {
      initializeSpotifyPlayer(accessToken);
      await waitForSpotifyDevice(3000);
    }
    if (!spotifyDeviceId) return;
    console.log(`[Spotify KeepAlive] Manteniendo reproducción (${reason}).`);
    await transferPlayback(spotifyDeviceId, true);
    if (
      spotifyPlayer &&
      typeof spotifyPlayer.resume === "function" &&
      (!playerState || playerState.paused)
    ) {
      try {
        await spotifyPlayer.resume();
      } catch (e) {
        console.warn("[Spotify KeepAlive] Error reanudando:", e);
      }
    }
  }

  function startSpotifyKeepAlive() {
    if (spotifyKeepAliveInterval) return;
    if (document.visibilityState === "visible") return;
    spotifyKeepAliveInterval = setInterval(() => {
      keepSpotifyPlaybackActive("interval");
    }, 25000);
  }

  function stopSpotifyKeepAlive() {
    if (!spotifyKeepAliveInterval) return;
    clearInterval(spotifyKeepAliveInterval);
    spotifyKeepAliveInterval = null;
  }
  // De dónde sale el audio: archivo del dispositivo, copia guardada o descarga
  async function getAudioSource(song) {
    if (song.dbKey !== undefined) {
      const record = await db.mp3Files.get(song.dbKey);
      return record ? record.file : null;
    }
    try {
      const cache = await caches.open(INCLUDED_CACHE);
      const saved = await cache.match(song.url);
      if (saved) return await saved.blob();
    } catch (e) {} // Sin caché disponible: se reproduce directo
    return song.url;
  }

  async function playAudioTrack(song) {
    const request = audioRequest;
    const isCurrent = () => isSessionActive && request === audioRequest;
    const skip = (messageKey) => {
      if (!isCurrent()) return;
      audio.oncanplay = null;
      audio.onerror = null;
      showToast(t(messageKey, { name: song.name }), "error");
      setTimeout(() => {
        if (isCurrent()) playNextTrack();
      }, 500);
    };

    let source = null;
    try {
      source = await getAudioSource(song);
    } catch (error) {
      console.error("[Audio] Error leyendo el tema:", error);
    }
    if (!isCurrent()) return;
    if (!source) {
      skip("toastMp3NotFound");
      return;
    }

    if (audioObjectUrl) URL.revokeObjectURL(audioObjectUrl);
    audioObjectUrl =
      typeof source === "string" ? null : URL.createObjectURL(source);
    audio.onloadedmetadata = () => {
      if (!isCurrent()) return;
      const total = Number.isFinite(audio.duration) ? audio.duration : null;
      audio.currentTime = calculateStartTime(total);
    };
    audio.oncanplay = () => {
      audio.oncanplay = null;
      if (!isCurrent()) return;
      audio.volume = 0;
      audio.play().catch((error) => {
        if (!isCurrent() || error.name === "AbortError") return;
        console.error("[Audio] No se pudo reproducir:", error);
        if (error.name === "NotAllowedError") {
          showToast(t("toastAudioBlocked"), "error");
          endSession();
        } else {
          skip("toastMp3PlayError");
        }
      });
      showPlaying(true);
      isPaused = false;
      startTrackTimers();
    };
    audio.onerror = () => {
      clearAllTimers();
      skip("toastMp3PlayError");
    };
    audio.preload = "auto";
    audio.src = audioObjectUrl || source;
    audio.load();
    saveUpcomingIncludedTracks();
  }

  // El iPhone solo deja sonar un reproductor que arrancó con un toque
  function unlockAudio() {
    audio.onloadedmetadata = null;
    audio.oncanplay = null;
    audio.onerror = null;
    audio.src =
      "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
    audio.play().catch(() => {});
  }

  // --- Música incluida ---
  // Cada tema se descarga una sola vez y queda guardado en el dispositivo
  let isSavingIncluded = false;
  async function saveUpcomingIncludedTracks() {
    if (isSavingIncluded || !isSessionActive || !window.caches) return;
    isSavingIncluded = true;
    try {
      const cache = await caches.open(INCLUDED_CACHE);
      const upcoming = playbackOrder
        .slice(currentOrderPosition + 1, currentOrderPosition + 3)
        .map((index) => playlist[index]?.url)
        .filter(Boolean);
      for (const url of upcoming) {
        if (!(await cache.match(url))) await cache.add(url);
      }
    } catch (e) {
      console.warn("[Música incluida] No se pudo guardar un tema:", e);
    }
    isSavingIncluded = false;
  }

  async function playSpotifyTrack(song) {
    const accessToken = localStorage.getItem("spotify_access_token");
    if (!accessToken) {
      showToast(t("toastSpotifyNotReady"), "error");
      console.error("[Spotify Play] playSpotifyTrack: Falta token.");
      setTimeout(() => {
        if (isSessionActive) playNextTrack();
      }, 1500);
      return;
    }

    if (!spotifyDeviceId) {
      console.warn(
        "[Spotify Play] Device ID no disponible. Esperando ready del SDK...",
      );
      initializeSpotifyPlayer(accessToken);
      const readyDeviceId = await waitForSpotifyDevice();
      if (!readyDeviceId) {
        showToast(t("toastSpotifyStarting"), "error");
        setTimeout(() => {
          if (isSessionActive) playNextTrack();
        }, 1500);
        return;
      }
    }

    const deviceId = spotifyDeviceId || null;
    if (!deviceId) {
      showToast(t("toastSpotifyNoDevice"), "error");
      setTimeout(() => {
        if (isSessionActive) playNextTrack();
      }, 1500);
      return;
    }
    console.log(
      `[Spotify Play] Intentando play API: ${song.id} en ${deviceId}`,
    );

    try {
      console.log("[Spotify Play] Transfiriendo playback (pre-play)...");
      const transferred = await transferPlayback(deviceId);
      if (!transferred) {
        setTimeout(() => {
          if (isSessionActive) playNextTrack();
        }, 500);
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 200));

      const durationMs =
        song.durationMs || (await getSpotifyTrackDuration(song.id));
      const startTimeSec = calculateStartTime(
        durationMs ? durationMs / 1000 : null,
      );
      console.log(
        `[Spotify Play] Duración API: ${durationMs}ms, StartTime: ${startTimeSec}s`,
      );
      console.log(
        `[Spotify Play] IDs a usar -> Device: ${deviceId}, Track ID: ${song.id}`,
      );
      if (!song || !song.id) {
        throw new Error("ID de canción inválida o no encontrada."); // Error si falta ID
      }
      // Aumentar ligeramente la pausa post-transferencia
      console.log("[Spotify Play] Pausa extra (300ms) post-transferencia...");
      await new Promise((resolve) => setTimeout(resolve, 300)); // Era 200ms, probamos 300ms
      console.log("[Spotify Play] Llamando a API PUT /play...");

      const response = await fetch(
        `https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(
          deviceId,
        )}`,
        {
          method: "PUT",
          body: JSON.stringify({
            uris: [`spotify:track:${song.id}`],
            position_ms: Math.max(0, Math.round(startTimeSec * 1000)),
          }),
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
        },
      );

      if (!response.ok) {
        const errorData = await response
          .json()
          .catch(() => ({ error: { message: response.statusText } }));
        console.error("[Spotify Play] Error API Play:", errorData);
        if (response.status === 403) {
          throw new Error("Se requiere Premium o acción restringida.");
        }
        if (response.status === 404) {
          throw new Error("Dispositivo no encontrado/activo.");
        }
        if (response.status === 401) {
          console.warn("[Spotify Play] Token inválido en Play, refrescando...");
          const refreshed = await refreshTokenPKCE();
          if (refreshed) {
            console.log(
              "[Spotify Play] Token refrescado, reintentando playTrack...",
            );
            return playTrack(currentTrackIndex);
          } // Reintentar la misma canción
          else {
            throw new Error("Token expirado y no se pudo refrescar.");
          }
        }
        throw new Error(
          `Error API Play (${response.status}): ${errorData?.error?.message || "Desconocido"}`,
        );
      }

      console.log("[Spotify Play] Llamada API Play exitosa.");
      isPaused = false;
      showPlaying(true);
      startTrackTimers(durationMs ? durationMs / 1000 : null); // Pasar duración real a timers
    } catch (error) {
      console.error("[Spotify Play] Error GRANDE en playSpotifyTrack:", error);
      showToast(
        t("toastSpotifyPlaybackSkip", { message: error.message }),
        "error",
      );
      if (spotifyPlayer) {
        try {
          await spotifyPlayer.pause();
        } catch (e) {}
      }
      isPaused = true;
      showPlaying(false);
      clearAllTimers();
      setTimeout(() => {
        if (isSessionActive) playNextTrack();
      }, 500);
    }
  }
  function playYoutube(song) {
    //PASO IV PEGAR ANTES
    let hasStarted = false;
    const stateChangeHandler = (event) => {
      if (event.data === YT.PlayerState.PLAYING && !hasStarted) {
        hasStarted = true;
        ytPlayer.removeEventListener("onStateChange", stateChangeHandler);
        const startTime = calculateStartTime(ytPlayer.getDuration());
        ytPlayer.seekTo(startTime, true);
        ytPlayer.setVolume(0);
        fadeIn(ytPlayer);
        showPlaying(true);
        isPaused = false;
        startTrackTimers();
      }
    };
    ytPlayer.addEventListener("onStateChange", stateChangeHandler);
    ytPlayer.loadVideoById(song.id);
    ytPlayer.playVideo();
  }
  function calculateStartTime(totalDuration) {
    let startTime = 0;
    const effectiveDuration = getRequiredPlaybackDuration() + 4;
    if (!totalDuration || totalDuration < effectiveDuration) return 0;
    switch (sessionConfig.segment) {
      case "medio":
        startTime = totalDuration / 2 - getRequiredPlaybackDuration() / 2;
        break;
      case "final":
        startTime = totalDuration - effectiveDuration;
        break;
      case "azar": {
        const lastStart = totalDuration - effectiveDuration;
        const song = playlist[currentTrackIndex];
        if (window.Azar) {
          const choice = window.Azar.elegir(song, totalDuration, lastStart);
          console.log(`[Azar] ${song?.name}: ${choice.inicio}s (${choice.fuente})`);
          startTime = choice.inicio;
        } else {
          startTime = Math.random() * lastStart;
        }
        break;
      }
    }
    return Math.max(0, startTime);
  }
  function fadeIn(playerInstance) {
    // PASO V  // Puede ser 'audio', 'ytPlayer' o 'spotifyPlayer'
    console.log("[App Logic] Iniciando fadeIn...");
    clearInterval(fadeInInterval); // Limpiar anterior

    try {
      let currentVolume = 0;
      const targetVolumeAudio = 1; // Para <audio>
      const targetVolumeYT = 100; // Para YouTube Player API
      const targetVolumeSpotify = 0.5; // El volumen base del SDK
      const steps = 20; // Número de pasos para el fade
      const intervalTime = 100; // ms por paso

      if (
        playerInstance === audio &&
        typeof playerInstance.volume !== "undefined"
      ) {
        playerInstance.volume = 0; // Empezar audio en 0
        const volumeStep = targetVolumeAudio / steps;
        fadeInInterval = setInterval(() => {
          currentVolume += volumeStep;
          if (currentVolume < targetVolumeAudio) {
            playerInstance.volume = currentVolume;
          } else {
            clearInterval(fadeInInterval);
            playerInstance.volume = targetVolumeAudio;
          }
        }, intervalTime);
      } else if (
        playerInstance === ytPlayer &&
        typeof playerInstance.setVolume === "function"
      ) {
        playerInstance.setVolume(0); // Empezar YT en 0
        const volumeStep = targetVolumeYT / steps;
        fadeInInterval = setInterval(() => {
          currentVolume += volumeStep;
          if (currentVolume < targetVolumeYT) {
            playerInstance.setVolume(Math.round(currentVolume));
          } else {
            clearInterval(fadeInInterval);
            playerInstance.setVolume(targetVolumeYT);
          }
        }, intervalTime);
      } else if (
        playerInstance === spotifyPlayer &&
        typeof playerInstance.setVolume === "function"
      ) {
        // Spotify SDK usa de 0.0 a 1.0, pero ajustamos al target (0.5)
        playerInstance
          .setVolume(0)
          .then(() => {
            // Empezar Spotify en 0
            const volumeStep = targetVolumeSpotify / steps;
            fadeInInterval = setInterval(async () => {
              currentVolume += volumeStep;
              if (currentVolume < targetVolumeSpotify) {
                try {
                  await playerInstance.setVolume(currentVolume);
                } catch (e) {
                  console.warn("[Spotify FadeIn] Error setVolume", e);
                  clearInterval(fadeInInterval);
                }
              } else {
                clearInterval(fadeInInterval);
                try {
                  await playerInstance.setVolume(targetVolumeSpotify);
                } catch (e) {
                  // Asegurar target
                  console.warn("[Spotify FadeIn] Error setVolume final", e);
                }
              }
            }, intervalTime);
          })
          .catch((e) =>
            console.error("[Spotify FadeIn] Error setVolume(0)", e),
          );
      } else {
        console.warn(
          "[App Logic] fadeIn: Tipo de player no reconocido o sin control de volumen.",
        );
      }
    } catch (e) {
      console.error("[App Logic] Error GRANDE en fadeIn:", e);
      clearInterval(fadeInInterval);
    }
  }
  function startTransitionGuard() {
    if (transitionGuardInterval) return;
    transitionGuardInterval = setInterval(() => {
      if (!isSessionActive || isPaused || pendingNextTrackAt === null) return;
      if (Date.now() >= pendingNextTrackAt) {
        console.log(
          "[App Timers] Guard de transición detectó fin del gap.",
        );
        pendingNextTrackAt = null;
        clearInterval(transitionGuardInterval);
        transitionGuardInterval = null;
        if (isSessionActive) playNextTrack();
      }
    }, 1000);
  }
  function getGapSeconds() {
    // 0 es un valor válido; solo se usa 3 si el campo quedó vacío
    return Number.isFinite(sessionConfig.gap)
      ? Math.max(0, sessionConfig.gap)
      : 3;
  }
  function startGapTimer(gapMs) {
    gapEndTime = Date.now() + gapMs;
    pendingNextTrackAt = gapEndTime;
    startTransitionGuard();
    clearTimeout(gapTimeout);
    gapTimeout = setTimeout(() => {
      console.log("[App Timers] Fin del gap, siguiente track.");
      if (isSessionActive) {
        playNextTrack();
      } else {
        console.log("[App Timers] Sesión inactiva al fin del gap.");
        endSession();
      }
    }, gapMs);
  }
  function startRoundTimers(
    durationInSeconds,
    trackTotalDurationSeconds = null,
    options = {},
  ) {
    // Añadir duración total opcional
    clearAllTimers();
    const mergedOptions = {
      skipFadeOut: false,
      skipFadeIn: false,
      scheduleNextTrack: true,
      onSegmentComplete: null,
      ...options,
    };
    currentRoundOptions = mergedOptions;
    const roundDurationMs =
      (durationInSeconds || getRoundSeconds()) * 1000;
    const fadeDurationMs = Math.min(4000, roundDurationMs);
    const gapDurationMs = getGapSeconds() * 1000;

    console.log(
      `[App Timers] Iniciando round: ${roundDurationMs}ms, Fade: ${fadeDurationMs}ms, Gap: ${gapDurationMs}ms`,
    );

    // Determinar player actual
    const currentSong = playlist[currentTrackIndex];
    let currentPlayer = null;
    if (currentSong?.type === "mp3") currentPlayer = audio;
    else if (currentSong?.type === "youtube") currentPlayer = ytPlayer;
    else if (currentSong?.type === "spotify") currentPlayer = spotifyPlayer; // Usar spotifyPlayer

    // --- FADE IN ---
    if (currentPlayer) {
      if (!mergedOptions.skipFadeIn) {
        fadeIn(currentPlayer); // Llamar fadeIn con el player correcto
      }
    } else {
      console.warn(
        "[App Timers] startRoundTimers: No se pudo determinar currentPlayer para fadeIn.",
      );
    }

    roundEndTime = Date.now() + roundDurationMs;
    timeRemainingOnPause = null;
    if (mergedOptions.scheduleNextTrack) {
      pendingNextTrackAt = roundEndTime + gapDurationMs;
      startTransitionGuard();
    } else {
      pendingNextTrackAt = null;
      if (transitionGuardInterval) {
        clearInterval(transitionGuardInterval);
        transitionGuardInterval = null;
      }
    }

    const fadeOutStartTime = Math.max(roundDurationMs - fadeDurationMs, 0);
    const countdownSeconds = Math.min(
      5,
      Math.max(Math.floor(fadeOutStartTime / 1000), 1),
    );
    const countdownStartDelay = Math.max(
      fadeOutStartTime - (countdownSeconds - 1) * 1000,
      0,
    );

    let hasStartedFadeOut = false;
    let gapScheduled = false;
    const roundVersion = timersVersion;

    const scheduleGap = () => {
      if (gapScheduled || roundVersion !== timersVersion) return;
      gapScheduled = true;
      if (fadeOutTimeout) {
        clearInterval(fadeOutTimeout);
        fadeOutTimeout = null;
      }
      if (fadeOutCompletionTimeout) {
        clearTimeout(fadeOutCompletionTimeout);
        fadeOutCompletionTimeout = null;
      }
      try {
        if (currentPlayer === audio) {
          audio.pause();
          audio.volume = 1;
        } else if (
          currentPlayer === ytPlayer &&
          typeof currentPlayer.pauseVideo === "function"
        ) {
          currentPlayer.pauseVideo();
          if (typeof currentPlayer.setVolume === "function") {
            currentPlayer.setVolume(100);
          }
        } else if (
          currentPlayer === spotifyPlayer &&
          typeof currentPlayer.pause === "function"
        ) {
          spotifyPlayer.pause().catch(() => {});
          if (typeof spotifyPlayer.setVolume === "function") {
            spotifyPlayer.setVolume(0.5).catch(() => {});
          }
        }
      } catch (e) {
        console.warn("[App Timers] Error asegurando pausa en scheduleGap:", e);
      }
      isPaused = false;
      showPlaying(true);
      startGapTimer(gapDurationMs);
    };

    const startFadeOut = () => {
      if (hasStartedFadeOut || !isSessionActive) return;
      hasStartedFadeOut = true;
      console.log("[App Timers] Iniciando fadeOut...");
      clearTimeout(roundTimeout);
      roundTimeout = null;
      clearTimeout(countdownStartTimeout);
      countdownStartTimeout = null;
      clearTimeout(countdownTimeoutId);
      countdownTimeoutId = null;

      if (!currentPlayer) {
        console.warn(
          "[App Timers] startRoundTimers: No se pudo hacer fadeOut (currentPlayer nulo).",
        );
        scheduleGap();
        return;
      }

      const intervalTime = 100;
      fadeOutCompletionTimeout = setTimeout(() => {
        scheduleGap();
      }, fadeDurationMs + intervalTime);

      if (currentPlayer === audio) {
        let currentVolume = audio.volume;
        const steps = Math.max(fadeDurationMs / intervalTime, 1);
        const volumeStep = currentVolume / steps;
        clearInterval(fadeOutTimeout);
        fadeOutTimeout = setInterval(() => {
          currentVolume -= volumeStep;
          if (currentVolume > 0) {
            audio.volume = Math.max(0, currentVolume);
          } else {
            clearInterval(fadeOutTimeout);
            fadeOutTimeout = null;
            audio.pause();
            audio.volume = 1;
            console.log("[App Timers] FadeOut mp3 completo, pausado.");
            scheduleGap();
          }
        }, intervalTime);
        return;
      }

      if (
        currentPlayer === ytPlayer &&
        typeof currentPlayer.getVolume === "function" &&
        typeof currentPlayer.setVolume === "function"
      ) {
        let currentVolume = currentPlayer.getVolume();
        const steps = Math.max(fadeDurationMs / intervalTime, 1);
        const volumeStep = currentVolume / steps;
        clearInterval(fadeOutTimeout);
        fadeOutTimeout = setInterval(() => {
          currentVolume -= volumeStep;
          if (currentVolume > 0) {
            currentPlayer.setVolume(Math.max(0, Math.round(currentVolume)));
          } else {
            clearInterval(fadeOutTimeout);
            fadeOutTimeout = null;
            currentPlayer.pauseVideo();
            currentPlayer.setVolume(100);
            console.log("[App Timers] FadeOut youtube completo, pausado.");
            scheduleGap();
          }
        }, intervalTime);
        return;
      }

      if (
        currentPlayer === spotifyPlayer &&
        typeof currentPlayer.getVolume === "function"
      ) {
        currentPlayer
          .getVolume()
          .then((vol) => {
            let currentVolume = vol;
            const steps = Math.max(fadeDurationMs / intervalTime, 1);
            const volumeStep = (vol > 0 ? vol : 0.5) / steps;
            console.log(
              `[Spotify FadeOut] Vol inicial: ${vol}, Step: ${volumeStep}`,
            );
            clearInterval(fadeOutTimeout);
            fadeOutTimeout = setInterval(async () => {
              currentVolume -= volumeStep;
              if (currentVolume > 0) {
                try {
                  await spotifyPlayer.setVolume(Math.max(0, currentVolume));
                } catch (e) {
                  console.warn("[Spotify FadeOut] Error setVolume", e);
                  clearInterval(fadeOutTimeout);
                  fadeOutTimeout = null;
                  try {
                    await spotifyPlayer.setVolume(0);
                  } catch (e2) {}
                  scheduleGap();
                }
              } else {
                clearInterval(fadeOutTimeout);
                fadeOutTimeout = null;
                try {
                  console.log("[Spotify FadeOut] Completo, pausando.");
                  await spotifyPlayer.pause();
                  await spotifyPlayer.setVolume(0.5);
                } catch (e) {
                  console.warn(
                    "[Spotify FadeOut] Error al pausar/restaurar",
                    e,
                  );
                }
                scheduleGap();
              }
            }, intervalTime);
          })
          .catch((e) => {
            console.error("[Spotify FadeOut] Error getVolume:", e);
            scheduleGap();
          });
        return;
      }

      console.warn(
        "[App Timers] startRoundTimers: Tipo de reproductor sin fadeOut manejado.",
      );
      scheduleGap();
    };

    const startCountdown = () => {
      if (!isSessionActive || hasStartedFadeOut) return;
      console.log("[App Timers] Iniciando countdown final...");
      countdownStartTimeout = null;

      const runCountdownTick = (secondsLeft) => {
        if (!isSessionActive || hasStartedFadeOut) {
          countdownTimeoutId = null;
          return;
        }

        if (secondsLeft <= 0) {
          countdownTimeoutId = null;
          return;
        }

        playSound(getBeepSound(secondsLeft === 1));

        if (secondsLeft === 1) {
          countdownTimeoutId = null;
          if (mergedOptions.skipFadeOut && mergedOptions.onSegmentComplete) {
            mergedOptions.onSegmentComplete();
            return;
          }
          startFadeOut();
          return;
        }

        countdownTimeoutId = setTimeout(() => {
          runCountdownTick(secondsLeft - 1);
        }, 1000);
      };

      clearTimeout(countdownTimeoutId);
      countdownTimeoutId = null;
      runCountdownTick(countdownSeconds);
    };

    if (fadeOutStartTime <= 0) {
      startCountdown();
      return;
    }

    if (countdownSeconds > 0) {
      countdownStartTimeout = setTimeout(() => {
        startCountdown();
      }, countdownStartDelay);
    }

    if (!mergedOptions.skipFadeOut) {
      roundTimeout = setTimeout(() => {
        startFadeOut();
      }, fadeOutStartTime + 50);
    }
  }
  // Cada nivel es un archivo: el iPhone no deja cambiar el volumen desde una web
  function getBeepSound(isLast) {
    const level = { bajo: "_bajo", medio: "_medio", alto: "" }[beepLevel];
    return `sounds/beep_sporty${isLast ? "_long" : ""}${level}.mp3`;
  }
  function playSound(soundFile, volume = 1.0) {
    if (!sfxPlayer || !soundFile) return;
    try {
      sfxPlayer.pause();
      sfxPlayer.currentTime = 0;
    } catch (e) {}
    sfxPlayer.src = soundFile;
    sfxPlayer.volume = volume;
    const playPromise = sfxPlayer.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch((error) =>
        console.warn("[App SFX] Error reproduciendo sonido:", error),
      );
    }
  }

  async function endSession({ completed = false, offer = completed } = {}) {
    //PASO VII
    console.log("[App Logic] endSession llamado...");
    if (!isSessionActive && isPaused) {
      console.log("[App Logic] endSession: Ya inactiva.");
      return;
    }
    isSessionActive = false;
    isPaused = true;
    const trackCount = playbackOrder.length;
    const hasDanced = completed || currentOrderPosition > 0;
    playbackOrder = [];
    currentOrderPosition = 0;
    partnerSegmentIndex = 0;
    currentRoundOptions = null;
    stopSessionTimer();
    if (completed) {
      sessionDone = { count: trackCount, time: formatSessionTime(sessionElapsedMs) };
      store("estilos_entrenados", {
        ...readStored("estilos_entrenados", {}),
        [currentPlaylistId]: Date.now(),
      });
      // De las playlists propias no se manda nada: cuentan como "otro"
      window.Avisos.contarSesion(findIncluded(currentPlaylistId)?.id || "otro");
    }

    if (wakeLock) {
      try {
        await wakeLock.release();
        wakeLock = null;
        console.log("[App Logic] Wake Lock liberado.");
      } catch (e) {
        console.error("[App Logic] Error liberando Wake Lock:", e);
      }
    }
    stopSpotifyKeepAlive();
    clearAllTimers(); // Detener todos los timers
    gapRemainingOnPause = null;

    // Pausar todos los reproductores posibles
    if (audio.duration > 0 && !audio.paused) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch (e) {}
    } // Resetear audio
    if (ytPlayerReady && ytPlayer.stopVideo) {
      try {
        ytPlayer.stopVideo();
      } catch (e) {}
    } // Detener YT
    if (spotifyPlayer) {
      try {
        console.log("[Spotify Play] Pausando en endSession...");
        await spotifyPlayer.pause();
      } catch (e) {
        console.warn(
          "[Spotify Play] Aviso: Error pausando Spotify en endSession.",
          e,
        );
      }
    } // Pausar Spotify
    if (sfxPlayer) {
      try {
        sfxPlayer.pause();
        sfxPlayer.currentTime = 0;
      } catch (e) {}
    } // Resetear SFX

    // Restaurar UI
    showPlaying(false);
    showScreen(false);
    stopRoundClock();
    if (currentSongTitle) currentSongTitle.textContent = "";
    hasShownYoutubeWarning = false; // Resetear aviso YT
    resetSessionTimer();
    updatePlaylistUI();

    if (offer && hasDanced) window.Avisos.ofrecer();

    console.log("[App Logic] Sesión finalizada.");
  }
  endSessionBtn.addEventListener("click", () => endSession({ offer: true }));

  playPauseBtn.addEventListener("click", async () => {
    //PASO VIII
    if (!isSessionActive) {
      startSessionBtn.click(); // La tecla play de la radio también empieza
      return;
    }
    // Determinar player actual para pausar/reanudar correctamente
    const currentSong = playlist[currentTrackIndex];
    let currentPlayer = null;
    if (currentSong?.type === "mp3") currentPlayer = audio;
    else if (currentSong?.type === "youtube") currentPlayer = ytPlayer;
    else if (currentSong?.type === "spotify") currentPlayer = spotifyPlayer;

    if (!currentPlayer) {
      console.error(
        "[App Controls] Play/Pause: No se pudo determinar currentPlayer.",
      );
      return;
    }

    // Pausa entre temas: no hay música que detener, solo se congela la espera
    if (gapEndTime !== null) {
      gapRemainingOnPause = Math.max(0, gapEndTime - Date.now());
      clearAllTimers();
      isPaused = true;
      stopSessionTimer();
      stopSpotifyKeepAlive();
      showPlaying(false);
      return;
    }
    if (gapRemainingOnPause !== null) {
      const remainingGapMs = gapRemainingOnPause;
      gapRemainingOnPause = null;
      isPaused = false;
      startSessionTimer();
      showPlaying(true);
      startGapTimer(remainingGapMs);
      return;
    }

    isPaused = !isPaused; // Invertir estado de pausa
    console.log(
      `[App Controls] Play/Pause Clicked. Nuevo estado isPaused: ${isPaused}`,
    );

    try {
      if (isPaused) {
        // --- PAUSAR ---
        // Guardar tiempo restante antes de limpiar timers
        timeRemainingOnPause = roundEndTime ? roundEndTime - Date.now() : null;
        if (timeRemainingOnPause !== null && timeRemainingOnPause <= 0) {
          // El round ya terminó: al reanudar solo queda la espera entre temas
          gapRemainingOnPause = Math.max(
            0,
            timeRemainingOnPause + getGapSeconds() * 1000,
          );
        }
        clearAllTimers(); // Detener timers
        console.log(
          `[App Controls] Pausando. Tiempo restante: ${timeRemainingOnPause}ms`,
        );
        stopSessionTimer();

        // Pausar el reproductor específico
        if (currentPlayer === audio) {
          currentPlayer.pause();
        } else if (
          currentPlayer === ytPlayer &&
          typeof currentPlayer.pauseVideo === "function"
        ) {
          currentPlayer.pauseVideo();
        } else if (
          currentPlayer === spotifyPlayer &&
          typeof currentPlayer.pause === "function"
        ) {
          await spotifyPlayer.pause();
        } // Spotify es async

        showPlaying(false); // Actualizar botón
        stopSpotifyKeepAlive();
      } else {
        // --- REANUDAR ---
        console.log(
          `[App Controls] Reanudando. Tiempo restante guardado: ${timeRemainingOnPause}ms`,
        );
        startSessionTimer();
        // Reanudar el reproductor específico
        if (currentPlayer === audio) {
          await currentPlayer.play().catch((e) => {
            throw e;
          });
        } // Audio play devuelve promesa
        else if (
          currentPlayer === ytPlayer &&
          typeof currentPlayer.playVideo === "function"
        ) {
          currentPlayer.playVideo();
        } else if (
          currentPlayer === spotifyPlayer &&
          typeof currentPlayer.resume === "function"
        ) {
          await spotifyPlayer.resume();
        } // Spotify resume es async

        // Reiniciar timers SOLO si había tiempo restante válido
        if (timeRemainingOnPause !== null && timeRemainingOnPause > 0) {
          startRoundTimers(
            timeRemainingOnPause / 1000,
            null,
            currentRoundOptions || {},
          ); // Reiniciar con tiempo restante en segundos
        } else {
          console.warn(
            "[App Controls] Reanudado sin tiempo restante válido o expirado. Iniciando track de nuevo?",
          );
          // Podrías reiniciar el track aquí si lo prefieres: playTrack(currentTrackIndex);
          // O simplemente dejar que siga (puede causar desincronización si la música avanzó externamente)
          // Por ahora, solo actualizamos el botón y el estado interno
          showPlaying(true);
        }
        if (currentPlayer === spotifyPlayer) startSpotifyKeepAlive();
        timeRemainingOnPause = null; // Resetear tiempo guardado
      }
    } catch (error) {
      console.error("[App Controls] Error en Play/Pause:", error);
      showToast(t("toastPauseError"), "error");
      isPaused = true; // Forzar estado pausado en caso de error
      showPlaying(false);
      clearAllTimers();
      // Considerar finalizar sesión si el error es grave: await endSession();
    }
  });
  nextBtn.addEventListener("click", () => {
    if (isSessionActive) playNextTrack();
  });
  prevBtn.addEventListener("click", () => {
    if (isSessionActive && currentOrderPosition > 0) playPreviousTrack();
  });
  const beepBtns = document.querySelectorAll("[data-beep-level]");
  const showBeepLevel = () =>
    beepBtns.forEach((btn) =>
      btn.classList.toggle("active", btn.dataset.beepLevel === beepLevel),
    );
  beepBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      beepLevel = btn.dataset.beepLevel;
      store("volumen_aviso", beepLevel);
      showBeepLevel();
      playSound(getBeepSound(false)); // Para escuchar cómo queda
    }),
  );
  showBeepLevel();
  duration45Btn.addEventListener("click", () => {
    sessionConfig.duration = 45;
    updatePartnerHelper();
    duration45Btn.classList.add("active");
    duration60Btn.classList.remove("active");
  });
  duration60Btn.addEventListener("click", () => {
    sessionConfig.duration = 60;
    updatePartnerHelper();
    duration60Btn.classList.add("active");
    duration45Btn.classList.remove("active");
    console.log("[App Config] Duración cambiada a 60s.");
  });
  if (trainPartnerNoBtn && trainPartnerYesBtn) {
    trainPartnerNoBtn.addEventListener("click", () => {
      sessionConfig.trainWithPartner = false;
      updatePartnerHelper();
      trainPartnerNoBtn.classList.add("active");
      trainPartnerYesBtn.classList.remove("active");
    });
    trainPartnerYesBtn.addEventListener("click", () => {
      sessionConfig.trainWithPartner = true;
      updatePartnerHelper();
      trainPartnerYesBtn.classList.add("active");
      trainPartnerNoBtn.classList.remove("active");
    });
  } else {
    console.warn("[App Init] Botones de entrenamiento no encontrados en el DOM.");
  }
  if (orderSequentialBtn && orderRandomBtn) {
    orderSequentialBtn.addEventListener("click", () => {
      sessionConfig.order = "sequential";
      prepareUpcomingStarts();
      orderSequentialBtn.classList.add("active");
      orderRandomBtn.classList.remove("active");
    });
    orderRandomBtn.addEventListener("click", () => {
      sessionConfig.order = "random";
      prepareUpcomingStarts();
      orderRandomBtn.classList.add("active");
      orderSequentialBtn.classList.remove("active");
    });
  } else {
    console.warn("[App Init] Botones de orden no encontrados en el DOM.");
  }
  // --- LISTENERS BOTONES SPOTIFY ---
  if (connectSpotifyBtn) {
    connectSpotifyBtn.addEventListener("click", redirectToSpotifyAuthorize);
  } else {
    console.error("[App Init] connectSpotifyBtn no encontrado en HTML.");
  }

  if (disconnectSpotifyBtn) {
    disconnectSpotifyBtn.addEventListener("click", () => {
      if (confirm(t("confirmDisconnectSpotify"))) {
        clearSpotifyTokens(); // Borrar tokens guardados
        showDisconnected(); // Actualizar UI y desconectar player
        showToast(t("toastSpotifyDisconnected"), "info");
      }
    });
  } else {
    console.error("[App Init] disconnectSpotifyBtn no encontrado en HTML.");
  }

  document
    .getElementById("spotify-form")
    .addEventListener("submit", async (e) => {
      e.preventDefault();
      const field = document.getElementById("spotify-url");
      const playlistId = extractSpotifyPlaylistID(field.value.trim());
      if (!playlistId) {
        showToast(t("toastSpotifyInvalidPlaylist"), "error");
        return;
      }
      await loadSpotifyPlaylist(playlistId);
      field.value = "";
    });
  // --- FIN LISTENERS SPOTIFY ---
  segmentBtns.forEach((btn) =>
    btn.addEventListener("click", () => {
      sessionConfig.segment = btn.dataset.segment;
      segmentBtns.forEach((other) => other.classList.toggle("active", other === btn));
      prepareUpcomingStarts();
    }),
  );
  document.querySelectorAll("[data-gap]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const value = getGapSeconds() + Number(btn.dataset.gap);
      sessionConfig.gap = Math.min(10, Math.max(0, value));
      gapInput.value = sessionConfig.gap;
      updatePlanNote();
    }),
  );
  document
    .getElementById("again-btn")
    .addEventListener("click", () => startSessionBtn.click());
  gapInput.addEventListener(
    "change",
    (e) => {
      sessionConfig.gap = parseInt(e.target.value, 10);
      updatePlanNote();
    },
  );

  let draggedItem = null;
  playlistUl.addEventListener("dragstart", (e) => (draggedItem = e.target));
  playlistUl.addEventListener("dragover", (e) => {
    e.preventDefault();
    const afterElement = getDragAfterElement(playlistUl, e.clientY);
    if (afterElement == null) {
      playlistUl.appendChild(draggedItem);
    } else {
      playlistUl.insertBefore(draggedItem, afterElement);
    }
  });
  playlistUl.addEventListener("dragend", () => {
    if (isSessionActive || !draggedItem) return;
    draggedItem = null;
    playlist = [...playlistUl.children]
      .map((li) => playlist[Number(li.dataset.index)])
      .filter(Boolean);
    saveCurrentPlaylist();
  });
  function getDragAfterElement(container, y) {
    const draggableElements = [
      ...container.querySelectorAll("li:not(.dragging)"),
    ];
    return draggableElements.reduce(
      (closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
          return { offset: offset, element: child };
        } else {
          return closest;
        }
      },
      { offset: Number.NEGATIVE_INFINITY },
    ).element;
  }
  // --- INICIALIZACIÓN SPOTIFY AL CARGAR ---
  await handleSpotifyCallback(); // Procesar si venimos de la redirección de Spotify
  // Verificar estado de conexión si NO venimos de un callback
  const currentParams = new URLSearchParams(window.location.search);
  if (!currentParams.has("code") && !currentParams.has("error")) {
    updateSpotifyStatus(); // Comprobar si ya hay tokens guardados y válidos
  }
  // --- FIN INICIALIZACIÓN SPOTIFY ---
  initializeApp(); // PASO XI, PEGAR EN LINEA ANTERIOR

  // --- Notificaciones: qué queda listo al tocar cada una ---
  async function prepareFromNotice(notice, styleId) {
    await playlistsReady;
    if (isSessionActive) return; // Nunca corta una sesión en curso
    const styles = includedStyles.filter((style) => style.id !== "allstyles");
    const pickRandom = (list) => list[Math.floor(Math.random() * list.length)]?.id;
    const trained = readStored("estilos_entrenados", {});
    const oldest = Math.min(...styles.map((style) => trained[style.id] || 0));
    const last = readStored("playlist_elegida", null);
    const usual = getPlaylistName(last) ? last : pickRandom(styles);
    const short = { minutes: 10, note: "planNote" };
    const options = {
      momento: { id: usual },
      rapida: { id: usual, plan: short },
      sorpresa: { id: pickRandom(styles), plan: short },
      abandonado: {
        id: pickRandom(styles.filter((style) => (trained[style.id] || 0) === oldest)),
        plan: short,
      },
      estilo: { id: findIncluded(styleId)?.id || usual, plan: short },
      calentar: { id: usual, plan: { tracks: 3, note: "planRounds" } },
      sinpausas: { id: usual, plan: { note: "planNoGap" }, gap: 0 },
      crew: { id: usual, partner: true },
      mejor: { plan: short }, // Elige la persona
      entera: {},
    }[notice];
    if (!options) return;
    sessionPlan = options.plan || null;
    if (sessionPlan) orderRandomBtn.click();
    if (options.gap !== undefined) {
      sessionConfig.gap = options.gap;
      gapInput.value = options.gap;
    }
    if (options.partner) trainPartnerYesBtn.click();
    closeModal();
    if (options.id) await selectPlaylist(options.id);
    else {
      renderPlaylistChooser();
      openModal("elegir-modal");
    }
  }
  window.Avisos.iniciar({
    t,
    idioma: () => currentLang,
    avisar: showToast,
    abrirVentana: openModal,
    instalada: isInstalled,
    instalar: installApp,
    preparar: prepareFromNotice,
  });
  avisosStarted = true;
});
