// Überträgt Steffis Inhaltsdateien aus material/inhalte/ nach inhalte/backjahr.md
// und schreibt material/PRUEFLISTE.md.
// Regeln (SPEC.md Abschnitt 6): nur weglassen, nie umformulieren.
//  - Abschnitte „Hinweise (intern)“ und Quellen fallen weg.
//  - Zeilen mit „[zu prüfen]“ fallen ganz weg.
//  - An Steffi gerichtete Sätze (und Klammerzusätze) fallen weg.
//  - Alles Ausgelassene steht in der Prüfliste.
// Aufruf: node werkzeuge/inhalte-uebertragen.js
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const QUELLE_REZEPTE = path.join(ROOT, 'material/inhalte/INTERN_Rezepte_Backjahr_FINAL.md');
const QUELLE_GRUNDLAGEN = path.join(ROOT, 'material/inhalte/Grundlagen_Backjahr_FINAL.md');
const ZIEL = path.join(ROOT, 'inhalte/backjahr.md');
const PRUEFLISTE = path.join(ROOT, 'material/PRUEFLISTE.md');

// Woran ein an Steffi gerichteter Satz zu erkennen ist
const MARKER = /Quelle|Vorlage|Zettel|Rechnung|Oetker|ungetestet|Planung|Probebacken|\blaut\b|\b[Mm]eine?\b|Vorschlag|bitte|Steffi|https?:\/\/|aus einem anderen Rezept/;
const MARKEN = /Amarula|Grand Marnier|Nutella|Crème légère|Oetker/;
const UNSICHER = /vergleichbaren Rezepten|Ähnliche Kuchen|Das Original/;
const ZU_PRUEFEN = '[zu prüfen]';

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const REZEPT_FELDER = ['Titel', 'Kurzbeschreibung', 'Zeit', 'Schwierigkeit', 'Ergibt', 'Benötigte Geräte', 'Zutaten', 'Schritte', 'Backtipps', 'Geschmack variieren', 'Haltbarkeit & Aufbewahren'];
const PFLICHT = ['Titel', 'Kurzbeschreibung', 'Zeit', 'Schwierigkeit', 'Ergibt', 'Benötigte Geräte', 'Zutaten', 'Schritte'];

const pruef = []; // { bereich, feld, art, wortlaut }
function melde(bereich, feld, art, wortlaut) { pruef.push({ bereich, feld, art, wortlaut: (wortlaut || '').trim() }); }

// Satz- bzw. Teilsatzgrenzen: nach . ! ? (vor Großbuchstaben) oder nach ;
function zerlegeSaetze(text) {
  const teile = [];
  const re = /(?<=[a-zäöüß)\]“"%][.!?])\s+(?=[A-ZÄÖÜ„0-9])|(?<=;)\s+/g;
  let start = 0, m;
  while ((m = re.exec(text)) !== null) { teile.push(text.slice(start, m.index)); start = m.index + m[0].length; }
  teile.push(text.slice(start));
  return teile.filter(t => t.trim() !== '');
}

// Entfernt an Steffi gerichtete Klammerzusätze und Sätze. Gibt den Rest zurück (ggf. leer).
function filtere(text, bereich, feld) {
  if (!MARKER.test(text)) return text;
  let rest = text.replace(/\s*\(([^()]*)\)/g, (ganz, innen) => {
    if (MARKER.test(innen)) { melde(bereich, feld, 'Klammerzusatz an Steffi weggelassen', ganz.trim()); return ''; }
    return ganz;
  });
  if (!MARKER.test(rest)) return rest;
  const behalten = [];
  for (const satz of zerlegeSaetze(rest)) {
    if (MARKER.test(satz)) melde(bereich, feld, 'Satz an Steffi weggelassen', satz);
    else behalten.push(satz);
  }
  return behalten.join(' ').replace(/;\s*$/, '').trim();
}

