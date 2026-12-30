// Page wiring: state, rendering, dialogs and events. Backend calls go through api.js,
// HTML comes from views.js.
import { config } from "./config.js";
import { call, isDemo } from "./api.js";
import { todayISO, bottleCount, esc } from "./format.js";
import { titleHTML, statsHTML, timelineHTML, listHTML, listedBottles, tastingHTML, visibilityHTML, statsPageHTML, watchlistHTML, SECTIONS, FALLBACK_LISTS } from "./views.js";

const $ = (sel, el = document) => el.querySelector(sel);

const saved = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode: fine */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* fine */ } },
};
const TOKEN = "cellar.token";  // the login token; the passkey itself is never kept
saved.del("cellar.key");        // older versions kept the passkey here
const SNAPSHOT = isDemo ? "cellar.demo.snapshot" : "cellar.snapshot";

const state = {
  cellar: [],
  consumed: [],
  lists: FALLBACK_LISTS,  // colours, grapes, regions, storage places: from the sheet's Lists tab
  settings: {},           // currency etc.: from the sheet's Settings tab
  token: isDemo ? null : saved.get(TOKEN),
  owner: false,
  loaded: false,
  filter: "All",
  q: "",
  print: null,            // the Print card's choice, only while printing
  graph: null,            // the graph chip picked (All, Opening…); null = All
  graphAll: false,        // "Show all" opened under All
  figures: null,          // the stats page's figures, until anything else comes back (never saved)
  watchlist: null,        // the owner's Watchlist, from the watchlist route (never saved; cleared on log out)
};
// Show the last copy straight away; Apps Script takes a second or two to answer.
const snapshot = isDemo ? null : saved.get(SNAPSHOT);
if (snapshot) {
  Object.assign(state, {
    cellar: snapshot.cellar || [], consumed: snapshot.consumed || [], owner: !!state.token,
    lists: snapshot.lists || FALLBACK_LISTS, settings: snapshot.settings || {},
  });
}

/* ---------- Data ---------- */

function apply(res) {
  state.figures = null;  // anything may have changed; the stats page asks again
  Object.assign(state, {
    cellar: res.cellar || [], consumed: res.consumed || [], owner: !!res.owner, loaded: true,
    lists: res.lists || state.lists, settings: res.settings || state.settings,
  });
  if (!isDemo) saved.set(SNAPSHOT, { cellar: state.cellar, consumed: state.consumed, lists: state.lists, settings: state.settings });
  render();
  return res;
}

async function run(action, payload) {
  try {
    return apply(await call(action, payload, state.token && { token: state.token }));
  } catch (err) {
    if (err.auth) logOut();
    throw err;
  }
}

async function refresh() {
  try {
    await run("list");
  } catch (err) {
    state.loaded = true;
    render();
    toast(err.message, true);
  }
}

function logOut() {
  state.token = null;
  state.owner = false;
  state.figures = null;  // the owner's figures (value, hidden bottles) mustn't outlive the login
  state.watchlist = null;
  saved.del(TOKEN);
  saved.del(SNAPSHOT);
  state.cellar = state.cellar.filter(w => !w.hidden);
  state.consumed = state.consumed.filter(w => !w.hidden);
  render();
}

const findWine = id => {
  const c = state.cellar.find(w => w.id === id);
  if (c) return { wine: c, source: "cellar" };
  const d = state.consumed.find(w => w.id === id);
  return d ? { wine: d, source: "consumed" } : null;
};

/* ---------- Render ---------- */

