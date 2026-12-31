/* PitonPont – oklevél: ingyenes teljesítési igazolás ellenőrző kóddal és linkkel. */
(function () {
  'use strict';
  var UI = window.PitonUI, T = window.PITON_TANANYAG, N = window.PitonTanulo;
  var el = UI.el;
  var app = document.getElementById('app');
  var state = N.betolt();

  function paramAdat() {
    var p = UI.parameter;
    if (!p('nev') || !p('kod')) { return null; }
    return { nev: p('nev'), xp: Number(p('xp')) || 0, leckek: Number(p('leckek')) || 0, feladatok: Number(p('feladatok')) || 0, datum: p('datum') || '', kod: p('kod') };
  }

  function oklevelKartya(adat, ervenyes) {
    var k = el('section', 'kartya');
    k.style.border = '2px solid var(--blue)';
    k.style.textAlign = 'center';
    k.style.padding = '30px 22px';
    k.appendChild(el('div', '', '🎓')).style.fontSize = '2.4rem';
    k.appendChild(el('p', 'kicker', 'PitonPont – Teljesítési oklevél'));
    var h = el('h2', '', adat.nev);
    h.style.fontSize = '1.8rem';
    h.style.margin = '10px 0';
    k.appendChild(h);
    k.appendChild(el('p', '', 'teljesítette a PitonPont magyar Python-tanulási útjának alábbi állomásait.'));
    var racs = el('div', 'racs racs-3');
    racs.style.maxWidth = '640px';
    racs.style.margin = '16px auto';
    [['XP', adat.xp], ['Kész lecke', adat.leckek], ['Megoldott feladat', adat.feladatok]].forEach(function (c) {
      var mk = el('div', 'kartya kartya-szurke');
      mk.appendChild(el('div', 'ar-szam', String(c[1])));
      mk.appendChild(el('div', 'apro', c[0]));
      racs.appendChild(mk);
    });
    k.appendChild(racs);
    k.appendChild(el('p', 'apro', 'Kiadva: ' + UI.datum(adat.datum) + ' · Ellenőrző kód: ' + adat.kod));
    if (ervenyes === true) { k.appendChild(el('p', 'siker', '✓ Érvényes oklevél – az ellenőrző kód egyezik.')); }
    if (ervenyes === false) { k.appendChild(el('p', 'hibajelzes', '✗ Az ellenőrző kód nem egyezik az adatokkal. Az oklevél adatait utólag módosították, vagy a link hibás.')); }
    k.appendChild(el('p', 'apro', 'Ez ingyenes teljesítési igazolás a tanulási útról, nem állami vagy akkreditált vizsga. A tudásé a főszerep, a papír csak emlékeztető.'));
    return k;
  }

  /* 1) Megosztott oklevél ellenőrzése */
  var megosztott = paramAdat();
  if (megosztott) {
    var ervenyes = N.oklevelEllenorzes(megosztott.kod, megosztott);
    app.appendChild(oklevelKartya(megosztott, ervenyes));
    var vk = el('section', 'kartya kartya-szurke');
    vk.appendChild(el('h2', '', '🔎 Hogyan ellenőrzi bárki?'));
    vk.appendChild(el('p', '', 'Az oklevél ellenőrző kódja a benne lévő adatokból (becenév, XP, kész leckék, megoldott feladatok, dátum) számított lenyomat. Ha bármelyik adatot átírják, a kód nem fog egyezni. A linket bárki megnyithatja: az oldal azonnal ellenőrzi.'));
    vk.appendChild(UI.link('Saját oklevelem készítése', 'oklevel.html', 'btn btn-small btn-primary'));
    app.appendChild(vk);
    return;
  }

  /* 2) Saját oklevél */
  app.appendChild(UI.tanuloSav(state));
  var adat = N.oklevelAdat(state);
  adat.kod = N.oklevelKod(adat);

  if (!state.felmeres || true) { /* nincs teendő */ }
  if (adat.xp < 20 || adat.leckek < 1) {
    var info = el('section', 'kartya');
    info.appendChild(el('h2', '', 'Még nincs mit igazolni'));
    info.appendChild(el('p', '', 'Az oklevélhez legalább egy befejezett lecke (és a hozzá tartozó kihívás) kell. Jelenleg: ' + adat.leckek + ' kész lecke, ' + adat.xp + ' XP, ' + adat.feladatok + ' megoldott feladat.'));
    var sor = el('div', 'gomb-sor');
    sor.appendChild(UI.link('Irány az első lecke →', 'leckek.html?l=elso-program', 'btn btn-primary'));
    sor.appendChild(UI.link('Tanulási központ', 'tanul.html', 'btn btn-ghost'));
    info.appendChild(sor);
    app.appendChild(info);
    return;
  }

  app.appendChild(oklevelKartya(adat, null));
  var gs = el('div', 'gomb-sor');
  var linkGomb = UI.btn('🔗 Oklevél-link másolása (ellenőrzéssel)', 'btn btn-primary');
  linkGomb.addEventListener('click', function () {
    var url = window.location.href.split('?')[0].split('#')[0] + '?nev=' + encodeURIComponent(adat.nev) + '&xp=' + adat.xp + '&leckek=' + adat.leckek + '&feladatok=' + adat.feladatok + '&datum=' + encodeURIComponent(adat.datum) + '&kod=' + adat.kod;
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(url).then(function () { UI.toast('Oklevél-link a vágólapra másolva!'); }, function () { window.prompt('Másold ki az oklevél-linket:', url); }); }
    else { window.prompt('Másold ki az oklevél-linket:', url); }
  });
  var nyomtat = UI.btn('🖨️ Nyomtatás / PDF', 'btn btn-ghost');
  nyomtat.addEventListener('click', function () { window.print(); });
  gs.appendChild(linkGomb); gs.appendChild(nyomtat);
  app.appendChild(gs);

  var ell = el('section', 'kartya kartya-szurke');
  ell.appendChild(el('h2', '', 'Ellenőrző kód beírása'));
  ell.appendChild(el('p', 'apro', 'Ha valaki egy kódot mutat, írd be ide, és hasonlítsd össze a saját gépeden látható oklevél kódjával. (Az oklevél adatai a tanuló böngészőjében élnek, ezért a teljes ellenőrzéshez a fenti linket oszd meg.)'));
  var es = el('div', 'gomb-sor');
  var ki = el('input');
  ki.type = 'text'; ki.placeholder = '8 jegyű ellenőrző kód';
  ki.setAttribute('aria-label', 'Ellenőrző kód');
  ki.style.cssText = 'min-height:44px;padding:9px 12px;border:1px solid var(--border-strong);border-radius:10px;font-family:var(--mono);font-size:16px;background:var(--surface);color:var(--ink);';
  var kb = UI.btn('Ellenőrzés', 'btn btn-ghost');
  var kf = el('div');
  kb.addEventListener('click', function () {
    var jo = N.oklevelEllenorzes(ki.value.trim(), adat);
    kf.textContent = '';
    kf.appendChild(el('p', jo ? 'siker' : 'hibajelzes', jo ? '✓ A kód egyezik ezzel az oklevéllel (' + adat.nev + ').' : '✗ A kód nem egyezik ezzel az oklevéllel.'));
  });
  es.appendChild(ki); es.appendChild(kb);
  ell.appendChild(es); ell.appendChild(kf);
  app.appendChild(ell);
}());
