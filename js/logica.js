/* ============================================================
   CAMINS · logica.js
   Reglas del juego y estado de la partida.

   Este archivo NO dibuja nada ni sabe nada del ratón o del dedo.
   Solo responde a preguntas como "¿puedo avanzar a esta casilla?"
   y actualiza los caminos. Así las reglas se pueden probar por
   separado de la pantalla.

   Las referencias R1…R12 corresponden a la especificación v0.1.
   v0.5: R1 cambia → para ganar hay que unir las parejas Y llenar el tablero.

   Representación:
   - Una casilla es [fila, columna].
   - estat.camins[i] es la lista de casillas del camino de la pareja i.
     La primera casilla del camino es SIEMPRE el punto donde empezó.
   - estat.actiu es el número de la pareja que se está dibujando,
     o null si no se está dibujando nada.
   ============================================================ */

const Logica = (function () {

  /** ¿Son la misma casilla? */
  function mateixa(p, q) {
    return p[0] === q[0] && p[1] === q[1];
  }

  /** ¿Son casillas vecinas en horizontal o vertical? (R2: sin diagonales) */
  function veines(p, q) {
    return Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) === 1;
  }

  /** Crea el estado inicial de un nivel: todos los caminos vacíos. */
  function crearEstat(nivell) {
    return {
      nivell: nivell,
      camins: nivell.parelles.map(function () { return []; }),
      actiu: null
    };
  }

  /**
   * Si en la casilla hay un punto de color, devuelve el número de su
   * pareja. Si no hay punto, devuelve -1.
   */
  function parellaDelPunt(estat, casella) {
    const parelles = estat.nivell.parelles;
    for (let i = 0; i < parelles.length; i++) {
      if (mateixa(parelles[i].a, casella) || mateixa(parelles[i].b, casella)) {
        return i;
      }
    }
    return -1;
  }

  /**
   * Busca qué camino ocupa una casilla.
   * Devuelve { parella, posicio } o null si la casilla está libre.
   */
  function camiEnCasella(estat, casella) {
    for (let i = 0; i < estat.camins.length; i++) {
      const cami = estat.camins[i];
      for (let k = 0; k < cami.length; k++) {
        if (mateixa(cami[k], casella)) {
          return { parella: i, posicio: k };
        }
      }
    }
    return null;
  }

  /** Devuelve el otro punto de la pareja (el destino del camino). */
  function altrePunt(estat, i) {
    const parella = estat.nivell.parelles[i];
    const origen = estat.camins[i][0];
    return mateixa(origen, parella.a) ? parella.b : parella.a;
  }

  /** ¿El camino i une sus dos puntos? */
  function camiComplet(estat, i) {
    const cami = estat.camins[i];
    if (cami.length < 2) {
      return false;
    }
    return mateixa(cami[cami.length - 1], altrePunt(estat, i));
  }

  /** Número de parejas unidas. */
  function parellesUnides(estat) {
    let total = 0;
    for (let i = 0; i < estat.camins.length; i++) {
      if (camiComplet(estat, i)) {
        total++;
      }
    }
    return total;
  }

  /** v0.5: número de casillas ocupadas por algún camino. */
  function casellesOcupades(estat) {
    let total = 0;
    estat.camins.forEach(function (cami) {
      total += cami.length;   // los caminos nunca comparten casilla (R6)
    });
    return total;
  }

  /** v0.5: ¿están ocupadas TODAS las casillas del tablero? */
  function taulerPle(estat) {
    return casellesOcupades(estat) === estat.nivell.mida * estat.nivell.mida;
  }

  /**
   * R1 + R11: nivel superado.
   * v0.5 · CAMBIO DE REGLA: además de unir todas las parejas, el tablero
   * debe quedar lleno. Antes bastaba con unir las parejas, y los niveles
   * se resolvían con atajos (prueba del nivel 18 en v0.4).
   */
  function nivellSuperat(estat) {
    return parellesUnides(estat) === estat.nivell.parelles.length && taulerPle(estat);
  }

  /**
   * El jugador pulsa una casilla.
   * Devuelve true si empieza o retoma un camino.
   */
  function iniciar(estat, casella) {
    // R3 + R8: pulsar un punto borra su camino y empieza de nuevo desde él.
    const parella = parellaDelPunt(estat, casella);
    if (parella !== -1) {
      estat.camins[parella] = [casella];
      estat.actiu = parella;
      return true;
    }
    // R4 + R5: pulsar una casilla de un camino lo corta ahí y se continúa.
    // (Si es el extremo libre, el corte no elimina nada: simplemente se retoma.)
    const ocupant = camiEnCasella(estat, casella);
    if (ocupant !== null) {
      estat.camins[ocupant.parella].length = ocupant.posicio + 1;
      estat.actiu = ocupant.parella;
      return true;
    }
    // Casilla vacía: no pasa nada.
    return false;
  }

  /**
   * Intenta avanzar el camino activo a una casilla VECINA del final.
   * Devuelve true si el camino ha cambiado; false si el paso no es válido.
   */
  function avancar(estat, casella) {
    if (estat.actiu === null) {
      return false;
    }
    const i = estat.actiu;
    const cami = estat.camins[i];
    const final = cami[cami.length - 1];

    // R2: solo casillas vecinas.
    if (!veines(final, casella)) {
      return false;
    }

    // R5: volver sobre el propio camino lo acorta hasta esa casilla.
    // Se comprueba antes que R9 para poder retroceder aunque esté completo.
    const ocupant = camiEnCasella(estat, casella);
    if (ocupant !== null && ocupant.parella === i) {
      cami.length = ocupant.posicio + 1;
      return true;
    }

    // R9: un camino completo ya no crece.
    if (camiComplet(estat, i)) {
      return false;
    }

    // R7: no se pueden pisar los puntos de otro color.
    const parellaPunt = parellaDelPunt(estat, casella);
    if (parellaPunt !== -1 && parellaPunt !== i) {
      return false;
    }

    // R6: si la casilla es de otro camino, ese otro camino se corta y
    // conserva solo la parte anterior a la casilla pisada.
    if (ocupant !== null) {
      estat.camins[ocupant.parella].length = ocupant.posicio;
    }

    cami.push(casella);
    return true;
  }

  /** El jugador suelta el dedo o el ratón (R4: el camino se conserva). */
  function acabar(estat) {
    estat.actiu = null;
  }

  /**
   * Siguiente casilla en dirección al destino, en horizontal o vertical.
   * Avanza por el eje con más distancia pendiente; en diagonal alterna
   * fila y columna (efecto escalera). Sirve para rellenar las casillas
   * intermedias en los movimientos rápidos.
   */
  function pasCap(desde, fins) {
    const df = fins[0] - desde[0];
    const dc = fins[1] - desde[1];
    if (df === 0 && dc === 0) {
      return null;
    }
    if (Math.abs(df) >= Math.abs(dc)) {
      return [desde[0] + Math.sign(df), desde[1]];
    }
    return [desde[0], desde[1] + Math.sign(dc)];
  }

  /**
   * Lleva el camino activo hacia una casilla lejana, paso a paso,
   * aplicando las reglas en cada paso. Se detiene en el primer paso
   * no válido. Devuelve true si algo ha cambiado.
   */
  function avancarFins(estat, desti) {
    if (estat.actiu === null) {
      return false;
    }
    let canviat = false;
    // Límite de seguridad para no entrar nunca en un bucle infinito.
    const maxPassos = estat.nivell.mida * estat.nivell.mida * 2;
    for (let n = 0; n < maxPassos; n++) {
      const cami = estat.camins[estat.actiu];
      const seguent = pasCap(cami[cami.length - 1], desti);
      if (seguent === null) {
        break;
      }
      if (!avancar(estat, seguent)) {
        break;
      }
      canviat = true;
    }
    return canviat;
  }

  /**
   * Comprueba que las soluciones escritas en nivells.js son válidas.
   * Devuelve una lista de errores (vacía si el nivel es correcto).
   */
  function verificarSolucio(nivell) {
    const errors = [];
    const ocupades = {};

    nivell.parelles.forEach(function (p, i) {
      const s = p.solucio;
      if (!s || s.length < 2) {
        errors.push("Pareja " + i + ": sin solución");
        return;
      }
      const extrems = (mateixa(s[0], p.a) && mateixa(s[s.length - 1], p.b)) ||
                      (mateixa(s[0], p.b) && mateixa(s[s.length - 1], p.a));
      if (!extrems) {
        errors.push("Pareja " + i + ": la solución no va de un punto al otro");
      }
      s.forEach(function (c, k) {
        if (c[0] < 0 || c[1] < 0 || c[0] >= nivell.mida || c[1] >= nivell.mida) {
          errors.push("Pareja " + i + ": casilla fuera del tablero " + c);
        }
        if (k > 0 && !veines(s[k - 1], c)) {
          errors.push("Pareja " + i + ": salto no permitido en " + c);
        }
        const clau = c[0] + "," + c[1];
        if (ocupades[clau] !== undefined) {
          errors.push("Casilla " + clau + " usada por las parejas " + ocupades[clau] + " y " + i);
        }
        ocupades[clau] = i;
      });
    });

    // Ningún camino puede pasar por un punto de otra pareja.
    nivell.parelles.forEach(function (p, i) {
      [p.a, p.b].forEach(function (punt) {
        const clau = punt[0] + "," + punt[1];
        if (ocupades[clau] !== undefined && ocupades[clau] !== i) {
          errors.push("El punto " + clau + " de la pareja " + i + " lo pisa la pareja " + ocupades[clau]);
        }
      });
    });

    return errors;
  }

  // Funciones que pueden usar los demás archivos.
  return {
    crearEstat: crearEstat,
    iniciar: iniciar,
    avancar: avancar,
    avancarFins: avancarFins,
    acabar: acabar,
    camiComplet: camiComplet,
    parellesUnides: parellesUnides,
    nivellSuperat: nivellSuperat,
    casellesOcupades: casellesOcupades,   // v0.5
    taulerPle: taulerPle,                 // v0.5
    parellaDelPunt: parellaDelPunt,
    verificarSolucio: verificarSolucio
  };

})();
