# Warmwasser Schema Card

An animated hydraulic diagram for Home Assistant: storage tank, fresh water module with circulation, heat pump, immersion heaters, solar thermal, an additional heat source (stove, wood boiler, pellets, gas, oil, district heating, CHP), hydraulic separator and up to six mixed heating circuits.

> ℹ️ **Made in Austria 🇦🇹** – this card was developed in German. The card itself is fully translated and displays everything in English (it follows your Home Assistant language). Only the **configuration keys** are German, e.g. `fuehler` (sensors), `speicher` (tank), `heizkreise` (heating circuits). The easiest way is the **visual editor** – all fields there are labelled in English. The tables below explain every key.

<table>
  <tr>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/mariofritzer/warmwasser-schema-card/main/screenshot.png" width="260"><br>
      <b>Light theme</b><br>
      <sub>Brine heat pump, diverter valve, stove, hydraulic separator</sub>
    </td>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/mariofritzer/warmwasser-schema-card/main/screenshot-dark.png" width="260"><br>
      <b>Dark theme</b><br>
      <sub>Same system in dark mode</sub>
    </td>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/mariofritzer/warmwasser-schema-card/main/example-en.png" width="260"><br>
      <b>Cooling mode</b><br>
      <sub>Water heat pump, district heating, 5 circuits</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/mariofritzer/warmwasser-schema-card/main/ex-minimal.png" width="260"><br>
      <b>Minimal</b><br>
      <sub>Stratified buffer tank with one floor heating circuit</sub>
    </td>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/mariofritzer/warmwasser-schema-card/main/ex-kombi-pellet-solar.png" width="260"><br>
      <b>Combi tank</b><br>
      <sub>Tank-in-tank, pellet boiler, solar thermal</sub>
    </td>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/mariofritzer/warmwasser-schema-card/main/ex-hygiene-gas.png" width="260"><br>
      <b>Hygienic tank</b><br>
      <sub>Stainless coil, gas boiler, legionella status</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/mariofritzer/warmwasser-schema-card/main/ex-getrennt-bhkw.png" width="260"><br>
      <b>Separate tanks</b><br>
      <sub>Hot water + buffer, CHP, heat pump</sub>
    </td>
    <td align="center" width="33%">
      <img src="https://raw.githubusercontent.com/mariofritzer/warmwasser-schema-card/main/ex-energie-dark.png" width="260"><br>
      <b>Daily energy</b><br>
      <sub>Heat pump details, heater, energy bars</sub>
    </td>
  </tr>
</table>

- **Everything is optional:** every device and every single value only appears when you configure an entity for it
- **Visual editor:** configure existing equipment in the dashboard editor; the new flexible distributor uses YAML
- **German and English:** follows your Home Assistant language, or set `sprache: de` / `sprache: en`
- **Rendered in the browser:** no server-side template rendering, visible immediately after loading
- Tank temperature as a colour gradient from any number of sensors
- Flow animation in every pipe, driven by pumps, mixer position, diverter valve and tapping
- Mixer simulation: share of buffer and return water shown through colour and flow speed
- Clickable: pump mode of the additional heat source, circulation pump on/off, more-info dialog for every value
- Works with light and dark themes

## Installation

### HACS

1. HACS → ⋮ → **Custom repositories**
2. Add this repository's URL, category **Dashboard**
3. Install “Warmwasser Schema Card” and reload the browser

### Manual

1. Copy `warmwasser-schema-card.js` to `/config/www/`
2. Settings → Dashboards → ⋮ → **Resources** → Add resource
   - URL: `/local/warmwasser-schema-card.js`
   - Type: **JavaScript module**
3. Reload the browser (Ctrl+F5)

## Configuration

An optional [flexible heating distributor](docs/distributor.md) supports ordered
slots, upward/downward branches and capped connections. Configure it in YAML
under `verteiler.anschluesse` instead of `heizkreise`:
[example](verteiler-beispiel.yaml). Existing heating circuits and mixers are unchanged.

Add the card via **Add card → Warmwasser Schema Card** and configure it in the visual editor, or use YAML.
The configuration keys are German; the table below gives the English meaning.

Minimal:

```yaml
type: custom:warmwasser-schema-card
fuehler:
  - { name: Top, entity: sensor.tank_top }
  - { name: Bottom, entity: sensor.tank_bottom }
```

