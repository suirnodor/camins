/* ============================================================
   CAMINS · textos.js
   Diccionario de todos los textos visibles en los tres idiomas.

   REGLA DE MANTENIMIENTO:
   Si añades o cambias un texto, hazlo en LOS TRES idiomas.
   Al cargar el juego, comprobarTextos() avisa en la consola (F12)
   si falta alguna traducción.

   {n} dentro de un texto se sustituye por un número (ej.: el nivel).
   Los nombres de idioma (Català, Castellano, English) y la marca
   "Suirnodor Games" NO se traducen: están en index.html.
   ============================================================ */

const TEXTOS = {
  ca: {
    subtitol: "Uneix els colors",
    nivell: "Nivell",
    parelles: "Parelles",
    reiniciar: "↻ Reinicia",
    seguent: "Següent nivell →",
    instruccions: "Arrossega des d'un punt fins a la seva parella.",
    nivellSuperat: "Molt bé! Has unit totes les parelles.",
    jocCompletat: "Joc completat!",
    jocCompletatText: "Has superat tots els nivells.",
    tornarComencar: "Torna a començar",
    jugar: "▶ Juga",
    continuar: "▶ Continua · Nivell {n}",
    novaPartida: "Nova partida",
    confirmarTitol: "Nova partida?",
    confirmarText: "Tornaràs al nivell 1 i es perdrà el progrés guardat.",
    cancelar: "Cancel·la",
    confirmar: "Sí, comença",
    inici: "Inici"
  },
  es: {
    subtitol: "Une los colores",
    nivell: "Nivel",
    parelles: "Parejas",
    reiniciar: "↻ Reiniciar",
    seguent: "Siguiente nivel →",
    instruccions: "Arrastra desde un punto hasta su pareja.",
    nivellSuperat: "¡Muy bien! Has unido todas las parejas.",
    jocCompletat: "¡Juego completado!",
    jocCompletatText: "Has superado todos los niveles.",
    tornarComencar: "Volver a empezar",
    jugar: "▶ Jugar",
    continuar: "▶ Continuar · Nivel {n}",
    novaPartida: "Nueva partida",
    confirmarTitol: "¿Nueva partida?",
    confirmarText: "Volverás al nivel 1 y se perderá el progreso guardado.",
    cancelar: "Cancelar",
    confirmar: "Sí, empezar",
    inici: "Inicio"
  },
  en: {
    subtitol: "Connect the colors",
    nivell: "Level",
    parelles: "Pairs",
    reiniciar: "↻ Restart",
    seguent: "Next level →",
    instruccions: "Drag from a dot to its matching pair.",
    nivellSuperat: "Well done! All pairs are connected.",
    jocCompletat: "Game completed!",
    jocCompletatText: "You have cleared every level.",
    tornarComencar: "Play again",
    jugar: "▶ Play",
    continuar: "▶ Continue · Level {n}",
    novaPartida: "New game",
    confirmarTitol: "New game?",
    confirmarText: "You will go back to level 1 and lose your saved progress.",
    cancelar: "Cancel",
    confirmar: "Yes, start",
    inici: "Home"
  }
};

/**
 * Comprueba que los tres idiomas tienen exactamente las mismas claves.
 * Devuelve una lista de problemas (vacía si todo está bien).
 * Se usa solo para avisar en la consola; no cambia el juego.
 */
function comprobarTextos() {
  const problemes = [];
  const clausCatala = Object.keys(TEXTOS.ca);
  for (const idioma of Object.keys(TEXTOS)) {
    for (const clau of clausCatala) {
      if (!(clau in TEXTOS[idioma])) {
        problemes.push("Falta '" + clau + "' en " + idioma);
      }
    }
    for (const clau of Object.keys(TEXTOS[idioma])) {
      if (!(clau in TEXTOS.ca)) {
        problemes.push("Sobra '" + clau + "' en " + idioma);
      }
    }
  }
  return problemes;
}
