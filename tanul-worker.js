/* PitonPont – tanulási Python motor háttérszálon (Pyodide, WebAssembly).
   A tanuló kódja és a tesztek a böngészőben maradnak. Az adatok/ mappában lévő
   fájlok a Python virtuális fájlrendszerébe kerülnek (adatok/... útvonalon). */
import { loadPyodide } from './vendor/pyodide/pyodide.mjs';

const FS_ROOT = '/home/pyodide/';
const DATA_DIR = 'adatok';

let pyodide = null;
let helperReady = false;
let numpyReady = false;
let starting = null;
let dataFiles = {};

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
    dataFiles = {};
  }
}

function syncDataFiles() {
  const FS = pyodide.FS;
  FS.mkdirTree(FS_ROOT + DATA_DIR);
  Object.keys(dataFiles).forEach(function (name) {
    FS.writeFile(FS_ROOT + DATA_DIR + '/' + name, dataFiles[name]);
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
    const helper = await (await fetch(baseUrl('./tanulas.py'))).text();
    pyodide.runPython(helper);
    pyodide.runPython("import os\nos.chdir('/home/pyodide')");
    await loadDataFiles();
    syncDataFiles();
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
    if (msg.action === 'run' || msg.action === 'debug') {
      if (!pyodide || !helperReady) { await start(); }
      const code = String(msg.code || '');
      const debug = msg.action === 'debug';
      if (needsNumpy(code) && !numpyReady) {
        post({ id: id, type: 'status', text: 'numpy betöltése…' });
        await pyodide.loadPackage('numpy');
        numpyReady = true;
      }
      syncDataFiles();
      const fn = pyodide.globals.get(debug ? 'tanul_debug' : 'tanul_futtat');
      const json = debug
        ? fn(code, String(msg.stdin || ''))
        : fn(code, String(msg.stdin || ''), Number(msg.idokorlat) || 3.0, false);
      fn.destroy();
      post({ id: id, type: 'result', payload: JSON.parse(String(json)) });
      return;
    }
    if (msg.action === 'tests') {
      if (!pyodide || !helperReady) { await start(); }
      const code = String(msg.code || '');
      if (needsNumpy(code) && !numpyReady) {
        post({ id: id, type: 'status', text: 'numpy betöltése…' });
        await pyodide.loadPackage('numpy');
        numpyReady = true;
      }
      syncDataFiles();
      const fn = pyodide.globals.get('tanul_tesztel');
      const json = fn(code, JSON.stringify(msg.tests || []), Number(msg.idokorlat) || 2.0, Number(msg.osszIdo) || 6.0);
      fn.destroy();
      post({ id: id, type: 'result', payload: JSON.parse(String(json)) });
      return;
    }
    post({ id: id, type: 'failure', message: 'Ismeretlen kérés.' });
  } catch (err) {
    post({ id: id, type: 'failure', message: String((err && err.message) || err) });
  }
};
