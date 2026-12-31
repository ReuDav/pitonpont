/* PitonPont – közös felületi segédek a tanulási oldalakhoz. */
(function (root) {
  'use strict';

  function esc(szoveg) {
    return String(szoveg === null || szoveg === undefined ? '' : szoveg)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) { node.className = cls; }
    if (text !== undefined && text !== null) { node.textContent = text; }
    return node;
  }

  function btn(text, cls) {
    var b = el('button', cls || 'btn btn-small', text);
    b.type = 'button';
    return b;
  }

  function link(text, href, cls) {
    var a = el('a', cls || 'btn btn-small', text);
    a.href = href;
    return a;
  }

  function cimke(text, cls) {
    return el('span', 'cimke' + (cls ? ' ' + cls : ''), text);
  }

  function parameter(nev) {
    try { return new URLSearchParams(root.location.search).get(nev) || ''; } catch (e) { return ''; }
  }

  function datum(iso) {
    if (!iso) { return ''; }
    var p = String(iso).split('-');
    if (p.length !== 3) { return iso; }
    var honapok = ['jan.', 'febr.', 'márc.', 'ápr.', 'máj.', 'jún.', 'júl.', 'aug.', 'szept.', 'okt.', 'nov.', 'dec.'];
    return Number(p[0]) + '. ' + (honapok[Number(p[1]) - 1] || p[1]) + ' ' + Number(p[2]) + '.';
  }

  function szazalek(n) {
    return Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
  }

  /* ---------- Tanulói sáv (XP, szint, sorozat) ---------- */
  function tanuloSav(state) {
    var sáv = el('div', 'tanulo-sav');
    sáv.setAttribute('data-tanulo-sav', '1');
    function rajzol() {
      sáv.textContent = '';
      var T = root.PitonTanulo;
      var sz = T.szintAllapot(state.xp);
      var nev = el('span', 'ts-elem', state.nev ? ('👋 ' + state.nev) : '🙂 Névtelen tanuló');
      sáv.appendChild(nev);
      var szint = el('span', 'ts-elem', 'Szint ' + sz.szint + ' · ' + sz.nev + ' · ' + state.xp + ' XP');
      sáv.appendChild(szint);
      var szintDoboz = el('span', 'ts-elem ts-szint');
      var sav = el('span', 'xp-sav');
      var belso = el('span');
      belso.style.width = (sz.haladas * 100) + '%';
      sav.appendChild(belso);
      szintDoboz.appendChild(sav);
      if (sz.kovetkezo) {
        szintDoboz.appendChild(el('span', 'apro', sz.kovetkezo.hatra + ' XP a(z) ' + sz.kovetkezo.nev + ' szintig'));
      } else {
        szintDoboz.appendChild(el('span', 'apro', 'Legfelső szint'));
      }
      sáv.appendChild(szintDoboz);
      var st = state.streak || {};
      sáv.appendChild(el('span', 'ts-elem', '🔥 ' + (st.aktualis || 0) + ' napos sorozat' + (st.mentok ? ' · 🛟 ' + st.mentok + ' mentőnap' : '')));
      var link = el('a', 'btn btn-small btn-ghost', 'Haladásom');
      link.href = 'tanul.html#haladas';
      sáv.appendChild(link);
    }
    rajzol();
    sáv._ujrarajzol = rajzol;
    return sáv;
  }

  function frissitsSavat(state) {
    Array.prototype.forEach.call(document.querySelectorAll('[data-tanulo-sav]'), function (node) {
      if (node._ujrarajzol) { node._ujrarajzol(); }
    });
  }

  /* ---------- Hibadoboz: három réteg + lenyitható eredeti traceback ---------- */
  function hibaDoboz(hiba, opciok) {
    opciok = opciok || {};
    var H = root.PitonHiba;
    var m = H ? H.magyaraz(hiba, { kod: opciok.kod || '', valtozok: opciok.valtozok || (hiba && hiba.valtozok) || [] }) : {
      tipus: (hiba && hiba.type) || 'Hiba', sor: hiba && hiba.line, sorSzoveg: (hiba && hiba.text) || '',
      retegek: { miTorten: (hiba && hiba.message) || 'Hiba történt.', miert: '', mitProbalj: '' },
      eredeti: { type: (hiba && hiba.type) || '', message: (hiba && hiba.message) || '', line: hiba && hiba.line, traceback: (hiba && hiba.traceback) || '' }
    };
    var doboz = el('div', 'hiba-doboz');
    doboz.setAttribute('role', 'alert');
    var cim = el('p', 'hd-cim');
    cim.appendChild(el('span', '', '⚠ ' + (m.tipus || 'Hiba')));
    if (m.sor) { cim.appendChild(el('span', 'cimke cimke-hiba', m.sor + '. sor')); }
    doboz.appendChild(cim);
    if (m.sorSzoveg) { doboz.appendChild(el('div', 'hd-sor', m.sorSzoveg)); }
    [['mi', 'Mi történt', m.retegek.miTorten], ['miert', 'Miért', m.retegek.miert], ['probalj', 'Mit próbálj', m.retegek.mitProbalj]].forEach(function (r) {
      var sor = el('p', 'hd-reteg hd-' + r[0]);
      sor.appendChild(el('span', 'hd-cimke', r[1]));
      sor.appendChild(document.createTextNode(r[2]));
      doboz.appendChild(sor);
    });
    var details = el('details');
    details.appendChild(el('summary', '', 'Így néz ki élesben (eredeti angol traceback)'));
    var nyers = (m.eredeti && m.eredeti.traceback) ||
      ((m.eredeti.type || 'Error') + ': ' + (m.eredeti.message || '') + (m.eredeti.line ? ' (sor: ' + m.eredeti.line + ')' : ''));
    var pre = el('pre', '', nyers);
    details.appendChild(pre);
    doboz.appendChild(details);
    return doboz;
  }

  /* ---------- Tesztek megjelenítése ---------- */
  function tesztekDoboz(ertek, opciok) {
    opciok = opciok || {};
    var doboz = el('div', 'tesztek-doboz');
    doboz.appendChild(el('p', ertek.sikeres ? 'siker' : 'hibajelzes', ertek.uzenet));
    var lista = el('ul', 'teszt-lista');
    ertek.reszletek.forEach(function (t) {
      var li = el('li', 'teszt ' + (t.ok ? 'is-ok' : 'is-bad'));
      li.appendChild(el('span', 't-ikon', t.ok ? '✓' : '✗'));
      li.appendChild(el('span', 't-nev', t.nev + (t.lathato ? '' : ' · rejtett')));
      if (t.hiba) {
        li.appendChild(el('span', 't-reszlet', 'A program hibával állt meg. Nézd meg a hibaüzenetet a Futtatás fülön.'));
      } else if (!t.ok) {
        var vart = typeof t.vart === 'string' ? t.vart : JSON.stringify(t.vart);
        var kapt = typeof t.kapt === 'string' ? t.kapt : (t.kapt === null || t.kapt === undefined ? '(nincs kimenet)' : JSON.stringify(t.kapt));
        if (t.lathato) {
          if (t.bemenet) { li.appendChild(el('span', 't-reszlet', 'Bemenet: ' + t.bemenet)); }
          if (t.hivas) { li.appendChild(el('span', 't-reszlet', 'Hívás: ' + t.hivas)); }
          li.appendChild(el('span', 't-reszlet', 'Várt:\n' + (vart === '' ? '(üres)' : vart)));
          li.appendChild(el('span', 't-reszlet', 'Kapott:\n' + (kapt === '' ? '(üres)' : kapt)));
        } else {
          li.appendChild(el('span', 't-reszlet', 'A rejtett teszt részleteit nem mutatjuk meg – a látható tesztek alapján gondold át a szélső eseteket.'));
        }
      }
      lista.appendChild(li);
    });
    doboz.appendChild(lista);
    return doboz;
  }

  function pontSav(ertek, max) {
    var sáv = el('span', 'pont-sav');
    sáv.setAttribute('role', 'progressbar');
    sáv.setAttribute('aria-valuemin', '0');
    sáv.setAttribute('aria-valuemax', String(max || 100));
    sáv.setAttribute('aria-valuenow', String(ertek));
    var belso = el('span');
    belso.style.width = Math.max(0, Math.min(100, (ertek / (max || 100)) * 100)) + '%';
    sáv.appendChild(belso);
    return sáv;
  }

  function toast(szoveg) {
    var t = el('div', 'siker', szoveg);
    t.setAttribute('role', 'status');
    t.style.position = 'fixed';
    t.style.left = '50%';
    t.style.bottom = '22px';
    t.style.transform = 'translateX(-50%)';
    t.style.zIndex = '50';
    t.style.maxWidth = '90vw';
    t.style.boxShadow = 'var(--shadow-md)';
    document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 2600);
  }

  function szam(szoveg) { return String(szoveg).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  root.PitonUI = {
    esc: esc, el: el, btn: btn, link: link, cimke: cimke, parameter: parameter,
    datum: datum, szazalek: szazalek, tanuloSav: tanuloSav, frissitsSavat: frissitsSavat,
    hibaDoboz: hibaDoboz, tesztekDoboz: tesztekDoboz, pontSav: pontSav, toast: toast, szam: szam
  };
}(typeof window !== 'undefined' ? window : this));
