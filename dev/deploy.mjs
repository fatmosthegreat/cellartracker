// Deploys apps-script/Code.gs to Apps Script without copy-pasting, using Google's clasp.
//
//   npm run deploy:setup -- <scriptId>   once: links this folder to your Apps Script project
//   npm run deploy                       each time: tests, push, new version, check it's live
//
// The new version goes to the same deployment as js/config.js's apiUrl, so the URL never changes.
// clasp is run with npx at a fixed version, so the repo itself still has no dependencies.
// Needs (once): the Apps Script API turned on at https://script.google.com/home/usersettings,
// and `npx @google/clasp@3.4.1 login`. See OWNER.md.
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync, copyFileSync, appendFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const CLASP = "@google/clasp@3.4.1";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const at = p => join(ROOT, p);
const PROJECT = at(".clasp.json");
const MANIFEST = at("apps-script/appsscript.json");

// Stops with a reason. It throws rather than exiting, so cleanup (the temporary clone) still runs.
function stop(message) {
  throw Object.assign(new Error(message), { stop: true });
}

// Runs clasp in `cwd`. Arguments are quoted for the shell (Windows needs shell: true for npx).
function clasp(args, cwd = ROOT) {
  const quoted = args.map(a => (/^[\w@./:-]+$/.test(a) ? a : `"${a.replace(/"/g, '\\"')}"`));
  // One command string (not an args list), since a shell is needed for npx on Windows.
  const res = spawnSync(["npx", "-y", CLASP, ...quoted].join(" "), { cwd, stdio: "inherit", shell: true });
  if (res.status !== 0) stop(`clasp ${args[0]} failed (see above). If it says you're not logged in, run: npx ${CLASP} login`);
}

// Keeps a personal file out of git without touching the public .gitignore.
function excludeFromGit(name) {
  const file = at(".git/info/exclude");
  if (!existsSync(file)) return;
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  if (!lines.includes(name)) appendFileSync(file, (lines.at(-1) === "" ? "" : "\n") + name + "\n");
}

const build = () => (readFileSync(at("apps-script/Code.gs"), "utf8").match(/const BUILD = '([^']+)'/) || [])[1];
const apiUrl = () => (readFileSync(at("js/config.js"), "utf8").match(/apiUrl:\s*"([^"]*)"/) || [])[1];

async function liveBuild(url) {
  try {
    const res = await fetch(url, { redirect: "follow" });
    return (await res.json()).build || null;
  } catch {
    return null;
  }
}

// Once: write .clasp.json and copy the project's appsscript.json (time zone, web app access) here.
// The project is pulled into a temporary folder, so the local Code.gs is never overwritten.
function setup(scriptId) {
  if (!/^[\w-]{20,}$/.test(scriptId || "")) {
    stop("Give your Script ID: npm run deploy:setup -- <scriptId>\n  (Apps Script editor → ⚙️ Project Settings → IDs → Script ID)");
  }
  const tmp = mkdtempSync(join(tmpdir(), "cellar-clasp-"));
  try {
    console.log("Fetching the project's settings (your local Code.gs isn't touched)…");
    clasp(["clone", scriptId], tmp);
    const files = readdirSync(tmp).filter(f => f !== ".clasp.json");
    if (!files.includes("appsscript.json")) stop("The project has no appsscript.json. Is that the right Script ID?");
    const extra = files.filter(f => !["appsscript.json", "Code.js", "Code.gs"].includes(f));
    if (extra.length) {
      console.warn(`\n⚠ The project also has: ${extra.join(", ")}. A deploy replaces the project's files with Code.gs, so those would be deleted.` +
        "\n  Move anything you want to keep into Code.gs, or delete them in the editor, before deploying.");
    }
    // A push replaces the project's settings with this file, and the new version takes its web app
    // access from it. The site, friends' view and the Telegram relay need anyone to reach /exec
    // without signing in, running as you; refuse anything else rather than lock them out.
    const manifest = JSON.parse(readFileSync(join(tmp, "appsscript.json"), "utf8"));
    const web = manifest.webapp || {};
    if (web.access !== "ANYONE_ANONYMOUS" || web.executeAs !== "USER_DEPLOYING") {
      stop(`The project's web app settings are access ${web.access || "(not set)"}, executeAs ${web.executeAs || "(not set)"}.` +
        "\n  The site needs: Execute as Me, Who has access: Anyone. Set that in the editor (Deploy → Manage deployments → ✏️)," +
        "\n  then run this setup again. Nothing was linked.");
    }
    copyFileSync(join(tmp, "appsscript.json"), MANIFEST);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  writeFileSync(PROJECT, JSON.stringify({ scriptId, rootDir: "apps-script" }, null, 2) + "\n");
  excludeFromGit(".clasp.json");
  excludeFromGit("apps-script/appsscript.json");
  console.log("\n✓ Linked. Deploy with: npm run deploy");
}

async function deploy() {
  if (!existsSync(PROJECT) || !existsSync(MANIFEST)) {
    stop("Not linked yet. Run once: npm run deploy:setup -- <scriptId>  (see OWNER.md)");
  }
  const url = apiUrl();
  const deploymentId = ((url || "").match(/\/macros\/s\/([^/]+)\/exec/) || [])[1];
  if (!deploymentId) stop("js/config.js has no apiUrl ending in /exec, so there's no deployment to update.");
  const BUILD = build();
  if (!BUILD) stop("Couldn't find const BUILD in apps-script/Code.gs.");

  console.log("Running the tests…");
  const tests = spawnSync(process.execPath, ["--test"], { cwd: ROOT, stdio: "inherit" });
  if (tests.status !== 0) stop("The tests failed, so nothing was deployed.");

  const before = await liveBuild(url);
  if (before === BUILD) stop(`The web app already runs build ${BUILD}. Change BUILD in Code.gs before deploying.`);

  console.log(`\nPushing Code.gs (build ${BUILD})…`);
  clasp(["push", "--force"]);
  console.log("\nPublishing a new version to the same deployment (the URL doesn't change)…");
  clasp(["deploy", "--deploymentId", deploymentId, "--description", `build ${BUILD}`]);

  let now = null;
  for (let i = 0; i < 6 && now !== BUILD; i++) {
    await new Promise(r => setTimeout(r, i ? 5000 : 2000));
    now = await liveBuild(url);
  }
  if (now !== BUILD) {
    stop(now ? `Deployed, but the web app still reports build ${now}. Open the /exec URL in a minute and check "build".`
      : "Deployed, but the /exec URL didn't answer with the cellar's data. It may now ask for a Google sign-in:" +
        "\n  in the editor, Deploy → Manage deployments → ✏️, check Execute as Me and Who has access: Anyone.");
  }
  console.log(`\n✓ The web app now runs build ${BUILD} (was ${before || "unknown"}).`);
  console.log("Next: in the Apps Script editor, run afterDeploy() (adds any new columns or settings, refreshes the bot's menu).");
  console.log("Then push the website to GitHub if it changed too.");
}

const [mode, arg] = process.argv.slice(2);
try {
  if (mode === "setup") setup(arg);
  else await deploy();
} catch (err) {
  if (!err.stop) throw err;
  console.error(`\n✗ ${err.message}`);
  process.exitCode = 1;
}
