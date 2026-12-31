/* PitonPont – szerveroldali tutor-végpont (Vercel serverless function, CommonJS).
   Csak akkor hívódik meg, ha a kliens be van állítva (window.PITON_TUTOR_API) ÉS a
   környezeti változók megvannak. Ha nincs kulcs, 503-at ad, és a kliens a helyi
   szókratészi motorral válaszol – így az oldal kulcs nélkül is működik.

   Környezeti változók:
     PITON_AI_KEY   – a szolgáltató API-kulcsa (szerveroldalon marad, soha ne kerüljön a kliensbe)
     PITON_AI_URL   – OpenAI-kompatibilis chat/completions végpont (alap: OpenAI)
     PITON_AI_MODEL – modellnév (alap: gpt-4o-mini)
*/
'use strict';

const tutor = require('../tutor.js');

const RATE_LIMIT = 10;            // kérés / perc / IP
const RATE_ABLAK_MS = 60000;
const rate = new Map();

function rateEngedely(ip) {
  const most = Date.now();
  const bejegyzes = rate.get(ip) || { count: 0, reset: most + RATE_ABLAK_MS };
  if (most > bejegyzes.reset) {
    bejegyzes.count = 0;
    bejegyzes.reset = most + RATE_ABLAK_MS;
  }
  bejegyzes.count += 1;
  rate.set(ip, bejegyzes);
  if (rate.size > 5000) {
    for (const [kulcs, ertek] of rate) {
      if (most > ertek.reset) { rate.delete(kulcs); }
    }
  }
  return bejegyzes.count <= RATE_LIMIT;
}

function valasz(res, status, adat) {
  res.statusCode = status;
  if (typeof res.setHeader === 'function') { res.setHeader('Content-Type', 'application/json; charset=utf-8'); }
  if (typeof res.json === 'function') { res.json(adat); return; }
  if (typeof res.end === 'function') { res.end(JSON.stringify(adat)); }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return valasz(res, 405, { hiba: 'Csak POST kérés engedélyezett.' });
  }
  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch (e) { body = null; }
  }
  if (!body || typeof body !== 'object') {
    return valasz(res, 400, { hiba: 'Hibás kérés: JSON szükséges.' });
  }
  const uzenet = String(body.uzenet || '').slice(0, 400).trim();
  const kontextus = String(body.kontextus || '').slice(0, tutor.LIMITEK.maxBemenet);
  const megoldas = String(body.megoldas || '').slice(0, 4000);
  if (!uzenet) { return valasz(res, 400, { hiba: 'Hiányzik a tanuló kérdése.' }); }
  if (!kontextus) { return valasz(res, 400, { hiba: 'Hiányzik a feladat kontextusa.' }); }

  const ip = String((req.headers && (req.headers['x-forwarded-for'] || req.headers['x-real-ip'])) || 'ismeretlen').split(',')[0].trim();
  if (!rateEngedely(ip)) {
    return valasz(res, 429, { hiba: 'Túl sok kérés. Próbáld újra egy perc múlva.', valasz: '' });
  }

  const kulcs = process.env.PITON_AI_KEY || '';
  if (!kulcs) {
    return valasz(res, 503, { hiba: 'A szerveroldali tutor nincs beállítva (PITON_AI_KEY hiányzik). A kliens a helyi motorral válaszol.', valasz: '' });
  }
  const url = process.env.PITON_AI_URL || 'https://api.openai.com/v1/chat/completions';
  const modell = process.env.PITON_AI_MODEL || 'gpt-4o-mini';

  const kezdo = Date.now();
  try {
    const valaszObj = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + kulcs },
      body: JSON.stringify({
        model: modell,
        temperature: 0.4,
        max_tokens: tutor.LIMITEK.maxKimenet,
        messages: [
          { role: 'system', content: tutor.SYSTEM_PROMPT },
          { role: 'user', content: 'Kontextus:\n' + kontextus + '\n\nA tanuló kérdése: ' + uzenet }
        ]
      })
    });
    if (!valaszObj.ok) {
      const hibaszoveg = (await valaszObj.text()).slice(0, 300);
      console.error(JSON.stringify({ esemeny: 'tutor-hiba', status: valaszObj.status, ms: Date.now() - kezdo }));
      return valasz(res, 502, { hiba: 'A nyelvi modell nem válaszolt (' + valaszObj.status + '). A kliens a helyi motorral válaszol.', valasz: '' });
    }
    const adat = await valaszObj.json();
    const nyers = adat && adat.choices && adat.choices[0] && adat.choices[0].message ? String(adat.choices[0].message.content || '') : '';
    const ell = tutor.ellenoriz(nyers, { megoldas: megoldas });
    const tokenek = (adat.usage && adat.usage.total_tokens) || tutor.becsultToken(nyers);
    console.log(JSON.stringify({
      esemeny: 'tutor-hivas', modell: modell, tokenek: tokenek, ms: Date.now() - kezdo,
      guard: ell.ok ? 'ok' : ell.okok.join(','), kontextusHossz: kontextus.length
    }));
    if (!ell.ok) {
      return valasz(res, 422, { hiba: 'A modell válasza nem felelt meg a szabályoknak.', valasz: '', tokenek: tokenek });
    }
    return valasz(res, 200, { valasz: ell.valasz, tokenek: tokenek });
  } catch (e) {
    console.error(JSON.stringify({ esemeny: 'tutor-kivetel', ms: Date.now() - kezdo }));
    return valasz(res, 502, { hiba: 'A tutor-végpont nem érhető el.', valasz: '' });
  }
};
