# Studio – Sprechaufnahmen mit Prompter

Teleprompter mit segmentweiser MP3-Audioaufnahme, optimiert für das iPad (quer und hochkant). Installierbar als Web-App.

## Ablauf

1. Dateinamen (z. B. `Kapitel1`) und Text eingeben oder eine `.txt`/`.md`-Datei laden.
2. **Ins Studio** → **● Aufnahme starten** → 3-Sekunden-Countdown → Aufnahme läuft.
3. **Halten zum Scrollen**: Der Text läuft, solange die Taste gedrückt ist. Wischen geht zusätzlich. Leertaste oder Pfeil nach unten (Tastatur oder Fußpedal) funktionieren auch.
4. **✓ Segment speichern** → `Kapitel1-01.mp3`, an der Leselinie wird die Marke **01 ✓** gesetzt. Die Statusanzeige wechselt auf *Bereit für Segment 02*.
5. **✕ Segment abbrechen** → Die Aufnahme wird als `verworfen/Kapitel1-02a.mp3` (dann `b`, `c` …) gesichert, und der Prompter springt zur letzten Marke zurück.
6. **Projekt beenden (ZIP)** → `Kapitel1.zip` mit allen Segmenten, dem Ordner `verworfen/` und `Kapitel1-skript.txt` (Liste mit Dauern und Text mit Segmentmarken). Das Projekt bleibt danach gespeichert.

## Mikrofon-Steuerung

Über die Mikro-Anzeige oben im Studio bzw. „Mikrofon einstellen“ in der Einrichtung:

- **Eingang wählen**, z. B. das MV88 oder das interne iPad-Mikro. Die Auswahl wird gespeichert und bei neu vergebenen Geräte-IDs über den Namen wiedergefunden. Oben steht immer, welches Mikro gerade aktiv ist. Wenn es abgezogen wird, erscheint eine Warnung, und eine laufende Aufnahme wird als verworfen gesichert.
- **Software-Pegel** von −12 bis +12 dB, zusätzlich zum Gain des Mikrofons.
- **Kanal:** Mono-Mix, nur links, nur rechts oder Stereo-MP3. Die App zeigt an, ob tatsächlich ein Stereo-Signal ankommt.
- Gain, Preset und Richtcharakteristik des MV88 selbst lassen sich nur in der MOTIV-App einstellen. Das Mikrofon behält diese Einstellungen.

## Weitere Funktionen

- Antippen einer Marke springt an diese Stelle.
- In der Liste ☰ kann man probehören, Einzeldateien laden und Aufnahmen löschen. Wenn man das letzte Segment löscht, wird seine Nummer wieder frei.
- Pegelanzeige, Segment- und Gesamtzeit.
- Schriftgröße, Tempo, Seite der Scroll-Taste und hell/dunkel sind einstellbar.
- `#` am Zeilenanfang macht eine Überschrift, `[eckige Klammern]` werden als Regieanweisung blass dargestellt.
- Die Daten liegen in IndexedDB im Browser, und die App funktioniert offline.

## Technik

- Das Mikrofon wird ohne Echo-/Rauschunterdrückung und automatische Verstärkung aufgenommen und schon während der Aufnahme mit [lamejs](https://github.com/zhuker/lamejs) (LGPL, `lame.min.js`) in MP3 umgewandelt (mono, 128 kbit/s).
- Das ZIP wird ohne Kompression direkt im Browser erzeugt.
- Mikrofonzugriff gibt es nur über HTTPS oder auf `localhost`.
