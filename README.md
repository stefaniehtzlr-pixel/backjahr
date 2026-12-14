# Backjahr 2027
Stand: 14.12.2026

Web-App: https://stefaniehtzlr-pixel.github.io/backjahr/

## Ansehen am Laptop
```powershell
node werkzeuge/server.js
```
Dann `http://localhost:8080` öffnen. Ein anderes Datum testen (geht nur lokal, nie in der veröffentlichten App): `http://localhost:8080/?datum=2027-03-15`

## Einen Text ändern (Kleinigkeiten)
1. `inhalte/backjahr.md` im Editor öffnen, Text ändern, speichern.
2. Neu veröffentlichen (siehe unten).

Achtung: Beim nächsten „Inhalte aktualisieren“ wird diese Datei neu erzeugt. Dauerhafte Änderungen gehören deshalb in die Inhaltsdatei unter `material/inhalte/`.

## Inhalte aktualisieren (größere Änderungen)
1. Neue Fassung unter demselben Namen in `material/inhalte/` ablegen.
2. In Claude Code schreiben: „Inhalte aktualisieren“. Von Hand:
```powershell
node werkzeuge/inhalte-uebertragen.js
```
```powershell
node werkzeuge/pruefe-inhalte.js
```
3. `material/PRUEFLISTE.md` durchsehen: Dort steht, was weggelassen wurde. „PFLICHTFELD FEHLT“ bedeutet, dass die App beim Rezept einen Hinweis zeigt.

## Widmung
In `material/inhalte/INTERN_Rezepte_Backjahr_FINAL.md` einen Abschnitt anlegen, dann „Inhalte aktualisieren“:

```
## Widmung
Dein Text, mit Anrede und Unterschrift.
```
Kein voller Name, keine Adresse, nichts Privates: Die App und ihre Dateien sind öffentlich. Ohne diesen Abschnitt zeigt die App einen neutralen Satz.

## Bilder
Bilder liegen in `illustrationen/` (etwa 1000 Pixel, unter 150 KB). Neues Bild: dort ablegen, in `sw.js` in die Liste eintragen und dort `VERSION` um eins erhöhen. Nur Bilder verwenden, die du veröffentlichen darfst.

## Neu veröffentlichen
In Claude Code schreiben: „Zeig mir, was veröffentlicht wird“, prüfen, dann zustimmen. Von Hand:
```powershell
git add inhalte illustrationen sw.js
```
```powershell
git commit -m "Inhalte geändert"
```
```powershell
git push
```
Nach ein bis zwei Minuten ist die neue Fassung online. Am Tablet die App einmal schließen und neu öffnen. `material/` wird nie veröffentlicht.
