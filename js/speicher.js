// Merkt sich den Fortschritt im Browser des Geräts (localStorage). Keine Übertragung an Server.
// Gespeichert: Widmung gesehen, Zutaten-Haken je Rezept (am Zutatentext), Haken „gebacken“ je Monat,
// aktueller Schritt je Rezept und das zuletzt begonnene Rezept.
// Kann der Browser nicht speichern (z. B. privater Modus), läuft alles weiter, nur ohne Gedächtnis.
'use strict';

const Speicher = (() => {
  const SCHLUESSEL = 'backjahr-v1';
  const leer = () => ({ widmungGesehen: false, zutaten: {}, gebacken: [], schritt: {}, zuletzt: null });

  function lade() {
    try {
      const roh = localStorage.getItem(SCHLUESSEL);
      return roh ? Object.assign(leer(), JSON.parse(roh)) : leer();
    } catch (e) { return leer(); }
  }
  let stand = lade();
  function sichere() {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify(stand)); } catch (e) { /* ohne Gedächtnis weiter */ }
  }

  return {
    widmungGesehen: () => stand.widmungGesehen,
    merkeWidmung() { stand.widmungGesehen = true; sichere(); },

    zutatAbgehakt: (nr, text) => (stand.zutaten[nr] || []).includes(text),
    setzeZutat(nr, text, an) {
      const liste = new Set(stand.zutaten[nr] || []);
      an ? liste.add(text) : liste.delete(text);
      stand.zutaten[nr] = [...liste];
      sichere();
    },
    zutatenZuruecksetzen(nr) { delete stand.zutaten[nr]; sichere(); },

    istGebacken: nr => stand.gebacken.includes(nr),
    setzeGebacken(nr, an) {
      stand.gebacken = stand.gebacken.filter(x => x !== nr);
      if (an) {
        stand.gebacken.push(nr);
        delete stand.schritt[nr];
        if (stand.zuletzt === nr) stand.zuletzt = null;
      }
      sichere();
    },

    schritt: nr => stand.schritt[nr] || 0,
    merkeSchritt(nr, n) { stand.schritt[nr] = n; stand.zuletzt = nr; sichere(); },
    zuletzt: () => (stand.zuletzt && stand.schritt[stand.zuletzt] ? { nr: stand.zuletzt, n: stand.schritt[stand.zuletzt] } : null),
  };
})();
