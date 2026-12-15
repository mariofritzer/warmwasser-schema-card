# Layout-Editor (Beta)

[Deutsch](#deutsch) · [English](#english)

## Deutsch

### Freischalten

Der Layout-Editor ist eine versteckte, kartenbezogene Testfunktion. Er ist nur für
eine Karte aktiv, deren YAML folgende Option enthält:

```yaml
type: custom:warmwasser-schema-card
layout_editor_beta: true
```

Ohne diese Option wird ein gespeichertes `layout` ignoriert, und die Karte wird
unverändert gezeichnet.

### Bedienung

Im Karteneditor erscheint oben **Anlagenbild anordnen (Beta)**:

Wähle ein Gerät in der Vorschau oder in der Liste aus. Mit **Strg-Klick**
(macOS **Cmd-Klick**) nimmst du weitere Geräte auf oder entfernst sie. Die
Kontrollkästchen funktionieren auch per Touch und Tastatur. „Beide Speicher“
wählt Warmwasser- und Pufferspeicher gemeinsam aus.

- Ziehe ein ausgewähltes Gerät, um die ganze Auswahl um denselben Abstand zu
  verschieben. Die Pfeile bewegen sie um fünf SVG-Einheiten. **Umschalt**
  beim Ziehen oder **Feinschritt** schaltet Raster und Magnetismus aus.
  Mit Feinschritt bewegen die Pfeile um eine Einheit.
- Kanten, Mittellinien und passende Anschlussachsen rasten beim Ziehen ein.
  Hilfslinien zeigen die aktive Ausrichtung. Die Abstände beziehen sich auf
  das SVG im Schema, auch bei Zoom. Das Ausrichten verbindet keine Rohre.
- Bei einer Kollision zeigt der Editor das gewünschte Ziel und den Konflikt
  in Rot. Der Hinweis unterscheidet Überlappungen, fehlende Rohrwege und
  Sperren. Die letzte gültige Zeichnung bleibt sichtbar. Lässt du los, wird
  die letzte gültige Änderung übernommen. **Escape** oder ein abgebrochener
  Zeigerkontakt verwirft den gesamten Zug.
- **Fixieren** sichert die sichtbaren Positionen der Auswahl. Enthält sie
  ein fixiertes Gerät, bleibt die ganze Auswahl stehen. Ein manuell platziertes
  Ventil ist weiterhin verschiebbar, bis du es fixierst. Wähle zum **Entsperren**
  nur fixierte Geräte aus. Bei einer gemischten Auswahl fixiert die Schaltfläche
  alle ausgewählten Geräte.
- **Rückgängig** und **Wiederholen** behandeln eine Gruppenbewegung als einen
  Schritt. Auch Sperren lassen sich rückgängig machen. **Zurücksetzen** entfernt
  das gesamte Layout einschließlich Anschlussvorgaben und Sperren.
- **Anschlüsse:** Für das gewählte Bauteil Auto, Links oder Rechts; bei den Speichern
  getrennt für Frischwasser- und Wärmepumpen-Anschlüsse. Auto zeigt die berechnete
  Seite. Eine Seite ohne gültigen Rohrweg wird abgelehnt.
- **Zoom** mit − und + zwischen 50 % und 300 %. Er skaliert nur die Zeichnung in der
  Vorschau; der Rahmen bleibt gleich groß, vergrößert wird gescrollt. Die Karte selbst
  bleibt unverändert.

### Format

**Vor einem Versionswechsel die YAML-Konfiguration sichern.** Während der Beta
kann sich das Layoutformat ändern. Ältere Beta-Editoren können unbekannte
Felder beim Speichern entfernen, etwa beim Wechsel der Anschlussseite. Nach
einem Downgrade die Karte nur mit einer passenden Sicherung bearbeiten.

Das folgende Beispiel verwendet absolute SVG-Koordinaten.

```yaml
layout:
  version: 2
  components:              # absolute Ursprünge; auch fixierte Standardpositionen
    fm: { x: 380, y: 74 }
    buffer-tank: { x: 222, y: 203 }
    additional-heat: { x: -200, y: 20 }
    solar-collector: { x: -420, y: 40 }
  locked: [fm]             # optional, echte Komponenten-IDs
  ports:                   # optional; fehlende Einträge = auto
    fm.supply: { mode: manual, side: left }
```

- **Sperren:** `locked` enthält eindeutige Geräte-IDs. „Beide Speicher“ wird als
  `hot-tank` und `buffer-tank` gespeichert. Gib zu jeder Sperre die sichtbare
  Position in `components` an. So bleiben auch automatisch platzierte Geräte
  beim Verschieben anderer Geräte stehen. V2 ohne `locked` bleibt gültig.
  Auswahl, Zoom, Feinschritt und Hilfslinien werden nicht gespeichert.
- **Komponenten:** optional `fm`, `hot-tank` und `buffer-tank` (getrennte Speicher) bzw. `tank`,
  bei einer Wärmepumpe zusätzlich `wp` und `valve` (Umschaltventil), bei einer Sole-
  oder Wasser-Wärmepumpe auch `heat-source` (Wärmequelle: Erdsonde bzw. Brunnen),
  bei Zusatzwärme `additional-heat` und bei Solarthermie `solar-collector`. „Beide
  Speicher“ im Editor schreibt beide Speicher-Einträge. Fühlerplatten, Heizstäbe und
  Füße wandern mit ihrem Speicher. Zusatzwärmepumpe und Messstelle folgen dem Gerät.
  Ohne eigene Position sucht das Ventil einen freien Platz zwischen
  Wärmepumpe und Speicher. Die Wärmequelle folgt der Wärmepumpe in beide Richtungen, sodass
  die beiden Quellenleitungen gerade bleiben. Wird die Quelle einzeln verschoben, werden
  die Leitungen um die Wärmepumpe herum geführt. Die Quellenleitungen werden wie die
  übrigen Leitungen geroutet (mit Brücken); der Sondenbogen bei Sole bleibt in der
  Quelle, und bei Wasser/Brunnen läuft die Fließanimation gegen die Leitungsrichtung.
- **Anschlüsse:** Erlaubte Seiten sind im Komponentenmodell deklariert. Links oder
  rechts dürfen liegen: `fm.supply`, `fm.return`; am Speicher `fm-supply`,
  `fm-return`, `wp-supply`, `wp-return`, `lower-supply`, `lower-return`;
  `wp.lower-supply`, `wp.return`; `valve.wp`. Dreht sich `valve.wp`, wird das ganze
  Ventilsymbol gespiegelt. Fest bleiben der obere WP-Anschluss und der untere
  FM-Rücklauf am Schichtspeicher.
- **Auto:** Anschlüsse von FM bzw. Wärmepumpe und Speicher zeigen zueinander, der
  Ventilanschluss zur Wärmepumpe. Nur wenn ein Gerät über oder unter dem Speicher
  liegt, wird auch die andere Seite probiert und die kürzere gültige Variante gewählt.
  Fühlerplatten wechseln auf die Speicherseite mit weniger Anschlüssen, an einem
  Speicher mit Heizstab bleiben sie links.
- Rohrpunkte werden nicht gespeichert, sondern bei jedem Zeichnen berechnet; Kreuzungen
  bekommen eine Brücke.
- Das frühere Format `version: 1` wird mit einem Hinweis abgelehnt („Zurücksetzen“ oder
  neu anordnen). Ungültige Einträge melden ihren Fehlercode (`unknown-id`,
  `invalid-position`, `unknown-port`, `invalid-side`, `invalid-mode`, `out-of-range`).
  `out-of-range` gilt nur für Koordinaten jenseits von ±5000; zum Umräumen lassen
  sich Geräte also weit nach außen schieben.

### Umfang

Der Editor unterstützt Schicht-, Trennblech- und getrennte Speicher mit oder ohne
Frischwassermodul sowie Kombi- und Hygienespeicher. Bei den letzten beiden wandern
Trinkwasseranschlüsse und Innenbehälter bzw. Wellrohr mit dem Speicher.
Nur ein tatsächlich gezeichnetes Frischwassermodul ist als `fm` verschiebbar.
Wärmepumpe und Heizstäbe sind optional. Die Wärmepumpe darf Luft-, Sole- oder
Wasser-Wärmepumpe sein. Sole- und Wasserquellen folgen der Wärmepumpe oder lassen
sich einzeln verschieben. Zusatzwärme (Kamin, Holzvergaser, Pellet, Gas, Öl,
Fernwärme und BHKW) ist als Gruppe mit Pumpe und Messstelle beweglich. Der
Frischwasserkreis und der Zusatzwärmekreis werden gemeinsam mit den WP-Rohren geprüft.
Solarthermie kann verschoben werden; ihre Leitungen und Fließanzeigen folgen den
aufgelösten Modellanschlüssen. Zirkulation, Trinkwasser- und Legionellenanzeigen
bleiben an ihren Speicher- bzw. Modulanschlüssen. Der WP-Wärmemengenzähler
folgt dem oberen Vorlauf. Klassische Heizkreise oder der flexible Verteiler bewegen
sich mit Pumpen, Mischern und Blindplätzen als Gruppe (`manifolds`). Die Weiche
(`separator`) folgt der Gruppe, bis du sie separat platzierst. Beim ersten gültigen
Übernehmen erhalten Listeneinträge ohne `id` oder `layout_id` eine `layout_id`.
Behalte diese beim Umsortieren bei. Doppelte IDs verhindern die Übernahme.
Alternativ zu `manifolds` kann ein Eintrag wie `heating:k1` oder `distributor:k1`
die Gruppe über den Ursprung des Kreises bzw. Platzes mit ID `k1` positionieren.
Pro Gruppe ist genau ein solcher Bezugspunkt zulässig. Das Umschaltventil im Vorlauf (`wp.ventil_position:
vorlauf`) wird mit beiden Rücklauf-Anbindungen geroutet. Bei `gemeinsam` liegt der
Abzweig der Rückläufe vor dem WP-Rücklauf, an der nächsten freien Stelle. Bei automatischer Anordnung vergleicht der Editor in engen
Zwischenräumen mehrere Rohrwege. Kürzere Leitungen, weniger Brücken und weniger
Bögen erhalten Vorrang. Bei wenig Platz kann die Temperaturlegende zur Seite rücken.
Bei kleinen Warmwasserspeichern mit Heizstab kann sich der Abstand der oberen
Anschlüsse ändern. Manuell gesetzte Ventile behalten ihre Position.
Liegt der Puffer höher als der Warmwasserspeicher, versorgt der obere Ventilausgang den
Puffer; die Stellungsanzeige des Ventils dreht mit.

Beim Absenken der Wärmepumpe prüft der Editor, auf welcher Seite des Rücklaufventils
der FM-Rücklauf Platz hat. Er berücksichtigt die Heizstäbe und den Platz für Bögen
und Rohrbrücken. Ist der Zwischenraum zu eng, kann das automatische Ventil auch
oberhalb der Wärmepumpe liegen. Die Anzeige folgt den angeschlossenen Rückläufen.
Bei einem gemeinsamen Rücklauf kann die untere Leitung von oben oder unten zum
Abzweig führen. Auch bei einem fest positionierten Ventil im Vor- oder Rücklauf
kann der FM-Rücklauf auf der Pumpenseite vorbeiführen. Bei einer Kreuzung nahe
einer Ecke prüft der Editor zusätzlich eine Variante mit engeren Bögen. Rohrbreite,
Brückengröße und Mindestabstände bleiben dabei gleich.

Für jede Leitung berücksichtigt der Editor, wie viel Weg Geräte, Anschlussrichtungen
und verpflichtende Abzweige erfordern. Er vergleicht ganze Anordnungen anhand
von Rohrlänge, Bögen, Brücken und dem größten vermeidbaren Umweg. Auch eine
lange Leitung kann gültig sein. Die Suche bleibt begrenzt. Bei hohen Trennungen oder
manuell fixierten Bauteilen sind weiterhin Umwege möglich. Kann die Karte eine
gespeicherte Anordnung nicht zeichnen, zeigt sie die Standardansicht mit einem
kurzen Hinweis. Die gespeicherten Werte bleiben erhalten.

[Bilder, Messwerte und Testablauf](layout-editor-performance.md) · [Vergleich der Routenbewertung](layout-routing-cost.md)

### Lokal testen

`node --test tests/layout-matrix.test.cjs` prüft 270 Verschiebungen bei 35 und
50 % Trennung sowie 144 Verschiebungen der Wärmepumpe um 120 Einheiten nach unten
mit beiden Heizstäben. Diese prüfen alle fünf Speichertypen ohne FM und die drei
kompatiblen Speichertypen mit FM. Weitere Tests prüfen 288 Verschiebungen des
Rücklaufventils, Engstellen mit Heizstäben und verschobene Speicher. Mit `LAYOUT_MATRIX=all` läuft zusätzlich der lange Test über alle
Bauteile, vier Richtungen, drei Entfernungen, acht Trennhöhen und vier
Heizstabvarianten. Mit `LAYOUT_MATRIX=wp` lässt er sich auf ein Bauteil begrenzen.
Die Auswertung trennt unzulässige Trennhöhen, Kollisionen, fehlende Rohrwege
und Umwege.

Repository mit `python3 -m http.server 8000` ausliefern und
`http://localhost:8000/tests/helpers/layout-beta.html` öffnen. Die Seite simuliert
Home-Assistant-Daten; Knöpfe laden Varianten mit Luft-, Sole- oder Wasser-Wärmepumpe
oder Heizstäben. Parameter: `?selftest=1` (automatische Zeigerprüfungen), `?wp=1`
(Luft), `?wp=sole`, `?wp=wasser`, `?hs=1`,
`?demo=<Layout-JSON>`, `?select=<Bauteil>`, `?zoom=<Schritte>`. Mit `?selftest=1&testZoom=300` läuft der Interaktionstest
bei 300 % (auch 50 und 100 möglich).

## English

### Enabling

The layout editor is a hidden, per-card test feature. It is only active for a card
whose YAML contains:

```yaml
type: custom:warmwasser-schema-card
layout_editor_beta: true
```

Without this option a saved `layout` is ignored and the card is drawn unchanged.

### Usage

The card editor shows **Arrange diagram (beta)** at the top:

Select a device in the preview or the component list. **Ctrl-click**
(**Cmd-click** on macOS) adds or removes a device. You can also use the
checkboxes with touch or a keyboard. “Both tanks” selects the hot-water tank
and the buffer tank together.

- Drag a selected device to move the entire selection by the same amount.
  The arrows move it by five SVG units. Hold **Shift** during a drag or enable
  **Fine movement** to disable the grid and snapping. In fine mode the arrows
  move by one unit.
- Edges, centres and compatible port axes snap into alignment. Guides show
  the active alignment. Distances use diagram SVG units at every zoom level.
  Alignment creates no pipe connections.
- For a collision the editor outlines the target and the conflict in red.
  The message distinguishes overlaps, blocked pipe routes and locked devices.
  The last valid drawing remains visible. Releasing commits the last valid
  change. **Escape** or a cancelled pointer gesture discards the entire drag.
- **Lock** saves the visible positions. A single locked device blocks movement
  of the entire selection. A manually positioned valve remains movable until
  you lock it. To **Unlock**, select only locked devices. With a mixed selection
  the button locks all selected devices.
- **Undo** and **Redo** treat a group movement as one step and also work for
  locks. **Reset** clears the layout, including manual port sides and locks.
- **Ports:** Auto, Left or Right for the selected component; for the tanks separately
  for fresh water and heat pump ports. Auto shows the resolved side. A side without a
  valid pipe route is rejected.
- **Zoom** with − and + between 50 % and 300 %. It scales only the drawing in the
  preview; the frame keeps its size and scrolls when enlarged. The card itself is
  unchanged.

### Format

**Back up the card YAML before switching versions.** The layout format can
change during the beta. Older beta editors can discard unfamiliar fields when
saving, for example after changing a port side. After a downgrade, use a
matching backup before editing the card.

The example below uses absolute SVG coordinates.

```yaml
layout:
  version: 2
  components:              # absolute origins; including locked default positions
    fm: { x: 380, y: 74 }
    buffer-tank: { x: 222, y: 203 }
    additional-heat: { x: -200, y: 20 }
    solar-collector: { x: -420, y: 40 }
  locked: [fm]             # optional, actual component IDs
  ports:                   # optional; missing entries = auto
    fm.supply: { mode: manual, side: left }
```

- **Locks:** `locked` lists unique device IDs. “Both tanks” is stored as
  `hot-tank` and `buffer-tank`. Include the visible position of each locked
  device in `components` so automatically placed devices stay put when you
  move another device. V2 without `locked` remains valid. Selection, zoom,
  fine mode and guides are temporary.
- **Components:** optional `fm`, `hot-tank` and `buffer-tank` (separate tanks) or `tank`, and
  with a heat pump also `wp` and `valve` (diverter valve), and with a brine or water
  heat pump also `heat-source` (ground probe or well). "Both tanks" in the editor
  writes both tank entries. Sensor plates, heaters and feet move with their tank.
  Unless pinned, the valve finds room between the pump and tank. The heat source follows
  the heat pump in both directions, so the two source pipes stay straight. When the
  source is moved on its own, the pipes are routed around the heat pump. The source
  pipes are routed like the other pipes (with bridges); the probe loop of brine stays
  inside the source, and for water/well the flow animation runs against the direction
  of the connections.
- **Ports:** allowed sides are declared in the component model. Allowed on the left or
  right: `fm.supply`, `fm.return`; on the tanks `fm-supply`, `fm-return`, `wp-supply`,
  `wp-return`, `lower-supply`, `lower-return`; `wp.lower-supply`, `wp.return`;
  `valve.wp`. Turning `valve.wp` mirrors the whole valve symbol. The top heat pump port
  and the bottom module return of a single tank stay fixed.
- **Auto:** the ports of module or heat pump and tank face each other, and the valve
  port faces the heat pump. Only when a device is above or below the tank is the other
  side tried as well, keeping the shorter valid variant. Sensor plates move to the tank
  side with fewer ports; on a tank with a heater they stay on the left.
- Pipe points are not stored but computed on every render; crossings get a bridge.
- The former format `version: 1` is rejected with a notice (reset or rearrange).
  Invalid entries report their error code (`unknown-id`, `invalid-position`,
  `unknown-port`, `invalid-side`, `invalid-mode`, `out-of-range`).
  `out-of-range` applies only to coordinates beyond ±5000, so components can be
  parked far out while rearranging.

### Scope

The editor supports stratified, baffle and separate tanks with or without a
fresh water module, plus combi and hygienic tanks. On the latter two, domestic
water ports and the inner tank or coil move with the tank. Only an external
module appears as a movable `fm`. Heat pumps and heaters are optional. The heat pump may be an air, brine or water heat pump.
Brine and water sources follow the pump or can move separately. Additional heat
(stove, wood boiler, pellets, gas, oil, district heat and CHP) moves as a group with
its pump and meter. The fresh-water and additional-heat circuits are routed with the
heat-pump pipes. Solar thermal can move; its pipes and flow indicators follow the
resolved model ports. Circulation, domestic-water and legionella displays stay
attached to their tank or module. The heat-pump meter follows the upper
supply. Classic circuits or the flexible distributor move together with pumps,
mixers and blind slots as `manifolds`. The hydraulic separator (`separator`)
follows this group until positioned separately. The first valid edit assigns
a `layout_id` to entries without an `id` or `layout_id`. Keep these IDs when
reordering entries. Duplicate IDs prevent the layout from being applied.
As an alternative to `manifolds`, use one anchor such as `heating:k1` or
`distributor:k1` to position the group by the origin of the member with ID `k1`.
The group moves together even when anchored by a member. The diverter
valve in the supply (`wp.ventil_position: vorlauf`) is routed with both return
connections. With `gemeinsam` the returns join at a tee in front of the heat pump
return, at the nearest free place. In tight spaces the editor compares
automatic layouts, favouring shorter runs, fewer bridges and fewer bends. It may
move the legend aside and adjust the upper port spacing on a small hot tank with
a heater. A manually positioned valve stays put. With the buffer above the
hot-water tank, the valve's upper outlet feeds the buffer; the valve indicator follows.

When lowering the heat pump, the editor checks both sides of the return valve
for a free module return path. It reserves space for heaters, bends and bridges.
If the gap is too narrow, an automatic valve can move above the pump. The indicator
follows the connected returns. With a combined return, the lower pipe can approach
the tee from above or below. The module return can pass on the pump side of a
fixed valve in either the supply or the return. When a crossing is close to a
corner, the editor also tries tighter bends while keeping the pipe width, bridge
size and minimum clearances unchanged.

For each pipe, the editor accounts for the distance required by obstacles, port
directions and mandatory junctions. It compares complete layouts by length,
bends, bridges and the largest avoidable detour. Even a long pipe can be valid.
The search is bounded. High splits and pinned components can still lead
to long routes. If a saved arrangement cannot be drawn, the card shows the
standard diagram with a short notice and keeps the saved values.

[Screenshots and benchmark results](layout-editor-performance.md)

### Local test

`node --test tests/layout-matrix.test.cjs` requires all 270 reference moves at
35% and 50% splits to work. Another 144 cases lower the pump by 120 units with
both heaters on all five tank types without a module and all three compatible
tank types with a module. Additional tests cover 288 return valve moves,
tight spaces around heaters and displaced tanks.
Set `LAYOUT_MATRIX=all` for the extended sweep across
all components, four directions, three distances, eight split heights and four
heater combinations. Use a component ID such as `LAYOUT_MATRIX=wp` to limit the
sweep. It counts invalid splits, collisions, routing failures and detours separately.

Serve the repository with `python3 -m http.server 8000` and open
`http://localhost:8000/tests/helpers/layout-beta.html`. The page simulates Home
Assistant data; buttons load variants with an air, brine or water heat pump or heaters.
Parameters: `?selftest=1` (automated pointer checks), `?wp=1` (air), `?wp=sole`,
`?wp=wasser`, `?hs=1`, `?demo=<layout JSON>`,
`?select=<component>`, `?zoom=<steps>`. Use `?selftest=1&testZoom=300` to run the interaction
checks at 300% (also supports 50 and 100).
