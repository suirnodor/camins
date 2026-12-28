/* ============================================================
   CAMINS · eines/generar_nivells.js        (herramienta, v0.4)

   QUÉ ES
   Programa que FABRICA el archivo js/nivells.js con 100 niveles.
   NO forma parte del juego: el juego solo lee js/nivells.js.

   CÓMO SE USA (necesita Node.js instalado)
     cd /d D:\Pere\Juego\Camins
     node eines\generar_nivells.js

   CÓMO FABRICA UN NIVEL (opción 2: la solución llena el tablero)
   1) Empieza con cada casilla como un "camino" de 1 casilla.
   2) Une al azar dos caminos cuyos extremos sean vecinos
      (horizontal o vertical). Cada unión deja un camino más largo.
   3) Repite hasta que quedan exactamente las parejas deseadas.
      Resultado: caminos que, juntos, ocupan TODAS las casillas.
   4) Los extremos de cada camino son los dos puntos de color.
      El camino completo se guarda como "solucio" (no se enseña).
   5) Se comprueba con Logica.verificarSolucio() (la misma función
      del juego) y además se JUEGA la solución con las reglas reales.
      Si algo falla, el programa se detiene y NO escribe el archivo.

   AZAR REPETIBLE
   Usa un generador de azar con "semilla" (SEMILLA_BASE). Con la misma
   semilla siempre salen los mismos 100 niveles. Si cambias la
   semilla, salen 100 niveles distintos.

   LIMITACIÓN CONOCIDA
   No se comprueba que la solución sea ÚNICA. El jugador puede
   encontrar otra forma válida de unir las parejas (y gana igual).
   ============================================================ */

const fs = require("fs");
const path = require("path");
const vm = require("vm");

// ---------- Parámetros que se pueden cambiar ----------
const SEMILLA_BASE = 20261228;
const TOTAL_NIVELLS = 100;
const LLARGADA_MINIMA = 3;   // un camino de 2 casillas sería demasiado trivial
// Distancia mínima entre los dos puntos de una pareja (pasos horizontales +
// verticales). Con 1, los puntos estarían pegados y la pareja se uniría en
// un solo paso, aunque la solución "oficial" dé un rodeo largo.
const DISTANCIA_MINIMA = 3;

/*
 * Curva de dificultad (tabla acordada).
 * desde/fins: números de nivel (empezando en 1).
 * parellesMin/Max: dentro de cada tramo, las parejas suben poco a poco.
 * Nota: en un mismo tablero, MENOS parejas = caminos más largos y
 * enrevesados; por eso el salto de dificultad lo da sobre todo el tamaño.
 */
const TRAMS = [
  { desde: 1,  fins: 15,  mida: 5, parellesMin: 3, parellesMax: 4 },
  { desde: 16, fins: 35,  mida: 6, parellesMin: 4, parellesMax: 6 },
  { desde: 36, fins: 60,  mida: 7, parellesMin: 5, parellesMax: 7 },
  { desde: 61, fins: 85,  mida: 8, parellesMin: 6, parellesMax: 8 },
  { desde: 86, fins: 100, mida: 9, parellesMin: 7, parellesMax: 9 }
];

// Colores: los 6 actuales + 3 nuevos para llegar a 9 parejas.
// Elegidos para distinguirse bien sobre el fondo oscuro.
const COLORS = {
  vermell: "#ff5c7a", verd: "#42d6a4", blau: "#5aa2ff",
  groc: "#ffd166", taronja: "#ff9f43", lila: "#bd8cff",
  cian: "#3fe0f0", rosa: "#ff8fd8", llima: "#b5e655"
};
const ORDRE_COLORS = Object.keys(COLORS);

// ---------- Carga la lógica REAL del juego para verificar ----------
const codiLogica = fs.readFileSync(path.join(__dirname, "..", "js", "logica.js"), "utf8");
const context = {};
vm.createContext(context);
vm.runInContext(codiLogica + "\nthis.Logica = Logica;", context);
const Logica = context.Logica;

/** Generador de azar con semilla (mulberry32): mismo número → misma secuencia. */
function crearAtzar(semilla) {
  let a = semilla >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function veines(p, q) {
  return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1;
}

/**
 * Intenta repartir el tablero en "parelles" caminos que lo llenan entero.
 * Devuelve la lista de caminos, o null si este intento se ha atascado.
 */
function intentarRepartir(mida, parelles, atzar) {
  // Paso 1: cada casilla es un camino de una sola casilla.
  let camins = [];
  for (let f = 0; f < mida; f++) {
    for (let c = 0; c < mida; c++) {
      camins.push([[f, c]]);
    }
  }

  // Pasos 2-3: unir caminos por extremos vecinos hasta llegar a "parelles".
  while (camins.length > parelles) {
    // Lista de todas las uniones posibles ahora mismo.
    const opcions = [];
    for (let i = 0; i < camins.length; i++) {
      for (let j = i + 1; j < camins.length; j++) {
        const A = camins[i], B = camins[j];
        const extremsA = [A[0], A[A.length - 1]];
        const extremsB = [B[0], B[B.length - 1]];
        for (let ea = 0; ea < 2; ea++) {
          for (let eb = 0; eb < 2; eb++) {
            if (veines(extremsA[ea], extremsB[eb])) {
              opcions.push({ i: i, j: j, ea: ea, eb: eb });
            }
          }
        }
      }
    }
    if (opcions.length === 0) {
      return null;   // atascado: ningún par de extremos es vecino
    }
    // Se prefieren uniones de caminos cortos: así no sale un camino
    // gigante y muchos de 1 casilla (reparto más equilibrado).
    opcions.sort(function (x, y) {
      return (camins[x.i].length + camins[x.j].length) - (camins[y.i].length + camins[y.j].length);
    });
    const tall = Math.max(1, Math.ceil(opcions.length * 0.35));
    const o = opcions[Math.floor(atzar() * tall)];

    // Orienta los dos caminos para que el extremo unido quede en medio.
    let A = camins[o.i].slice();
    let B = camins[o.j].slice();
    if (o.ea === 0) A.reverse();   // el extremo a unir pasa al final de A
    if (o.eb === 1) B.reverse();   // el extremo a unir pasa al principio de B
    const unit = A.concat(B);
    camins = camins.filter(function (_, k) { return k !== o.i && k !== o.j; });
    camins.push(unit);
  }

  // Ningún camino puede ser demasiado corto, y sus dos puntos no pueden
  // estar demasiado cerca (pareja trivial).
  for (const cami of camins) {
    const a = cami[0], b = cami[cami.length - 1];
    const distancia = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);
    if (cami.length < LLARGADA_MINIMA || distancia < DISTANCIA_MINIMA) {
      return null;
    }
  }
  return camins;
}

