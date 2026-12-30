/* PitonPont – Python motor háttérszálon (Pyodide, WebAssembly).
   A kód és a kimenet a böngészőben marad; a szálat a főoldal időtúllépésnél leállítja.
   Az adatok/ mappában lévő előre feltöltött fájlok a Python virtuális fájlrendszerébe
   kerülnek, így a kód with open("adatok/...") szerkezettel olvashatja őket. */
import { loadPyodide } from './vendor/pyodide/pyodide.mjs';

const FS_ROOT = '/home/pyodide/';
const DATA_DIR = 'adatok';

let pyodide = null;
let helperReady = false;
let numpyReady = false;
let starting = null;
let dataFiles = {}; // fájlnév -> Uint8Array (az adatok/ mappából)

function post(message) {
  self.postMessage(message);
}

function baseUrl(path) {
  return new URL(path, self.location.href).href;
}

async function loadDataFiles() {
  try {
    const res = await fetch(baseUrl('./' + DATA_DIR + '/manifest.json'), { cache: 'no-cache' });
    if (!res.ok) { return; }
    const names = await res.json();
    if (!Array.isArray(names)) { return; }
    for (const name of names) {
      const r = await fetch(baseUrl('./' + DATA_DIR + '/' + name));
      if (!r.ok) { continue; }
      dataFiles[name] = new Uint8Array(await r.arrayBuffer());
    }
  } catch (err) {
    dataFiles = {}; // adatfájlok nélkül is működik a fordító
  }
}

/* Az alap fájlokat minden futtatás előtt újraírja, majd a kérésben kapott
   felülírásokat (pl. rejtett teszt saját fájltartalma) ráírja. */
function syncDataFiles(overrides) {
  const FS = pyodide.FS;
  FS.mkdirTree(FS_ROOT + DATA_DIR);
  Object.keys(dataFiles).forEach(function (name) {
    FS.writeFile(FS_ROOT + DATA_DIR + '/' + name, dataFiles[name]);
  });
  const extra = overrides && typeof overrides === 'object' ? overrides : {};
  Object.keys(extra).forEach(function (rel) {
    const path = FS_ROOT + String(rel).replace(/^\/+/, '');
    const dir = path.slice(0, path.lastIndexOf('/'));
    if (dir) { FS.mkdirTree(dir); }
    FS.writeFile(path, String(extra[rel]));
  });
}

async function start() {
  if (pyodide) { return; }
  if (starting) { return starting; }
  starting = (async function () {
    pyodide = await loadPyodide({
      indexURL: baseUrl('./vendor/pyodide/'),
      stdout: function () {},
      stderr: function () {}
    });
    const helper = await (await fetch(baseUrl('./pyhelper.py'))).text();
    pyodide.runPython(helper);
    pyodide.runPython("import os\nos.chdir('/home/pyodide')");
    await loadDataFiles();
    syncDataFiles(null);
    helperReady = true;
  }());
  try {
    await starting;
  } catch (err) {
    starting = null;
    pyodide = null;
    throw err;
  }
}

function needsNumpy(code) {
  return /\bnumpy\b/.test(code);
}

self.onmessage = async function (event) {
  const msg = event.data || {};
  const id = msg.id;
  try {
    if (msg.action === 'init') {
      await start();
      post({ id: id, type: 'ready' });
      return;
    }

    if (msg.action === 'run') {
      if (!pyodide || !helperReady) { await start(); }
      const code = String(msg.code || '');
      if (needsNumpy(code) && !numpyReady) {
        post({ id: id, type: 'status', text: 'numpy betöltése…' });
        await pyodide.loadPackage('numpy');
        numpyReady = true;
      }
      syncDataFiles(msg.files);
      const run = pyodide.globals.get('pont_run');
      let stdin = String(msg.stdin || '');
      let rawLines = false;
      if (Array.isArray(msg.stdinLines) && msg.stdinLines.length) {
        stdin = msg.stdinLines.map(String).join('\n');
        rawLines = true;
      }
      const json = run(code, stdin, !!msg.debug, Number(msg.maxSteps) || 3000, msg.echoInput !== false, rawLines);
      run.destroy();
      const payload = JSON.parse(String(json));
      post({ id: id, type: 'result', payload: payload });
      return;
    }

    post({ id: id, type: 'failure', message: 'Ismeretlen kérés.' });
  } catch (err) {
    post({ id: id, type: 'failure', message: String((err && err.message) || err) });
  }
};
