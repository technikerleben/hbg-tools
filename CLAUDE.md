# hbg-tools

Sammlung eigenständiger Web-Apps für Unterricht, Schulorganisation und Kinderspiele (HBG Dortmund). Statische Dateien ohne Build, Vercel liefert `main` unter https://hbg-tools.vercel.app aus. Sprache in Oberfläche, Kommentaren und Commits: Deutsch.

## Aufbau

- Hauptverzeichnis: meist eine HTML-Datei je App
- `index.html`: Startseite für Lehrkräfte mit Suche und Filter
- `spiele/`: Kinderspiele mit eigener Startseite `spiele/index.html`
- Eigene Ordner: `tc5/` (Startseite Technik 5), `deutsch5/`, `deutsch10/`, `gk10/`, `sprache/`, `studio/`, `teleprompt/`, `hbg-3d/`, `fachwerk/`
- `api/`: Vercel-Funktion, läuft nicht über einen einfachen lokalen Server
- Vor Arbeiten in `hbg-3d/`, `studio/`, `teleprompt/` die `README.md` dort lesen; für `spiele/rezeptdatenbank/` die `KONZEPT.md`, für neue Escape-Varianten `spiele/escape-vorlage.md`

## Neue App

- Eine HTML-Datei mit CSS und JS darin, sofern nichts dagegen spricht
- iPad quer zuerst, auch hochkant und am Handy bedienbar, Tippflächen mindestens 44 px
- Neue Apps laden keine Google Fonts und möglichst nichts von fremden Servern (Datenschutz, WLAN-Ausfall). Ältere Apps tun das teils noch: nicht nebenbei umbauen
- Fortschritt in `localStorage`, Lesen und Schreiben mit `try/catch`
- Unterricht und pädagogisches Material: SRL-Farben (Schieferblau, Rostorange, Salbeigrün; Variablen in `index.html`). Offizielles der Schule: HBG Corporate Design. Beide nie mischen
- Verlinken: Lehrkraft-Tools als `tool-card` in `index.html` mit `data-categories` aus `werkzeuge`, `organisation`, `deutsch`, `gesellschaftslehre`, `technik`, `spiele`. Kinderspiele in `spiele/index.html`. Nicht jede App ist verlinkt; im Zweifel nachfragen

## Prüfen

```bash
python3 -m http.server 8000   # dann http://localhost:8000/<datei>.html
```

Es gibt keine automatischen Tests. Geänderte Apps im Browser durchspielen (Playwright, 1180 × 820 mit Touch), Konsole auf Fehler prüfen, neu laden und schauen, ob der Fortschritt bleibt.

## Vorsicht

- **Öffentliches Repo:** keine Schülernamen, Noten, Förderangaben, Zugangsdaten oder internen Grundrisse. Auch gelöschte Dateien bleiben in der Git-Historie
- Dateinamen und Pfade nicht ändern: Links und QR-Codes sind verteilt
- `localStorage`-Schlüssel und Datenformate nicht ohne Übernahme alter Stände ändern
- `studio/sw.js` und `teleprompt/sw.js`: nach Änderungen dort die Versionsnummer in `CACHE` erhöhen, sonst kann offline die alte Fassung bleiben
- Zwei GitHub-Workflows ändern selbst Dateien auf `main` (`neue5-digitales.html`, `ablauf10.html`). Vor dem Push aktuellen Stand holen
- Manche HTML-Dateien sind durch eingebettete Bilder und Schriften sehr groß: gezielt suchen statt ganz einlesen
- Nur die beauftragte App ändern, andere Dateien in Ruhe lassen
