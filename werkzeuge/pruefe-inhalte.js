// Prüft inhalte/backjahr.md gegen Steffis Inhaltsdateien in material/inhalte/.
//  1. Jede angezeigte Zeile muss aus einer Zeile der Inhaltsdatei durch reines Weglassen
//     entstehen (gleiche Wörter, gleiche Reihenfolge, nichts ergänzt oder geändert).
//  2. Verboten: „[zu prüfen]“, Links, „Quelle“, „Rechnung“, „Hinweise (intern)“.
// Aufruf: node werkzeuge/pruefe-inhalte.js   (Ergebnis: OK oder Liste der Fehler)
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const ziel = fs.readFileSync(path.join(ROOT, 'inhalte/backjahr.md'), 'utf8').replace(/\r\n/g, '\n');
const quellDir = path.join(ROOT, 'material/inhalte');
const quellen = fs.readdirSync(quellDir).filter(f => f.endsWith('.md'))
  .map(f => fs.readFileSync(path.join(quellDir, f), 'utf8').replace(/\r\n/g, '\n'));

const woerter = s => s.replace(/[.,;:!?()„“"]/g, ' ').split(/\s+/).filter(Boolean);
const quellZeilen = quellen.flatMap(q => q.split('\n')).map(woerter).filter(w => w.length);

function istTeilfolge(teil, ganz) {
  let i = 0;
  for (const w of ganz) { if (w === teil[i]) i++; if (i === teil.length) return true; }
  return i === teil.length;
}

const VERBOTEN = /\[zu prüfen\]|https?:\/\/|Quelle|Rechnung|Hinweise \(intern\)/;
// Felder, die die Übertragung selbst setzt (Verknüpfungen, keine Texte)
const STRUKTUR = new Set(['Status', 'Grundteig', 'Art', 'Kommt vor in', 'Illustration', 'Bildbeschreibung']);

const fehler = [];
let feld = '', abschnitt = '', imKommentar = false, geprueft = 0;
ziel.split('\n').forEach((zeile, nr) => {
  if (zeile.startsWith('<!--')) imKommentar = true;
  if (imKommentar) { if (zeile.includes('-->')) imKommentar = false; return; }
  if (!zeile.trim() || zeile.startsWith('# ')) return;
  if (zeile.startsWith('## ')) { abschnitt = zeile.slice(3); feld = ''; return; }
  if (zeile.startsWith('### ')) { feld = zeile.slice(4); return; }
  if (VERBOTEN.test(zeile)) fehler.push(`Zeile ${nr + 1} (${abschnitt}, ${feld}): verbotener Text: ${zeile}`);
  if (STRUKTUR.has(feld)) return;
  const inhalt = zeile.replace(/^\s*(\d+\.\s+|-\s+(Tipp:|Ofen:|So geht's:)?\s*)/, '');
  const w = woerter(inhalt);
  geprueft++;
  if (!quellZeilen.some(q => istTeilfolge(w, q))) fehler.push(`Zeile ${nr + 1} (${abschnitt}, ${feld}): nicht wörtlich in der Inhaltsdatei: ${inhalt}`);
});

if (fehler.length) { console.log(`FEHLER (${fehler.length}):\n` + fehler.join('\n')); process.exit(1); }
console.log(`OK: ${geprueft} Zeilen geprüft, alle wörtlich aus der Inhaltsdatei, keine verbotenen Stellen.`);
