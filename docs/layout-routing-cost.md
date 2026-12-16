# Layout-Editor · Dynamische Bewertung der Rohrwege

Der Beta-Editor akzeptiert auch längere Leitungen, wenn sie alle geometrischen
Prüfungen bestehen. Die frühere Grenze von 400 SVG-Einheiten über der Summe
aus horizontaler und vertikaler Distanz entfällt. Das Layoutformat bleibt V2.

## Wann ist ein Umweg vermeidbar?

Bei 200 Einheiten Abstand zwischen zwei gegenüberliegenden Anschlüssen kann ein
Gerät in der Mitte einen Weg von 728 Einheiten erzwingen. Im
[Geometrietest](../tests/layout-routing-cost.test.cjs) sind je 264 Einheiten zum
Ausweichen und Zurückkehren nötig. Für eine 728 Einheiten lange Leitung ergibt
sich deshalb kein vermeidbarer Umweg. Bei 820 Einheiten sind es 92.

Für jede gültige Variante bestimmt der Router pro Leitung eine Referenz auf
dem rechtwinkligen Suchgitter. Anschlussrichtungen, Austrittsstrecken,
Geräteflächen, Abstände und erforderliche Zwischenpunkte bleiben erhalten.
Die Referenzsuche berücksichtigt nur die Länge. Sie lässt die anderen frei
verlegbaren Rohre und die Hilfspunkte des jeweiligen Verlegeplans weg.
Erreicht die vorhandene Leitung bereits die geometrische Untergrenze, entfällt
die Suche. Wenn das Suchgitter keine kürzere Lösung liefert, zählt die bereits
geprüfte Strecke als Referenz. Das betrifft etwa kurze Austritte an Abzweigen.

Die Gesamtwertung addiert alle Leitungslängen, 20 Einheiten je Bogen, 60 je
Kreuzungsbrücke und einmal den größten vermeidbaren Umweg. Die günstigste
geprüfte Variante gewinnt. Wie bisher prüft der Editor nur eine begrenzte
Anzahl von Varianten. Das Ergebnis ist daher kein garantiertes globales Optimum.

Übersteigt die mögliche Ersparnis einer Leitung ihre Kosten für Bögen und
Brücken, kann der Router zusätzliche Varianten prüfen. Für weitere Ventilpläne
sind dabei nur die Leitungen der Wärmepumpe und des Frischwassermoduls
entscheidend. Ein langer Solarweg allein löst keine neue Ventilsuche aus.
Alle Zweige zählen weiterhin für die Gesamtwertung. Kollisionsprüfung,
Rohrbreite, Eckradien und Brückenabstände bleiben verbindlich.

## Vergleich mit Handoff 02

Basis ist `8718a62` aus PR #44. Beide Stände wurden mit demselben
[Messskript](../tests/helpers/layout-benchmark.cjs) und dem
[Aufbau aus Handoff 02](layout-editor-performance.md) erneut gemessen.
Chromium 151.0.7922.34 lief ohne Fenster bei 1440 × 1100 CSS-Pixeln und
100 % Editorzoom auf einem Apple M3 Max. Die große Anlage enthält unter
anderem zwölf Verteilerplätze, Sole-WP, Weiche, Solar und Holzvergaser.

Pro Stand wurden zwei Serien mit je zehn Läufen mit festen Zielkoordinaten
und fünf Läufen mit magnetischer Ausrichtung zusammengefasst. In der zweiten
Serie war die Reihenfolge der beiden Stände vertauscht. Die Tabellen zeigen
jeweils Basis → dynamische Bewertung. Median und p95 sind die Werte am
nächsthöheren Rang aller Einzelmessungen. Bei zehn Lade- oder Speichervorgängen
entspricht p95 dem Maximum. Gemessen wurde bis zum Animationsframe nach dem
DOM-Update mit simuliertem Home Assistant. Die Messung enthält weder reale
Netzwerklatenz noch die physische Bildausgabe.

### Feste Zielkoordinaten

| Anlage | Phase | Median in ms | p95 in ms | Anzahl über 50 ms |
|---|---|---:|---:|---:|
| FM | Laden | 8,3 → 8,3 | 8,6 → 9,4 | 0 → 0 |
| FM | Ziehen | 8,3 → 8,3 | 9,6 → 9,7 | 0 → 0 |
| FM | Speichern | 7,2 → 7,2 | 15,1 → 15,5 | 0 → 0 |
| WP | Laden | 8,3 → 8,3 | 19,0 → 20,2 | 0 → 0 |
| WP | Ziehen | 8,3 → 8,3 | 9,7 → 9,6 | 0 → 0 |
| WP | Speichern | 6,6 → 6,9 | 7,0 → 7,5 | 0 → 0 |
| Verteiler | Laden | 16,0 → 22,4 | 34,3 → 38,1 | 0 → 0 |
| Verteiler | Ziehen | 8,4 → 8,4 | 14,3 → 13,7 | 0 → 0 |
| Verteiler | Speichern | 20,0 → 21,5 | 27,1 → 29,1 | 0 → 0 |

### Magnetische Ausrichtung

| Anlage | Phase | Median in ms | p95 in ms | Anzahl über 50 ms |
|---|---|---:|---:|---:|
| FM | Laden | 8,3 → 8,3 | 8,4 → 9,1 | 0 → 0 |
| FM | Ziehen | 8,3 → 8,3 | 9,9 → 9,5 | 0 → 0 |
| FM | Speichern | 7,0 → 7,3 | 10,3 → 10,8 | 0 → 0 |
| WP | Laden | 8,4 → 8,3 | 22,2 → 20,8 | 0 → 0 |
| WP | Ziehen | 8,3 → 8,3 | 11,1 → 10,7 | 0 → 0 |
| WP | Speichern | 6,4 → 6,3 | 8,1 → 14,1 | 0 → 0 |
| Verteiler | Laden | 17,8 → 19,2 | 36,2 → 39,2 | 0 → 0 |
| Verteiler | Ziehen | 8,4 → 8,8 | 14,4 → 14,8 | 0 → 0 |
| Verteiler | Speichern | 21,6 → 21,0 | 29,9 → 32,2 | 0 → 0 |

## Einordnung

Bei festen Zielen blieb der Median je Ziehschritt für alle drei Anlagen
gleich. Mit Einrasten stieg er beim Verteiler um 0,4 ms. Die größte Änderung
im Median zeigte sich beim Laden der großen Anlage mit festen Zielen
(+6,4 ms). Beim Speichern derselben Anlage waren es +1,5 ms. Die geringen
Stichproben beim Laden und Speichern begrenzen die Aussagekraft für
Einzelspitzen. Von 2.370 Messintervallen pro Stand lag keines über 50 ms.

In beiden Ständen erreichten FM und WP die gleichen Ziele. Der Verteiler
endete bei (130, 1000) mit festem Ziel und bei (137, 1000) mit Einrasten.
Die Ergebnisse gelten für die automatische Rohrführung. Manuelle Wegpunkte
und Griffe aus Handoff 03 sind darin noch nicht enthalten.