function render() {
  $("#stats").innerHTML = statsHTML(state);
  $("#timeline").innerHTML = timelineHTML(state.cellar, new Date(), state.lists, state.graph, state.graphAll);
  $("#list").innerHTML = !state.loaded && !state.cellar.length
    ? `<p class="empty">Opening the cellar…</p>`
    : listHTML(state);
  document.body.classList.toggle("is-owner", state.owner);
  document.body.dataset.hidden = (state.settings.hidden || []).join(" ");
  $("#settings-link").hidden = !state.owner;
  $("#watch-link").hidden = !state.owner;
  $("#owner-link").textContent = state.owner ? "Log out" : "Owner login";
  $("#owner-state").textContent = state.owner ? "Logged in. Bottles tagged Hidden are only visible to you." : "";
  document.querySelectorAll(".chip[data-filter]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.filter === state.filter)));
  // Typing suggestions: the sheet's lists first, then anything already used on your bottles.
  const all = [...state.cellar, ...state.consumed];
  const options = (listed, field) => [...new Set([...listed, ...all.map(w => w[field]).filter(Boolean).sort()])]
    .map(v => `<option value="${esc(v)}"></option>`).join("");
  $("#producers").innerHTML = options([], "producer");
  $("#grapes").innerHTML = options(state.lists.grapes, "grape");
  $("#regions").innerHTML = options(state.lists.regions || [], "region");
  $("#places").innerHTML = options(state.lists.storage, "storage");
}

// The Colour dropdown: the Lists tab's colours, plus the bottle's own colour if it isn't one of them
// (so editing an older bottle never quietly clears it).
function fillColours(current) {
  const names = state.lists.colours.map(c => c.name);
  if (current && !names.includes(current)) names.push(current);
  $("#f-colour").innerHTML = `<option value="">Not set</option>` + names.map(n => `<option>${esc(n)}</option>`).join("");
}

let toastTimer;
// `undo`, if given, adds an Undo button that runs it (for one-tap changes like +1 bottle).
function toast(message, isError = false, undo = null) {
  const t = $("#toast");
  t.textContent = message;
  if (undo) {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "linkbtn", textContent: "Undo" });
    b.addEventListener("click", async () => {
      t.classList.remove("show");
      try { await undo(); toast("Undone"); } catch (err) { toast(err.message, true); }
    }, { once: true });
    t.append(b);
  }
  t.classList.toggle("error", isError);
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), isError ? 5000 : undo ? 6000 : 2600);
}

/* ---------- Dialog helpers ---------- */

// A form card remembers how it opened, so closing it by accident can't lose what you typed.
const formState = d => JSON.stringify(readFields($("form", d)));
function remember(d) { d.dataset.start = formState(d); }
function mayClose(d) {
  return !d.dataset.start || d.dataset.start === formState(d) || confirm("Discard your changes?");
}

// Runs a save from inside a dialog: busy button, inline error, close on success.
async function submitFrom(dialog, button, work, okMessage) {
  const error = $(".form-error", dialog);
  const label = button.textContent;
  button.disabled = true;
  button.textContent = "Saving…";
  error.textContent = "";
  try {
    const res = await work();
    dialog.close();
    toast(typeof okMessage === "function" ? okMessage(res) : okMessage);
  } catch (err) {
    error.textContent = err.message;
  } finally {
    button.disabled = false;
    button.textContent = label;
  }
}

// Reads the named controls of a form that are in use. Blank → null; the backend clears those fields.
function readFields(form) {
  const out = {};
  for (const el of form.elements) {
    if (!el.name || el.closest("[hidden]")) continue;
    const field = el.dataset.field || el.name;
    out[field] = el.type === "checkbox" ? el.checked : el.value.trim() || null;
  }
  return out;
}

function fillFields(form, wine) {
  for (const el of form.elements) {
    if (!el.name) continue;
    const v = wine[el.dataset.field || el.name];
    if (el.type === "checkbox") el.checked = !!v;
    else el.value = v ?? "";
  }
}

/* ---------- Add / edit ---------- */

let editing = null;  // { wine, source } or null when adding
let buying = null;   // the Watchlist row being added by "Bought it", or null

