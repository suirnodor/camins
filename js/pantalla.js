/* ============================================================
   CAMINS · pantalla.js
   Dibuja el tablero, gestiona el ratón y el dedo, las pantallas
   (presentación y juego), los botones, los idiomas y el progreso.
   Las reglas NO están aquí: se piden a Logica (logica.js).

   v0.3 · Corrección del progreso guardado:
   - El progreso se guarda en el MOMENTO DE GANAR un nivel, no al
     pulsar un botón después (fallo de la prueba A).
   - Al ganar el último nivel se guarda "juego completado"
     (fallo de la prueba B).
   - Cargar o reiniciar un nivel ya NO modifica el progreso guardado:
     solo se puede bajar con "Nueva partida" / "Volver a empezar".

   v0.5 · Hay que llenar el tablero para ganar:
   - Indicador nuevo "Ple / Lleno" con el % de casillas ocupadas.
   - Mensaje de aviso si todas las parejas están unidas pero quedan huecos.
   ============================================================ */

(function () {

  // ---------- Referencias a los elementos de la página ----------
  const pantallaInici = document.getElementById("pantallaInici");
  const pantallaJoc = document.getElementById("pantallaJoc");
  const botoJugar = document.getElementById("botoJugar");
  const botoNovaPartida = document.getElementById("botoNovaPartida");
  const textCompletat = document.getElementById("textCompletat");   // v0.3
  const capaConfirmar = document.getElementById("capaConfirmar");
  const botoCancelar = document.getElementById("botoCancelar");
  const botoConfirmar = document.getElementById("botoConfirmar");
  const botoInici = document.getElementById("botoInici");
  const selectIdioma = document.getElementById("selectIdioma");
  const tauler = document.getElementById("tauler");
  const numNivell = document.getElementById("numNivell");
  const numParelles = document.getElementById("numParelles");
  const numPle = document.getElementById("numPle");                 // v0.5
  const missatge = document.getElementById("missatge");
  const botoReiniciar = document.getElementById("botoReiniciar");
  const botoSeguent = document.getElementById("botoSeguent");
  const pantallaFinal = document.getElementById("pantallaFinal");
  const botoTornarComencar = document.getElementById("botoTornarComencar");

  const SVG_NS = "http://www.w3.org/2000/svg";

  // ---------- Estado de la pantalla ----------
  let idioma = "ca";          // siempre catalán la primera vez (decisión A)
  let numNivellActual = 0;    // índice en NIVELLS (0 = nivel 1)
  let estat = null;           // estado de las reglas (null = aún no se ha jugado)
  let superat = false;        // true cuando el nivel actual está superado
  let punterActiu = null;     // identificador del dedo/ratón que dibuja
  let ultimaPosicio = null;   // última posición del puntero, en casillas (con decimales)

  // ============================================================
  // GUARDADO EN EL NAVEGADOR (localStorage)
  // Si el navegador no deja guardar, el juego funciona igual,
  // simplemente no recuerda nada al cerrar.
  // ============================================================

  function guardar(clau, valor) {
    try {
      localStorage.setItem(clau, String(valor));
    } catch (e) {
      // Guardado no disponible: se ignora.
    }
  }

  function llegir(clau) {
    try {
      return localStorage.getItem(clau);
    } catch (e) {
      return null;
    }
  }

  /** v0.3: borra una clave guardada (se usa al empezar una nueva partida). */
  function esborrar(clau) {
    try {
      localStorage.removeItem(clau);
    } catch (e) {
      // Guardado no disponible: se ignora.
    }
  }

  /** Nivel más alto desbloqueado (índice). Si no hay o es incorrecto, devuelve 0. */
  function nivellGuardat() {
    const valor = parseInt(llegir(CONFIG.CLAU_NIVELL), 10);
    if (isNaN(valor) || valor < 0 || valor >= NIVELLS.length) {
      return 0;
    }
    return valor;
  }

  /** v0.3: ¿se ha superado ya el último nivel? */
  function jocCompletat() {
    return llegir(CONFIG.CLAU_COMPLETAT) === "1";
  }

  /**
   * v0.3: se llama en el instante en que se gana un nivel.
   * - Último nivel: marca el juego como completado.
   * - Otro nivel: desbloquea el siguiente, pero SOLO si es más alto que
   *   lo ya guardado (repetir un nivel antiguo nunca hace perder progreso).
   */
  function guardarVictoria(index) {
    if (index === NIVELLS.length - 1) {
      guardar(CONFIG.CLAU_COMPLETAT, "1");
    } else if (index + 1 > nivellGuardat()) {
      guardar(CONFIG.CLAU_NIVELL, index + 1);
    }
  }

  /** v0.3: borra todo el progreso (Nueva partida / Volver a empezar). */
  function reiniciarProgres() {
    esborrar(CONFIG.CLAU_COMPLETAT);
    guardar(CONFIG.CLAU_NIVELL, 0);
  }

  // ============================================================
  // IDIOMAS
  // ============================================================

  /** Texto de una clave en el idioma actual. {n} se sustituye por n. */
  function t(clau, n) {
    let text = TEXTOS[idioma][clau];
    if (text === undefined) {
      text = TEXTOS.ca[clau];   // si faltara, catalán para no dejar huecos
    }
    if (n !== undefined) {
      text = text.replace("{n}", n);
    }
    return text;
  }

  /** Escribe todos los textos de la página en el idioma actual. */
  function aplicarIdioma() {
    document.documentElement.lang = idioma;
    document.querySelectorAll("[data-text]").forEach(function (el) {
      el.textContent = t(el.dataset.text);
    });
    document.querySelectorAll("[data-aria]").forEach(function (el) {
      el.setAttribute("aria-label", t(el.dataset.aria));
      el.title = t(el.dataset.aria);
    });
    document.querySelectorAll(".opcio-idioma").forEach(function (b) {
      b.classList.toggle("actiu", b.dataset.idioma === idioma);
    });
    selectIdioma.value = idioma;
    actualitzarBotonsInici();
    actualitzarMissatge();
  }

  /** Cambia de idioma y lo recuerda para la próxima vez. */
  function canviarIdioma(nou) {
    if (!TEXTOS[nou]) {
      return;
    }
    idioma = nou;
    guardar(CONFIG.CLAU_IDIOMA, nou);
    aplicarIdioma();
  }

  // ============================================================
  // PRESENTACIÓN Y CAMBIO DE PANTALLA
  // ============================================================

  /**
   * v0.3: ¿hay en memoria una partida a medias del nivel desbloqueado?
   * Solo entonces "Continuar" vuelve a ella con las líneas como estaban.
   * Si el nivel en memoria ya está superado, NO se vuelve a él: se va al
   * siguiente (corrección de la prueba A).
   */
  function hiHaPartidaAMitges() {
    return estat !== null && !superat && numNivellActual === nivellGuardat();
  }

  /**
   * Botones de la presentación (v0.3):
   * - Juego completado: aviso "✓ Juego completado" + botón "Volver a empezar".
   * - Con progreso (nivel 2 o más): "Continuar · Nivel N" y "Nueva partida".
   * - Sin progreso: "Jugar".
   */
  function actualitzarBotonsInici() {
    if (jocCompletat()) {
      textCompletat.hidden = false;
      botoJugar.textContent = t("tornarComencar");
      botoNovaPartida.hidden = true;   // "Volver a empezar" ya hace lo mismo
      return;
    }
    textCompletat.hidden = true;
    const nivell = nivellGuardat();
    if (nivell > 0) {
      botoJugar.textContent = t("continuar", nivell + 1);
      botoNovaPartida.hidden = false;
    } else {
      botoJugar.textContent = t("jugar");
      botoNovaPartida.hidden = true;
    }
  }

  function mostrarInici() {
    pantallaJoc.hidden = true;
    pantallaFinal.hidden = true;   // v0.3: por si estaba abierta
    pantallaInici.hidden = false;
    actualitzarBotonsInici();
  }

  function mostrarJoc() {
    pantallaInici.hidden = true;
    pantallaJoc.hidden = false;
  }

  // ============================================================
  // DIBUJO DEL TABLERO (SVG)
  // Cada casilla mide 1x1. La casilla [fila, col] ocupa de x=col a
  // x=col+1 y de y=fila a y=fila+1.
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
  // INDICADORES, MENSAJE Y BOTONES DEL JUEGO
  // ============================================================

  function actualitzarMissatge() {
    if (!estat) {
      return;
    }
    // v0.5: tres situaciones posibles
    if (superat) {
      missatge.textContent = t("nivellSuperat");
    } else if (Logica.parellesUnides(estat) === estat.nivell.parelles.length) {
      missatge.textContent = t("omplirTauler");   // unidas, pero con huecos
    } else {
      missatge.textContent = t("instruccions");
    }
    missatge.classList.toggle("exit", superat);
  }

  /** Se llama después de CUALQUIER cambio en los caminos (R11). */
  function actualitzarTot() {
    dibuixar();
    numNivell.textContent = String(numNivellActual + 1);
    numParelles.textContent = Logica.parellesUnides(estat) + "/" + estat.nivell.parelles.length;
    // v0.5: % del tablero ocupado. Math.floor para que no marque 100% sin estar lleno.
    const totalCaselles = estat.nivell.mida * estat.nivell.mida;
    numPle.textContent = Math.floor(Logica.casellesOcupades(estat) * 100 / totalCaselles) + "%";

    if (!superat && Logica.nivellSuperat(estat)) {
      superat = true;
      // Se termina el trazo en curso para que no se pueda seguir dibujando.
      Logica.acabar(estat);
      punterActiu = null;
      // v0.3: el progreso se guarda AQUÍ, en el instante de ganar.
      guardarVictoria(numNivellActual);
      if (numNivellActual === NIVELLS.length - 1) {
        pantallaFinal.hidden = false;   // último nivel: pantalla final
      }
    }

    botoSeguent.disabled = !superat || numNivellActual === NIVELLS.length - 1;
    actualitzarMissatge();
  }

  /**
   * Carga un nivel desde cero.
   * v0.3: ya NO guarda nada. Antes guardaba el índice cargado, y eso
   * podía BAJAR el progreso (por ejemplo, al reiniciar un nivel ya superado).
   */
  function carregarNivell(index) {
    numNivellActual = index;
    estat = Logica.crearEstat(NIVELLS[index]);
    superat = false;
    punterActiu = null;
    pantallaFinal.hidden = true;
    actualitzarTot();
  }

  /** v0.3: borra el progreso y empieza en el nivel 1. */
  function novaPartida() {
    reiniciarProgres();
    carregarNivell(0);
    mostrarJoc();
  }

  // ============================================================
  // RATÓN Y DEDO (Pointer Events: el mismo código sirve para los dos)
  // ============================================================

  /**
   * Posición del puntero en coordenadas del tablero, medidas en casillas
   * y con decimales. Ejemplo: {x: 2.5, y: 0.5} es el centro de la casilla
   * fila 0, columna 2. Puede quedar fuera del tablero.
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
   * casilla, y se procesa cada casilla por la que pasa el dedo.
   * Nota: si entre dos muestras se cruza una esquina en diagonal,
   * Logica.avancarFins() completa el paso intermedio con su propio criterio
   * (efecto escalera), que puede no coincidir con el recorrido exacto del dedo.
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

  // Jugar / Continuar / Volver a empezar (v0.3):
  // - Juego completado: empieza una partida nueva desde el nivel 1.
  // - Partida a medias en memoria del nivel desbloqueado: vuelve a ella
  //   con las líneas tal como estaban.
  // - En cualquier otro caso: carga el nivel desbloqueado desde cero.
  botoJugar.addEventListener("click", function () {
    if (jocCompletat()) {
      novaPartida();
      return;
    }
    if (!hiHaPartidaAMitges()) {
      carregarNivell(nivellGuardat());
    }
    mostrarJoc();
  });

  // Nueva partida: pide confirmación porque borra el progreso.
  botoNovaPartida.addEventListener("click", function () {
    capaConfirmar.hidden = false;
  });

  botoCancelar.addEventListener("click", function () {
    capaConfirmar.hidden = true;
  });

  botoConfirmar.addEventListener("click", function () {
    capaConfirmar.hidden = true;
    novaPartida();
  });

  // Inicio (⌂): no se pierde nada. La partida sigue en memoria y el
  // progreso ya se guardó al ganar; por eso no hace falta preguntar.
  botoInici.addEventListener("click", function () {
    mostrarInici();
  });

  botoReiniciar.addEventListener("click", function () {
    carregarNivell(numNivellActual);
  });

  botoSeguent.addEventListener("click", function () {
    if (superat && numNivellActual < NIVELLS.length - 1) {
      carregarNivell(numNivellActual + 1);
    }
  });

  // Pantalla final → "Volver a empezar": borra el progreso y vuelve al nivel 1.
  botoTornarComencar.addEventListener("click", function () {
    novaPartida();
  });

  document.querySelectorAll(".opcio-idioma").forEach(function (b) {
    b.addEventListener("click", function () {
      canviarIdioma(b.dataset.idioma);
    });
  });

  selectIdioma.addEventListener("change", function () {
    canviarIdioma(selectIdioma.value);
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

  // Cuadrícula de fondo de la ilustración de la presentación (5x5)
  const graellaLogo = document.querySelector(".logo-graella");
  for (let f = 0; f < 5; f++) {
    for (let c = 0; c < 5; c++) {
      graellaLogo.appendChild(crearSvg("rect", {
        x: c + 0.06, y: f + 0.06, width: 0.88, height: 0.88, rx: 0.14,
        fill: "#1f2b49", stroke: "#33426a", "stroke-width": 0.02
      }));
    }
  }

  // Versión visible (sale de config.js)
  document.querySelectorAll(".versio").forEach(function (el) {
    el.textContent = CONFIG.VERSIO;
  });

  // Idioma guardado; si no hay, catalán.
  const idiomaGuardat = llegir(CONFIG.CLAU_IDIOMA);
  if (idiomaGuardat && TEXTOS[idiomaGuardat]) {
    idioma = idiomaGuardat;
  }
  aplicarIdioma();
  mostrarInici();

})();
