// ECOHUD HUD template -- plain HTML/CSS/JS, no build step.
//
// How a HUD gets its data (the same way the built-in Bravo HUD does):
//   1. GET /api/state          teams (name, logo, colour, players), match, veto, tournament.  Poll it (4x/second is plenty).
//   2. socket.io "update"      the raw CS2 game state (GSI) for every tick: score, round phase, timers, bomb, allplayers.
//   3. GET /api/huds           your HUD's saved settings (the values the dashboard's Settings window wrote, see panel.json).
//   4. socket.io "hud:config-changed"   the user pressed Save in the settings window: read the settings again.
// Every request carries ?orgToken=... (it is on this page's own address), so the HUD talks to the right account.

(function () {
  const params = new URLSearchParams(location.search);
  const ORG_TOKEN = params.get("orgToken") || "";
  const q = ORG_TOKEN ? "?orgToken=" + encodeURIComponent(ORG_TOKEN) : "";
  const $ = id => document.getElementById(id);

  let state = {};   // from /api/state
  let gsi = {};     // from the socket
  const config = { show_bomb: true, show_logos: true, accent: "" };   // defaults; the same names as in panel.json

  // ── Settings (panel.json) ────────────────────────────────────────────────
  async function loadConfig() {
    try {
      const data = await (await fetch("/api/huds" + q, { cache: "no-store" })).json();
      const saved = ((data.huds || []).find(h => h.id === HUD_ID) || {}).config || {};
      if (saved.show_bomb !== undefined) config.show_bomb = !!saved.show_bomb;
      if (saved.show_logos !== undefined) config.show_logos = !!saved.show_logos;
      config.accent = /^#[0-9a-f]{6}$/i.test(saved.accent || "") ? saved.accent : "";
      document.documentElement.style.setProperty("--accent", config.accent || "#d4ab55");
      document.body.classList.toggle("no-logos", !config.show_logos);
      render();
    } catch (e) { /* keep the defaults */ }
  }
  // The id of this HUD = the folder name it was imported under (the slug of "name" in hud.json).
  const HUD_ID = location.pathname.split("/").filter(Boolean).slice(-2)[0] || "my-hud";

  // ── Data ──────────────────────────────────────────────────────────────────
  async function fetchState() {
    try { state = await (await fetch("/api/state" + q, { cache: "no-store" })).json(); render(); } catch (e) { /* try again next time */ }
  }
  function initSocket() {
    const socket = io({ transports: ["websocket", "polling"], ...(ORG_TOKEN ? { query: { orgToken: ORG_TOKEN } } : {}) });
    // This handshake makes the server send the current game state at once (otherwise you wait for the next tick).
    socket.on("connect", () => socket.emit("started"));
    socket.on("readyToRegister", () => socket.emit("register"));
    socket.on("update", data => { gsi = data || {}; render(); });
    socket.on("hud:config-changed", loadConfig);
    // Other events: "kill" (a kill, for a killfeed), "ao:callout" (3K/4K/ACE/clutch), "ao:show-match-stats".
  }

  // ── Drawing ───────────────────────────────────────────────────────────────
  const logoFor = name => {
    const t = [state.team1, state.team2].find(x => x && x.name && String(x.name).toLowerCase() === String(name || "").toLowerCase());
    return (t && t.logo) || "";
  };
  const clock = s => { s = Math.max(0, Math.floor(Number(s) || 0)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

  function renderPlayers(box, team) {
    const players = Object.entries(gsi.allplayers || {})
      .map(([steamid, p]) => ({ steamid, ...p }))
      .filter(p => p.team === team)
      .sort((a, b) => (Number(a.observer_slot) || 99) - (Number(b.observer_slot) || 99));
    box.innerHTML = players.map(p => {
      const hp = p.state ? p.state.health : 0;
      const watching = gsi.player && String(gsi.player.steamid) === String(p.steamid);
      return `<div class="p ${hp <= 0 ? "dead" : ""} ${watching ? "watched" : ""}">
        <span class="n">${(p.name || "").replace(/</g, "&lt;")}</span>
        <span class="hp"><i style="width:${Math.max(0, hp)}%"></i></span>
        <span class="v">${hp}</span>
        <span class="kd">${p.match_stats ? p.match_stats.kills + " / " + p.match_stats.deaths : ""}</span>
        <span class="m">$${p.state ? p.state.money : 0}</span>
      </div>`;
    }).join("");
  }

  function render() {
    const map = gsi.map || {};
    $("ctName").textContent = map.team_ct && map.team_ct.name || "CT";
    $("tName").textContent = map.team_t && map.team_t.name || "T";
    $("ctScore").textContent = map.team_ct ? map.team_ct.score : 0;
    $("tScore").textContent = map.team_t ? map.team_t.score : 0;
    $("ctLogo").src = logoFor(map.team_ct && map.team_ct.name) || "";
    $("tLogo").src = logoFor(map.team_t && map.team_t.name) || "";
    $("roundLabel").textContent = map.round !== undefined ? "ROUND " + (Number(map.round) + 1) : "";
    $("timer").textContent = gsi.phase_countdowns ? clock(gsi.phase_countdowns.phase_ends_in) : "--:--";

    const bomb = gsi.bomb || {};
    const showBomb = config.show_bomb && (bomb.state === "planted" || bomb.state === "defusing");
    $("bomb").classList.toggle("hidden", !showBomb);
    if (showBomb) {
      $("bombText").textContent = bomb.state === "defusing" ? "DEFUSING" : "BOMB PLANTED";
      $("bombTime").textContent = clock(gsi.phase_countdowns && gsi.phase_countdowns.phase_ends_in);
    }
    renderPlayers($("ctPlayers"), "CT");
    renderPlayers($("tPlayers"), "T");
  }

  loadConfig();
  fetchState();
  initSocket();
  setInterval(fetchState, 250);
})();
