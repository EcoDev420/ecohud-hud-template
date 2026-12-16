# ECOHUD HUD template

A starting point for building your own HUD for [ECOHUD](https://ecohud.dk), the free CS2 broadcast app.

![The template HUD](template-preview.png)

A HUD is a small web page (plain HTML, CSS and JavaScript) that ECOHUD shows in OBS and in the in-game overlay and feeds with
live data. It can also offer its own **settings window** in the ECOHUD dashboard through a `panel.json`.

- [`template/`](template): a working HUD (scoreboard, bomb banner, player columns) with one settings panel. Change it and make it yours.
- [`HUD-DEVELOPMENT.md`](HUD-DEVELOPMENT.md): the zip format, `panel.json`, the data your HUD receives, and tips.

## Quick start

1. Download the latest `ecohud-hud-template.zip` from [Releases](../../releases) (or zip the files inside `template/` yourself, with `hud.json` and `index.html` at the top of the zip).
2. In ECOHUD (version 0.0.84 or newer) open **HUDs**, press **Import** and pick the zip, then **Activate**.
3. Press **Settings** on the HUD's card to see its settings window.
4. Edit the files, zip, import again. Lexogrine / OpenHud HUDs can be imported as they are.

Join the [ECOHUD Discord](https://discord.gg/SUk7XPE7Hz) to share what you build.

## License

MIT, see [LICENSE](LICENSE). This covers the template and the docs in this repository, not the ECOHUD app itself.
