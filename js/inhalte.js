// Liest inhalte/backjahr.md und macht daraus Rezepte, Grundlagen und Widmung.
// Fehlt etwas, stürzt nichts ab: Das Rezept bekommt eine Liste fehlender Pflichtfelder.
'use strict';

const Inhalte = (() => {
  const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const PFLICHT = ['Titel', 'Kurzbeschreibung', 'Zeit', 'Schwierigkeit', 'Ergibt', 'Benötigte Geräte', 'Zutaten', 'Schritte'];

  function slug(text) {
    return text.toLowerCase()
      .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
      .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }

  // Teilt Zeilen an Überschriften einer Ebene
  function teile(zeilen, praefix) {
    const out = []; let akt = null;
    for (const z of zeilen) {
      if (z.startsWith(praefix + ' ')) { akt = { kopf: z.slice(praefix.length + 1).trim(), zeilen: [] }; out.push(akt); }
      else if (akt) akt.zeilen.push(z);
    }
    return out;
  }

  const ohneLeer = zeilen => zeilen.filter(z => z.trim() !== '');
  const text = zeilen => ohneLeer(zeilen).join('\n').trim();

  // Fließtext und Listenpunkte gemischt: [{art:'absatz'|'liste', ...}]
  function bloecke(zeilen) {
    const out = [];
    for (const z of ohneLeer(zeilen)) {
      if (z.startsWith('- ')) {
        const letzter = out[out.length - 1];
        if (letzter && letzter.art === 'liste') letzter.punkte.push(z.slice(2));
        else out.push({ art: 'liste', punkte: [z.slice(2)] });
      } else out.push({ art: 'absatz', text: z.trim() });
    }
    return out;
  }

  // Komma-Liste, Kommas in Klammern zählen nicht
  function kommaListe(zeile) {
    const out = []; let tiefe = 0, akt = '';
    for (const c of zeile) {
      if (c === '(') tiefe++;
      if (c === ')') tiefe--;
      if (c === ',' && tiefe === 0) { out.push(akt.trim()); akt = ''; } else akt += c;
    }
    if (akt.trim()) out.push(akt.trim());
    return out;
  }

  function zutaten(zeilen) {
    const gruppen = []; let akt = null;
    for (const z of ohneLeer(zeilen)) {
      if (z.startsWith('- ')) {
        if (!akt) { akt = { name: '', eintraege: [] }; gruppen.push(akt); }
        akt.eintraege.push(z.slice(2).trim());
      } else {
        akt = { name: z.trim().replace(/:$/, ''), eintraege: [] }; gruppen.push(akt);
      }
    }
    return gruppen.filter(g => g.eintraege.length);
  }

  function schritte(zeilen) {
    const out = [];
    for (const z of ohneLeer(zeilen)) {
      const s = z.match(/^(\d+)\.\s+(.*)$/);
      if (s) { out.push({ text: s[2].trim(), tipp: [], ofen: '', sogehts: '' }); continue; }
      const letzter = out[out.length - 1];
      if (!letzter) continue;
      const u = z.trim().match(/^-\s+(Tipp|Ofen|So geht's):\s*(.*)$/);
      if (!u) { letzter.text += ' ' + z.trim(); continue; }
      if (u[1] === 'Tipp') letzter.tipp.push(u[2]);
      else if (u[1] === 'Ofen') letzter.ofen = u[2];
      else letzter.sogehts = u[2];
    }
    return out;
  }

  function rezept(abschnitt) {
    const m = abschnitt.kopf.match(/^(\d\d)\s+(.+)$/);
    const nr = m[1], monat = m[2].trim();
    const f = {};
    for (const feld of teile(abschnitt.zeilen, '###')) f[feld.kopf] = feld.zeilen;
    const r = {
      nr, monat, index: Number(nr) - 1,
      titel: text(f['Titel'] || []),
      status: text(f['Status'] || []) || 'fertig',
      grundteig: text(f['Grundteig'] || []),
      illustration: text(f['Illustration'] || []),
      kurzbeschreibung: text(f['Kurzbeschreibung'] || []),
      zeit: text(f['Zeit'] || []),
      schwierigkeit: text(f['Schwierigkeit'] || []),
      ergibt: text(f['Ergibt'] || []),
      geraete: f['Benötigte Geräte'] ? kommaListe(text(f['Benötigte Geräte'])) : [],
      zutaten: zutaten(f['Zutaten'] || []),
      schritte: schritte(f['Schritte'] || []),
      backtipps: bloecke(f['Backtipps'] || []),
      geschmack: bloecke(f['Geschmack variieren'] || []),
      haltbarkeit: bloecke(f['Haltbarkeit & Aufbewahren'] || []),
    };
    const wert = { 'Titel': r.titel, 'Kurzbeschreibung': r.kurzbeschreibung, 'Zeit': r.zeit, 'Schwierigkeit': r.schwierigkeit,
      'Ergibt': r.ergibt, 'Benötigte Geräte': r.geraete.length, 'Zutaten': r.zutaten.length, 'Schritte': r.schritte.length };
    r.fehlt = r.status === 'fertig' ? PFLICHT.filter(p => !wert[p]) : [];
    return r;
  }

  function grundlage(abschnitt) {
    const titel = abschnitt.kopf.replace(/^Grundlage:\s*/, '').trim();
    const f = {};
    for (const feld of teile(abschnitt.zeilen, '###')) f[feld.kopf] = feld.zeilen;
    const monate = text(f['Kommt vor in'] || []).split(/,\s*/).filter(m => MONATE.includes(m));
    return {
      titel, slug: slug(titel),
      art: text(f['Art'] || []),
      kurzbeschreibung: text(f['Kurzbeschreibung'] || []),
      ablauf: ohneLeer(f['Ablauf'] || []).map(z => z.replace(/^\d+\.\s+/, '').trim()),
      hilfen: ohneLeer(f['Wenn etwas schiefgeht'] || []).map(z => z.replace(/^-\s+/, '').trim()),
      monate,
      illustration: text(f['Illustration'] || []),
      bildbeschreibung: text(f['Bildbeschreibung'] || []),
    };
  }

  function lese(md) {
    const zeilen = md.replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '').split('\n');
    const daten = { rezepte: [], grundlagen: [], widmung: '', soGehts: [], hinweis: '' };
    for (const a of teile(zeilen, '##')) {
      try {
        if (/^\d\d\s/.test(a.kopf)) daten.rezepte.push(rezept(a));
        else if (/^Grundlage:/.test(a.kopf)) daten.grundlagen.push(grundlage(a));
        else if (/^Widmung/.test(a.kopf)) daten.widmung = a.zeilen.join('\n').trim();
        else if (a.kopf === "So geht's") daten.soGehts = ohneLeer(a.zeilen).map(z => z.replace(/^-\s+/, '').trim());
        else if (a.kopf === 'Hinweis') daten.hinweis = text(a.zeilen);
      } catch (e) { console.error('Abschnitt nicht lesbar:', a.kopf, e); }
    }
    // Für jeden Monat ein Eintrag, auch wenn er in der Datei fehlt
    daten.rezepte = MONATE.map((monat, i) =>
      daten.rezepte.find(r => r.index === i) ||
      { nr: String(i + 1).padStart(2, '0'), monat, index: i, titel: '', status: 'Rezept folgt', fehlt: [] });
    return daten;
  }

  async function lade() {
    const antwort = await fetch('inhalte/backjahr.md', { cache: 'no-cache' });
    if (!antwort.ok) throw new Error('Inhaltsdatei nicht gefunden');
    return lese(await antwort.text());
  }

  return { lade, lese, slug, MONATE };
})();
