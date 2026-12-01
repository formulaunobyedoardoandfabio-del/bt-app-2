// 25/11 (Edoardo): codice promo 123456 "solo per i nuovi account, una volta sola su quel dispositivo" (anche nel
// terminale); "Mantieni il mio F1 Pass" che tiene dentro dopo aver disinstallato l'app; sconto del Premium comandato
// da Firebase e visibile nell'app (-50%). Server e logica: test/unit/f1pass-promo.test.js, test/unit/sale.test.js.
// Uso: node test/build-test.js && node test/e2e/run140-f1pass-promo-sconto.js [filtro]
const { open, w, tapSel, login, openAdmin, assert, run } = require('./helpers');

const DEV = '0123456789abcdef';
// APK finto: l'ID del telefono (BtIcon.deviceId) e Google Play con un'offerta "sconto50" del piano Stagione.
const APK = `(() => {
  window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {
    BtIcon: { deviceId: async () => ({ id: '${DEV}' }), available: async () => ({ ids: ['classica'], current: 'classica', pending: null }), set: async () => ({ ok: true }) },
    NativePurchases: {
      isBillingSupported: () => Promise.resolve({ isBillingSupported: true }),
      getProducts: o => Promise.resolve({ products: o.productType === 'subs'
        ? [{ identifier: 'premium_stagione', planIdentifier: 'stagione', offerId: null, priceString: '5,99 €' },
           { identifier: 'premium_stagione', planIdentifier: 'stagione', offerId: 'sconto50', priceString: '2,99 €' }]
        : [{ identifier: 'caffe', priceString: '1,99 €' }] }),
      getPurchases: () => Promise.resolve({ purchases: [] }),
    },
  } };
})();`;
// Il server (Vercel) finto: registra le chiamate e risponde come api/f1pass.js e api/promo.js. Va in open(b, { routes })
// così c'è già quando l'app parte (l'accesso col F1 Pass si prova all'avvio).
function fakeServer({ login = { ok: false, reason: 'none' }, promo = { ok: true, days: 7 } } = {}) {
  const calls = [];
  const reply = (path, answer) => async r => {
    const b = JSON.parse(r.request().postData() || '{}'); calls.push({ path, ...b });
    await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(answer(b)) });
  };
  return { calls, routes: {
    'https://bt-app-2.vercel.app/api/f1pass': reply('f1pass', b => (b.action === 'login' ? login : { ok: true })),
    'https://bt-app-2.vercel.app/api/promo': reply('promo', () => promo),
  } };
}
const NOW = Date.parse('2026-10-07T10:00:00Z');   // l'orologio di serie delle prove
const NEW_USER = { 'a@b.it': { pw: 'x', uid: 'uid-a', created: NOW - 2 * 864e5 } };
const OPEN_CODE = { 'shared/bt-promo': { codes: [{ code: '123456', to: 'nuovi', days: 7, fresh: 7, at: NOW - 864e5 }] } };

