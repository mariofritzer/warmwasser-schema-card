# Übergabe an die manuelle Rohrführung

Der Branch `codex/layout-editor-interaction` baut auf `upstream/main`
(`a845be8`, PR #43) auf. Der Kartenstand ist `5cb98e6`, die Browserprüfungen
liegen in `23173ec`. Vor dem nächsten PR den dann aktuellen Merge-Stand prüfen.

## Festlegungen für Handoff 03

Die Umsetzung ergänzt Layout V2 um das optionale Feld `layout.routes`.
[Bedienung, Testergebnisse und Leistungswerte](layout-manual-pipes.md)
beschreiben den neuen Stand. Die folgenden Abschnitte zu PR #44 dokumentieren
den Ausgangsstand.

- Manuelle Wegpunkte und Endpunkte fixierter Geraden liegen an absoluten
  Positionen im Schema. Auch halbe SVG-Einheiten müssen beim Speichern und
  Laden erhalten bleiben. Beim Verschieben eines Geräts bleiben diese Punkte
  stehen. Nur freie Teilstücke werden neu verbunden. Kann die Leitung dadurch
  nicht mehr verlegt werden, bleiben die Vorgaben zur Korrektur erhalten.
- Für frühere Beta-Editoren genügt der Versionshinweis im Beta-Leitfaden.
  Ein älterer Editor kann unbekannte Felder beim Ändern der Anschlussseite
  entfernen. Für die manuelle Rohrführung ist keine Rückportierung vorgesehen.
- Vorschlag zur Zuordnung nach dem Umsortieren der Heizkreise oder
  Verteilerplätze. Für Listeneinträge stellt das Modell aus `layout_id`
  oder `id` bereits eine stabile `layoutId` für Bauteil und Leitung bereit.
  Diese Kennung und die fachlichen Anschlüsse beim Laden prüfen. Bei fehlender
  Zuordnung die Vorgabe mit Hinweis erhalten. Die aktuelle Listenposition
  eignet sich dafür nicht.
- Die [dynamische Bewertung](layout-routing-cost.md) bezieht bereits echte
  Abzweige ein. Manuelle Vorgaben binden auch die Referenzsuche, damit ein
  beabsichtigter Umweg keine Zusatzstrafe erhält. Ein Wegpunkt allein
  erzeugt keinen hydraulischen Abzweig.

## Bedienung

- Ein Klick wählt ein Gerät, Ziehen bewegt die Auswahl. Strg-/Cmd-Klick und
  Kontrollkästchen ändern die Mitgliedschaft. Umschalt und Feinschritt sind
  für freie Bewegungen in einzelnen SVG-Einheiten belegt. Escape, Zeigerabbruch
  und verlorener Zeigerkontakt verwerfen den Entwurf.
- `_selected` bezeichnet das aktive Gerät für die Anschlusssteuerung.
  `_selection` ist ein flüchtiges Set. `_layoutIds()` liefert eindeutige
  Komponenten-IDs. `tanks` ist eine Auswahlhilfe für `hot-tank` und
  `buffer-tank`. Für einen Rohrmodus eine eigene Leitungs- und Segmentauswahl
  führen, damit Geräte ihre Auswahl und ihren Sperrzustand behalten.
- `_layoutHit` rechnet mit `getScreenCTM().inverse()`. Beim Ziehen werden
  die Ursprünge und die Skalierung am Anfang erfasst. `_layoutSnap` nutzt
  sieben Bildschirmpixel zum Einrasten und elf zum Lösen. Nur modellierte
  Portpaare kommen als Anschlussachsen infrage. Die Hilfen erzeugen keine Knoten.

## Daten und Vorschau

- `layout.version` bleibt 2. `locked` ist optional und enthält eindeutige
  Geräte-IDs mit Positionsanker in `components`. Für `manifolds` darf dies
  auch `heating:<id>` oder `distributor:<id>` sein. Bei einer expliziten
  Sperre bleibt auch eine Standardkoordinate erhalten. Beim Entsperren bleibt
  die gespeicherte Position editierbar. Ein manuell positioniertes Ventil hat
  damit noch keine Sperre. Geometrie kann halbe Einheiten enthalten.
- `parseLayout` prüft erlaubte Felder. Für eine spätere Erweiterung müssen
  auch `_layoutWithPorts`, `_layoutWithDelta`, `_layoutToggleLock` und
  Reset/Verlauf sämtliche fremden Layoutfelder korrekt behandeln.
- `_layoutProbe` validiert eine vollständige Konfiguration und liefert bei
  Erfolg das Modell und HTML. `_layoutPreview` übernimmt dieses Ergebnis.
  `_layoutGuides` verwaltet die flüchtigen SVG-Hilfen. `_layoutSet` prüft
  beim Loslassen erneut, schreibt den Verlauf und ruft `_fire` einmal auf.
  Fehlerhafte Zwischenstände bleiben außerhalb der gespeicherten Konfiguration.
  Die Vorschau unterdrückt HA-Aktionen und Detaildialoge.
- `_drawnModel.layoutRoutes` enthält die gezeichneten Wege. Als Einstieg
  eignet sich `fm-return`. Stabile fachliche Referenzen verwenden, besonders
  bei umsortierten Heizkreisen und Verteilerplätzen. Brücken sind keine
  Verbindungspunkte. Wegpunkte und Segmentgriffe sind Gegenstand des Folge-PRs.

[Messungen und Bilder](layout-editor-performance.md) · [Beta-Leitfaden](layout-editor-beta.md)

## PR-Entwurf

**Layout-Editor mit magnetischer Ausrichtung, Mehrfachauswahl und Kollisionsvorschau erweitern**

Im Beta-Editor lassen sich Geräte gemeinsam verschieben, an Kanten, Mittellinien
und Anschlussachsen ausrichten und an ihrer sichtbaren Position fixieren.
Bei einer Kollision zeigt die Vorschau das Ziel und das betroffene Bauteil.
Die letzte gültige Zeichnung bleibt sichtbar. Eine Gruppenbewegung erzeugt
einen gemeinsamen Verlaufseintrag.

Die Sperren stehen im optionalen V2-Feld `layout.locked`. Bestehende Layouts
bleiben nutzbar. Ohne `layout_editor_beta: true` bleibt die Darstellung
unverändert. Die Karte benötigt weiterhin eine JS-Datei ohne Build-Schritt.

Beim zwölfteiligen Verteiler sank die mediane Zeit für das Speichern bei
gleichen Zielkoordinaten von 33,1 auf 20,7 ms. Mit aktivem Magnetismus stieg
p95 beim Ziehen von 14,9 auf 15,9 ms. Alle 717 Node-Tests und die neun
Browserkombinationen mit je 87 Prüfungen bestanden mit simulierten HA-Daten.

[Bilder und Messungen](layout-editor-performance.md) · [Bedienung und YAML](layout-editor-beta.md)
