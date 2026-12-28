/* ============================================================
   CAMINS · pantalla.js
   Dibuja el tablero, gestiona el ratón y el dedo, los botones
   y los idiomas. Las reglas NO están aquí: se piden a Logica.
   ============================================================ */

(function () {

  // ---------- Referencias a los elementos de la página ----------
  const tauler = document.getElementById("tauler");
  const numNivell = document.getElementById("numNivell");
  const numParelles = document.getElementById("numParelles");
  const missatge = document.getElementById("missatge");
  const botoReiniciar = document.getElementById("botoReiniciar");
  const botoSeguent = document.getElementById("botoSeguent");
  const pantallaFinal = document.getElementById("pantallaFinal");
  const botoTornarComencar = document.getElementById("botoTornarComencar");

  const SVG_NS = "http://www.w3.org/2000/svg";
  const CLAU_IDIOMA = "camins.idioma";   // nombre con el que se guarda el idioma

  // ---------- Estado de la pantalla ----------
  let idioma = "ca";          // siempre catalán al empezar (decisión A)
  let numNivellActual = 0;    // índice en NIVELLS (0 = nivel 1)
  let estat = null;           // estado de las reglas (ver logica.js)
  let superat = false;        // true cuando el nivel actual está superado
  let punterActiu = null;     // identificador del dedo/ratón que dibuja
  let ultimaPosicio = null;   // última posición del puntero, en casillas (con decimales)

  // ============================================================
  // IDIOMAS
  // ============================================================

  /** Devuelve el texto de una clave en el idioma actual. */
  function t(clau) {
    const text = TEXTOS[idioma][clau];
    // Si faltara una traducción, se muestra el catalán para no dejar huecos.
    return text !== undefined ? text : TEXTOS.ca[clau];
  }

  /** Escribe todos los textos de la página en el idioma actual. */
  function aplicarIdioma() {
    document.documentElement.lang = idioma;
    document.querySelectorAll("[data-text]").forEach(function (el) {
      el.textContent = t(el.dataset.text);
    });
    document.querySelectorAll(".boto-idioma").forEach(function (b) {
      b.classList.toggle("actiu", b.dataset.idioma === idioma);
    });
    actualitzarMissatge();
  }

  /** Cambia de idioma y lo intenta recordar para la próxima vez. */
  function canviarIdioma(nou) {
    if (!TEXTOS[nou]) {
      return;
    }
    idioma = nou;
    try {
      localStorage.setItem(CLAU_IDIOMA, nou);
    } catch (e) {
      // Algunos navegadores bloquean el guardado: el juego sigue igual.
    }
    aplicarIdioma();
  }

  /** Lee el idioma guardado; si no hay o falla, se queda en catalán. */
  function llegirIdiomaGuardat() {
    try {
      const guardat = localStorage.getItem(CLAU_IDIOMA);
      if (guardat && TEXTOS[guardat]) {
        idioma = guardat;
      }
    } catch (e) {
      idioma = "ca";
    }
  }

  // ============================================================
  // DIBUJO DEL TABLERO (SVG)
  // Coordenadas: cada casilla mide 1x1. La casilla [fila, col]
  // ocupa de x=col a x=col+1 y de y=fila a y=fila+1.
  // Orden de dibujo: casillas → líneas → puntos.
  // Los puntos van al final para que SIEMPRE se vean (R10).
  // ============================================================

  /** Crea un elemento SVG con sus atributos. */
  function crearSvg(tipus, atributs) {
    const el = document.createElementNS(SVG_NS, tipus);
    for (const nom in atributs) {
      el.setAttribute(nom, atributs[nom]);
    }
    return el;
  }

  function dibuixar() {
    const nivell = estat.nivell;
    const mida = nivell.mida;
    tauler.setAttribute("viewBox", "0 0 " + mida + " " + mida);
    tauler.innerHTML = "";

    // 1) Casillas de fondo. Las ocupadas por un camino se tiñen de su color.
    const colorCasella = {};
    estat.camins.forEach(function (cami, i) {
      cami.forEach(function (c) {
        colorCasella[c[0] + "," + c[1]] = nivell.parelles[i].color;
      });
    });
    for (let f = 0; f < mida; f++) {
      for (let c = 0; c < mida; c++) {
        tauler.appendChild(crearSvg("rect", {
          x: c + 0.04, y: f + 0.04, width: 0.92, height: 0.92, rx: 0.12,
          fill: "#263451", stroke: "#344564", "stroke-width": 0.02
        }));
        const color = colorCasella[f + "," + c];
        if (color) {
          tauler.appendChild(crearSvg("rect", {
            x: c + 0.04, y: f + 0.04, width: 0.92, height: 0.92, rx: 0.12,
            fill: color, "fill-opacity": 0.18
          }));
        }
      }
    }

    // 2) Líneas continuas por el centro de las casillas (R12).
    estat.camins.forEach(function (cami, i) {
      if (cami.length < 2) {
        return;
      }
      const punts = cami.map(function (c) {
        return (c[1] + 0.5) + "," + (c[0] + 0.5);
      }).join(" ");
      tauler.appendChild(crearSvg("polyline", {
        points: punts,
        fill: "none",
        stroke: nivell.parelles[i].color,
        "stroke-width": 0.34,
        "stroke-linecap": "round",    // extremos redondeados
        "stroke-linejoin": "round"    // giros limpios, sin cortes
      }));
    });

    // 3) Puntos de color, siempre encima de todo (R10).
    nivell.parelles.forEach(function (p) {
      [p.a, p.b].forEach(function (punt) {
        tauler.appendChild(crearSvg("circle", {
          cx: punt[1] + 0.5, cy: punt[0] + 0.5, r: 0.32, fill: p.color
        }));
      });
    });
  }

  // ============================================================
  // INDICADORES, MENSAJE Y BOTONES
  // ============================================================

  function actualitzarMissatge() {
    if (!estat) {
      return;
    }
    missatge.textContent = superat ? t("nivellSuperat") : t("instruccions");
    missatge.classList.toggle("exit", superat);
  }

  /** Se llama después de CUALQUIER cambio en los caminos (R11). */
  function actualitzarTot() {
    dibuixar();
    numNivell.textContent = String(numNivellActual + 1);
    numParelles.textContent = Logica.parellesUnides(estat) + "/" + estat.nivell.parelles.length;

    if (!superat && Logica.nivellSuperat(estat)) {
      superat = true;
      // Se termina el trazo en curso para que no se pueda seguir dibujando.
      Logica.acabar(estat);
      punterActiu = null;
      if (numNivellActual === NIVELLS.length - 1) {
        pantallaFinal.hidden = false;   // último nivel: pantalla final
      }
    }
    botoSeguent.disabled = !superat || numNivellActual === NIVELLS.length - 1;
    actualitzarMissatge();
  }

  /** Carga un nivel desde cero. */
  function carregarNivell(index) {
    numNivellActual = index;
    estat = Logica.crearEstat(NIVELLS[index]);
    superat = false;
    punterActiu = null;
    pantallaFinal.hidden = true;
    actualitzarTot();
  }

  // ============================================================
  // RATÓN Y DEDO (Pointer Events: el mismo código sirve para los dos)
  // ============================================================

  /**
   * Convierte la posición del puntero en coordenadas del tablero, medidas
   * en casillas y con decimales. Ejemplo: {x: 2.5, y: 0.5} es el centro de
   * la casilla fila 0, columna 2. Puede quedar fuera del tablero.
   */
  function posicioDesDe(event) {
    const rect = tauler.getBoundingClientRect();
    const mida = estat.nivell.mida;
    return {
      x: (event.clientX - rect.left) / rect.width * mida,
      y: (event.clientY - rect.top) / rect.height * mida
    };
  }

  /** Casilla [fila, col] de una posición, o null si está fuera del tablero. */
  function casellaDe(pos) {
    const mida = estat.nivell.mida;
    if (pos.x < 0 || pos.y < 0 || pos.x >= mida || pos.y >= mida) {
      return null;
    }
    return [Math.floor(pos.y), Math.floor(pos.x)];
  }

  tauler.addEventListener("pointerdown", function (event) {
    if (superat || punterActiu !== null) {
      return;   // nivel terminado, o ya hay otro dedo dibujando
    }
    const pos = posicioDesDe(event);
    const casella = casellaDe(pos);
    if (casella === null) {
      return;
    }
    if (Logica.iniciar(estat, casella)) {
      punterActiu = event.pointerId;
      ultimaPosicio = pos;
      // Captura: el tablero sigue recibiendo el movimiento aunque el
      // puntero salga de él (P16).
      try {
        tauler.setPointerCapture(event.pointerId);
      } catch (e) {
        // Si el navegador no permite la captura, se sigue dibujando igual
        // mientras el puntero esté sobre el tablero.
      }
      actualitzarTot();
    }
    event.preventDefault();
  });

  /*
   * MOVIMIENTOS RÁPIDOS (P3, P4)
   * El navegador no avisa de cada píxel: si el dedo va rápido, entre dos
   * avisos puede saltar varias casillas. Para no perderlas, se recorre el
   * segmento entre la posición anterior y la actual en pasos de 1/4 de
   * casilla, y se procesa cada casilla por la que pasa de verdad el dedo.
   * Así el camino sigue la trayectoria real y no "inventa" otra ruta.
   */
  const PAS_MOSTREIG = 0.25;   // en casillas

  tauler.addEventListener("pointermove", function (event) {
    if (event.pointerId !== punterActiu || estat.actiu === null) {
      return;
    }
    const pos = posicioDesDe(event);
    const dx = pos.x - ultimaPosicio.x;
    const dy = pos.y - ultimaPosicio.y;
    const passos = Math.max(1, Math.ceil(Math.hypot(dx, dy) / PAS_MOSTREIG));
    let canviat = false;
    let anterior = null;

    for (let k = 1; k <= passos; k++) {
      const casella = casellaDe({
        x: ultimaPosicio.x + dx * k / passos,
        y: ultimaPosicio.y + dy * k / passos
      });
      // Fuera del tablero o misma casilla que la muestra anterior: nada que hacer.
      if (casella === null || (anterior && casella[0] === anterior[0] && casella[1] === anterior[1])) {
        continue;
      }
      anterior = casella;
      if (estat.actiu === null) {
        break;
      }
      // Solo se avanza hacia casillas cercanas al final del camino
      // (vecina, o en diagonal al cruzar una esquina). Si el camino se ha
      // quedado bloqueado y el dedo sigue lejos, no se salta hasta él.
      const cami = estat.camins[estat.actiu];
      const final = cami[cami.length - 1];
      const distancia = Math.abs(final[0] - casella[0]) + Math.abs(final[1] - casella[1]);
      if (distancia >= 1 && distancia <= 2) {
        if (Logica.avancarFins(estat, casella)) {
          canviat = true;
        }
      }
    }

    ultimaPosicio = pos;
    if (canviat) {
      actualitzarTot();
    }
    event.preventDefault();
  });

  function acabarTrac(event) {
    if (event.pointerId !== punterActiu) {
      return;
    }
    Logica.acabar(estat);   // R4: el camino queda como está
    punterActiu = null;
    ultimaPosicio = null;
    actualitzarTot();
  }
  tauler.addEventListener("pointerup", acabarTrac);
  tauler.addEventListener("pointercancel", acabarTrac);

  // ============================================================
  // BOTONES
  // ============================================================

  botoReiniciar.addEventListener("click", function () {
    carregarNivell(numNivellActual);
  });

  botoSeguent.addEventListener("click", function () {
    if (superat && numNivellActual < NIVELLS.length - 1) {
      carregarNivell(numNivellActual + 1);
    }
  });

  botoTornarComencar.addEventListener("click", function () {
    carregarNivell(0);
  });

  document.querySelectorAll(".boto-idioma").forEach(function (b) {
    b.addEventListener("click", function () {
      canviarIdioma(b.dataset.idioma);
    });
  });

  // ============================================================
  // ARRANQUE
  // ============================================================

  // Comprobaciones automáticas visibles en la consola (F12).
  const problemesTextos = comprobarTextos();
  if (problemesTextos.length === 0) {
    console.log("Textos: OK en los 3 idiomas");
  } else {
    console.error("Textos con problemas:", problemesTextos);
  }
  NIVELLS.forEach(function (nivell, i) {
    const errors = Logica.verificarSolucio(nivell);
    if (errors.length === 0) {
      console.log("Nivel " + (i + 1) + ": solución verificada OK");
    } else {
      console.error("Nivel " + (i + 1) + " con errores:", errors);
    }
  });

  llegirIdiomaGuardat();
  carregarNivell(0);
  aplicarIdioma();
})();
