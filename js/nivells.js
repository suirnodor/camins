/* ============================================================
   CAMINS · nivells.js
   Definición de los niveles.

   Cada nivel tiene:
   - mida: tamaño del tablero (5 = 5x5 casillas).
   - parelles: lista de parejas de puntos. Cada pareja tiene:
       color: color en formato hexadecimal.
       a, b:  posiciones de los dos puntos, como [fila, columna].
              Las filas y columnas empiezan en 0 (arriba a la izquierda).
       solucio: un camino válido conocido, de a hasta b, casilla a casilla.

   La solución NO se muestra al jugador. Sirve para comprobar
   automáticamente (consola F12) que cada nivel tiene solución.
   Si diseñas un nivel nuevo, escribe también su solución.
   ============================================================ */

const COLORS = {
  vermell: "#ff5c7a",
  verd: "#42d6a4",
  blau: "#5aa2ff",
  groc: "#ffd166",
  taronja: "#ff9f43",
  lila: "#bd8cff"
};

const NIVELLS = [
  // ---------- Nivel 1 · 5x5 · 4 parejas ----------
  {
    mida: 5,
    parelles: [
      { color: COLORS.vermell, a: [0, 0], b: [2, 2],
        solucio: [[0,0],[0,1],[0,2],[1,2],[2,2]] },
      { color: COLORS.verd, a: [0, 3], b: [4, 4],
        solucio: [[0,3],[0,4],[1,4],[2,4],[3,4],[4,4]] },
      { color: COLORS.blau, a: [1, 0], b: [4, 2],
        solucio: [[1,0],[2,0],[3,0],[4,0],[4,1],[4,2]] },
      { color: COLORS.groc, a: [1, 1], b: [1, 3],
        solucio: [[1,1],[2,1],[3,1],[3,2],[3,3],[2,3],[1,3]] }
    ]
  },

  // ---------- Nivel 2 · 5x5 · 4 parejas ----------
  {
    mida: 5,
    parelles: [
      { color: COLORS.vermell, a: [0, 0], b: [4, 2],
        solucio: [[0,0],[1,0],[2,0],[3,0],[4,0],[4,1],[4,2]] },
      { color: COLORS.verd, a: [0, 1], b: [2, 4],
        solucio: [[0,1],[0,2],[0,3],[0,4],[1,4],[2,4]] },
      { color: COLORS.blau, a: [1, 1], b: [4, 3],
        solucio: [[1,1],[1,2],[1,3],[2,3],[3,3],[3,4],[4,4],[4,3]] },
      { color: COLORS.groc, a: [2, 1], b: [3, 2],
        solucio: [[2,1],[3,1],[3,2]] }
    ]
  },

  // ---------- Nivel 3 · 6x6 · 5 parejas ----------
  {
    mida: 6,
    parelles: [
      { color: COLORS.vermell, a: [0, 0], b: [2, 5],
        solucio: [[0,0],[0,1],[0,2],[0,3],[0,4],[0,5],[1,5],[2,5]] },
      { color: COLORS.verd, a: [1, 0], b: [5, 3],
        solucio: [[1,0],[2,0],[3,0],[4,0],[5,0],[5,1],[5,2],[5,3]] },
      { color: COLORS.blau, a: [1, 1], b: [5, 4],
        solucio: [[1,1],[1,2],[1,3],[1,4],[2,4],[3,4],[3,5],[4,5],[5,5],[5,4]] },
      { color: COLORS.groc, a: [2, 1], b: [4, 4],
        solucio: [[2,1],[3,1],[4,1],[4,2],[4,3],[4,4]] },
      { color: COLORS.lila, a: [2, 2], b: [3, 3],
        solucio: [[2,2],[2,3],[3,3]] }
    ]
  },

  // ---------- Nivel 4 · 6x6 · 5 parejas ----------
  {
    mida: 6,
    parelles: [
      { color: COLORS.vermell, a: [0, 0], b: [3, 2],
        solucio: [[0,0],[1,0],[2,0],[3,0],[3,1],[3,2]] },
      { color: COLORS.verd, a: [0, 1], b: [5, 5],
        solucio: [[0,1],[0,2],[0,3],[0,4],[0,5],[1,5],[2,5],[3,5],[4,5],[5,5]] },
      { color: COLORS.blau, a: [1, 1], b: [4, 3],
        solucio: [[1,1],[1,2],[1,3],[1,4],[2,4],[3,4],[4,4],[4,3]] },
      { color: COLORS.groc, a: [2, 1], b: [3, 3],
        solucio: [[2,1],[2,2],[2,3],[3,3]] },
      { color: COLORS.taronja, a: [4, 0], b: [5, 4],
        solucio: [[4,0],[5,0],[5,1],[5,2],[5,3],[5,4]] }
    ]
  }
];