// `found` edits a bottle; with neither argument it adds one. `fromWatch` (a Watchlist row) adds that
// wine, filled in from the row, and takes it off the Watchlist when saved.
function openEditor(found, fromWatch = null) {
  editing = found;
  buying = found ? null : fromWatch;
  const form = $("#ed-form");
  const source = found ? found.source : "cellar";
  fillColours((found && found.wine.colour) || (fromWatch && fromWatch.colour));
  form.reset();
  $(".form-error", form).textContent = "";
  form.querySelectorAll("[data-for]").forEach(el => { el.hidden = el.dataset.for !== source; });
  $("#ed-title").textContent = buying ? "Bought it" : !found ? "Add a bottle" : source === "consumed" ? "Edit tasting" : "Edit bottle";
  $("#ed-bottles-label").textContent = found ? "Bottles" : "How many";
  if (found) fillFields(form, found.wine);
  else fillFields(form, { purchased: todayISO(), status: "In cellar", bottles: 1, ...(buying ? fromWatchlist(buying) : {}) });
  showOrderFields();
  form.querySelectorAll("[aria-invalid]").forEach(el => el.removeAttribute("aria-invalid"));
  const del = $("#ed-delete");
  del.hidden = !found;
  del.removeAttribute("data-armed");
  del.textContent = "Delete";
  $("#ed-more").open = !!found || !!buying;
  // Adding opens on the ✨ panel with the fields folded away, every time. Editing, Bought it (already
  // filled in) and demo mode (no AI key behind it) open straight on the fields.
  const aiFirst = !found && !buying && !isDemo;
  resetAi(aiFirst);
  $("#ed-manual").hidden = !aiFirst;
  showFields(!aiFirst);
  remember($("#editor"));
  $("#editor").showModal();
  if (aiFirst) $("#ai-text").focus();
  else if (!found) $("#f-producer").focus();
}

// A Watchlist row as Add form fields. Its lowest price is only a starting point for what you paid.
function fromWatchlist(w) {
  const out = {};
  for (const k of ["producer", "wine", "vintage", "colour", "grape", "region", "price", "notes"]) if (w[k] !== null && w[k] !== undefined) out[k] = w[k];
  return out;
}

// Unfolds (or folds) the fields under "Fill in yourself". Save only shows with them, so a bottle
// is never saved from fields you can't see.
function showFields(show) {
  $("#ed-fields").classList.toggle("folded", !show);
  $("#ed-save").hidden = !show;
  $("#ed-manual").setAttribute("aria-expanded", String(show));
}

$("#ed-manual").addEventListener("click", () => {
  const show = $("#ed-fields").classList.contains("folded");
  showFields(show);
  if (show) $("#f-producer").focus();
});

// Collect or delivery and Due by only matter for a bottle on order.
function showOrderFields() {
  const order = $("#f-status").value === "On order";
  document.querySelectorAll(".order-only").forEach(el => { el.hidden = !order; });
}
$("#f-status").addEventListener("change", showOrderFields);

/* ---------- ✨ Fill in with AI (when adding) ---------- */
// The text and photo go to the backend's `identify` action, the same code the Telegram bot uses,
// with your passkey like any other change. Nothing is saved: the answer fills in the form, and
// you check it and press Save as usual.

let aiPhoto = null;  // { media_type, data } once shrunk, or null

function resetAi(open) {
  $("#ai-panel").hidden = !open;
  $("#ai-text").value = "";
  setPhoto(null);
  aiStatus("");
}

// The chosen photo (or none): the camera button, the thumbnail and Fill in all follow it.
function setPhoto(photo) {
  aiPhoto = photo;
  $(".ai-cam").classList.toggle("has-photo", !!photo);
  $("#ai-thumb").hidden = !photo;
  $("#ai-thumb img").src = photo ? `data:${photo.media_type};base64,${photo.data}` : "";
  if (!photo) $("#ai-photo").value = "";
  updateAiGo();
}

// Fill in is only usable with something to look up.
function updateAiGo() {
  $("#ai-go").disabled = !$("#ai-text").value.trim() && !aiPhoto;
}

// Status under the panel. Set with textContent only, so nothing in a reply can become HTML.
function aiStatus(text, isError = false, offerStronger = false) {
  const s = $("#ai-status");
  s.textContent = text;
  s.classList.toggle("error", isError);
  if (offerStronger) {
    const b = Object.assign(document.createElement("button"), { type: "button", className: "linkbtn", textContent: "Not right? Try the stronger model" });
    b.dataset.strong = "";
    s.append(" ", b);
  }
}

