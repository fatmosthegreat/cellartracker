/**
 * Fake Google Apps Script services backed by an in-memory spreadsheet.
 *
 * Used in two places, so both run the real apps-script/Code.gs:
 *   - the tests (Node):          test/backend.test.js
 *   - local demo mode (browser): js/demo-backend.js, when config.apiUrl is empty
 *
 * It only implements what Code.gs calls. If Code.gs starts using another Apps Script
 * method, add it here and the tests will tell you if it's missing.
 *
 * Plain script (no import/export) so the browser can load it with new Function().
 */

function createFakeGas() {
  class Sheet {
    constructor(name) { this.name = name; this.rows = []; }
    getName() { return this.name; }
    setName(name) { this.name = name; return this; }
    getLastRow() {
      for (let r = this.rows.length; r > 0; r--) if (this.rows[r - 1].some(v => v !== '')) return r;
      return 0;
    }
    getLastColumn() {
      let max = 0;
      this.rows.forEach(row => {
        for (let c = row.length; c > 0; c--) if (row[c - 1] !== '') { max = Math.max(max, c); break; }
      });
      return max;
    }
    getMaxRows() { return Math.max(1000, this.rows.length); }
    getRange(row, col, numRows, numCols) { return new Range(this, row, col, numRows || 1, numCols || 1); }
    // Like Apps Script: A1 to the last cell with anything in it (at least A1).
    getDataRange() { return new Range(this, 1, 1, Math.max(this.getLastRow(), 1), Math.max(this.getLastColumn(), 1)); }
    deleteRow(row) { this.rows.splice(row - 1, 1); }
    setFrozenRows() { return this; }
    hideSheet() { this.hidden = true; return this; }
    clearContents() { this.rows = []; return this; }
  }

  class Range {
    constructor(sheet, row, col, numRows, numCols) { Object.assign(this, { sheet, row, col, numRows, numCols }); }
    getDisplayValues() {
      reads[this.sheet.name] = (reads[this.sheet.name] || 0) + 1;
      const out = [];
      for (let i = 0; i < this.numRows; i++) {
        const src = this.sheet.rows[this.row - 1 + i] || [];
        const line = [];
        for (let j = 0; j < this.numCols; j++) {
          const v = src[this.col - 1 + j];
          line.push(v === undefined || v === null ? '' : String(v));
        }
        out.push(line);
      }
      return out;
    }
    setValues(values) {
      if (values.length !== this.numRows || values.some(r => r.length !== this.numCols)) {
        throw new Error('setValues: the data does not match the range size');
      }
      values.forEach((line, i) => {
        const idx = this.row - 1 + i;
        while (this.sheet.rows.length <= idx) this.sheet.rows.push([]);
        const target = this.sheet.rows[idx];
        line.forEach((v, j) => {
          const c = this.col - 1 + j;
          while (target.length < c) target.push('');
          let s = v === undefined || v === null ? '' : String(v);
          // Real Sheets would turn this into a formula. Fail loudly so the tests catch it.
          if (s.startsWith('=')) throw new Error('Fake sheet: "' + s + '" would be written as a formula');
          if (s.startsWith("'")) s = s.slice(1);  // Sheets hides the leading apostrophe
          target[c] = s;
        });
      });
      return this;
    }
    setNumberFormat() { return this; }
    setFontWeight() { return this; }
  }

  const sheets = [];
  const reads = {};  // for tests: how many times each tab was read
  const spreadsheet = {
    getId: () => 'fake-spreadsheet',
    getSheetByName: name => sheets.find(s => s.name === name) || null,
    insertSheet: name => { const s = new Sheet(name); sheets.push(s); return s; },
    getSheets: () => sheets.slice(),
    deleteSheet: s => { sheets.splice(sheets.indexOf(s), 1); },
  };
  spreadsheet.insertSheet('Sheet1');  // a new Google Sheet starts with one blank tab

  const props = {};
  const cache = {};
  const pad = n => String(n).padStart(2, '0');

  // Telegram calls are recorded, not sent. Tests can set replies[method] = payload => body.
  const fetches = [];
  const replies = {};
  const together = { count: 0 };
  const triggers = [];
  const service = { url: 'https://script.google.com/macros/s/fake/exec' };  // the deployed web app

  return {
    SpreadsheetApp: { getActiveSpreadsheet: () => spreadsheet, flush() {} },
    // The Google Sheets API service. Like the real one: fails if a tab is missing, leaves off empty
    // cells at the end of rows, and has no `values` for an empty tab.
    Sheets: { Spreadsheets: { Values: { batchGet: (_id, { ranges }) => {
      together.count++;
      return { valueRanges: ranges.map(r => {
        const sheet = spreadsheet.getSheetByName(r.replace(/^'|'$/g, ''));
        if (!sheet) throw new Error(`Unable to parse range: ${r}`);
        const values = sheet.getDataRange().getDisplayValues().map(row => {
          let end = row.length;
          while (end && row[end - 1] === '') end--;
          return row.slice(0, end);
        });
        return values.length === 1 && !values[0].length ? { range: r } : { range: r, values };
      }) };
    } } } },
    Utilities: {
      getUuid: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
        const r = Math.random() * 16 | 0;
        return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
      }),
      // Apps Script returns signed bytes (-128..127); match that.
      computeDigest: (_alg, text) => sha256Bytes(text).map(b => (b > 127 ? b - 256 : b)),
      computeHmacSha256Signature: (value, key) => hmacSha256Bytes(value, key).map(b => (b > 127 ? b - 256 : b)),
      base64Encode: bytes => {
        const s = bytes.map(b => String.fromCharCode(b & 255)).join('');
        return typeof btoa === 'function' ? btoa(s) : Buffer.from(s, 'binary').toString('base64');
      },
      DigestAlgorithm: { SHA_256: 'SHA_256' },
      Charset: { UTF_8: 'UTF_8' },
      formatDate: (d, _tz, fmt) => (fmt === 'H' ? String(d.getHours()) : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`),
    },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: k => (k in props ? props[k] : null),
        setProperties: o => { Object.keys(o).forEach(k => { props[k] = String(o[k]); }); },
        deleteProperty: k => { delete props[k]; },
        getKeys: () => Object.keys(props),
        getProperties: () => Object.assign({}, props),
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: k => (k in cache ? cache[k] : null),
        put: (k, v) => { cache[k] = String(v); },
        remove: k => { delete cache[k]; },
      }),
    },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: {
      MimeType: { JSON: 'JSON' },
      createTextOutput: text => ({ setMimeType() { return this; }, getContent: () => text }),
    },
    Session: { getScriptTimeZone: () => 'Asia/Singapore' },
    Logger: { log() {} },
    // Calls are recorded as { method, payload, url, headers }. `method` is the Telegram method, or
    // 'anthropic' or 'tgfile' (a photo download). A reply may set _status for an HTTP error.
    UrlFetchApp: {
      fetch: (url, opts) => {
        const method = /api\.anthropic\.com/.test(url) ? 'anthropic'
          : /api\.telegram\.org\/file\//.test(url) ? 'tgfile' : url.split('/').pop();
        const payload = JSON.parse((opts && opts.payload) || '{}');
        fetches.push({ method, payload, url, headers: (opts && opts.headers) || {} });
        const body = replies[method] ? replies[method](payload)
          : method === 'tgfile' ? { _bytes: [255, 216, 255, 224] }  // the start of a JPEG
          : { ok: true, result: method === 'getUpdates' ? [] : true };
        const status = (body && body._status) || 200;
        const bytes = (body && body._bytes) || [];
        return {
          getResponseCode: () => status,
          getContentText: () => JSON.stringify(body),
          getContent: () => bytes.slice(),
          getBlob: () => ({ getBytes: () => bytes.slice() }),
        };
      },
    },
    ScriptApp: {
      getService: () => ({ getUrl: () => service.url }),
      getProjectTriggers: () => triggers.slice(),
      deleteTrigger: t => { triggers.splice(triggers.indexOf(t), 1); },
      newTrigger: fn => {
        const t = { fn, schedule: {}, getHandlerFunction: () => fn };
        const b = {
          timeBased: () => b,
          everyDays: n => { t.schedule.everyDays = n; return b; },
          everyMinutes: n => { t.schedule.everyMinutes = n; return b; },
          everyHours: n => { t.schedule.everyHours = n; return b; },
          atHour: h => { t.schedule.atHour = h; return b; },
          create: () => { triggers.push(t); return t; },
        };
        return b;
      },
    },
    _spreadsheet: spreadsheet,  // for tests: poke at the sheet directly
    _fetches: fetches,          // for tests: Telegram calls made
    _replies: replies,          // for tests: fake Telegram responses
    _triggers: triggers,        // for tests: timers installed
    _together: together,        // for tests: how many times the tabs were fetched together
    _reads: reads,              // for tests: tab reads, to check requests don't re-read
    _service: service,          // for tests: the deployed web app's URL
  };
}

// Sample bottles that demo mode and the tests start from: backend.setup(SAMPLE_BOTTLES).
// Not used by the live app; your real bottles live in the Google Sheet.
const SAMPLE_BOTTLES = {
  cellar: [
    { producer: 'Leflaive', wine: 'Bourgogne Blanc', vintage: 2022, colour: 'White', grape: 'Chardonnay', region: 'Burgundy',
      window: '2024–2030', bottles: 1, status: 'In cellar', price: 150 },
    { producer: 'Jadot', wine: 'Gevrey-Chambertin', vintage: 2018, colour: 'Red', grape: 'Pinot Noir', region: 'Burgundy',
      window: '2023–2033', bottles: 1, status: 'In cellar', price: 140 },
    { producer: 'Duroche', wine: 'Vosne-Romanée', vintage: 2018, colour: 'Red', grape: 'Pinot Noir', region: 'Burgundy',
      window: '2024–2035', bottles: 1, status: 'In cellar', price: 152 },
    { producer: 'Coudray-Bizot', wine: 'Vosne-Romanée 1er Cru La Croix Rameau', vintage: 2020, colour: 'Red',
      grape: 'Pinot Noir', region: 'Burgundy', window: '2027–2040', bottles: 1, status: 'In cellar', price: 313 },
    { producer: 'A F Gros', wine: 'Moulin-à-Vent', vintage: 2023, colour: 'Red', grape: 'Gamay', region: 'Burgundy',
      window: '2025–2029', bottles: 1, status: 'On order', arrival: 'Collect', storage: 'Grand Cru, collect Fri 27 Nov', price: 54 },
  ],
  consumed: [
    { producer: 'Penfolds', wine: 'Bin 128', vintage: 2024, colour: 'Red', grape: 'Shiraz', region: 'South Australia', price: 88 },
  ],
};

// Runs Code.gs with the fake services as its globals and returns the functions the callers need.
function loadBackend(gas, codeSource) {
  const names = Object.keys(gas).filter(k => !k.startsWith('_'));
  const factory = new Function(...names,
    codeSource + '\n;return { handle_, doGet, doPost, setup, migrate, sha256_, SCHEMA,' +
    ' handleTelegram_, removeTelegramGuests, messageGuests, messageGuests_, sendReminders_, remindersDue_, installTelegram, uninstallTelegram, findTelegramChatId, pollTelegram,' +
    ' setPassword, relaySecret, installTelegramRelay_, sendReminders, status, afterDeploy, lookups_, checkKey_, BUILD,' +
    ' dueDate_, table_, readRows_, writeRow_, encode_, withLock_, adjustBottles_, searchRecs_, dueWithTime_, timeOf_, money_, watchWine_, ratingReply_ };');
  return factory(...names.map(n => gas[n]));
}

// Small synchronous SHA-256 (UTF-8 input, byte array output). The browser's crypto.subtle is
// async, and Code.gs needs a synchronous digest, so the fake carries its own.
// HMAC-SHA256 of two strings, as unsigned bytes (RFC 2104), built on sha256Bytes so it also runs in
// the browser for demo mode.
function hmacSha256Bytes(value, key) {
  const utf8 = s => Array.from(new TextEncoder().encode(String(s)));
  let k = utf8(key);
  if (k.length > 64) k = sha256Bytes(k);
  while (k.length < 64) k.push(0);
  const inner = sha256Bytes(k.map(b => b ^ 0x36).concat(utf8(value)));
  return sha256Bytes(k.map(b => b ^ 0x5c).concat(inner));
}

// SHA-256 of a string (as UTF-8) or of an array of bytes.
function sha256Bytes(text) {
  const bytes = Array.isArray(text) ? text.slice() : Array.from(new TextEncoder().encode(String(text)));
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  for (let i = 7; i >= 0; i--) bytes.push(Math.floor(bitLen / 2 ** (8 * i)) & 0xff);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  const w = new Array(64);
  for (let off = 0; off < bytes.length; off += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = (bytes[off + 4 * i] << 24) | (bytes[off + 4 * i + 1] << 16) | (bytes[off + 4 * i + 2] << 8) | bytes[off + 4 * i + 3];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const t1 = (h + S1 + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => { H[i] = (H[i] + v) | 0; });
  }
  const out = [];
  H.forEach(v => { for (let i = 3; i >= 0; i--) out.push((v >>> (8 * i)) & 0xff); });
  return out;
}

if (typeof module !== 'undefined') module.exports = { createFakeGas, loadBackend, sha256Bytes, hmacSha256Bytes, SAMPLE_BOTTLES };
