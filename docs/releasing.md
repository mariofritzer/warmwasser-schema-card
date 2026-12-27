# Veröffentlichung / Releasing

## Deutsch

### Release mit GitHub Actions

1. Auf GitHub **Releases → Draft a new release** öffnen.
2. Einen Tag wie `v3.2.1` wählen oder mit **Create new tag on publish**
   anlegen. Ziel-Commit wählen, Release-Notes eintragen und bei Bedarf
   als Pre-Release markieren.
3. **Publish release** anklicken. Ein Tag allein startet den Workflow nicht.

**Build and attach release assets** testet und baut die Karte vom Tag,
lädt `warmwasser-schema-card.js` und `warmwasser-schema-card.js.map` hoch
und prüft beide Dateien byteweise. Gleichnamige Dateien werden ersetzt.
Release-Notes und Pre-Release-Status bleiben erhalten.

Auch bei einem Fehler bleibt das Release veröffentlicht. Unter **Actions**
den Lauf erneut starten oder **Build and attach release assets → Run workflow**
wählen und den Tag des veröffentlichten Releases eingeben.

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

1. On GitHub, open **Releases → Draft a new release**.
2. Select a tag such as `v3.2.1` or use **Create new tag on publish**.
   Choose the target commit, enter release notes and mark the release
   as a pre-release if needed.
3. Click **Publish release**. Pushing a tag alone does not start the workflow.

**Build and attach release assets** tests and builds the tagged card,
uploads `warmwasser-schema-card.js` and `warmwasser-schema-card.js.map`
and verifies both files byte for byte. It replaces files with matching
names and preserves the release notes and pre-release status.

If the workflow fails, the release stays published. Under **Actions**,
rerun the job or select **Build and attach release assets → Run workflow**
and enter the published release's tag.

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