// Redraws the photo as a JPEG of at most 1600px before it leaves the device: smaller to send,
// cheaper to read, and redrawing drops its metadata, such as where it was taken.
async function shrinkPhoto(file, max = 1600) {
  if (!file.type.startsWith("image/")) throw new Error("not an image");
  const img = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.width * scale);
  canvas.height = Math.round(img.height * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close();
  return { media_type: "image/jpeg", data: canvas.toDataURL("image/jpeg", 0.85).split(",")[1] };
}

async function fillWithAi(strong) {
  const text = $("#ai-text").value.trim();
  if (!text && !aiPhoto) return aiStatus("Type the wine or add a photo first.", true);
  const go = $("#ai-go");
  go.disabled = true;
  $("#ed-save").disabled = true;  // no saving a half-filled bottle mid-lookup
  aiStatus(strong ? "Asking the stronger model…" : "Looking it up…");
  try {
    const w = (await run("identify", { identify: { text, photo: aiPhoto, strong } })).result;
    const form = $("#ed-form");
    const colour = form.elements.colour.value;
    fillColours(w.colour || colour);
    form.elements.colour.value = colour;
    // Only what the AI found: a blank answer never wipes what you typed.
    for (const k of ["producer", "wine", "vintage", "colour", "grape", "region"]) if (w[k]) form.elements[k].value = w[k];
    showFields(true);  // unfold, so you check what it filled before Save
    $("#ed-more").open = true;
    aiStatus("Filled in. Check it, add the drinking window, then Save.", false, !strong);
    $("#f-window").focus();
  } catch (err) {
    aiStatus(err.message, true);
  } finally {
    $("#ed-save").disabled = false;
    updateAiGo();
  }
}

$("#ai-photo").addEventListener("change", async e => {
  const file = e.target.files[0];
  if (!file) return;
  aiStatus("Preparing photo…");
  try {
    setPhoto(await shrinkPhoto(file));
    aiStatus("Photo ready. Add a note if you like, then tap Fill in.");
  } catch {
    setPhoto(null);
    aiStatus("That photo couldn't be opened. Try another.", true);
  }
});
$("#ai-unphoto").addEventListener("click", () => { setPhoto(null); aiStatus(""); });
$("#ai-text").addEventListener("input", updateAiGo);

// Enter in the AI box looks the wine up; it must not submit (save) the form.
$("#ai-text").addEventListener("keydown", e => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  if (!$("#ai-go").disabled) fillWithAi(false);
});
$("#ai-go").addEventListener("click", () => fillWithAi(false));
$("#ai-status").addEventListener("click", e => { if (e.target.closest("[data-strong]")) fillWithAi(true); });

$("#ed-form").addEventListener("submit", e => {
  e.preventDefault();
  const form = e.currentTarget;
  const wine = readFields(form);
  const bad = !wine.producer ? ["producer", "Add a producer."] : !wine.wine ? ["wine", "Add the wine's name."]
    : wine.vintage && !/^\d{4}$/.test(wine.vintage) ? ["vintage", "Vintage should be a year like 2020, or blank for NV."] : null;
  if (bad) {
    $(".form-error", form).textContent = bad[1];
    form.elements[bad[0]].setAttribute("aria-invalid", "true");
    form.elements[bad[0]].focus();
    return;
  }

  if (editing) {
    submitFrom($("#editor"), $("#ed-save"), () => run("update", { id: editing.wine.id, wine }), "Saved");
  } else if (buying) {
    // Added and taken off the Watchlist in one locked step (Code.gs boughtWine_).
    const id = buying.id;
    submitFrom($("#editor"), $("#ed-save"), async () => {
      const res = await run("bought", { id, wine });
      state.watchlist = res.result.watchlist;
      return res;
    }, res => (res.result.added.merged ? `You already had this one. Now ${res.result.added.bottles} bottles.`
      : wine.status === "On order" ? "Added as on order." : "Added to the cellar.") + " Taken off your Watchlist.");
  } else {
    submitFrom($("#editor"), $("#ed-save"), () => run("create", { wine }), res =>
      res.result.merged ? `You already had this one. Now ${res.result.bottles} bottles.` : "Added to the cellar");
  }
});

