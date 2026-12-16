# Building a custom HUD for ECOHUD

A HUD is a small web page (HTML, CSS and JavaScript) that ECOHUD shows as an OBS browser source and in the in-game overlay.
ECOHUD feeds it live data. It can also offer its own **settings window** in the dashboard, so the people using your HUD can
switch parts on and off and pick colours without touching any code.

The quickest way to start is the template in [`template/`](template): a working, plain HUD (scoreboard, bomb banner
and two player columns) with one settings panel. Change it, zip it, import it.

## 1. Try the template in 2 minutes

1. Zip the files **inside** `template/` (so `hud.json` and `index.html` are at the top of the zip, not in a sub folder).
2. In ECOHUD open **HUDs**, press **Import** and pick the zip.
3. Press **Activate**, and **Settings** to see its settings window.
4. Open the HUD address (**Copy URL**) in a browser, or use it as a browser source in OBS.

To see it with data without playing a game, use a live match in ECOHUD (the team names and logos come from it) or start CS2
with the game state file installed. Edit the files, zip again, delete the old copy, import the new one. (A HUD with the same
`name` cannot be imported twice.)

## 2. What goes in the zip

| File | Needed | What it is |
| --- | --- | --- |
| `hud.json` | yes | `name`, `version`, `author`. The `name` becomes the HUD's id (lowercase, `a-z 0-9 -`, e.g. "My HUD" becomes `my-hud`). |
| `index.html` | yes | The page that is shown. Any other `.html` at the top level works if there is no `index.html`. |
| `panel.json` | no | The settings the dashboard shows for your HUD (section 3). |
| `preview.png` | no | A picture shown on the HUD's card. |
| anything else | no | Your scripts, styles, images and fonts, with paths relative to `index.html`. |

The zip can hold the files at the top level or inside one single folder. Build tools are fine: zip the **output** of
`npm run build`, as long as it contains `hud.json` and an `index.html`.

**Lexogrine / OpenHud HUDs** (for example ones made from `lexogrine/cs2-react-hud`) can be imported as they are. Their
`panel.json` now also shows up as a settings window.

## 3. Settings: `panel.json`

```json
[
  {
    "label": "My HUD",
    "name": "my_hud",
    "inputs": [
      { "type": "checkbox", "name": "show_bomb",  "label": "Show the bomb banner", "default": true },
      { "type": "color",    "name": "accent",     "label": "Accent colour",        "default": "#d4ab55" },
      { "type": "number",   "name": "scale",      "label": "Size in %",            "default": 100 },
      { "type": "text",     "name": "title",      "label": "Title",                "default": "" },
      { "type": "select",   "name": "layout",     "label": "Layout",               "default": "bottom",
        "values": [ { "value": "bottom", "label": "Bottom bar" }, { "value": "sides", "label": "Side rows" } ] }
    ]
  }
]
```

- Each object in the list is a **section** (its `label` is the heading). `inputs` are the controls.
- Types: `checkbox`, `color` (`#rrggbb`), `number`, `text`, `select` (`values` as plain strings or `{ value, label }`).
- The saved values are **flat**, by input `name` (so keep names unique across sections).
- Nothing is saved until the user presses **Save**. Then ECOHUD stores the values and tells every open HUD at once.

Reading the settings in your HUD:

```js
const data = await (await fetch("/api/huds?orgToken=" + ORG_TOKEN)).json();
const config = (data.huds.find(h => h.id === "my-hud") || {}).config || {};   // { show_bomb: true, accent: "#ffb545", ... }
```

An input the user never touched is not in `config`: always fall back to the `default` from your panel.json.
Re-read the settings when the socket event `hud:config-changed` arrives (see below).

## 4. Data your HUD gets

Your page is opened as `/huds/<id>/index.html?orgToken=...`. Read `orgToken` from `location.search` and add it to every
request, and to the socket connection, so the HUD talks to the right account. See `template/hud.js`.

**`GET /api/state?orgToken=...`**: the broadcast set up in the dashboard. Poll it a few times per second.
It holds, among other things:

- `team1` and `team2`: `name`, `logo`, `primaryColor`, `players` (`name`, `steamid`, `image`, `country`, `realname`)
- `match`: `live`, `scoreA`, `scoreB`; `format` (BO1/BO3/BO5)
- `veto.steps`: the map veto (`type` ban/pick/decider, `team`, `map`, `isPlayed`, `winner`, `team1Score`, `team2Score`)
- `tournament`, `tournamentLogo`, `schedule`, `sponsors`

**Socket.IO** (`/socket.io/socket.io.js`): connect with `io({ query: { orgToken } })`, then answer the handshake so you get the
current game at once:

```js
socket.on("connect", () => socket.emit("started"));
socket.on("readyToRegister", () => socket.emit("register"));
```

| Event | What it is |
| --- | --- |
| `update` | The live CS2 game state (the standard Game State Integration payload): `map` (score, round, team names), `round`, `phase_countdowns`, `bomb`, `player` (who is being watched), `allplayers` (everyone, with `state.health`, `state.money`, `match_stats`, `observer_slot`, `team` ...) |
| `kill` | One kill, for a killfeed. Needs HLAE (CS2 started with *Launch CS2*). |
| `ao:callout` | A 3K / 4K / ACE / clutch moment: `label`, `name`, `steamid`, `side`. |
| `ao:show-match-stats` | The "show match stats now" remote button was pressed. |
| `hud:config-changed` | The user pressed Save in your settings window. Re-read the settings. |

## 5. Tips

- Design for a fixed **1920 x 1080** canvas with a **transparent background**. The game shows through.
- Keep drawing light: update only what changed, because the page redraws on every game tick.
- No build step is needed. Plain files work best for sharing.
- Take team colours from `team.primaryColor`, and fall back to CT blue / T red.
- Don't rely on HLAE-only data (`kill`, the camera events) without a fallback: some users start CS2 from Steam.

## 6. Share it

Zip it and send it. Anyone can import it under **HUDs**. If you build something good, tell us in the ECOHUD Discord, we'd love to
link to it. Pull requests to improve the template or these docs are welcome.
