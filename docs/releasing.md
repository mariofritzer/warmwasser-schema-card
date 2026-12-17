# Veröffentlichung / Releasing

## Deutsch

### Release mit GitHub Actions

Für ein Release einen Versions-Tag mit vorangestelltem `v` (zum Beispiel
`v3.2.1`) auf den gewünschten Commit setzen und pushen. Das startet den
Workflow **Build and publish release**. Ein lokaler Build oder Test ist für die
Veröffentlichung nicht erforderlich.

Der Workflow checkt den Tag aus, installiert die Abhängigkeiten, testet den
Quellcode, baut die minifizierte Karte und testet sie mit Node und im Browser.
Er erstellt einen Draft-Release mit automatisch erzeugten Release Notes,
lädt `warmwasser-schema-card.js` und die zugehörige Source Map hoch, prüft
beide Assets und veröffentlicht das
Release. Tags mit Bindestrich erzeugen Pre-Releases. Der Workflow ist in
GitHub unter **Actions** sichtbar; bei einem Fehler bleibt das Release
unveröffentlicht.

Ein bestehendes Draft-Release für den Tag wird wiederverwendet; seine Release
Notes und die Pre-Release-Einstellung bleiben erhalten. Ein veröffentlichtes Release
wird nicht verändert. Zur Wiederherstellung eines Draft-Releases lässt sich der
Workflow erneut ausführen oder unter **Actions → Build and publish release →
Run workflow** mit einem vorhandenen Tag manuell starten. Das Draft-Release nicht
manuell veröffentlichen, bevor der Workflow erfolgreich abgeschlossen ist.

HACS verwendet den in `hacs.json` angegebenen Dateinamen; Releases erhalten
das minifizierte Asset. Bei einer Installation vom Standardbranch wird
weiterhin die lesbare Datei im Repository-Stamm verwendet. Keine gleichnamige
Datei unter `dist` einchecken: HACS durchsucht dieses Verzeichnis vor den
Release-Assets. Die Source Map enthält den passenden Quellcode für die
Browser-Entwicklertools.

### Optional: lokal bauen und testen

Für die Entwicklung sind Node 26 und `npm ci` erforderlich. Danach lassen sich
`npm test`, `npm run build`, `npm run test:map`, `npm run test:built` und nach
`npx playwright install chromium` auch `npm run test:browser` ausführen.
Die Tests der gebauten Karte verwenden eine isolierte Kopie der Testsuite; der
Browsertest führt den Layout-Editor-Selbsttest mit der erzeugten Karte aus.
Über `CHROMIUM_PATH` kann ein installierter Chromium-kompatibler Browser
angegeben werden. Die Verzeichnisse `dist` und `node_modules` werden nicht
eingecheckt. Die Datei `warmwasser-schema-card.js` bleibt der lesbare Quellcode.

## English

### Release with GitHub Actions

To release, push a `v`-prefixed version tag (for example `v3.2.1`) pointing to
the intended commit. This starts the **Build and publish release** workflow. A
local build or test is not required for publication.

The workflow checks out the tag, installs dependencies, tests the source, builds
the minified card, and tests it with Node and in a browser. It creates a draft
release with generated notes, uploads `warmwasser-schema-card.js` and its source
map, verifies both assets, and publishes the release. Tags containing a hyphen create prereleases.
The workflow is visible under **Actions** on GitHub; if it fails, the release
remains unpublished.

An existing draft for the tag is reused, preserving its notes and prerelease
setting. A published release is never modified. To recover a draft, rerun the
workflow or start it manually under **Actions → Build and publish release → Run
workflow** with an existing tag. Do not publish the draft manually before the
workflow succeeds.

HACS uses the filename specified in `hacs.json`; tagged releases receive the
minified asset. A default-branch installation continues to use the readable
root file. Do not commit a matching file under `dist`: HACS searches it before
release assets. The source map includes the matching source for browser
developer tools.

### Optional: build and test locally

For development, install Node 26 and run `npm ci`. Then run `npm test`,
`npm run build`, `npm run test:map`, `npm run test:built` and, after `npx playwright install chromium`,
`npm run test:browser`. The built tests use an isolated copy of the test suite;
the browser test runs the layout editor self-test against the generated card.
Set `CHROMIUM_PATH` to use an installed Chromium-compatible browser. The `dist`
and `node_modules` directories are not committed. `warmwasser-schema-card.js`
remains the readable source.