A complete, commented example is in [`beispiel.yaml`](https://github.com/mariofritzer/warmwasser-schema-card/blob/main/beispiel.yaml).

### General

| Key | Default | Meaning |
|---|---|---|
| `titel` | depends on language | Title |
| `sprache` | `auto` | `auto`, `de`, `en` |
| `hersteller` | `HOVAL` | Label on FWM and heat pump |
| `name_wp`, `name_fm` | `WP`, `FM` | Device names |
| `fuehler` | – | Tank sensors top → bottom: `{ name, entity, hoehe }` (height 0–100 %) or `[name, entity, height]` |
| `t_min`, `t_max` | `40`, `55` | Colour scale of the tank (°C) |
| `hs_stufen` | `7` | Steps of the immersion heaters |
| `aussen` | – | Outdoor temperature (header) |
| `pv` | – | PV power in W (header) |
| `zirkulationspumpe` | – | Circulation pump, click toggles it |
| `farben` | – | `aktiv`, `warm`, `kalt`, `led`, `solar`, `quelle`, `tw_kalt`, `tw_warm`, `geraet_hell`, `geraet_dunkel` |

### `speicher` – storage tank

| Key | Default | Meaning |
|---|---|---|
| `typ` | `trennblech` | `trennblech` (2 zones with baffle plate), `schicht` (stratified), `kombi` (tank-in-tank), `hygiene` (stainless coil), `getrennt` (separate hot water + buffer tank) |
| `volumen` | – | Volume in litres (buffer for `getrennt`) |
| `volumen_ww` | – | Hot water tank volume (`getrennt` only) |
| `trennung` | `50` | Height of baffle / split / inner boiler in % (35–70) |

### `wp` – heat pump

| Key | Meaning |
|---|---|
| `typ` | `luft` (air), `sole` (brine / ground probe), `wasser` (water / well) |
| `leistung`, `schwelle` | Electrical power (W); running above threshold (default 100) |
| `betrieb` | Alternative: entity that is `on` while running |
| `vorlauf`, `ruecklauf` | Flow / return temperature |
| `waerme`, `wmz`, `cop` | Heat output, heat meter (kWh), COP |
| `ventil_position` | Where the diverter valve sits: `ruecklauf` (return; default, keeps the previous diagram) or `vorlauf` (supply). With the valve in the supply, the heat pump feeds the valve, which charges the hot-water tank or the buffer; the tank returns lead back to the heat pump. With any of the five tank types, `heizkreise` get dedicated supply and return connections on the buffer or lower tank zone. The optional heat meter `wp.wmz` sits on the shared supply line between the heat pump and the diverter valve. |
| `ruecklauf_anbindung` | With `ventil_position: vorlauf`: `gemeinsam` (combined, default) joins both tank returns in front of the heat pump, `getrennt` (separate) gives each return its own heat pump connection. |
| `ventil` | Diverter valve: `on`/`off`, 0–100, or text containing e.g. “Warmwasser/DHW” or “Heizung/heating”. Without it, both zones are shown as charging. |
| `ventil_oben`, `ventil_unten` | Your own `ventil` values for hot water (upper) and heating (lower), e.g. `Charge A` / `Charge B`. Separate several values with commas, case-insensitive. They take precedence over automatic detection. |
| `ventil_invertieren` | `true` inverts how `ventil` is read, e.g. if the valve reports `on` while charging heating instead of hot water. Default: `false` |
| `kuehlen` | Cooling mode – heating circuit colours are swapped |
| `sperre`, `abtauen`, `sg_ready` | Grid lock, defrost, SG Ready |
| `quelle_ein`, `quelle_aus`, `quelle_pumpe` | Source temperatures and source pump |

### `heizstab_oben`, `heizstab_unten` – immersion heaters

`name`, `stufe` (step), `temp`, `leistung` (power).

### `kamin` – additional heat source

| Key | Default | Meaning |
|---|---|---|
| `typ` | `kamin` | `kamin` (stove), `holzvergaser`, `pellet`, `gas`, `oel`, `fernwaerme` (district heating), `bhkw` (CHP) |
| `temp`, `trend` | – | Boiler temperature, trend (`rising`/`falling`, `steigend`/`fallend`) |
| `brenner` | – | Burner / running (`on`) instead of temperature thresholds |
| `pumpe`, `modus` | – | Pump to the buffer, pump mode `input_select` (click cycles it) |
| `warm`, `feuer` | `30`, `35` | Embers / fire from this temperature |
| `abgas`, `zuluft` | – | Flue gas temperature, air damper |
| `leistung`, `leistung_el`, `wmz` | – | Heat output, electrical output (CHP), heat meter |

### Other devices

| Block | Keys |
|---|---|
| `solar` | `kollektor`, `pumpe`, `leistung`, `wmz`, `name` |
| `fm` (fresh water module) | `temp`, `durchfluss` (l/min – pipes flow while tapping), `pumpe`; `fm: true` shows it without sensors |
| `trinkwasser` (drinking water) | `temp` (cold water), `zaehler` (water meter), `enthaertung` (softener) |
| `weiche` (hydraulic separator) | `temp`; `weiche: true` shows it without sensor |
| `legionellen` | `letzte` (timestamp, date or days), `aktiv`, `tage` (warning threshold, default 7) |
| `energie` | List of `{ name, entity, icon, farbe }` – bars below the diagram |

### `heizkreise` – heating circuits (1–6)

| Key | Meaning |
|---|---|
| `name` | Label |
| `pumpe` | `on` or value > 0 = running |
| `darstellung` | Use `einfach` to show the radiator or floor coil and its readings without the pump symbol, mixer or bypass. `pumpe` still drives the animation. Omit this option to keep the existing drawing. |
| `mischer` | −100 = return only, 0 = half/half, 100 = buffer only |
| `vorlauf`, `vorlauf_soll`, `raum`, `wmz` | Flow, flow target, room temperature, heat meter |
| `typ` | `fussboden` (floor heating) or `heizkoerper` (radiators) |

A single simple circuit connects directly to the buffer. Multiple circuits share a visible manifold and can use different display modes.

In the layout editor, moving a standard manifold without a hydraulic separator automatically selects the connection side. The VL and RL labels move to the free end. Above or below the tank, the card compares pipe length, bends and crossings on both sides. Saved waypoints still apply.

```yaml
type: custom:warmwasser-schema-card
speicher:
  typ: getrennt
wp:
  typ: sole
  betrieb: binary_sensor.wp
  ventil: sensor.ventil
  ventil_position: vorlauf
  ruecklauf_anbindung: gemeinsam
heizkreise:
  - typ: heizkoerper
    darstellung: einfach
    pumpe: binary_sensor.hk
    vorlauf_soll: sensor.hk_soll
```

## Component model development

The existing diagram is being migrated to a shared internal model of component
geometry, named ports, connections and explicit junctions, including heating
circuits, heat sources and domestic water. This step adds no new
configuration fields or layout editor. Existing cards retain their drawing and
behaviour, including the separate-tank FWM return correction from
[PR #2](https://github.com/mariofritzer/warmwasser-schema-card/pull/2).
That return represents the installation discussed in the issue; it is not a
universal hydraulic rule. The model describes the diagram, not a plumbing design.

## Layout editor (beta)

The per-card `layout_editor_beta: true` option enables the experimental visual
editor. Use Ctrl/Cmd-click or checkboxes to select devices, move them together
and lock their positions. Guides show snap alignment and red outlines mark
conflicts. Hold Shift or enable fine movement for single-unit adjustments.
The editor arranges tanks, an external fresh-water module, a heat pump
and valve, brine/water source, additional heat, and solar collector. Move classic
heating circuits or the flexible distributor as a group. The hydraulic separator
can be moved separately. Select **Pipes** to drag straight segments, add
waypoints or return an individual pipe to automatic routing. See the
[bilingual beta guide](docs/layout-editor-beta.md) for YAML, supported cases and
known limits.

See the [bilingual plan and decisions](docs/component-model-plan.md) for scope,
alternatives, branch dependencies and follow-up work. Installation remains a
single JavaScript file with no runtime dependencies or build step.

The experimental layout editor builds on this model and router. Its current
coverage and restrictions are listed in the [bilingual beta guide](docs/layout-editor-beta.md).
The [routing scope and geometry contracts](docs/pipe-routing.md) and
[heat-pump/FWM routing notes](docs/complex-pipe-routing.md) describe the router's
supported cases and geometry checks.

Development checks (Node.js 22 or newer; no packages to install):

```sh
node --check warmwasser-schema-card.js
node --test tests/*.test.cjs
```

## License

MIT – see [LICENSE](https://github.com/mariofritzer/warmwasser-schema-card/blob/main/LICENSE).

🇩🇪 Questions in German are welcome too – Fragen gerne auch auf Deutsch.