run({
  async 'sito: niente casella F1 Pass; APK: casella accesa e dopo ACCEDI il server lega il telefono all\'account'(b) {
    const web = await open(b);
    await w(web.p, 600);
    const onWeb = await web.p.evaluate(() => !!document.querySelector('[data-f1pass]'));
    await web.ctx.close();
    const S = fakeServer(), calls = S.calls;
    const { ctx, p, errs } = await open(b, { init: APK, routes: S.routes });
    await w(p, 800);
    const box = await p.evaluate(() => { const e = document.querySelector('[data-f1pass]'); return e ? { on: e.getAttribute('data-f1pass'), text: e.innerText } : null; });
    await login(p); await w(p, 1200);
    await ctx.close();
    assert(!onWeb, 'sul sito la casella non c\'è');
    assert(box && box.on === 'on' && /Mantieni il mio F1 Pass/.test(box.text) && !/—/.test(box.text), 'casella nell\'APK: ' + JSON.stringify(box));
    const save = calls.find(c => c.action === 'save');
    assert(save && save.device === DEV && save.idToken === 'fake-id-uid-a', 'salvataggio sul server: ' + JSON.stringify(calls));
    assert(!errs.length, errs.join(' | '));
  },

  async 'APK reinstallato con F1 Pass: si rientra da soli senza password'(b) {
    const S = fakeServer({ login: { ok: true, token: 'custom-uid-a' } }), calls = S.calls;
    const { ctx, p, errs } = await open(b, { init: APK, routes: S.routes });
    await w(p, 2200);
    const inApp = await p.evaluate(() => !!document.querySelector('[aria-label="Profilo"]') && !document.querySelector('[data-login]'));
    await ctx.close();
    assert(calls.some(c => c.action === 'login' && c.device === DEV), 'chiede al server: ' + JSON.stringify(calls));
    assert(inApp, 'dentro l\'app senza schermata di accesso');
    assert(!errs.length, errs.join(' | '));
  },

  async 'codice 123456 dei nuovi account scritto nel terminale: chiede il sì al server e dà le Funzioni Pro'(b) {
    const S = fakeServer(), calls = S.calls;
    const { ctx, p, errs } = await open(b, { init: APK, routes: S.routes, seed: { users: NEW_USER, addDocs: OPEN_CODE } });
    await login(p); await w(p, 800);
    await tapSel(p, '[aria-label="Profilo"]'); await w(p, 500);
    await p.$eval('[data-hack-open]', e => e.scrollIntoView({ block: 'center' }));
    await tapSel(p, '[data-hack-open]'); await w(p, 1800);
    await p.fill('[data-hack-input]', '123456'); await p.press('[data-hack-input]', 'Enter'); await w(p, 1500);
    const said = await p.evaluate(() => (document.querySelector('[data-hack-term]') || {}).innerText || '');
    const promo = await p.evaluate(() => ((window.firebase.__fake.doc('users/a@b.it') || {}).app2 || {}).promo || null);
    await ctx.close();
    const c = calls.find(x => x.path === 'promo');
    assert(c && c.code === '123456' && c.device === DEV && c.idToken === 'fake-id-uid-a', 'chiamata al server: ' + JSON.stringify(calls));
    assert(/CODICE PROMO ACCETTATO/.test(said) && /7 giorni di Funzioni Pro/.test(said), 'terminale: ' + said.slice(-300));
    assert(promo && promo.used.includes('123456') && promo.until > 0, 'Funzioni Pro nell\'account: ' + JSON.stringify(promo));
    assert(!errs.length, errs.join(' | '));
  },

  async 'codice dei nuovi account già usato su questo telefono: il server dice no e niente Funzioni Pro'(b) {
    const S = fakeServer({ promo: { ok: false, reason: 'dispositivo' } });
    const { ctx, p, errs } = await open(b, { init: APK, routes: S.routes, seed: { users: NEW_USER, addDocs: OPEN_CODE } });
    await login(p); await w(p, 800);
    await tapSel(p, '[aria-label="Profilo"]'); await w(p, 500);
    await p.$eval('[data-hack-open]', e => e.scrollIntoView({ block: 'center' }));
    await tapSel(p, '[data-hack-open]'); await w(p, 1800);
    await p.fill('[data-hack-input]', '123456'); await p.press('[data-hack-input]', 'Enter'); await w(p, 1500);
    const said = await p.evaluate(() => (document.querySelector('[data-hack-term]') || {}).innerText || '');
    const promo = await p.evaluate(() => ((window.firebase.__fake.doc('users/a@b.it') || {}).app2 || {}).promo || null);
    await ctx.close();
    assert(/già stato usato su questo telefono/.test(said), 'terminale: ' + said.slice(-300));
    assert(!promo || !(promo.used || []).includes('123456'), 'nessuna Funzione Pro: ' + JSON.stringify(promo));
    assert(!errs.length, errs.join(' | '));
  },

  async 'admin: codice per tutti i nuovi account e sconto del Premium salvati su Firebase'(b) {
    const S = fakeServer();
    const { ctx, p, errs } = await open(b, { init: APK, routes: S.routes });
    await login(p); await w(p, 600);
    await openAdmin(p, 'PROMO'); await w(p, 500);
    await tapSel(p, '[data-promo-mode="nuovi"]'); await w(p, 200);
    const noEmail = await p.evaluate(() => !document.querySelector('[data-promo-email]'));
    await p.fill('[data-promo-new]', '123456'); await p.fill('[data-promo-days]', '7'); await p.fill('[data-promo-fresh]', '7');
    await tapSel(p, '[data-promo-create]'); await w(p, 900);
    const codes = await p.evaluate(() => (window.firebase.__fake.doc('shared/bt-promo') || {}).codes || []);
    await p.fill('[data-sale-offer]', 'sconto50'); await p.fill('[data-sale-name]', 'di Natale'); await p.fill('[data-sale-pct]', '40');
    await tapSel(p, '[data-sale-save]'); await w(p, 900);
    const sale = await p.evaluate(() => window.firebase.__fake.doc('shared/bt-sconto'));
    const status = await p.evaluate(() => (document.querySelector('[data-sale-msg]') || {}).innerText || '');
    await ctx.close();
    assert(noEmail, 'con TUTTI I NUOVI ACCOUNT non serve l\'email');
    assert(codes.some(c => c.code === '123456' && c.to === 'nuovi' && c.days === 7 && c.fresh === 7), 'su Firebase: ' + JSON.stringify(codes));
    assert(sale && sale.on === true && sale.offer === 'sconto50' && sale.pct === 40 && sale.name === 'di Natale', 'sconto su Firebase: ' + JSON.stringify(sale) + ' / ' + status);
    assert(!errs.length, errs.join(' | '));
  },

  async 'Premium: con lo sconto acceso e l\'offerta su Google Play "Sconto di Natale −50%" e il prezzo di Play'(b) {
    const S = fakeServer();
    const SALE = { 'shared/bt-sconto': { on: true, offer: 'sconto50', name: 'di Natale', pct: 40, until: 0 } };
    const { ctx, p, errs } = await open(b, { init: APK, routes: S.routes, seed: { addDocs: SALE } });
    await login(p); await w(p, 900);
    await tapSel(p, '[data-premium-chip="off"]'); await w(p, 900);
    const shown = await p.evaluate(() => { const e = document.querySelector('[data-sale]'); return e ? { id: e.getAttribute('data-sale'), text: e.innerText } : null; });
    // 1/12: sopra al prezzo "SCONTO −50%", il prezzo pieno barrato e quello scontato; anche nel tasto
    const look = await p.evaluate(() => {
      const q = s => document.querySelector(s); const b = q('[data-sale-badge]'), f = q('[data-sale-full]'), pr = q('[data-sale-price]');
      return { badge: b && b.textContent, full: f && f.textContent, struck: f && getComputedStyle(f).textDecorationLine, price: pr && pr.innerText, above: b && pr ? b.getBoundingClientRect().bottom <= [...pr.children].pop().getBoundingClientRect().top + 1 : false };
    });
    await (await p.$('[data-season-plan]')).screenshot({ path: '/tmp/bt/premium-sconto.png' }).catch(() => {});
    await ctx.close();
    // La percentuale scritta è quella vera dei prezzi di Play (5,99 → 2,99 = 50%), non il 40 scritto a mano.
    assert(shown && shown.id === 'sconto50' && /Sconto di Natale −50%/.test(shown.text) && /2,99/.test(shown.text), 'nel Premium: ' + JSON.stringify(shown));
    assert(look.badge === 'SCONTO −50%' && /5,99/.test(look.full) && /line-through/.test(look.struck) && /2,99 € il primo anno/.test(look.price) && look.above, 'aspetto dello sconto: ' + JSON.stringify(look));
    assert(!errs.length, errs.join(' | '));
  },

  async 'Premium: sconto acceso ma l\'offerta non c\'è su Google Play: nessuno sconto mostrato'(b) {
    const S = fakeServer();
    const SALE = { 'shared/bt-sconto': { on: true, offer: 'nonesiste', name: 'finto', pct: 70, until: 0 } };
    const { ctx, p, errs } = await open(b, { init: APK, routes: S.routes, seed: { addDocs: SALE } });
    await login(p); await w(p, 900);
    await tapSel(p, '[data-premium-chip="off"]'); await w(p, 900);
    const shown = await p.evaluate(() => !!document.querySelector('[data-sale]'));
    await ctx.close();
    assert(!shown, 'niente sconto che Google non applica');
    assert(!errs.length, errs.join(' | '));
  },
});
