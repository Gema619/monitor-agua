// Cambia esto por el ID numérico de tu canal ThingSpeak.
const CHANNEL_ID = "3614042";

// Déjalo vacío si tu canal es público.
// No pongas aquí la Write API Key.
const READ_API_KEY = "6WHPF3LDOTVTA2B9";

const INTERVALO_MS = 20000;

const flujoEl = document.getElementById("flujo");
const nivelEl = document.getElementById("nivel");
const estadoEl = document.getElementById("estadoTanque");
const horaEl = document.getElementById("hora");
const mensajeEl = document.getElementById("mensajeConexion");
const puntoEl = document.getElementById("puntoConexion");
const errorEl = document.getElementById("mensajeError");
const lineaEl = document.getElementById("lineaFlujo");
const puntosEl = document.getElementById("puntosFlujo");

function mostrarConexion(correcto, mensaje) {
  mensajeEl.textContent = mensaje;
  puntoEl.className = correcto ? "punto ok" : "punto error";
}

function mostrarError(mensaje) {
  errorEl.textContent = mensaje;
  errorEl.hidden = !mensaje;
}

function mostrarEstado(valor) {
  estadoEl.className = "estado-tanque";

  if (valor === 0) {
    estadoEl.textContent = "Llenando";
    estadoEl.classList.add("llenando");
  } else if (valor === 1) {
    estadoEl.textContent = "Tanque lleno";
    estadoEl.classList.add("lleno");
  } else {
    estadoEl.textContent = "Estado desconocido";
  }
}

function dibujarGrafica(feeds) {
  const valores = feeds
    .map(feed => Number(feed.field1))
    .filter(Number.isFinite);

  if (valores.length < 2) {
    lineaEl.setAttribute("points", "");
    puntosEl.replaceChildren();
    return;
  }

  const ancho = 580;
  const alto = 125;
  const margen = 10;
  const minimo = Math.min(...valores);
  const maximo = Math.max(...valores);
  const rango = maximo - minimo || 1;

  const puntos = valores.map((valor, indice) => {
    const x = margen + indice * (ancho / (valores.length - 1));
    const y = alto - margen - ((valor - minimo) / rango) * (alto - 2 * margen);
    return { x, y };
  });

  lineaEl.setAttribute(
    "points",
    puntos.map(punto => `${punto.x},${punto.y}`).join(" ")
  );

  puntosEl.replaceChildren();

  for (const punto of puntos) {
    const circulo = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "circle"
    );

    circulo.setAttribute("class", "punto-grafica");
    circulo.setAttribute("cx", punto.x);
    circulo.setAttribute("cy", punto.y);
    circulo.setAttribute("r", "4");
    puntosEl.appendChild(circulo);
  }
}

async function cargarDatos() {
  mostrarError("");

  // Validación del Channel ID
  if (!/^\d+$/.test(CHANNEL_ID)) {
    mostrarConexion(false, "Falta configurar el Channel ID");
    mostrarError("En app.js, reemplaza PON_AQUI_ID_DEL_CANAL por el ID numérico de tu canal.");
    return;
  }

  const parametros = new URLSearchParams({ results: "25" });

  if (READ_API_KEY.trim() !== "") {
    parametros.set("api_key", READ_API_KEY.trim());
  }

  const url =
    `https://api.thingspeak.com/channels/${CHANNEL_ID}/feeds.json?${parametros}`;

  try {
    const respuesta = await fetch(url, { cache: "no-store" });

    if (!respuesta.ok) {
      throw new Error(`ThingSpeak respondió HTTP ${respuesta.status}`);
    }

    const datos = await respuesta.json();
    const feeds = datos.feeds || [];

    if (feeds.length === 0) {
      throw new Error("El canal todavía no tiene lecturas.");
    }

    const ultimo = feeds[feeds.length - 1];
    const flujo = Number(ultimo.field1);
    const nivel = Number(ultimo.field2);
    const estado = Number(ultimo.field3);

    // Validación de los campos que llegan del canal
    if (!Number.isFinite(flujo) || !Number.isFinite(nivel)) {
      throw new Error("Faltan datos válidos en Field 1 o Field 2.");
    }

    flujoEl.textContent = flujo.toFixed(1);
    nivelEl.textContent = String(nivel);
    mostrarEstado(estado);

    const fecha = new Date(ultimo.created_at);
    horaEl.textContent = Number.isNaN(fecha.getTime())
      ? "Hora no disponible"
      : fecha.toLocaleString("es-EC", {
          dateStyle: "short",
          timeStyle: "medium"
        });

    dibujarGrafica(feeds);
    mostrarConexion(true, "Conectado a ThingSpeak");
  } catch (error) {
    mostrarConexion(false, "No se pudieron cargar los datos");
    mostrarError(
      `${error.message} Revisa el Channel ID y que el canal sea público o tenga una Read API Key válida.`
    );
  }
}

document
  .getElementById("botonActualizar")
  .addEventListener("click", cargarDatos);

cargarDatos();
setInterval(cargarDatos, INTERVALO_MS);