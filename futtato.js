/* PitonPont – a tanulási motor kliense.
   A tanul-worker.js szálat kezeli: indítás, kérés-válasz párosítás, kemény időkorlát
   (ha a Python belül elakad, a szálat leállítjuk és a következő kérésnél újraindul). */
(function (root) {
  'use strict';

  var worker = null;
  var sor = 1;
  var varakozo = {};
  var allapotKezelok = [];
  var kesz = false;
  var inditas = null;

  function szol(esemeny, adat) {
    allapotKezelok.forEach(function (fn) { try { fn(esemeny, adat); } catch (e) { /* UI hiba nem állít meg */ } });
  }

  function hibasMinden(uzenet, kod) {
    Object.keys(varakozo).forEach(function (id) {
      var v = varakozo[id];
      delete varakozo[id];
      clearTimeout(v.idozito);
      v.reject({ kod: kod || 'worker-hiba', message: uzenet });
    });
  }

  function szalIndit() {
    if (worker) { return worker; }
    if (typeof Worker === 'undefined') { return null; }
    kesz = false;
    worker = new Worker('tanul-worker.js', { type: 'module' });
    worker.onmessage = function (event) {
      var msg = event.data || {};
      if (msg.type === 'status') { szol('status', msg.text || ''); return; }
      var v = varakozo[msg.id];
      if (!v) { return; }
      delete varakozo[msg.id];
      clearTimeout(v.idozito);
      if (msg.type === 'result') { v.resolve(msg.payload); }
      else if (msg.type === 'ready') { v.resolve(true); }
      else { v.reject({ kod: 'worker-hiba', message: msg.message || 'A Python motor hibát jelzett.' }); }
    };
    worker.onerror = function (event) {
      szol('error', 'A Python motor nem indult el.');
      szalLeall();
      hibasMinden('A Python motor nem indult el: ' + (event && event.message ? event.message : 'ismeretlen hiba'), 'worker-hiba');
    };
    return worker;
  }

  function szalLeall() {
    if (worker) { try { worker.terminate(); } catch (e) { /* már leállt */ } }
    worker = null;
    kesz = false;
    inditas = null;
  }

  function ker(mult, idokorlatMs) {
    return new Promise(function (resolve, reject) {
      var w = szalIndit();
      if (!w) { reject({ kod: 'nincs-worker', message: 'A böngésző nem támogatja a háttérszálat.' }); return; }
      var id = sor++;
      var idozito = setTimeout(function () {
        if (!varakozo[id]) { return; }
        delete varakozo[id];
        szalLeall();
        reject({ kod: 'hard-timeout', message: 'A program túl sokáig futott, ezért leállítottuk.' });
      }, idokorlatMs || 20000);
      varakozo[id] = { resolve: resolve, reject: reject, idozito: idozito };
      w.postMessage(Object.assign({ id: id }, mult));
    });
  }

  function ready() {
    if (kesz && worker) { return Promise.resolve(true); }
    if (inditas) { return inditas; }
    szol('status', 'Python betöltése…');
    inditas = ker({ action: 'init' }, 90000).then(function () {
      kesz = true;
      inditas = null;
      szol('ready', '');
      return true;
    }, function (hiba) {
      inditas = null;
      throw hiba;
    });
    return inditas;
  }

  /* Futtatás. opciok: {idokorlat (másodperc, alap 3)} */
  function run(code, bemenet, opciok) {
    opciok = opciok || {};
    var idok = Number(opciok.idokorlat) || 3.0;
    return ready().then(function () {
      return ker({ action: 'run', code: String(code || ''), stdin: String(bemenet || ''), idokorlat: idok }, (idok + 7) * 1000);
    }).catch(function (hiba) {
      if (hiba && hiba.kod === 'hard-timeout') {
        return {
          ok: false, output: '', steps: [], truncated: false,
          error: {
            type: 'IdokorlatError',
            message: 'A program a kemény időkorláton belül sem fejeződött be, ezért a Python motort leállítottuk.',
            line: 0, text: '', traceback: 'TimeoutError: hard limit', valtozok: []
          }
        };
      }
      throw hiba;
    });
  }

  /* Tesztelés. tesztek: [{id, tipus, lathato, bemenet?, hivas?, vart}] */
  function tests(code, tesztek, opciok) {
    opciok = opciok || {};
    var idok = Number(opciok.idokorlat) || 2.0;
    var ossz = Number(opciok.osszIdo) || 6.0;
    return ready().then(function () {
      return ker({ action: 'tests', code: String(code || ''), tests: tesztek || [], idokorlat: idok, osszIdo: ossz }, (ossz + 12) * 1000);
    }).then(function (payload) {
      return (payload && payload.eredmenyek) || [];
    });
  }

  /* Lépésenkénti nyomkövetés hívási lánccal. */
  function debug(code, bemenet) {
    return ready().then(function () {
      return ker({ action: 'debug', code: String(code || ''), stdin: String(bemenet || '') }, 12000);
    }).catch(function (hiba) {
      if (hiba && hiba.kod === 'hard-timeout') {
        return { ok: false, output: '', steps: [], truncated: true, error: { type: 'IdokorlatError', message: 'A nyomkövetés nem fejeződött be időben.', line: 0, text: '', valtozok: [] } };
      }
      throw hiba;
    });
  }

  function allapot(fn) { allapotKezelok.push(fn); }

  root.PitonFut = {
    ready: ready,
    run: run,
    tests: tests,
    debug: debug,
    allapot: allapot,
    leallit: szalLeall
  };
}(typeof window !== 'undefined' ? window : this));
