/* PitonPont – B/R8 csomag: egyszeri pulzálás és odometer számgördülés.
   A mozgást a styles.css .piton-pulz és .psz-* szabályai adják; csökkentett mozgásnál azonnali. */
(function () {
  'use strict';

  function pulz(el) {
    if (!el || !el.classList) { return; }
    el.classList.remove('piton-pulz');
    /* Újrakényszerítjük az animációt, ha a művelet gyorsan ismétlődik. */
    void el.offsetWidth;
    el.classList.add('piton-pulz');
  }

  /* Odometer: csak a megváltozó számjegyek gördülnek, a többi helyben marad.
     Csökkentett mozgásnál, régi böngészőnél vagy az első megjelenéskor azonnal a végérték látszik. */
  function szamGorul(el, veg, opciok) {
    if (!el) { return; }
    var szoveg = String(veg);
    var ido = (opciok && opciok.ido) || 700;
    var lassitott = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (lassitott || typeof window.requestAnimationFrame !== 'function') {
      el.textContent = szoveg;
      el.setAttribute('data-psz-ertek', szoveg);
      return;
    }
    var regi = el.getAttribute('data-psz-ertek');
    var regiJegyek = regi !== null ? regi.split('') : [];
    var hossz = szoveg.length;
    var jegyek = szoveg.split('');
    el.textContent = '';
    el.classList.add('psz');
    el.setAttribute('data-psz-ertek', szoveg);

    var gorulok = [];
    jegyek.forEach(function (ch, i) {
      if (!/\d/.test(ch)) { el.appendChild(document.createTextNode(ch)); return; }
      var regiCh = i < regiJegyek.length ? regiJegyek[i] : '';
      var regiSzamjegy = /\d/.test(regiCh) ? regiCh : '';
      var oszlop = document.createElement('span');
      oszlop.className = 'psz-jegy';
      var also = document.createElement('span');
      also.className = 'psz-szam psz-regi';
      /* A régi számjegyet a CSS ::before jeleníti meg (attr), így a DOM szövege
         már a gördülés közben is a végérték – a felolvasó is ezt mondja. */
      also.setAttribute('data-psz-regi', regiSzamjegy || ch);
      var felso = document.createElement('span');
      felso.className = 'psz-szam psz-uj';
      felso.textContent = ch;
      oszlop.appendChild(also);
      oszlop.appendChild(felso);
      if (regiSzamjegy && regiSzamjegy !== ch) {
        /* A változó számjegyek gördülnek, jobbról balra kissé eltolva. */
        oszlop.style.setProperty('--psz-k', ((hossz - 1 - i) * 40) + 'ms');
        gorulok.push(oszlop);
      } else if (!regiSzamjegy) {
        /* Első megjelenés: 0-tól gördül a végértékre. */
        also.setAttribute('data-psz-regi', '0');
        if (ch !== '0') {
          oszlop.style.setProperty('--psz-k', ((hossz - 1 - i) * 40) + 'ms');
          gorulok.push(oszlop);
        }
      } else {
        oszlop.classList.add('is-all');
      }
      el.appendChild(oszlop);
    });
    el.style.setProperty('--psz-ido', ido + 'ms');
    if (!gorulok.length) { return; }
    var azonosito = (el._pszId || 0) + 1;
    el._pszId = azonosito;
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        gorulok.forEach(function (o) { o.classList.add('is-gorul'); });
      });
    });
    /* A gördülés végén a számjegy-oszlopok helyére a tiszta végérték kerül. */
    window.setTimeout(function () {
      if (el._pszId !== azonosito) { return; }
      el.textContent = szoveg;
      el.classList.remove('psz');
    }, ido + hossz * 40 + 120);
  }

  window.pitonPulz = pulz;
  window.pitonSzam = szamGorul;
})();
