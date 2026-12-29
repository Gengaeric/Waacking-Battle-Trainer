// ##### La radio y los cassettes: solo dibujo, no maneja la música #####
(function (root) {
  const COLORES = {
    waacking: "#e0457b",
    popping: "#2f7fd6",
    locking: "#f6ab1c",
    hiphop: "#f0562b",
    house: "#8a63d2",
    electro: "#19a38f",
    allstyles: "#a9adab",
  };
  const COLORES_PROPIOS = ["#5fb3e8", "#f28a6a", "#b9d36b", "#e58fc0", "#c9a36a"];
  const colorDe = (id, posicion = 0) =>
    COLORES[id] || COLORES_PROPIOS[posicion % COLORES_PROPIOS.length];

  const escapar = (texto) =>
    texto.replace(
      /[&<>"']/g,
      (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
    );
  // Radio del rollo de cinta según cuánto le queda (0 a 1)
  const rollo = (parte) => Math.sqrt(150 + parte * 830);
  let contador = 0;

  // Cassette de 190 x 120. Sin color, es el cassette vacío.
  function dibujo(nombre, color) {
    const id = `ventana${contador++}`;
    const corto = nombre.length > 24 ? `${nombre.slice(0, 23)}…` : nombre;
    const letra = Math.min(24, Math.round(330 / Math.max(corto.length, 1)));
    const carrete = (x) =>
      `<g transform="translate(${x} 72)"><g class="carrete"><circle r="11" fill="#fff8e6"/><path d="M-2 -11h4v6h-4zM-2 5h4v6h-4zM-11 -2h6v4h-6zM5 -2h6v4h-6z" fill="#1d1816"/></g></g>`;
    return `<rect x="4" y="6" width="190" height="120" rx="9" fill="#000" opacity=".25"/>
      <rect width="190" height="120" rx="9" ${color ? `fill="${color}"` : 'fill="#cfe0d6" fill-opacity=".38" stroke="#fdf0cd" stroke-width="2.5"'}/>
      ${color ? '<path d="M0 9A9 9 0 0 1 9 0H181A9 9 0 0 1 190 9L0 60Z" fill="#fff" opacity=".18"/>' : ""}
      <path d="M12 10H178V40H12Z" fill="#fffaf0" ${color ? "" : 'fill-opacity=".85"'}/><path d="M12 36H178V40H12Z" fill="${color ? "#1d1816" : "#8aa39b"}"/>
      <text x="95" y="31" text-anchor="middle" class="etiqueta" font-size="${letra}" fill="${color ? "#1d1816" : "#4b635c"}">${escapar(corto)}</text>
      <clipPath id="${id}"><rect x="30" y="48" width="130" height="48" rx="6"/></clipPath>
      <rect x="30" y="48" width="130" height="48" rx="6" ${color ? 'fill="#fdf0cd"' : 'fill="#063b37" fill-opacity=".55"'}/>
      <g clip-path="url(#${id})">${
        color
          ? `<circle class="cinta-izq" cx="62" cy="72" r="${rollo(1)}" fill="#4a2c1c"/><circle class="cinta-der" cx="128" cy="72" r="${rollo(0)}" fill="#4a2c1c"/>`
          : ""
      }${carrete(62)}${carrete(128)}</g>
      <path d="M44 120L52 102H138L146 120Z" fill="#000" opacity=".28"/>`;
  }
  const cassette = (nombre, color) =>
    `<svg viewBox="0 0 196 128" aria-hidden="true">${dibujo(nombre, color)}</svg>`;

  const parlante = (x) =>
    `<g transform="translate(${x} 180)"><circle r="80" fill="#1d1816" stroke="#fff8e6" stroke-width="5"/><g class="cono"><circle r="64" fill="#3a302b"/><circle r="50" fill="#2a221e"/><circle r="37" fill="#3a302b"/><circle r="23" fill="#f0562b"/><path d="M-16 -16A23 23 0 0 1 10 -20A30 30 0 0 0 -16 -16Z" fill="#fff" opacity=".5"/></g></g>`;
  const barras = Array.from({ length: 19 }, (_, i) => {
    const baja = (i * 7) % 12;
    const color = i > 14 ? "#f0562b" : i > 10 ? "#f6ab1c" : "#7fd6bd";
    return `<rect class="barra" x="${104 + i * 10.2}" y="${78 + baja}" width="7" height="${24 - baja}" fill="${color}" style="animation-delay:-${((i * 37) % 50) / 100}s"/>`;
  }).join("");

  const radio = document.getElementById("radio");
  radio.innerHTML = `
    ${parlante(12)}${parlante(388)}
    <rect x="96" y="70" width="208" height="38" rx="4" fill="#1d1816"/>${barras}
    <rect x="98" y="116" width="204" height="134" rx="8" fill="#063b37"/>
    <svg x="98" y="116" width="204" height="134" viewBox="0 0 204 134"><g transform="translate(7 7)"><g id="cassette-puesto"></g></g><path d="M0 0H70L20 134H0Z" fill="#fff" opacity=".1"/></svg>
    <rect x="98" y="116" width="204" height="134" rx="8" fill="none" stroke="#1d1816" stroke-width="5"/>`;
  const puesto = document.getElementById("cassette-puesto");
  let actual = null;

  // Cambia el cassette; cae desde arriba solo si es otro
  function cargar(nombre, color) {
    const clave = `${nombre}|${color}`;
    if (clave === actual) return;
    actual = clave;
    puesto.innerHTML = dibujo(nombre, color);
    if (!color) return;
    puesto.classList.remove("entrando");
    puesto.getBoundingClientRect(); // Reinicia la animación
    puesto.classList.add("entrando");
  }

  // La cinta pasa de izquierda a derecha con el avance de la sesión (0 a 1)
  function avance(parte) {
    const x = Math.min(1, Math.max(0, parte));
    puesto.querySelector(".cinta-izq")?.setAttribute("r", rollo(1 - x));
    puesto.querySelector(".cinta-der")?.setAttribute("r", rollo(x));
  }

  const sonando = (si) => radio.classList.toggle("sonando", si);

  root.Radio = { cassette, colorDe, cargar, avance, sonando };
})(window);
