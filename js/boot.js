// Recovers from a half-updated page. GitHub Pages lets browsers keep each file for 10 minutes, so just
// after an update a visitor can get a new app.js with an old views.js, and the page won't start. If
// that happens, this fetches fresh copies of the page's own files and reloads, at most once a minute.
// A plain script on purpose (no imports), loaded before app.js, so it works when the modules don't.
(() => {
  const root = document.documentElement;
  const KEY = "cellar.recovered";
  addEventListener("error", async e => {
    // Only failures before app.js has started: its own errors, or a script that didn't load.
    if (root.dataset.started !== undefined || (e.target !== window && e.target.tagName !== "SCRIPT")) return;
    try {
      if (Date.now() - Number(sessionStorage.getItem(KEY) || 0) < 60000) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch { return; }  // can't remember having tried: don't risk reloading for ever
    const files = ["app", "api", "config", "format", "views", "demo-backend"].map(f => `js/${f}.js`).concat("css/cellar.css");
    await Promise.allSettled(files.map(f => fetch(f, { cache: "reload" })));
    location.reload();
  }, true);
})();
