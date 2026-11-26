const $ = id => document.getElementById(id);

let datos = [];
let comparaciones = 0;
let intercambios = 0;
let pausado = false;
let ejecutando = false;
let version = 0;
let inicio = 0;
let tiempoPausado = 0;
let pausaInicio = 0;

function dibujar(indices = [], pivote = -1) {
  const grafica = $("grafica");
  grafica.innerHTML = "";

  datos.forEach((valor, i) => {
    const barra = document.createElement("div");
    barra.className = "lectura";
    barra.style.height = `${valor}%`;
    barra.title = `${valor.toFixed(1)} MW`;
    barra.textContent = valor.toFixed(0);

    if (valor > 80) barra.classList.add("critica");
    if (indices.includes(i)) barra.classList.add("comparando");
    if (i === pivote) barra.classList.add("pivote");

    grafica.appendChild(barra);
  });

  $("comparaciones").textContent = comparaciones;
  $("intercambios").textContent = intercambios;
}

function cargar() {
  version++; // Cancela una animación anterior.
  ejecutando = false;
  pausado = false;
  comparaciones = 0;
  intercambios = 0;
  tiempoPausado = 0;
  $("tiempo").textContent = "0";
  $("pausar").textContent = "Pausar";
  $("pausar").disabled = true;
  $("ordenar").disabled = false;

  // Datos provisionales; el equipo de energía puede sustituirlos.
  datos = Array.from(
    { length: 12 },
    () => Number((20 + Math.random() * 80).toFixed(1))
  );

  dibujar();
  $("estado").textContent = "Datos cargados. Listos para ordenar.";
}

function actualizarTiempo() {
  if (!ejecutando) return;
  const ahora = pausado ? pausaInicio : performance.now();
  $("tiempo").textContent =
    Math.round(ahora - inicio - tiempoPausado);
}

function esperar(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function animar(indices, pivote, token) {
  dibujar(indices, pivote);

  // Espera mientras el usuario mantiene la simulación pausada.
  while (pausado && token === version) {
    await esperar(50);
  }

  if (token !== version) throw new Error("Cancelado");

  const demora = 1100 - Number($("velocidad").value) * 180;
  await esperar(demora);

  while (pausado && token === version) {
    await esperar(50);
  }

  if (token !== version) throw new Error("Cancelado");
}

// Partición de QuickSort: último elemento como pivote.
async function particion(inicioRango, finRango, token) {
  const pivote = datos[finRango];
  let i = inicioRango - 1;

  for (let j = inicioRango; j < finRango; j++) {
    comparaciones++;
    $("estado").textContent =
      `Comparando ${datos[j].toFixed(1)} con pivote ${pivote.toFixed(1)} MW`;

    await animar([j, finRango], finRango, token);

    if (datos[j] < pivote) {
      i++;

      if (i !== j) {
        [datos[i], datos[j]] = [datos[j], datos[i]];
        intercambios++;
        await animar([i, j], finRango, token);
      }
    }
  }

  const posicion = i + 1;

  if (posicion !== finRango) {
    [datos[posicion], datos[finRango]] =
      [datos[finRango], datos[posicion]];
    intercambios++;
  }

  await animar([posicion], posicion, token);
  return posicion;
}

// QuickSort recursivo.
async function quickSort(izquierda, derecha, token) {
  if (izquierda >= derecha) return;

  const p = await particion(izquierda, derecha, token);
  await quickSort(izquierda, p - 1, token);
  await quickSort(p + 1, derecha, token);
}

async function ejecutar() {
  if (datos.length === 0 || ejecutando) return;

  const token = ++version;
  ejecutando = true;
  pausado = false;
  comparaciones = 0;
  intercambios = 0;
  tiempoPausado = 0;
  inicio = performance.now();

  $("ordenar").disabled = true;
  $("pausar").disabled = false;
  $("estado").textContent = "QuickSort en ejecución";

  try {
    await quickSort(0, datos.length - 1, token);

    if (token === version) {
      $("estado").textContent = "Ordenamiento completado.";
      dibujar();
    }
  } catch (error) {
    // Una recarga o reinicio cancela la ejecución anterior.
    if (token === version) console.error(error);
  } finally {
    if (token === version) {
      ejecutando = false;
      $("pausar").disabled = true;
      $("ordenar").disabled = false;
    }
  }
}

function pausar() {
  if (!ejecutando) return;

  if (!pausado) {
    pausado = true;
    pausaInicio = performance.now();
    $("pausar").textContent = "Continuar";
    $("estado").textContent = "Simulación pausada";
  } else {
    tiempoPausado += performance.now() - pausaInicio;
    pausado = false;
    $("pausar").textContent = "Pausar";
    $("estado").textContent = "QuickSort en ejecución";
  }
}

$("cargar").onclick = cargar;
$("ordenar").onclick = ejecutar;
$("pausar").onclick = pausar;
$("reiniciar").onclick = cargar;
setInterval(actualizarTiempo, 50);