function pruefeHinweise(text, bereich, feld) {
  const m1 = text.match(MARKEN); if (m1) melde(bereich, feld, `Markenname „${m1[0]}“ (angezeigt, nicht geändert)`, text);
  const m2 = text.match(UNSICHER); if (m2) melde(bereich, feld, 'Formulierung klingt nach Recherche-Notiz (angezeigt, bitte prüfen)', text);
}

// Teilt eine Datei in Abschnitte nach Überschriften einer Ebene
function abschnitte(zeilen, praefix) {
  const out = []; let akt = null;
  for (const z of zeilen) {
    if (z.startsWith(praefix + ' ')) { akt = { kopf: z.slice(praefix.length + 1).trim(), zeilen: [] }; out.push(akt); }
    else if (akt) akt.zeilen.push(z);
  }
  return out;
}

// ---------- Rezepte ----------
function uebertrageRezepte(text) {
  const zeilen = text.replace(/\r\n/g, '\n').split('\n');
  // Status aus der Übersichtstabelle
  const status = {};
  for (const z of zeilen) {
    const m = z.match(/^\|\s*(\S+)\s*\|\s*[^|]+\|\s*([^|]+)\|$/);
    if (m && MONATE.includes(m[1])) status[m[1]] = m[2].trim().startsWith('fertig') ? 'fertig' : 'Rezept folgt';
  }
  const out = [];
  for (const block of abschnitte(zeilen, '##')) {
    const km = block.kopf.match(/^(\d\d)\s+(\S+)$/);
    if (!km) continue; // Lesehinweise, Übersicht, Offen
    const [, nr, monat] = km;
    const bereich = `${nr} ${monat}`;
    const felder = {};
    for (const f of abschnitte(block.zeilen, '###')) felder[f.kopf] = f.zeilen;
    for (const name of Object.keys(felder)) {
      if (name === 'Hinweise (intern)') {
        const n = felder[name].filter(z => z.trim()).length;
        melde(bereich, name, `Abschnitt komplett weggelassen (${n} Zeilen, Wortlaut siehe Inhaltsdatei)`, '');
      } else if (!REZEPT_FELDER.includes(name)) {
        melde(bereich, name, 'Unbekanntes Feld, nicht übernommen', felder[name].join(' '));
      }
    }
    out.push(`## ${nr} ${monat}`, '');
    const ausgabe = {};
    for (const name of REZEPT_FELDER) {
      const roh = felder[name];
      if (!roh) { ausgabe[name] = []; continue; }
      const neu = [];
      for (const z of roh) {
        if (z.trim() === '') { neu.push(''); continue; }
        if (z.includes(ZU_PRUEFEN)) { melde(bereich, name, 'Zeile mit [zu prüfen] weggelassen', z); continue; }
        // Präfix (Listenpunkt, Schrittnummer, Tipp/Ofen) abtrennen
        const pm = z.match(/^(\s*(?:\d+\.\s+|-\s+(?:Tipp:|Ofen:|So geht's:)\s*|-\s+)?)(.*)$/);
        const praefix = pm[1], inhalt = pm[2];
        const gefiltert = name === 'Titel' ? inhalt : filtere(inhalt, bereich, name);
        if (gefiltert.trim() === '') continue;
        if (name !== 'Titel') pruefeHinweise(gefiltert, bereich, name);
        neu.push(praefix + gefiltert);
      }
      // überzählige Leerzeilen am Rand entfernen
      while (neu.length && neu[0] === '') neu.shift();
      while (neu.length && neu[neu.length - 1] === '') neu.pop();
      ausgabe[name] = neu;
    }
    // Gruppenüberschriften ohne Einträge entfernen (Zutaten)
    if (ausgabe['Zutaten']) {
      const z = ausgabe['Zutaten'];
      ausgabe['Zutaten'] = z.filter((zeile, i) => {
        if (!/:$/.test(zeile) || zeile.startsWith('-')) return true;
        const naechste = z.slice(i + 1).find(x => x.trim() !== '');
        return naechste && naechste.startsWith('-');
      });
    }
    const st = status[monat] || 'fertig';
    for (const name of REZEPT_FELDER) {
      if (name === 'Kurzbeschreibung') {
        out.push('### Status', st, '');
        if (GRUNDTEIG_VON[monat]) out.push('### Grundteig', GRUNDTEIG_VON[monat], '');
        if (REZEPTBILD[monat]) out.push('### Illustration', REZEPTBILD[monat], '');
      }
      const inhalt = ausgabe[name];
      const hatInhalt = inhalt.some(z => z.trim() !== '');
      if (!hatInhalt) {
        if (PFLICHT.includes(name)) melde(bereich, name, 'PFLICHTFELD FEHLT nach dem Weglassen – App zeigt den Fehlerhinweis', '');
        else if (felder[name]) melde(bereich, name, 'Bereich ist nach dem Weglassen leer und wird in der App ausgeblendet', '');
        continue;
      }
      out.push(`### ${name}`, ...(name === 'Schritte' ? mitVerweisen(inhalt, monat) : inhalt), '');
    }
  }
  return out;
}

// Einzelbild je Rezept (Datei in illustrationen/). Steffi, 14.12.2026
const REZEPTBILD = {
  'Januar': '01-januar.jpg', 'Februar': '02-februar.jpg', 'März': '03-maerz.jpg', 'April': '04-april.jpg',
  'Mai': 'mai-orangenkuchen.jpg', 'Juni': '06-juni.jpg', 'Juli': '07-juli.jpg', 'August': '08-august.jpg',
  'September': '09-september.jpg', 'Oktober': '10-oktober.jpg', 'November': '11-november.jpg', 'Dezember': '12-dezember.jpg',
};

// ---------- „So geht's“: Verweise aus Schritten auf Grundlagen (SPEC F14) ----------
// Je Eintrag: Anfang oder Teil des Schritts und die Grundlage. Höchstens ein Verweis je Schritt.
const R = 'Rührteig', H = 'Hefeteig', M = 'Mürbeteig', T = 'Eier trennen', E = 'Eischnee schlagen und unterheben',
  F = 'Backform vorbereiten', G = 'Garprobe (Stäbchenprobe)';
const SOGEHTS = {
  'Januar': [['Fette die Gugelhupfform', F], ['Trenne die Eier', T], ['Schlage die Eigelbe', R], ['Schlage das Eiweiß', E], ['Hebe den Eischnee', E], ['Stäbchenprobe', G]],
  'Februar': [['Boden der Springform', F], ['verknete alles zu einem Teig', M]],
  'März': [['Fette die Springform', F], ['Trenne die Eier', T], ['Schlage Eigelbe', R], ['Hebe zum Schluss den Eischnee', E], ['Stäbchenprobe', G]],
  'April': [['Gib das Mehl in die Rührschüssel', H]],
  'Mai': [['fette den Boden der Springform', F], ['Gib Mehl, Backpulver', R]],
  'Juni': [['Fette das Backblech', F], ['Schlage die weiche Butter', R]],
  'Juli': [['Knete alles', H], ['Fette die Kastenform', F]],
  'August': [['Trenne das Ei', T], ['Gib Mehl und Salz', M]],
  'September': [['Boden der Springform', F]],
  'Oktober': [['Fette den Boden der Springform', F]],
  'Dezember': [['Verknete alles mit den Händen', M]],
};
function mitVerweisen(zeilen, monat) {
  const offen = [...(SOGEHTS[monat] || [])];
  const out = [];
  for (const z of zeilen) {
    out.push(z);
    if (!/^\d+\.\s/.test(z)) continue;
    const i = offen.findIndex(([teil]) => z.includes(teil));
    if (i >= 0) out.push(`   - So geht's: ${offen.splice(i, 1)[0][1]}`);
  }
  for (const [teil, ziel] of offen) console.warn(`Verweis nicht gesetzt: ${monat}, „${teil}“ → ${ziel}`);
  return out;
}

// ---------- Widmung ----------
// Abschnitte „## Widmung“, „## So geht's“, „## Hinweis“ aus einer der Inhaltsdateien, wörtlich.
// Leerzeilen bleiben erhalten (Absätze der Widmung).
function uebertrageText(name, ...texte) {
  for (const text of texte) {
    const a = abschnitte(text.replace(/\r\n/g, '\n').split('\n'), '##').find(x => x.kopf === name);
    const inhalt = a ? a.zeilen.filter(z => !z.includes(ZU_PRUEFEN)).join('\n').trim() : '';
    if (inhalt) return [`## ${name}`, '', ...inhalt.split('\n'), ''];
  }
  return [];
}

// ---------- Grundlagen ----------
const GRUNDTEIG_VON = {}; // Monat -> Grundteig (aus der Grundlagen-Datei)
const AUSGEBLENDET = ['Kuvertüre schmelzen']; // Entscheidung Steffi, 06.12.2026
// Erklärbilder (Steffi, 06.12.2026). Bildbeschreibung = Abschrift der Bildtexte, für Screenreader.
const ILLUSTRATION = {
  'Hefeteig': ['g-hefeteig.jpg', 'Grundteig 01: Hefeteig. 01 Milch & Butter erwärmen (37 °C, handwarm). 02 Hefeteig kneten. 03 Teig gehen lassen.'],
  'Mürbeteig': ['g-muerbeteig.jpg', 'Grundteig 02: Mürbeteig (3-2-1). 1. Proportionen: 3 Mehl, 2 Butter, 1 Zucker. 2. Schnell kneten: schnell zusammenfügen, ohne Überarbeiten. 3. Kühlen: 30–60 Min im Kühlschrank ruhen lassen.'],
  'Rührteig': ['g-ruehrteig.jpg', 'Grundteig 03: Rührteig. 1 Aufschlagen: weiche Butter und Zucker. 2 Ei für Ei unterrühren. 3 Unterheben: Mehl und Backpulver.'],
  'Eier trennen': ['g-eier-trennen-eischnee.jpg', 'Grundtechniken B & C: Eier trennen & Eischnee. 01 Eier trennen. 02 Eischnee schlagen. 03 Unterheben.'],
  'Eischnee schlagen und unterheben': ['g-eier-trennen-eischnee.jpg', 'Grundtechniken B & C: Eier trennen & Eischnee. 01 Eier trennen. 02 Eischnee schlagen. 03 Unterheben.'],
  'Backform vorbereiten': ['g-backform-garprobe.jpg', 'Grundtechniken A & E: Backform & Garprobe. 1. Backform vorbereiten. 2. Springform auskleiden. 3. Garprobe (Stäbchenprobe).'],
  'Garprobe (Stäbchenprobe)': ['g-backform-garprobe.jpg', 'Grundtechniken A & E: Backform & Garprobe. 1. Backform vorbereiten. 2. Springform auskleiden. 3. Garprobe (Stäbchenprobe).'],
};
function monateAus(text) { return MONATE.filter(m => new RegExp(`(^|[\\s,])${m}(\\s|,|\\(|$)`).test(text)); }

function uebertrageGrundlagen(text) {
  const zeilen = text.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  for (const gruppe of abschnitte(zeilen, '##')) {
    let art;
    if (/Grundteige/.test(gruppe.kopf)) art = 'Grundteig';
    else if (/Grundtechniken/.test(gruppe.kopf)) art = 'Grundtechnik';
    else continue; // „Offen“
    for (const g of abschnitte(gruppe.zeilen, '###')) {
      const titel = g.kopf.replace(/^(\d+|[A-Z])\.\s+/, '');
      const bereich = `Grundlage: ${titel}`;
      if (AUSGEBLENDET.includes(titel)) { melde(bereich, '–', 'Ganze Grundlage ausgeblendet (Entscheidung 06.12.2026)', ''); continue; }
      const ablauf = [], hilfen = []; let monate = [];
      let inErgaenzung = false;
      for (const z of g.zeilen) {
        if (z.trim() === '') { inErgaenzung = false; continue; }
        if (inErgaenzung && z.startsWith('- ')) { melde(bereich, 'Ergänzungen', 'Zeile weggelassen (Quellen-Notiz)', z); continue; }
        inErgaenzung = false;
        const lm = z.match(/^([^:]{1,40}):\s*(.*)$/);
        const label = lm ? lm[1] : '';
        const rest = lm ? lm[2] : z;
        if (/^Quelle/.test(label)) { melde(bereich, 'Quelle', 'Quelle weggelassen', ''); continue; }
        if (/^Ergänzungen/.test(label)) { inErgaenzung = true; melde(bereich, 'Ergänzungen', 'Überschrift weggelassen', z); continue; }
        if (/^Monate$/.test(label)) {
          monate = monateAus(rest);
          if (art === 'Grundteig') for (const m of monate) GRUNDTEIG_VON[m] = titel;
          continue;
        }
        if (/^Hilfen$/.test(label)) {
          for (const teil of rest.split(/;\s+/)) {
            const f = filtere(teil, bereich, 'Wenn etwas schiefgeht');
            if (f) { pruefeHinweise(f, bereich, 'Wenn etwas schiefgeht'); hilfen.push(f); }
          }
          continue;
        }
        if (/^(Zutaten|Lücken|Inkonsistenz|Hinweis|Abkürzung|Ergänzung|Grundrezept)/.test(label) || /^Grundrezept/.test(z)) {
          melde(bereich, label || 'Text', 'Notiz weggelassen (kein App-Feld oder an Steffi gerichtet)', z);
          continue;
        }
        // alles andere ist der Ablauf; nur das Etikett „Ablauf:“ entfällt
        const text = label === 'Ablauf' ? rest : z;
        const f = filtere(text, bereich, 'Ablauf');
        for (const satz of zerlegeSaetze(f)) {
          if (satz.endsWith(';')) { ablauf.push(satz); continue; }
          pruefeHinweise(satz, bereich, 'Ablauf'); ablauf.push(satz);
        }
      }
      // Ablauf: „;“ am Satzende gehört zum nächsten Satz – wieder zusammenführen
      const ablaufSaetze = [];
      for (const s of ablauf) {
        if (ablaufSaetze.length && ablaufSaetze[ablaufSaetze.length - 1].endsWith(';')) ablaufSaetze[ablaufSaetze.length - 1] += ' ' + s;
        else ablaufSaetze.push(s);
      }
      melde(bereich, 'Kurzbeschreibung', 'Feld fehlt in der Inhaltsdatei – wird ausgeblendet', '');
      if (!monate.length) melde(bereich, 'Kommt vor in', 'Feld fehlt in der Inhaltsdatei – wird ausgeblendet', '');
      if (!hilfen.length) melde(bereich, 'Wenn etwas schiefgeht', 'Keine Hilfen in der Inhaltsdatei – wird ausgeblendet', '');
      out.push(`## Grundlage: ${titel}`, '', '### Art', art, '');
      if (ablaufSaetze.length) out.push('### Ablauf', ...ablaufSaetze.map((s, i) => `${i + 1}. ${s}`), '');
      else melde(bereich, 'Ablauf', 'PFLICHTFELD FEHLT', '');
      if (hilfen.length) out.push('### Wenn etwas schiefgeht', ...hilfen.map(h => `- ${h}`), '');
      if (monate.length) out.push('### Kommt vor in', monate.join(', '), '');
      if (ILLUSTRATION[titel]) out.push('### Illustration', ILLUSTRATION[titel][0], '', '### Bildbeschreibung', ILLUSTRATION[titel][1], '');
    }
  }
  return out;
}

// ---------- Ausführen ----------
const heute = new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
const grundlagen = uebertrageGrundlagen(fs.readFileSync(QUELLE_GRUNDLAGEN, 'utf8')); // zuerst: liefert Grundteig je Monat
const rezepte = uebertrageRezepte(fs.readFileSync(QUELLE_REZEPTE, 'utf8'));

const quellTexte = [QUELLE_REZEPTE, QUELLE_GRUNDLAGEN].map(p => fs.readFileSync(p, 'utf8'));
const widmung = uebertrageText('Widmung', ...quellTexte);
const soGehts = uebertrageText("So geht's", ...quellTexte);
const hinweis = uebertrageText('Hinweis', ...quellTexte);

const kopf = [
  '# Backjahr 2027 – Inhalte der App',
  '',
  '<!-- Diese Datei liest die App. Kleine Korrekturen dürfen hier direkt gemacht werden.',
  '     Aufbau: „## 01 Januar“ = Rezept, „## Grundlage: …“ = Grundlage, „## Widmung“ = Widmungstext.',
  '     Unter jedem Abschnitt stehen Felder als „### Feldname“.',
  `     Erzeugt am ${heute} aus material/inhalte/ mit werkzeuge/inhalte-uebertragen.js. -->`,
  '',
];
fs.mkdirSync(path.dirname(ZIEL), { recursive: true });
fs.writeFileSync(ZIEL, [...kopf, ...widmung, ...soGehts, ...hinweis, ...rezepte, ...grundlagen].join('\n').replace(/\n{3,}/g, '\n\n'), 'utf8');

// Prüfliste
const p = [
  '# INTERN_Pruefliste_Backjahr_v1',
  `Stand: ${heute}`,
  '',
  'Was bei der Übertragung nach inhalte/backjahr.md weggelassen wurde oder offen ist. Klären in der Inhaltsdatei, dann „Inhalte aktualisieren“.',
  '',
  '## Allgemein',
  widmung.length ? '- Widmung: übernommen.' : '- Widmung: fehlt noch (Willkommensseite zeigt einen neutralen Platzhalter).',
  '- Grundlagen-Übersicht (S6): SPEC nennt einen Einleitungssatz; der Text fehlt in der Inhaltsdatei, wird ausgeblendet.',
  "- „So geht's“-Verweise aus Schritten auf Grundlagen: Zuordnung steht in werkzeuge/inhalte-uebertragen.js (SOGEHTS).",
  '',
  '## Erklärbilder Grundlagen (06.12.2026)',
  '- Bildbeschreibungen (für Screenreader) sind Abschriften der Bildtexte, von Claude Code erstellt – bitte gegenlesen (inhalte/backjahr.md, Feld „Bildbeschreibung“).',
  '- Hefeteig-Bild nennt „37 °C handwarm“. Die Inhaltsdatei nennt keine Milchtemperatur (Satz stammt aus einer ausgelassenen Quellen-Notiz, Grundlagen „Lücken“). Bild und Text widersprechen sich nicht, aber das Bild sagt mehr als der Text.',
  '- Bildtitel „Grundtechniken B & C“ und „A & E“ nutzen die interne Nummerierung; in der App gibt es keine Buchstaben.',
  '- Rührteig-Bild Schritt 3 „Unterheben“; die Inhaltsdatei sagt „zum Schluss Mehl mit Backpulver“ (ohne „unterheben“).',
  '- Bild „Spezialtechniken: Flechten & Schichten“ (April, August, November) ist keiner Grundlage zugeordnet und nicht eingebunden; liegt als material/illustrationen/s-flechten-rollen-04-08-11.jpg.',
  '',
];
const bereiche = [...new Set(pruef.map(x => x.bereich))];
for (const b of bereiche) {
  p.push(`## ${b}`, '', '| Feld | Was | Wortlaut |', '|---|---|---|');
  for (const x of pruef.filter(y => y.bereich === b)) p.push(`| ${x.feld} | ${x.art} | ${x.wortlaut.replace(/\|/g, '\\|')} |`);
  p.push('');
}
fs.writeFileSync(PRUEFLISTE, p.join('\n'), 'utf8');
console.log(`inhalte/backjahr.md geschrieben, ${pruef.length} Einträge in material/PRUEFLISTE.md`);