// Typing in a field marked wrong clears the mark.
$("#ed-form").addEventListener("input", e => e.target.removeAttribute("aria-invalid"));

$("#ed-delete").addEventListener("click", e => {
  const b = e.currentTarget;
  if (!editing) return;
  if (!b.hasAttribute("data-armed")) {
    b.setAttribute("data-armed", "");
    b.textContent = "Tap again to delete";
    return;
  }
  submitFrom($("#editor"), b, () => run("remove", { id: editing.wine.id }), "Deleted");
});

/* ---------- Opened one ---------- */

let drinking = null;

function openDrinker(wine) {
  drinking = wine;
  const form = $("#dr-form");
  const n = bottleCount(wine);
  form.reset();
  $(".form-error", form).textContent = "";
  const name = (cls, text) => Object.assign(document.createElement("span"), { className: cls, textContent: text });
  $("#dr-sub").replaceChildren(`${wine.vintage || "NV"} `, name("producer", wine.producer), " ", name("wname", wine.wine));
  $("#dr-count-row").hidden = n < 2;
  form.elements.count.max = n;
  form.elements.count.value = 1;
  form.elements.consumedOn.value = todayISO();
  form.elements.notes.value = wine.notes || "";
  remember($("#drinker"));
  $("#drinker").showModal();
}

$("#dr-form").addEventListener("submit", e => {
  e.preventDefault();
  const drink = readFields(e.currentTarget);
  submitFrom($("#drinker"), $("#dr-save"), () => run("drink", { id: drinking.id, drink }), res =>
    res.result.left ? `Cheers. ${res.result.left} left in the cellar.` : "Cheers. Moved to Consumed.");
});

/* ---------- Tasting card ---------- */

let viewing = null;

function openTasting(wine) {
  viewing = wine;
  $("#ts-body").innerHTML = tastingHTML(wine, state.settings.currency || "", state.lists);
  $("#ts-edit").hidden = !state.owner;
  $("#tasting").showModal();
}

$("#ts-edit").addEventListener("click", () => {
  $("#tasting").close();
  openEditor({ wine: viewing, source: "consumed" });
});

/* ---------- Print ---------- */

// The Print card: the current search is the filter; the card picks the sections (In the cellar to
// start), "drink now", and whether prices and windows show. css/cellar.css has the print styles.
const priceShown = hidden => !(hidden || []).includes("price");

function printChoice() {
  const f = readFields($("#pr-form"));
  return { sections: SECTIONS.map(s => s.status).filter(status => f[status]), now: f.now, price: f.price, window: f.window };
}

function showPrintCount() {
  const choice = printChoice();
  $("#pr-form").elements.now.disabled = !choice.sections.includes("In cellar");
  const n = listedBottles({ ...state, filter: "All", print: choice });
  $("#pr-count").textContent = `${n} bottle${n === 1 ? "" : "s"}`;
  $("#pr-go").disabled = !n;
}

$("#print-link").addEventListener("click", () => {
  const q = state.q.trim();
  $("#pr-what").textContent = q ? `Matching “${q}”` : "Everything (search first to print only some wines).";
  // A price the server hid can't be printed; the owner's starts from their ⚙️ Settings choice.
  $("#pr-price").hidden = !priceShown(state.settings.hidden);
  const mine = state.settings.visibility;
  const start = { "In cellar": true, window: true, price: priceShown(mine ? mine.hidden : state.settings.hidden) };
  for (const el of $("#pr-form").elements) if (el.type === "checkbox") el.checked = !!start[el.name];
  showPrintCount();
  $("#printer").showModal();
});

$("#pr-form").addEventListener("change", showPrintCount);

