// Backjahr 2027 – Bildschirme S1–S7 und Navigation
// Adressen: #/willkommen · #/start · #/rezept/03 · #/rezept/03/schritt/4 · #/rezept/03/fertig
//           #/grundlagen · #/grundlagen/eier-trennen
// Haken, Zutaten, Schritt und Widmung merkt sich js/speicher.js im Browser.
'use strict';

(() => {
  const app = document.getElementById('app');
  let daten = null;

  // ---------- Texte der Oberfläche (SPEC.md Abschnitt 6) ----------
  const T = {
    losGehts: "Los geht's",
    appName: 'Backjahr 2027',
    erstesRezept: 'Dein erstes Rezept',
    grundlagenHinweis: 'Neu beim Backen? Starte mit den Grundlagen.',
    rezeptFolgt: 'Rezept folgt',
    zumRezept: 'Zum Rezept',
    backenStarten: 'Backen starten',
    zutatenNeu: 'Zutatenliste neu starten',
    duBrauchst: 'Du brauchst', zutaten: 'Zutaten', grundteig: 'Grundteig',
    backtipps: 'Backtipps', geschmack: 'Geschmack variieren', haltbarkeit: 'Haltbarkeit & Aufbewahren',
    schrittVon: (n, m) => `Schritt ${n} von ${m}`,
    ofen: 'Ofen', tipp: 'Tipp zu diesem Schritt', soGehts: "So geht's",
    zurueck: 'Zurück', weiter: 'Weiter', fertig: 'Fertig',
    fortsetzen: (titel, n) => `Du warst bei ${titel}, Schritt ${n}. Weiterbacken?`,
    weiterbacken: n => `Weiterbacken bei Schritt ${n}`,
    istGebacken: '✓ Gebacken', hakenEntfernen: 'Haken entfernen',
    geschafft: 'Geschafft! Lass es dir schmecken.', gebacken: 'Gebacken', nochNicht: 'Noch nicht, zurück zum Rezept',
    grundlagen: 'Grundlagen', grundteige: 'Die drei Grundteige', grundtechniken: 'Grundtechniken',
    kommtVorIn: 'Kommt vor in', schiefgeht: 'Wenn etwas schiefgeht',
    leer: 'Dieses Rezept ist noch im Ofen. Schau bald wieder vorbei.',
    fehler: 'Bei diesem Rezept fehlt noch etwas. Steffi kümmert sich darum.',
    schliessen: 'Schließen', widmung: 'Widmung', start: 'Start',
    installTipp: 'Tipp: Über „Zum Startbildschirm hinzufügen“ hast du dein Backjahr immer griffbereit.',
    // Nur solange „## Widmung“ in der Inhaltsdatei fehlt
    widmungPlatzhalter: 'Ein Jahr voller Backen liegt vor dir. Viel Freude damit.',
    zeit: 'Zeit', schwierigkeit: 'Schwierigkeit', ergibt: 'Ergibt',
  };

  // ---------- Symbole (Strichzeichnungen) ----------
  const S = {
    herz: '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z"/></svg>',
    haken: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    hakenWeiss: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FDFBF7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    rechts: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    links: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    kreuz: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    plus: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    thermometer: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M10 14.8V5a2 2 0 1 1 4 0v9.8a3.5 3.5 0 1 1-4 0z"/><path d="M12 9v7.5M16.5 6h2M16.5 9h2M16.5 12h2"/></svg>',
  };
  const zweistellig = z => String(z).padStart(2, '0');

  // Monatsfarbe: Jan–Feb burgundy, März–Mai matcha, Juni–Sep tangerine (nur Grafik), Okt–Dez burgundy
  const akzent = nr => (nr <= 2 || nr >= 10 ? 'burgundy' : nr <= 5 ? 'matcha' : 'tangerine');
  const bild = (r, klasse) => r.illustration ? h('figure', { class: klasse },
    h('img', { src: `illustrationen/${r.illustration}`, alt: r.titel,
      onerror: e => { e.target.closest('figure').remove(); } })) : null;

  // Titel mit großer Nummer: „03 / Rüblikuchen“
  function nummernTitel(tag, klasse, nummer, titel, id) {
    return h(tag, { class: klasse + ' nummern-titel', id },
      h('span', { class: 'nummer' }, nummer), h('span', { class: 'strich', 'aria-hidden': 'true' }, ' / '), titel);
  }

  // ---------- DOM-Helfer: baut Elemente sicher (Texte immer als Text, nie als HTML) ----------
  function h(tag, attrs, ...kinder) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === false || v == null) continue;
      if (k === 'svg') el.insertAdjacentHTML('beforeend', v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'class') el.className = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const kind of kinder.flat()) {
      if (kind == null || kind === false) continue;
      el.append(kind instanceof Node ? kind : document.createTextNode(String(kind)));
    }
    return el;
  }
  const symbol = name => { const s = document.createElement('span'); s.style.display = 'inline-flex'; s.innerHTML = S[name]; return s; };

  function zeige(...kinder) {
    app.replaceChildren(...kinder);
    window.scrollTo(0, 0);
    const kopf = app.querySelector('h1');
    if (kopf) { kopf.setAttribute('tabindex', '-1'); kopf.focus({ preventScroll: true }); }
  }

  // Aufklappbarer Bereich (zu beim Öffnen des Screens)
  function hilfe(titel, inhalt, extraKlasse) {
    return h('details', { class: 'hilfe' + (extraKlasse ? ' ' + extraKlasse : '') },
      h('summary', {}, h('span', {}, titel), h('span', { class: 'plus', svg: S.plus })),
      h('div', { class: 'hilfe-inhalt' }, inhalt));
  }
  function bloeckeAlsDom(bloecke) {
    return bloecke.map(b => b.art === 'liste' ? h('ul', {}, b.punkte.map(p => h('li', {}, p))) : h('p', {}, b.text));
  }

  // ---------- Monatslogik ----------
  // Testdatum nur beim lokalen Testen: http://localhost:8080/?datum=2027-03-15
  // In der veröffentlichten Fassung wird der Zusatz ignoriert und nirgends angezeigt.
  function heute() {
    const lokal = ['localhost', '127.0.0.1'].includes(location.hostname);
    const test = lokal && new URLSearchParams(location.search).get('datum');
    const m = test && test.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date();
  }
  function vorderesRezept() {
    const jetzt = heute();
    if (jetzt < new Date(2027, 0, 1)) return { rezept: daten.rezepte[0], vorJahr: true };
    return { rezept: daten.rezepte[jetzt.getMonth()], vorJahr: false };
  }

  const rezeptNach = nr => daten.rezepte.find(r => r.nr === nr);
  const grundlageNach = titel => daten.grundlagen.find(g => g.titel === titel);
  const rezeptVonMonat = monat => daten.rezepte.find(r => r.monat === monat);

  // Zurück dorthin, woher man kam (innerhalb der App), sonst zum Ersatzziel
  let innereSchritte = 0;
  function zurueckOder(ersatz) {
    if (innereSchritte > 0) history.back(); else location.hash = ersatz;
  }

  // Kleiner Hinweis im Fuß von Startseite und Widmung
  const hinweisFuss = () => daten.hinweis ? h('p', { class: 'hinweis-fuss' }, daten.hinweis) : null;

  // ---------- S1 Willkommen ----------
  function willkommenInhalt() {
    return [
      h('span', { class: 'zeichen', svg: S.herz }),
      h('h1', { class: 'titel-gross' }, T.appName),
      h('p', { class: 'widmung' }, daten.widmung || T.widmungPlatzhalter),
      daten.soGehts.length ? h('section', { class: 'anleitung' },
        h('h2', { class: 'etikett' }, T.soGehts),
        h('ul', {}, daten.soGehts.map(z => h('li', {}, z)))) : null,
    ];
  }
  function s1() {
    zeige(h('div', { class: 'willkommen' },
      ...willkommenInhalt(),
      h('a', { class: 'knopf knopf-haupt', href: '#/start', onclick: () => Speicher.merkeWidmung() }, T.losGehts),
      hinweisFuss()));
  }
  function widmungEinblenden() {
    const schliessen = () => { ebene.remove(); herzKnopf && herzKnopf.focus(); };
    const herzKnopf = document.activeElement;
    const ebene = h('div', { class: 'einblendung', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.widmung },
      h('button', { class: 'symbol-knopf schliessen', type: 'button', 'aria-label': T.schliessen, onclick: schliessen, svg: S.kreuz }),
      h('div', { class: 'willkommen' }, ...willkommenInhalt(),
        h('button', { class: 'knopf knopf-neben', type: 'button', onclick: schliessen }, T.schliessen),
        hinweisFuss()));
    ebene.addEventListener('keydown', e => { if (e.key === 'Escape') schliessen(); });
    document.body.append(ebene);
    ebene.querySelector('.schliessen').focus();
  }

  const installiert = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;

  // ---------- Bildschirm bleibt an (nur in der Schritt-Ansicht, wo der Browser es kann) ----------
  let sperre = null;
  const imSchritt = () => /^#\/rezept\/\d+\/schritt\//.test(location.hash);
  async function bildschirmAn() {
    if (sperre || !('wakeLock' in navigator)) return;
    try { sperre = await navigator.wakeLock.request('screen'); sperre.addEventListener('release', () => { sperre = null; }); } catch (e) { /* still ignorieren */ }
  }
  function bildschirmFrei() { if (sperre) { sperre.release().catch(() => {}); sperre = null; } }
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && imSchritt()) bildschirmAn(); });

  // ---------- S2 Start ----------
  function s2() {
    const { rezept, vorJahr } = vorderesRezept();
    const folgt = rezept.status !== 'fertig';
    const karte = h('section', { class: 'monatskarte', 'data-akzent': akzent(+rezept.nr), 'aria-labelledby': 'karte-titel' },
      folgt ? null : h('a', { class: 'bildlink', href: `#/rezept/${rezept.nr}`, tabindex: '-1', 'aria-hidden': 'true' }, bild(rezept, 'kartenbild')),
      h('div', { class: 'karte-text' },
      h('span', { class: 'etikett markierung' }, vorJahr ? T.erstesRezept : rezept.monat),
      vorJahr ? h('span', { class: 'etikett' }, rezept.monat) : null,
      nummernTitel('h2', 'titel', rezept.nr, folgt ? T.rezeptFolgt : rezept.titel, 'karte-titel'),
      !folgt && rezept.kurzbeschreibung ? h('p', { class: 'nebentext' }, rezept.kurzbeschreibung) : null,
      h('a', { class: 'knopf knopf-haupt', href: `#/rezept/${rezept.nr}` }, T.zumRezept, symbol('rechts'))));

    const kacheln = h('ul', { class: 'kacheln' }, daten.rezepte.map(r => {
      const gebacken = Speicher.istGebacken(r.nr);
      return h('li', {}, h('a', { class: 'kachel' + (r === rezept ? ' ist-vorn' : ''), 'data-akzent': akzent(+r.nr), href: `#/rezept/${r.nr}` },
        h('span', { class: 'kachel-monat' }, h('span', { class: 'kachel-nr' }, r.nr), r.monat),
        h('span', { class: 'kachel-titel' }, r.status === 'fertig' ? r.titel : T.rezeptFolgt),
        gebacken ? h('span', { class: 'kachel-haken', 'aria-label': T.gebacken, svg: S.haken }) : null));
    }));

    // Fortsetzen: begonnenes, noch nicht gebackenes Rezept
    const offen = Speicher.zuletzt();
    const offenRezept = offen && rezeptNach(offen.nr);
    const fortsetzen = offenRezept && offenRezept.status === 'fertig' && offen.n <= offenRezept.schritte.length
      ? h('a', { class: 'fortsetzen', href: `#/rezept/${offenRezept.nr}/schritt/${offen.n}` },
          h('span', {}, T.fortsetzen(offenRezept.titel, offen.n)), h('span', { class: 'pfeil', svg: S.rechts }))
      : null;

    zeige(h('div', { class: 'seite' },
      h('header', { class: 'kopf kopf-start' },
        h('h1', { class: 'titel-gross' }, T.appName),
        h('button', { class: 'symbol-knopf herz', type: 'button', 'aria-label': T.widmung, onclick: widmungEinblenden, svg: S.herz })),
      fortsetzen,
      karte,
      h('section', { class: 'abschnitt', 'aria-label': 'Monate' }, kacheln),
      h('section', { class: 'abschnitt' },
        h('a', { class: 'grundlagen-link', href: '#/grundlagen' }, h('span', {}, T.grundlagenHinweis), h('span', { class: 'pfeil', svg: S.rechts }))),
      installiert() ? null : h('p', { class: 'install-tipp nebentext' }, T.installTipp),
      hinweisFuss()));
  }

  // Zutaten in Gruppen zum Abhaken. Haken werden am Zutatentext gemerkt (Gruppenname davor, falls zwei Gruppen dieselbe Zeile haben)
  function zutatenGruppen(r, istAn, setze) {
    return r.zutaten.map(gruppe => h('div', { class: 'zutatengruppe' },
      gruppe.name ? h('h3', {}, gruppe.name) : null,
      h('ul', { class: 'zutaten' }, gruppe.eintraege.map(eintrag => {
        const schluessel = `${gruppe.name}|${eintrag}`;
        return h('li', { class: 'zutat' }, h('label', {},
          h('input', { type: 'checkbox', checked: istAn(schluessel), onchange: e => setze(schluessel, e.target.checked) }),
          h('span', { class: 'kaestchen', svg: S.hakenWeiss }),
          h('span', { class: 'zutat-text' }, eintrag)));
      }))));
  }

  // Zutaten in der Schritt-Ansicht: im Querformat Spalte, im Hochformat hinter dem Knopf (CSS)
  function schrittZutaten(r) {
    if (!r.zutaten.length) return null;
    const knopf = h('button', { class: 'knopf knopf-neben zutaten-knopf', type: 'button', 'aria-expanded': 'false', 'aria-controls': 'schritt-zutaten',
      onclick: () => knopf.setAttribute('aria-expanded', String(bereich.classList.toggle('offen'))) }, T.zutaten, h('span', { class: 'plus', svg: S.plus }));
    const bereich = h('aside', { class: 'schritt-zutaten', 'aria-label': T.zutaten },
      knopf,
      h('div', { class: 'zutaten-inhalt', id: 'schritt-zutaten' },
        h('h2', { class: 'etikett' }, T.zutaten),
        zutatenGruppen(r, s => Speicher.zutatVerwendet(r.nr, s), (s, an) => Speicher.setzeVerwendet(r.nr, s, an))));
    return bereich;
  }

  // ---------- S3 Rezept-Überblick ----------
  function s3(nr) {
    const r = rezeptNach(nr);
    if (!r) return nichtGefunden();
    const kopf = h('header', { class: 'kopf' },
      h('a', { class: 'zurueck-link', href: '#/start' }, symbol('links'), T.start),
      h('span', { class: 'etikett' }, r.monat));

    if (r.status !== 'fertig') {
      return zeige(h('div', { class: 'seite' }, kopf,
        h('div', { class: 'leer' }, h('h1', { class: 'titel' }, T.rezeptFolgt), h('p', {}, T.leer),
          h('a', { class: 'knopf knopf-neben', href: '#/start' }, symbol('links'), T.start))));
    }

    const eckdaten = h('dl', { class: 'eckdaten' },
      r.zeit ? [h('dt', {}, T.zeit), h('dd', {}, r.zeit)] : null,
      r.schwierigkeit ? [h('dt', {}, T.schwierigkeit), h('dd', {}, r.schwierigkeit)] : null,
      r.ergibt ? [h('dt', {}, T.ergibt), h('dd', {}, r.ergibt)] : null);

    const g = r.grundteig && grundlageNach(r.grundteig);
    const gemerkt = Math.min(Speicher.schritt(r.nr), r.schritte.length);

    // „✓ Gebacken“ mit Knopf „Haken entfernen“ (falls versehentlich gesetzt)
    const gebackenZeile = Speicher.istGebacken(r.nr)
      ? h('div', { class: 'gebacken-zeile' },
          h('span', { class: 'gebacken-marke' }, T.istGebacken),
          h('button', { class: 'knopf knopf-leise', type: 'button',
            onclick: () => { Speicher.setzeGebacken(r.nr, false); s3(nr); } }, T.hakenEntfernen))
      : null;
    const zutatenListe = zutatenGruppen(r, s => Speicher.zutatAbgehakt(r.nr, s), (s, an) => Speicher.setzeZutat(r.nr, s, an));

    const hilfen = [
      r.backtipps.length ? hilfe(T.backtipps, bloeckeAlsDom(r.backtipps)) : null,
      r.geschmack.length ? hilfe(T.geschmack, bloeckeAlsDom(r.geschmack)) : null,
      r.haltbarkeit.length ? hilfe(T.haltbarkeit, bloeckeAlsDom(r.haltbarkeit)) : null,
    ].filter(Boolean);

    zeige(h('div', { class: 'seite', 'data-akzent': akzent(+r.nr) }, kopf,
      nummernTitel('h1', 'titel', r.nr, r.titel),
      r.kurzbeschreibung ? h('p', { class: 'kurzbeschreibung' }, r.kurzbeschreibung) : null,
      r.fehlt.length ? h('p', { class: 'hinweis-fehler', role: 'status' }, T.fehler) : null,
      gebackenZeile,
      h('div', { class: r.illustration ? 'bild-daten' : null }, bild(r, 'rezeptbild'), eckdaten),
      h('div', { class: 'ueberblick-raster' },
        h('div', { class: 'teil-info' },
          r.geraete.length ? h('section', { class: 'abschnitt' }, h('h2', { class: 'etikett' }, T.duBrauchst),
            h('ul', { class: 'geraete' }, r.geraete.map(x => h('li', {}, x)))) : null,
          g ? h('section', { class: 'abschnitt' }, h('h2', { class: 'etikett' }, T.grundteig),
            h('a', { class: 'verweis', href: `#/grundlagen/${g.slug}` },
              h('span', {}, `${T.grundteig}: `, h('strong', {}, g.titel)), h('span', { class: 'pfeil', svg: S.rechts }))) : null),
        r.zutaten.length ? h('section', { class: 'abschnitt teil-zutaten' }, h('h2', { class: 'etikett' }, T.zutaten), zutatenListe,
          h('button', { class: 'knopf knopf-leise', type: 'button', style: 'margin-top:12px',
            onclick: () => { Speicher.zutatenZuruecksetzen(r.nr); app.querySelectorAll('.zutat input').forEach(i => { i.checked = false; }); } }, T.zutatenNeu)) : null,
        hilfen.length ? h('section', { class: 'abschnitt teil-hilfen' }, hilfen) : null),
      r.schritte.length ? h('div', { class: 'aktionsleiste' },
        gemerkt
          ? h('a', { class: 'knopf knopf-haupt', href: `#/rezept/${r.nr}/schritt/${gemerkt}` }, T.weiterbacken(gemerkt), symbol('rechts'))
          : h('a', { class: 'knopf knopf-haupt', href: `#/rezept/${r.nr}/schritt/1` }, T.backenStarten, symbol('rechts'))) : null));
  }

  // ---------- S4 Schritt ----------
  function s4(nr, n) {
    const r = rezeptNach(nr);
    if (!r || r.status !== 'fertig' || !r.schritte.length) return nichtGefunden();
    const m = r.schritte.length;
    n = Math.min(Math.max(1, n), m);
    const s = r.schritte[n - 1];
    Speicher.merkeSchritt(nr, n);
    const technik = s.sogehts && grundlageNach(s.sogehts);
    const zurueck = () => { location.hash = n === 1 ? `#/rezept/${nr}` : `#/rezept/${nr}/schritt/${n - 1}`; };
    const weiter = () => { location.hash = n === m ? `#/rezept/${nr}/fertig` : `#/rezept/${nr}/schritt/${n + 1}`; };

    const seite = h('div', { class: 'schritt-seite', 'data-akzent': akzent(+r.nr) },
      h('header', { class: 'schritt-kopf' },
        h('a', { class: 'symbol-knopf', href: `#/rezept/${nr}`, 'aria-label': T.schliessen, svg: S.kreuz }),
        h('span', { class: 'etikett' }, `${r.monat} · ${r.titel}`)),
      schrittZutaten(r),
      h('article', { class: 'schritt-karte' },
        h('p', { class: 'schritt-nummer', 'aria-hidden': 'true' },
          h('span', { class: 'nummer' }, zweistellig(n)), h('span', { class: 'strich' }, ' / '), h('span', { class: 'gesamt' }, zweistellig(m))),
        h('h1', { class: 'schritt-text' }, s.text),
        s.ofen ? h('p', { class: 'ofen' }, h('span', { svg: S.thermometer }), h('span', {}, `${T.ofen}: ${s.ofen}`)) : null,
        s.tipp.length ? hilfe(T.tipp, s.tipp.map(t => h('p', {}, t)), 'schritt-tipp') : null,
        technik ? h('a', { class: 'verweis', href: `#/grundlagen/${technik.slug}` },
          h('span', {}, `${T.soGehts}: `, h('strong', {}, technik.titel)), h('span', { class: 'pfeil', svg: S.rechts })) : null),
      h('div', { class: 'fortschritt', role: 'progressbar', 'aria-valuemin': '1', 'aria-valuemax': String(m), 'aria-valuenow': String(n), 'aria-label': T.schrittVon(n, m) },
        h('span', { class: 'fortschritt-text' }, T.schrittVon(n, m)),
        h('span', { class: 'segmente' }, Array.from({ length: m }, (_, i) =>
          h('span', { class: 'segment' + (i + 1 < n ? ' erledigt' : i + 1 === n ? ' aktuell' : '') })))),
      h('nav', { class: 'schritt-fuss' },
        h('button', { class: 'knopf knopf-neben', type: 'button', onclick: zurueck }, symbol('links'), T.zurueck),
        h('button', { class: 'knopf knopf-haupt', type: 'button', onclick: weiter }, n === m ? T.fertig : T.weiter, symbol('rechts'))));

    // Wischen: nach links = Weiter, nach rechts = Zurück (nur deutlich waagerechte Bewegungen)
    let start = null;
    seite.addEventListener('touchstart', e => { start = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    seite.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.x, dy = e.changedTouches[0].clientY - start.y;
      start = null;
      if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      dx < 0 ? weiter() : zurueck();
    }, { passive: true });
    zeige(seite);
    bildschirmAn();
  }

  // ---------- S5 Fertig ----------
  function s5(nr) {
    const r = rezeptNach(nr);
    if (!r || r.status !== 'fertig') return nichtGefunden();
    zeige(h('div', { class: 'seite', 'data-akzent': akzent(+r.nr) },
      h('div', { class: 'fertig' },
        h('span', { class: 'etikett' }, r.monat),
        h('h1', { class: 'titel-gross' }, T.geschafft),
        r.haltbarkeit.length ? h('div', { class: 'fertig-box' }, h('h2', { class: 'etikett' }, T.haltbarkeit), bloeckeAlsDom(r.haltbarkeit)) : null,
        h('div', { class: 'fertig-aktionen' },
          h('button', { class: 'knopf knopf-haupt', type: 'button',
            onclick: () => { Speicher.setzeGebacken(r.nr, true); location.hash = '#/start'; } }, symbol('haken'), T.gebacken),
          h('a', { class: 'knopf knopf-leise', href: `#/rezept/${r.nr}` }, T.nochNicht)))));
  }

  // ---------- S6 Grundlagen-Übersicht ----------
  function s6() {
    const eintrag = g => h('li', {}, h('a', { class: 'grundlage-eintrag', href: `#/grundlagen/${g.slug}` },
      h('span', {},
        h('span', { class: 'name' }, g.titel),
        g.kurzbeschreibung ? h('span', { class: 'nebentext', style: 'display:block' }, g.kurzbeschreibung) : null,
        g.monate.length ? h('span', { class: 'monate', style: 'display:block' }, `${T.kommtVorIn}: ${g.monate.join(', ')}`) : null),
      h('span', { class: 'pfeil', svg: S.rechts })));
    const gruppe = (titel, art) => {
      const liste = daten.grundlagen.filter(g => g.art === art);
      return liste.length ? h('section', { class: 'abschnitt' }, h('h2', { class: 'zwischentitel', style: 'margin-bottom:16px' }, titel),
        h('ul', { class: 'grundlagen-liste' }, liste.map(eintrag))) : null;
    };
    zeige(h('div', { class: 'seite' },
      h('header', { class: 'kopf' }, h('a', { class: 'zurueck-link', href: '#/start' }, symbol('links'), T.start)),
      h('h1', { class: 'titel-gross' }, T.grundlagen),
      gruppe(T.grundteige, 'Grundteig'),
      gruppe(T.grundtechniken, 'Grundtechnik')));
  }

  // ---------- S7 Grundlagen-Seite ----------
  function s7(slug) {
    const g = daten.grundlagen.find(x => x.slug === slug);
    if (!g) return nichtGefunden();
    zeige(h('div', { class: 'seite' },
      h('header', { class: 'kopf' },
        h('button', { class: 'zurueck-link', type: 'button', style: 'background:none;border:0;cursor:pointer',
          onclick: () => zurueckOder('#/grundlagen') }, symbol('links'), T.zurueck),
        h('a', { class: 'zurueck-link', href: '#/start' }, T.start)),
      h('span', { class: 'etikett' }, g.art),
      h('h1', { class: 'titel', style: 'margin-top:8px' }, g.titel),
      g.kurzbeschreibung ? h('p', { class: 'kurzbeschreibung' }, g.kurzbeschreibung) : null,
      g.ablauf.length ? h('section', { class: 'abschnitt' }, h('ol', { class: 'ablauf' }, g.ablauf.map(a => h('li', {}, h('span', {}, a))))) : null,
      g.illustration ? h('figure', { class: 'erklaerbild' },
        h('img', { src: `illustrationen/${g.illustration}`, alt: g.bildbeschreibung || '', loading: 'lazy', width: '1200', height: '896',
          onerror: e => { e.target.closest('figure').remove(); } })) : null,
      g.hilfen.length ? h('section', { class: 'abschnitt' }, hilfe(T.schiefgeht, h('ul', {}, g.hilfen.map(x => h('li', {}, x))))) : null,
      g.monate.length ? h('section', { class: 'abschnitt' }, h('h2', { class: 'etikett' }, T.kommtVorIn),
        h('ul', { class: 'monats-links' }, g.monate.map(mo => {
          const r = rezeptVonMonat(mo);
          return h('li', {}, h('a', { href: `#/rezept/${r.nr}` }, mo));
        }))) : null));
  }

  function nichtGefunden() { location.replace('#/start'); }

  function fehlerSeite() {
    zeige(h('div', { class: 'seite' }, h('div', { class: 'leer' }, h('h1', { class: 'titel' }, T.appName), h('p', { class: 'hinweis-fehler' }, T.fehler))));
  }

  // ---------- Navigation ----------
  function route() {
    if (!daten) return;
    document.querySelectorAll('.einblendung').forEach(e => e.remove());
    if (!imSchritt()) bildschirmFrei();
    const teile = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    const [a, b, c, d] = teile;
    // Willkommensseite nur beim ersten Öffnen auf diesem Gerät, danach direkt die Startseite
    if (!a || a === 'willkommen') return Speicher.widmungGesehen() ? location.replace('#/start') : s1();
    if (a === 'start') return s2();
    if (a === 'rezept' && b && !c) return s3(b);
    if (a === 'rezept' && b && c === 'schritt') return s4(b, parseInt(d, 10) || 1);
    if (a === 'rezept' && b && c === 'fertig') return s5(b);
    if (a === 'grundlagen' && !b) return s6();
    if (a === 'grundlagen' && b) return s7(b);
    nichtGefunden();
  }
  window.addEventListener('hashchange', () => { innereSchritte++; route(); });

  Inhalte.lade().then(d => { daten = d; route(); }).catch(err => { console.error(err); fehlerSeite(); });
})();
