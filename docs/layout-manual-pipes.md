# Manuelle Rohrführung mit verschiebbaren Segmenten und gespeicherten Wegpunkten ergänzen

## Zusammenfassung für den Pull Request

Der Beta-Editor bietet unter **Bearbeiten** eine eigene Ansicht für Leitungen.
Ein Griff verschiebt ein gerades Teilstück quer zu seinem Verlauf. Wegpunkte
und fixierte Geraden bleiben beim Verschieben der Geräte an derselben Stelle.
Die freien Stücke schließen wieder an die Geräte an. Konflikte werden vor dem
Speichern angezeigt. Eine Leitung lässt sich unabhängig auf Automatik
zurückstellen. Maus, Touch und Tastatur nutzen denselben Änderungsverlauf.

Das optionale Feld `layout.routes` hat die Version 1 innerhalb von Layout V2.
Die Karte benötigt weiterhin nur eine JS-Datei. Der Stand enthält die
[dynamische Routenbewertung](layout-routing-cost.md) aus `942851d` und baut
auf der Bedienung aus PR #44 auf.

[Deutsche Anleitung mit Screenshot und YAML](layout-editor-beta.md#leitungen-bearbeiten) ·
[English guide with screenshot and YAML](layout-editor-beta.md#editing-pipes)

## Referenzfall für Bearbeiten und erneutes Laden

Der [Test für die manuelle Rohrführung](../tests/manual-routes.test.cjs)
verwendet getrennte Speicher und ein Frischwassermodul bei (380, 44).

| Eigenschaft | Wert |
|---|---|
| Leitung | `fm-return` |
| Richtung | `fm.return` (376, 120) → `hot-tank.fm-return` (206, 149) |
| Medium | `heating-water` |
| Geordnete Abzweige | Keine |
| Automatische Mittellinie | (376, 120) → (358, 120) → (224, 120) → (224, 149) → (206, 149) |
| Brücken | Keine |
| Fixiertes Teilstück | (352, 170) → (224, 170) |
| Unabhängige zweite Vorgabe | `fm-supply` über (280,5 / 46) |

Bei gemeinsamem Rücklauf haben oberer und unterer Rücklauf denselben
Zielknoten. Das anschließende gemeinsame Rohr `wp-return` wird nur einmal
bearbeitet. Bei Leitungen mit T-Stück oder Zähler ordnet `section` die
Vorgabe dem Abschnitt zwischen zwei fachlichen Anschlüssen zu. Der Editor
speichert deren Reihenfolge in `anchors`. Das Modell prüft diese Reihenfolge
beim Laden und die Lage des Abschnitts nochmals nach Platzierung der Knoten.
Automatische Richtungswechsel, Brücken und SVG-Pfadtexte bleiben abgeleitet.

## Prüfung und Grenzen

- Der Vergleich des ursprünglichen Rohr-Editors (`463169e`, 733 Node-Tests)
  mit `942851d` über 459 Szenarien ergab bei
  denselben Gerätepositionen ohne manuelle Vorgaben identische Statuswerte,
  Pfade und HTML-Ausgaben. 121 dieser Szenarien ergaben ein angewandtes
  Layout. Die übrigen enthielten auch Konfigurationen ohne das bewegte Gerät.
- Mit Vollbild, FM-Routing und Ventilzuordnung umfasst die Prüfung 740
  Node-Tests und je 149 Browserprüfungen bei 390, 900 und 1440 Pixeln
  mit 50, 100 und 300 Prozent Zoom. Die [Testseite](../tests/helpers/layout-beta.html)
  verwendet simulierte HA-Daten und gibt die Konfiguration synchron zurück.
  Zusätzlich wurden ein Mauszug und eine Touch-Geste in Chromium geprüft.
- Feste Schienen, Durchführungen und einzelne Symbole innerhalb der
  Heizkreisgruppe bleiben modellgebunden. Eine verwaiste Leitung wird nicht
  nach Listenposition zugeordnet. Bei unlösbaren Konflikten mehrerer Vorgaben
  kann der Editor die Leitung eingrenzen, aber nicht immer eine einzelne Ursache.
- Ein Griff benötigt Platz für die automatischen Anschlussstücke. Die Suche
  ist begrenzt und kann geometrisch schwierige Entwürfe ablehnen. Pro Leitung
  sind maximal zwölf Vorgaben erlaubt, um das Suchgitter zu begrenzen. Vor dem
  Wechsel auf ältere Beta-Editoren die YAML-Konfiguration sichern.

## Vergleich mit Handoff 02 vor der Vollbild- und Ventilerweiterung

[Messaufbau und Bewegungen](layout-editor-performance.md) entsprechen Handoff 02.
Die Basis `942851d` enthält bereits die dynamische Bewertung. Gemessen wurde
mit Chromium 151.0.7922.34 bei 1440 × 1100 CSS-Pixeln und 100 % Editorzoom.
In der dritten Serie führen zwei Vorgaben den FM-Rücklauf über (228, 230) und
den Solarrücklauf über (10, 520) in der Anlage mit zwölf Verteilerplätzen.
Die separaten FM- und WP-Szenarien dienen in allen Serien als Kontrollen ohne
Vorgaben. Gemessen wird das Ziehen der Geräte mit diesen gespeicherten Wegen.
Die Zeiten umfassen die Aktualisierung bis zum nächsten Animationsframe.

Die Tabellen zeigen **Median / p95 in Millisekunden**. Für Laden und Speichern
ist p95 bei diesen Stichprobengrößen der höchste gemessene Einzelwert.
Keine der 3.555 Messungen überschritt 50 ms.

### Feste Ziele mit zehn Läufen pro Serie

| Anlage | Phase | Basis | Automatik | Serie mit Vorgaben |
|---|---|---:|---:|---:|
| FM | Laden | 8,3 / 10,1 | 8,3 / 9,2 | 8,3 / 12,5 |
| FM | Ziehen | 8,3 / 10,2 | 8,3 / 9,9 | 8,3 / 10,0 |
| FM | Speichern | 7,3 / 15,3 | 7,4 / 9,5 | 7,1 / 15,3 |
| WP | Laden | 8,4 / 21,2 | 8,4 / 23,3 | 8,4 / 21,3 |
| WP | Ziehen | 8,3 / 10,2 | 8,3 / 10,3 | 8,3 / 10,1 |
| WP | Speichern | 7,0 / 9,9 | 6,7 / 8,2 | 6,7 / 9,0 |
| Verteiler | Laden | 22,7 / 38,4 | 23,0 / 37,7 | 20,8 / 42,9 |
| Verteiler | Ziehen | 8,4 / 14,3 | 8,7 / 13,8 | 9,9 / 14,5 |
| Verteiler | Speichern | 20,5 / 31,4 | 20,5 / 24,0 | 26,9 / 34,9 |

### Magnetische Ausrichtung mit fünf Läufen pro Serie

| Anlage | Phase | Basis | Automatik | Serie mit Vorgaben |
|---|---|---:|---:|---:|
| FM | Laden | 8,3 / 8,5 | 7,9 / 8,3 | 8,3 / 9,6 |
| FM | Ziehen | 8,3 / 9,9 | 8,3 / 10,1 | 8,3 / 9,7 |
| FM | Speichern | 7,3 / 11,6 | 7,3 / 10,0 | 7,2 / 9,5 |
| WP | Laden | 8,3 / 21,7 | 8,8 / 22,0 | 8,5 / 17,7 |
| WP | Ziehen | 8,3 / 11,0 | 8,3 / 11,0 | 8,3 / 11,3 |
| WP | Speichern | 6,6 / 7,2 | 6,5 / 7,0 | 6,2 / 7,5 |
| Verteiler | Laden | 16,9 / 39,5 | 17,7 / 40,0 | 23,1 / 43,7 |
| Verteiler | Ziehen | 9,4 / 15,8 | 8,5 / 14,5 | 9,9 / 15,4 |
| Verteiler | Speichern | 23,1 / 30,4 | 22,5 / 30,9 | 31,6 / 36,0 |

Mit festen Zielen verlängerten zwei manuelle Wege den medianen Ziehschritt
des Verteilers gegenüber der neuen Automatik von 8,7 auf 9,9 ms. Beim Speichern
stieg der Median von 20,5 auf 26,9 ms. Mit Einrasten lag der Median beim
Speichern bei 31,6 statt 22,5 ms. Die Endpositionen stimmten in allen drei
Serien überein. Reale HA-Netzwerklatenz ist in diesen Zeiten nicht enthalten.

### Lokale Reproduktion

```sh
node --test tests/*.test.cjs
node tests/helpers/layout-benchmark.cjs 10 --exact
node tests/helpers/layout-benchmark.cjs 5
node tests/helpers/layout-benchmark.cjs 10 --exact --manual
node tests/helpers/layout-benchmark.cjs 5 --manual
```

Der [Benchmark](../tests/helpers/layout-benchmark.cjs) verwendet eine externe
Playwright-Installation. Für die Basis nur die ersten beiden Benchmarkbefehle
ausführen. Für die Browserprüfungen die Testseite mit `?selftest=1&testZoom=100`
öffnen und Breite sowie `testZoom` entsprechend der Matrix variieren.