// Prints the chosen list, then puts the page back as it was.
$("#pr-form").addEventListener("submit", e => {
  e.preventDefault();
  const choice = printChoice();
  $("#printer").close();
  const filter = state.filter;
  Object.assign(state, { filter: "All", print: choice });
  document.body.dataset.omit = ["price", "window"].filter(k => !choice[k]).join(" ");
  render();
  window.addEventListener("afterprint", () => {
    Object.assign(state, { filter, print: null });
    delete document.body.dataset.omit;
    render();
  }, { once: true });
  window.print();
});

/* ---------- Stats ---------- */

// Shows the figures already fetched straight away; otherwise asks Code.gs (a second or two) and
// draws them when they arrive. They're kept until any other response comes back.
function drawStats() {
  $("#sp-body").innerHTML = statsPageHTML(state.figures, { currency: state.settings.currency || "", lists: state.lists });
}

$("#stats-link").addEventListener("click", async () => {
  const card = $("#stats-card");
  $(".form-error", card).textContent = "";
  drawStats();
  card.showModal();
  if (state.figures) return;
  try {
    state.figures = (await run("stats")).result;
    drawStats();
  } catch (err) {
    $("#sp-body").innerHTML = "";
    $(".form-error", card).textContent = /^Unknown action/.test(err.message)
      ? "The Apps Script is older than this page. Redeploy it (New version) and try again." : err.message;
  }
});

/* ---------- 👀 Watchlist (owner only) ---------- */

function drawWatchlist() {
  $("#wl-body").innerHTML = watchlistHTML(state.watchlist,
    { currency: state.settings.currency || "", query: $("#wl-search").value, lists: state.lists });
}

async function loadWatchlist() {
  const card = $("#watch-card");
  try {
    state.watchlist = (await run("watchlist")).result;
    drawWatchlist();
  } catch (err) {
    $(".form-error", card).textContent = /^Unknown action/.test(err.message)
      ? "The Apps Script is older than this page. Redeploy it (New version) and try again." : err.message;
    if (!state.watchlist) $("#wl-body").innerHTML = "";
  }
}

$("#watch-link").addEventListener("click", () => {
  const card = $("#watch-card");
  $(".form-error", card).textContent = "";
  $("#wl-search").value = "";
  drawWatchlist();
  card.showModal();
  loadWatchlist();  // the last copy shows at once; the fresh one (the bot may have changed it) replaces it
});

$("#wl-search").addEventListener("input", drawWatchlist);

$("#wl-body").addEventListener("click", async e => {
  const button = e.target.closest("[data-wl]");
  if (!button) return;
  const row = (state.watchlist || []).find(w => w.id === button.dataset.id);
  if (!row) return;
  if (button.dataset.wl === "bought") {
    $("#watch-card").close();
    openEditor(null, row);
    return;
  }
  // Remove can't be undone, so it asks for a second tap, like Delete.
  if (!button.hasAttribute("data-armed")) {
    button.setAttribute("data-armed", "");
    button.textContent = "Tap again to remove";
    return;
  }
  button.disabled = true;
  const error = $(".form-error", $("#watch-card"));
  error.textContent = "";
  try {
    state.watchlist = (await run("unwatch", { id: row.id })).result.watchlist;
    drawWatchlist();
    toast(`${row.producer} ${row.wine} is off your Watchlist`);
  } catch (err) {
    error.textContent = err.message;
    button.disabled = false;
  }
});

/* ---------- ⚙️ Settings (owner only) ---------- */

$("#settings-link").addEventListener("click", () => {
  const visibility = state.settings.visibility;
  if (!visibility) return toast("The Apps Script is older than this page. Redeploy it (New version) and try again.", true);
  const form = $("#st-form");
  $("#st-options").innerHTML = visibilityHTML(visibility);
  $(".form-error", form).textContent = "";
  remember($("#settings"));
  $("#settings").showModal();
});

