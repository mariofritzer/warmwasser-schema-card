# Layout-Editor · Bedienung und Performance

| Ausrichtung am FM-Vorlauf | Überlappung mit dem Warmwasserspeicher |
|---|---|
| ![Blaue Hilfslinie am Vorlauf und Abstand in SVG-Einheiten](images/ww-layout-alignment.png) | ![Roter Umriss am Ziel und an der getroffenen Komponente](images/ww-layout-collision.png) |

## Messaufbau

Ausgangsstand [a845be8](https://github.com/mariofritzer/warmwasser-schema-card/commit/a845be8412d6bebe8e4d94cef6eaf1ffdbaf1992)
und der hier dokumentierte Editor, gemessen am 15. Dezember 2026 mit Chromium
151.0.7922.34 (headless), 1440 × 1100 CSS-Pixeln, 100 % Editorzoom, Apple M3 Max
mit 14 CPU-Kernen und 36 GiB RAM. Der [Browserhelfer](../tests/helpers/layout-beta.html)
simuliert Home Assistant einschließlich synchroner Rückgabe der Konfiguration.

| Folge | Start → Ziel in SVG-Einheiten | Schritte pro Lauf |
|---|---|---:|
| Frischwassermodul (FM) | Bei getrennten Speichern von (340, 14) über die Speicher nach (−180, 14) | 26 × −20 auf x |
| Sole-Wärmepumpe (WP) | Mit folgender Quelle von (330, 155) nach (330, 310) | 31 × 5 auf y |
| Verteiler | Große Anlage von (130, 920) nach (130, 1000) | 16 × 5 auf y |

Die große Anlage basiert auf `full-system-schicht` aus #43. Der klassische
Heizkreis ist durch zwölf abwechselnd nach unten und oben belegte Plätze ersetzt.
Der dritte ist blind. Die Anlage enthält Weiche, Sole-WP, beide Heizstäbe, Zähler,
Holzvergaser bei (−200, 20) und Solar bei (−420, 40). Bei y = 540 aus dem
ursprünglichen Beispiel kollidiert der größere Verteiler mit der WP.

**Reproduktion.** [Messskript](../tests/helpers/layout-benchmark.cjs) und
Testseite in beiden Ständen gleich halten und nur die Karten-JS tauschen.
Playwright und Chromium werden für diesen optionalen Test extern bereitgestellt.
Die Karte und die Node-Tests benötigen sie nicht. `CHROMIUM_PATH` kann auf eine
bereits installierte Chromium-Datei zeigen.

```sh
node tests/helpers/layout-benchmark.cjs 10 --exact > exact.json
node tests/helpers/layout-benchmark.cjs 5 > normal.json
```

Jeder Lauf erzeugt frische Karten im bereits geladenen Testdokument. Laden
umfasst die Initialisierung von Editor und Karte. Beim Ziehen wird ein
Zeigerereignis pro Animationsframe gesendet. Speichern umfasst Loslassen,
Validierung und das simulierte HA-Echo. Gemessen wird vom Ereignis bis zum
nächsten `requestAnimationFrame`-Callback nach der DOM-Aktualisierung.
Das ist eine Näherung für die sichtbare Vorschau. Die physische Bildausgabe
und die Netzwerklatenz einer HA-Installation sind darin nicht enthalten.
Median und 95. Perzentil verwenden den nächsthöheren Rang. Bei zehn Messungen
für Laden oder Speichern ist p95 deshalb der höchste Einzelwert.

## Vergleich bei gleichen Zielpositionen

Zehn Läufe je Folge mit Umschalt für identische Positionen. Der Ausgangsstand
ignoriert Umschalt. Das Skript kontrolliert Endpunkt und Layoutstatus.
Die Ziele leiten sich aus der Ausgangsmessung ab. Das FM soll höchstens einen
vollständigen Renderdurchlauf pro Ziehschritt benötigen. Beim Verteiler sollen
weniger als vier Renderdurchläufe beim Speichern anfallen und die Vorschau
beim Ziehen möglichst innerhalb eines 60-Hz-Frames (16,7 ms) bleiben.

Alle Spalten zeigen vorher → nachher. Zeitangaben in ms pro Schritt, lange
Intervalle über 50 ms als Anzahl über alle Läufe. Die vier letzten Spalten
zählen Aufrufe je vollständiger Phase und Lauf. Routen zählt
`routeDiagramConnections`, Zweige zählt `compileLayoutBranches`, Modelle
zählt `diagramModel` und SVG zählt `_render`.

| Anlage | Phase | Median | p95 | >50 ms | Modelle | Routen | Zweige | SVG |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| FM | Laden | 8,3 → 8,3 | 8,8 → 11,4 | 0 → 0 | 2 → 2 | 0 → 0 | 0 → 0 | 2 → 2 |
| FM | Ziehen | 8,3 → 8,3 | 8,9 → 10,1 | 0 → 0 | 141 → 64 | 28 → 11 | 0 → 0 | 43 → 9 |
| FM | Speichern | 7,7 → 6,9 | 15,9 → 15,3 | 0 → 0 | 12 → 4 | 4 → 2 | 0 → 0 | 4 → 2 |
| WP | Laden | 8,3 → 8,3 | 18,3 → 21,4 | 0 → 0 | 14 → 12 | 8 → 8 | 0 → 0 | 2 → 2 |
| WP | Ziehen | 8,3 → 8,3 | 9,6 → 10,0 | 0 → 0 | 217 → 186 | 124 → 124 | 0 → 0 | 31 → 31 |
| WP | Speichern | 7,1 → 6,7 | 8,0 → 11,7 | 0 → 0 | 28 → 12 | 16 → 8 | 0 → 0 | 4 → 2 |
| Verteiler | Laden | 20,4 → 16,7 | 38,5 → 35,8 | 0 → 0 | 10 → 8 | 4 → 4 | 4 → 4 | 2 → 2 |
| Verteiler | Ziehen | 10,1 → 8,4 | 15,5 → 13,7 | 0 → 0 | 80 → 64 | 32 → 32 | 32 → 32 | 16 → 16 |
| Verteiler | Speichern | 33,1 → 20,7 | 41,9 → 28,6 | 0 → 0 | 20 → 12 | 8 → 6 | 8 → 6 | 4 → 3 |

## Normale Bedienung mit magnetischer Ausrichtung

Fünf Läufe mit derselben Zeigerbewegung. Die Wärmepumpe erreicht (330, 310)
mit weniger Zwischenzeichnungen. Der Verteiler rastet bei x = 137 ein und
erreicht y = 1000. Die erste Tabelle isoliert die Kosten bei gleichem Endpunkt.

| Anlage | Phase | Median | p95 | >50 ms | Modelle | Routen | Zweige | SVG |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| FM | Laden | 8,3 → 8,3 | 8,5 → 8,4 | 0 → 0 | 2 → 2 | 0 → 0 | 0 → 0 | 2 → 2 |
| FM | Ziehen | 8,3 → 8,3 | 8,9 → 9,8 | 0 → 0 | 141 → 63 | 28 → 11 | 0 → 0 | 43 → 9 |
| FM | Speichern | 7,7 → 7,3 | 10,3 → 11,0 | 0 → 0 | 12 → 4 | 4 → 2 | 0 → 0 | 4 → 2 |
| WP | Laden | 8,6 → 8,3 | 18,1 → 21,4 | 0 → 0 | 14 → 12 | 8 → 8 | 0 → 0 | 2 → 2 |
| WP | Ziehen | 8,3 → 8,3 | 9,6 → 10,8 | 0 → 0 | 217 → 126 | 124 → 84 | 0 → 0 | 31 → 21 |
| WP | Speichern | 7,3 → 7,5 | 14,2 → 8,8 | 0 → 0 | 28 → 12 | 16 → 8 | 0 → 0 | 4 → 2 |
| Verteiler | Laden | 19,6 → 23,6 | 41,1 → 34,9 | 0 → 0 | 10 → 8 | 4 → 4 | 4 → 4 | 2 → 2 |
| Verteiler | Ziehen | 10,0 → 8,5 | 14,9 → 15,9 | 0 → 0 | 80 → 64 | 32 → 32 | 32 → 32 | 16 → 16 |
| Verteiler | Speichern | 32,5 → 22,6 | 37,5 → 28,0 | 0 → 0 | 20 → 12 | 8 → 6 | 8 → 6 | 4 → 3 |

## Bewertung

Bei festen Zielen sinkt die Zahl vollständiger Zeichnungen für den FM-Zug
von 43 auf 9. Ungültige Zwischenpositionen lassen die gültige Vorschau stehen.
Das 95. Perzentil steigt trotzdem bei FM und WP leicht. Weniger Berechnungen
verkürzen die Wartezeit bis zur nächsten Bildaktualisierung nicht zwingend.

Beim Verteiler sinkt die mediane Zeit pro Ziehschritt von 10,1 auf 8,4 ms
und beim Speichern von 33,1 auf 20,7 ms. Der größte gemessene Gewinn liegt
in der gemeinsamen Prüfung der Rohrzweige. Die Zuordnung von Hindernissen zu
ihren Gerätegruppen wird pro Prüfung nur einmal ermittelt. Über alle 16 Schritte
eines präzisen Zugs sinkt die mittlere Gesamtzeit in `compileLayoutBranches`
von 60,0 auf 14,5 ms. Der Modellaufbau benötigt 12,8 statt 16,0 ms, das
primäre Routing 7,6 statt 8,0 ms und die SVG-Ausgabe 4,0 statt 4,3 ms.

Mit Magnetismus liegt p95 beim Verteiler mit 15,9 ms unter dem Ziel von
16,7 ms, aber über dem Ausgangswert von 14,9 ms. Das erstmalige Laden
ist in dieser Serie im Median langsamer. Ein Engpass bleibt die gemeinsame
Prüfung mehrerer Leitungsvarianten. Beim Speichern kommen die abschließende
Prüfung und das Neuzeichnen der empfangenden Karte hinzu. Diese lokalen
Messungen sind keine Garantie für andere Hardware.

## Abnahme

- 88/88 Tests in `tests/layout-beta.test.cjs` und `tests/layout-matrix.test.cjs`,
  717/717 in der vollständigen Node-Suite einschließlich 459 Standardansichten.
- Je 87/87 Browserprüfungen in allen neun Kombinationen aus 390, 900 und 1440
  CSS-Pixeln mit 50, 100 und 300 % Editorzoom. Der Interaktionsteil nutzt
  `?selftest=1&testZoom=50`, `100` oder `300`. Die bisherigen Routingfälle
  verwenden Umschalt für feste Zielkoordinaten.
- Zusätzliche Eingabeprüfung mit Maus und Tastatur bei 1440 sowie emuliertem
  Touch bei 390 Pixeln. Getestet mit simulierten HA-Daten.

## English summary

The screenshots show a supply-port alignment with a gap in SVG units and a
rejected drop on the hot-water tank. Both tables compare the base revision
with the updated editor. Rows cover load, drag and save for the fresh water
module, brine heat pump and twelve-slot distributor. The first table uses ten
runs with exact positions. The second uses five runs with normal snapping.
Timing measures the next animation-frame callback after a DOM update in
headless Chromium with mocked Home Assistant data.

For the large system, median drag latency at fixed targets fell from 10.1 to
8.4 ms and saving from 33.1 to 20.7 ms. With snapping enabled, drag p95 rose
from 14.9 to 15.9 ms. Routing alternatives and final validation still account
for much of the cost. All 717 Node checks and 87 browser checks at each of
nine width and zoom combinations passed.