/** Comprueba la solución JUGÁNDOLA con las reglas reales del juego. */
function jugarSolucio(nivell) {
  const estat = Logica.crearEstat(nivell);
  for (const p of nivell.parelles) {
    if (!Logica.iniciar(estat, p.solucio[0])) return false;
    for (let k = 1; k < p.solucio.length; k++) {
      if (!Logica.avancar(estat, p.solucio[k])) return false;
    }
    Logica.acabar(estat);
  }
  return Logica.nivellSuperat(estat);
}

/** Fabrica el nivel número "numero" (1..100). */
function generarNivell(numero) {
  const tram = TRAMS.find(function (t) { return numero >= t.desde && numero <= t.fins; });
  // Dentro del tramo, las parejas van de parellesMin a parellesMax.
  const progres = (numero - tram.desde) / Math.max(1, tram.fins - tram.desde);
  const parelles = Math.round(tram.parellesMin + progres * (tram.parellesMax - tram.parellesMin));
  const atzar = crearAtzar(SEMILLA_BASE + numero * 7919);

  for (let intent = 1; intent <= 20000; intent++) {
    const camins = intentarRepartir(tram.mida, parelles, atzar);
    if (camins === null) continue;
    const nivell = {
      mida: tram.mida,
      parelles: camins.map(function (cami, k) {
        return {
          color: COLORS[ORDRE_COLORS[k]],
          a: cami[0],
          b: cami[cami.length - 1],
          solucio: cami
        };
      })
    };
    const errors = Logica.verificarSolucio(nivell);
    if (errors.length === 0 && jugarSolucio(nivell)) {
      return nivell;
    }
  }
  throw new Error("No se ha podido generar el nivel " + numero);
}

// ---------- Programa principal ----------
const nivells = [];
for (let n = 1; n <= TOTAL_NIVELLS; n++) {
  nivells.push(generarNivell(n));
}

// Escribe js/nivells.js en un formato legible.
const nomColor = {};
for (const k of ORDRE_COLORS) nomColor[COLORS[k]] = k;
const c = function (p) { return "[" + p[0] + "," + p[1] + "]"; };

let sortida = "";
sortida += "/* ============================================================\n";
sortida += "   CAMINS · nivells.js\n";
sortida += "   ARCHIVO GENERADO AUTOMÁTICAMENTE por eines/generar_nivells.js\n";
sortida += "   (semilla " + SEMILLA_BASE + "). NO lo edites a mano: si quieres\n";
sortida += "   cambiar los niveles, cambia el generador y vuelve a ejecutarlo.\n\n";
sortida += "   Cada nivel: mida (tamaño), parelles (color, puntos a y b,\n";
sortida += "   y solucio: un camino válido conocido, que NO se muestra).\n";
sortida += "   Las soluciones juntas ocupan todas las casillas del tablero.\n";
sortida += "   ============================================================ */\n\n";
sortida += "const COLORS = {\n";
sortida += ORDRE_COLORS.map(function (k) { return "  " + k + ": \"" + COLORS[k] + "\""; }).join(",\n");
sortida += "\n};\n\nconst NIVELLS = [\n";
sortida += nivells.map(function (nv, i) {
  let t = "  // ---------- Nivel " + (i + 1) + " · " + nv.mida + "x" + nv.mida + " · " + nv.parelles.length + " parejas ----------\n";
  t += "  {\n    mida: " + nv.mida + ",\n    parelles: [\n";
  t += nv.parelles.map(function (p) {
    return "      { color: COLORS." + nomColor[p.color] + ", a: " + c(p.a) + ", b: " + c(p.b) +
      ",\n        solucio: [" + p.solucio.map(c).join(",") + "] }";
  }).join(",\n");
  t += "\n    ]\n  }";
  return t;
}).join(",\n");
sortida += "\n];\n";

fs.writeFileSync(path.join(__dirname, "..", "js", "nivells.js"), sortida, "utf8");

// Resumen en pantalla.
console.log("Generados " + nivells.length + " niveles, todos verificados.");
TRAMS.forEach(function (t) {
  const tros = nivells.slice(t.desde - 1, t.fins);
  const ps = tros.map(function (n) { return n.parelles.length; });
  console.log("  Niveles " + t.desde + "-" + t.fins + ": " + t.mida + "x" + t.mida +
    ", parejas " + Math.min.apply(null, ps) + "-" + Math.max.apply(null, ps));
});
