/* PitonPont – Microsoft Edge blokkolás a felületen.
   Az Edge Copilot képernyőfotó-alapú segítsége csalásra alkalmas, ezért
   Edge-ben a platform blokkoló üzenetet mutat. A szerveroldali védelem ettől
   független (az API elutasítja az Edge-ből jövő számonkérés-kéréseket).
   Őszintén: a User-Agent hamisítható, ez csak egy réteg, nem egyetlen védelem. */
(function (root) {
  'use strict';

  function edgeE() {
    return /Edg\//.test((root.navigator && root.navigator.userAgent) || '');
  }

  function blokkol() {
    if (!edgeE()) { return; }
    try { document.documentElement.setAttribute('data-edge-blocked', '1'); } catch (e) { /* és */ }
    function mutat() {
      if (document.getElementById('edge-blokk')) { return; }
      var st = document.createElement('style');
      st.textContent = 'html[data-edge-blocked] body{overflow:hidden!important}' +
        'html[data-edge-blocked] body>*:not(#edge-blokk){display:none!important}' +
        '#edge-blokk{position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;background:#F4F8FB;color:#0D1B27;font-family:system-ui,-apple-system,"Segoe UI",sans-serif}' +
        '@media (prefers-color-scheme:dark){#edge-blokk{background:#0D1B27;color:#E8F0F6}}' +
        '#edge-blokk .eb-kartya{max-width:520px;width:100%;background:#fff;color:#0D1B27;border:1px solid #C9D6E2;border-radius:16px;padding:24px;box-shadow:0 10px 30px rgba(0,0,0,.15)}' +
        '#edge-blokk h1{font-size:1.35rem;margin:0 0 12px;line-height:1.3}' +
        '#edge-blokk p{margin:0 0 10px;line-height:1.55;font-size:1rem}' +
        '#edge-blokk ul{margin:8px 0 0 1.1em;padding:0;line-height:1.6}' +
        '@media (prefers-color-scheme:dark){#edge-blokk .eb-kartya{background:#13293A;color:#E8F0F6;border-color:#2A465C}}';
      document.head.appendChild(st);
      var doboz = document.createElement('div');
      doboz.id = 'edge-blokk';
      doboz.setAttribute('role', 'alert');
      var k = document.createElement('div');
      k.className = 'eb-kartya';
      var h = document.createElement('h1');
      h.textContent = 'Ez a felület Microsoft Edge-ben nem használható.';
      k.appendChild(h);
      var p1 = document.createElement('p');
      p1.textContent = 'Nyisd meg Chrome-ban vagy Firefoxban.';
      k.appendChild(p1);
      var p2 = document.createElement('p');
      p2.textContent = 'Miért? Az Edge beépített Copilot segítsége képernyőfotó alapján is válaszol, és számonkérésen ez csalásra ad lehetőséget. Ezért a tanulási felület és a számonkérés Edge-ben nem indul.';
      k.appendChild(p2);
      var p3 = document.createElement('p');
      p3.textContent = 'Hogyan tovább?';
      k.appendChild(p3);
      var ul = document.createElement('ul');
      ['Másold ki az oldal címét.', 'Nyisd meg Chrome-ban vagy Firefoxban.', 'Jelentkezz be ugyanazzal a fiókkal.'].forEach(function (s) {
        var li = document.createElement('li');
        li.textContent = s;
        ul.appendChild(li);
      });
      k.appendChild(ul);
      doboz.appendChild(k);
      document.body.appendChild(doboz);
    }
    if (document.body) { mutat(); }
    else { document.addEventListener('DOMContentLoaded', mutat); }
  }

  root.PitonEdge = { edgeE: edgeE, blokkol: blokkol };
  blokkol();
}(typeof window !== 'undefined' ? window : this));