$("#st-form").addEventListener("submit", e => {
  e.preventDefault();
  const shown = readFields(e.currentTarget);
  const hide = Object.keys(shown).filter(name => !shown[name]);
  submitFrom($("#settings"), $("#st-save"), () => run("visibility", { hide }), "Saved. Friends see the change when they next load the page.");
});

/* ---------- Login ---------- */

$("#owner-link").addEventListener("click", () => {
  if (state.owner) {
    logOut();
    refresh();
    toast("Logged out. This is what friends see.");
    return;
  }
  const form = $("#lg-form");
  form.reset();
  $(".form-error", form).textContent = "";
  $("#lg-hint").hidden = !isDemo;
  $("#login").showModal();
});

$("#lg-form").addEventListener("submit", e => {
  e.preventDefault();
  const key = e.currentTarget.elements.key.value;
  if (!key) return;
  submitFrom($("#login"), $("#lg-save"), async () => {
    const res = await call("login", {}, { key });
    if (!res.result || !res.result.token) throw new Error("The Apps Script is older than this page. Redeploy it (New version) and try again.");
    state.token = res.result.token;
    if (!isDemo) saved.set(TOKEN, state.token);
    return apply(res);
  }, "Logged in. You can edit now.");
});

/* ---------- Events ---------- */

document.querySelectorAll("[data-close]").forEach(b => b.addEventListener("click", () => b.closest("dialog").close()));
// Every card closes on a tap outside it or Esc: the dialog element itself is only the target on
// its backdrop. The press must start there too, so dragging to select text in a field and
// letting go outside the card doesn't close it. A form you've changed asks first.
document.querySelectorAll("dialog").forEach(d => {
  let fromBackdrop = false;
  d.addEventListener("pointerdown", e => { fromBackdrop = e.target === d; });
  d.addEventListener("click", e => { if (fromBackdrop && e.target === d && mayClose(d)) d.close(); fromBackdrop = false; });
  d.addEventListener("cancel", e => { if (!mayClose(d)) e.preventDefault(); });
});
document.querySelectorAll(".chip[data-filter]").forEach(b => b.addEventListener("click", () => { state.filter = b.dataset.filter; render(); }));
// The graph's chips are redrawn with it, so one listener on the graph handles them.
$("#timeline").addEventListener("click", e => {
  const chip = e.target.closest("[data-graph]");
  if (chip) state.graph = chip.dataset.graph;
  else if (e.target.closest("[data-graph-more]")) state.graphAll = !state.graphAll;
  else return;
  render();
});
$("#search").addEventListener("input", e => { state.q = e.target.value; render(); });
$("#add").addEventListener("click", () => openEditor(null));

$("#list").addEventListener("click", async e => {
  const button = e.target.closest("[data-act]");
  if (!button) {
    // Tapping anywhere on a consumed bottle opens its tasting card.
    const entry = e.target.closest(".entry.consumed");
    const hit = entry && findWine(entry.dataset.id);
    if (hit) openTasting(hit.wine);
    return;
  }
  const found = findWine(button.dataset.id);
  if (!found) return;
  const { wine } = found;
  const act = button.dataset.act;
  if (act === "view") return openTasting(wine);
  if (act === "edit") return openEditor(found);
  if (act === "drink") return openDrinker(wine);

  button.disabled = true;
  try {
    if (act === "more") {
      const res = await run("adjust", { id: wine.id, delta: 1 });
      toast(`${res.result.bottles} bottles of ${wine.producer} ${wine.wine}`, false,
        () => run("adjust", { id: wine.id, delta: -1 }));
    }
    if (act === "arrived") {
      const before = { status: wine.status, storage: wine.storage || null };
      await run("arrived", { id: wine.id });  // same as the bot's /arrived (Code.gs arriveWine_)
      toast("Moved into the cellar", false, () => run("update", { id: wine.id, wine: before }));
    }
  } catch (err) {
    toast(err.message, true);
  } finally {
    button.disabled = false;
  }
});

/* ---------- Start ---------- */

document.title = config.cellarName;
$("#title").innerHTML = titleHTML();
$("#demo-note").hidden = !isDemo;
render();
refresh();
