# ♚ Schach ♔

Ein einfaches, vollständiges Schachprogramm als Web-App – reines Vanilla JavaScript, HTML und CSS.

## Features

- **Alle 6 Figurentypen** mit korrekten Zugregeln (Bauer, Turm, Springer, Läufer, Dame, König)
- **Bauernumwandlung** – automatisch in Dame
- **En Passant** – das spezielle Bauernschlagen
- **Rochade** – kurz (Königsseite) und lang (Damenseite)
- **Schach-Erkennung** – illegale Züge werden blockiert
- **Schachmatt** – Spielende-Erkennung
- **Patt** – Unentschieden-Erkennung
- **Visuelle Markierungen**:
  - Grüne Hervorhebung der ausgewählten Figur
  - Punkte für mögliche Züge auf leeren Feldern
  - Ringe für mögliche Schlagzüge
  - Gelb-grüne Markierung des letzten Zugs
  - Roter Kreis um den König bei Schach
- **Unicode-Figuren** – ♔♕♖♗♘♙♚♛♜♝♞♟
- **"Neues Spiel"-Button** zum Zurücksetzen

## Spielen

Einfach `index.html` im Browser öffnen:

```bash
open index.html
```

Oder per Doppelklick auf die Datei.

## Bedienung

1. Auf eine eigene Figur klicken – mögliche Züge werden angezeigt
2. Auf ein markiertes Feld klicken – die Figur zieht dorthin
3. Die Spielansage zeigt an, wer am Zug ist

## Dateien

| Datei | Beschreibung |
|-------|-------------|
| `index.html` | HTML-Grundgerüst |
| `style.css` | Schachbrett-Optik und Styling |
| `script.js` | Komplette Spiellogik |
| `README.md` | Diese Datei |

## Lizenz

MIT
