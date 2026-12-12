// Pagamenti dell'app (1/11, src/services/billing.js): Google Play nell'APK (plugin @capgo/native-purchases finto), Stripe
// sul sito (la nostra funzione su Vercel finta). Uso: node test/unit/billing.test.js [filtro]
const assert = require('assert');
const { createBilling, PRODUCTS, BUY_MSG } = require('../../src/services/billing');

// Google Play finto. buy: 'ok' | 'cancel' | 'pending' | 'error'; owned: abbonamenti attivi sul telefono.
function fakePlay({ supported = true, buy = 'ok', owned = [], noProducts = false } = {}) {
  const calls = [];
  const P = {
    isBillingSupported: async () => { calls.push(['isBillingSupported']); return { isBillingSupported: supported }; },
    getProducts: async o => {
      calls.push(['getProducts', o]);
      if (noProducts) return { products: [] };
      return o.productType === 'subs'
        ? { products: [{ identifier: 'premium_stagione', planIdentifier: 'stagione', offerId: 'prova', offerToken: 'tok-offerta', priceString: '6,00 €' }, { identifier: 'premium_stagione', planIdentifier: 'stagione', offerId: null, offerToken: 'tok-base', priceString: '6,00 €' }] }
        : { products: [{ identifier: 'caffe', priceString: '2,00 €' }] };
    },
    purchaseProduct: async o => {
      calls.push(['purchaseProduct', o]);
      if (buy === 'cancel') throw Object.assign(new Error('User cancelled the purchase'), { code: 'USER_CANCELED' });
      if (buy === 'error') throw new Error('Billing service unavailable');
      return { transactionId: 'GPA.1', orderId: 'GPA.1', purchaseToken: 'ptok-1', productIdentifier: o.productIdentifier, purchaseState: buy === 'pending' ? 'PENDING' : 'PURCHASED' };
    },
    getPurchases: async o => { calls.push(['getPurchases', o]); return { purchases: owned }; },
    manageSubscriptions: async () => { calls.push(['manageSubscriptions']); },
  };
  P.calls = calls;
  return P;
}
const fakeApi = (reply = { ok: true, url: 'https://checkout.stripe.com/c/pay/cs_1' }, status = 200) => {
  const calls = [];
  const fetchImpl = async (url, opt) => { calls.push({ url, body: JSON.parse(opt.body) }); if (reply === 'offline') throw new Error('rete'); return { ok: status === 200, status, json: async () => reply }; };
  return { calls, fetchImpl };
};

let pass = 0, fail = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);

t('7/11 Mensile: solo se nella Play Console c\'è il piano base "mese"; si compra quello, sul sito plan "month"', async () => {
  const P = fakePlay();
  const get = P.getProducts;
  P.getProducts = async o => { const r = await get(o); return o.productType === 'subs' ? { products: [...r.products, { identifier: 'premium_stagione', planIdentifier: 'mese', priceString: '0,99 €' }] } : r; };
  const B = createBilling({ plugin: () => P, native: () => true });
  assert.strictEqual((await B.prices()).premiumMonth, '0,99 €');
  await B.buy('premium', { token: 'aid-1', plan: 'month' });
  const buy = P.calls.find(c => c[0] === 'purchaseProduct')[1];
  assert.strictEqual(buy.planIdentifier, 'mese');
  const none = createBilling({ plugin: () => fakePlay(), native: () => true });
  assert.strictEqual((await none.prices()).premiumMonth, undefined, 'senza piano "mese" niente Mensile');
  assert.strictEqual((await none.buy('premium', { plan: 'month' })).reason, 'product', 'senza piano "mese" non si compra la Stagione al suo posto');
  const api = fakeApi(), W = createBilling({ fetchImpl: api.fetchImpl, go: () => {} });
  await W.buy('premium', { email: 'a@b.it', plan: 'month' });
  assert.strictEqual(api.calls[0].body.plan, 'month');
});

t('APK: Premium con Google Play, piano base "stagione" (non l\'offerta), token dell\'account mai l\'email', async () => {
  // 12/12: il Premium solo col sì del server (api/play-verify.js), che conferma l'acquisto a Google (niente conferma dal telefono)
  const P = fakePlay(), api = fakeApi({ ok: true, premium: true, until: 1790000000000, plan: 'stagione' });
  const B = createBilling({ plugin: () => P, native: () => true, fetchImpl: api.fetchImpl });
  assert.strictEqual(B.where(), 'play');
  const r = await B.buy('premium', { email: 'a@b.it', token: 'aid-123', idToken: 'id-tok' });
  assert.deepStrictEqual(r, { ok: true, via: 'play', token: 'ptok-1', orderId: 'GPA.1' });
  const buy = P.calls.find(c => c[0] === 'purchaseProduct')[1];
  assert.deepStrictEqual(buy, { productIdentifier: 'premium_stagione', productType: 'subs', planIdentifier: 'stagione', offerToken: 'tok-base', autoAcknowledgePurchases: false, appAccountToken: 'aid-123' });
  assert.ok(!api.calls.some(c => /stripe/.test(c.url)), 'nell\'APK mai Stripe');
  assert.deepStrictEqual(api.calls.map(c => [c.url, c.body]), [['https://bt-app-2.vercel.app/api/play-verify', { idToken: 'id-tok', purchaseToken: 'ptok-1', productId: 'premium_stagione' }]]);
  assert.ok(!JSON.stringify(api.calls).includes('a@b.it'), 'mai l\'email: il server la prende dal gettone');
});

t('12/12 APK: pagato ma il server non conferma → niente Premium (verify / owned / failed / pending)', async () => {
  const buyWith = async (reply, status, extra = {}) => {
    const api = fakeApi(reply, status);
    return createBilling({ plugin: () => fakePlay(), native: () => true, fetchImpl: api.fetchImpl }).buy('premium', { token: 'aid', idToken: 'id-tok', ...extra });
  };
  assert.deepStrictEqual(await buyWith({ ok: false, reason: 'config' }, 503), { ok: false, reason: 'verify' }, 'server non configurato: si riprova all\'apertura');
  assert.deepStrictEqual(await buyWith('offline'), { ok: false, reason: 'verify' }, 'senza rete');
  assert.deepStrictEqual(await buyWith({ ok: true, premium: true }, 200, { idToken: null }), { ok: false, reason: 'verify' }, 'senza gettone dell\'accesso');
  assert.deepStrictEqual(await buyWith({ ok: false, reason: 'owned' }, 409), { ok: false, reason: 'owned' });
  assert.deepStrictEqual(await buyWith({ ok: false, reason: 'pending' }, 200), { ok: false, reason: 'pending' });
  assert.deepStrictEqual(await buyWith({ ok: false, reason: 'expired' }, 200), { ok: false, reason: 'failed' });
  assert.deepStrictEqual(await buyWith({ ok: true, premium: false }, 200), { ok: false, reason: 'failed' }, 'un sì senza Premium non vale');
  for (const k of ['verify', 'owned']) assert.ok(BUY_MSG[k] && !BUY_MSG[k].includes('—'), 'manca il messaggio ' + k);
});

t('12/12 APK all\'apertura: gli acquisti del telefono vanno al server (anche quelli rimasti a metà); il caffè si consuma', async () => {
  const owned = [
    { productIdentifier: 'premium_stagione', purchaseState: 'PURCHASED', purchaseToken: 'sub-tok', isAcknowledged: false },
    { productIdentifier: 'premium_stagione', purchaseState: 'PENDING', purchaseToken: 'attesa-tok' },
    { productIdentifier: 'premium_stagione', purchaseState: 'PURCHASED' },
    { productIdentifier: 'altro', purchaseState: 'PURCHASED', purchaseToken: 'x-tok' },
  ];
  const coffee = [{ productIdentifier: 'caffe', purchaseState: '1', purchaseToken: 'caffe-tok' }];
  const P = fakePlay();
  P.getPurchases = async o => { P.calls.push(['getPurchases', o]); return { purchases: o.productType === 'subs' ? owned : coffee }; };
  P.consumePurchase = async o => { P.calls.push(['consumePurchase', o]); };
  const calls = [];
  const fetchImpl = async (url, opt) => { const b = JSON.parse(opt.body); calls.push(b); return { ok: true, status: 200, json: async () => (b.productId === 'premium_stagione' ? { ok: true, premium: true, until: 1 } : { ok: true, premium: false }) }; };
  const B = createBilling({ plugin: () => P, native: () => true, fetchImpl });
  assert.deepStrictEqual(await B.sync('id-tok'), { premium: true, sent: 2 });
  assert.deepStrictEqual(calls, [{ idToken: 'id-tok', purchaseToken: 'sub-tok', productId: 'premium_stagione' }, { idToken: 'id-tok', purchaseToken: 'caffe-tok', productId: 'caffe' }], 'in attesa, senza token o di altri prodotti: no');
  assert.deepStrictEqual(P.calls.filter(c => c[0] === 'consumePurchase').map(c => c[1]), [{ purchaseToken: 'caffe-tok' }]);
  // server spento: niente Premium, nessun errore; senza gettone o sul sito niente chiamate
  const off = createBilling({ plugin: () => P, native: () => true, fetchImpl: async () => ({ ok: false, status: 503, json: async () => ({ ok: false, reason: 'config' }) }) });
  assert.deepStrictEqual(await off.sync('id-tok'), { premium: false, sent: 2 });
  assert.deepStrictEqual(await B.sync(null), { premium: false, sent: 0 });
  assert.deepStrictEqual(await createBilling({ plugin: () => null }).sync('id-tok'), { premium: false, sent: 0 });
});

t('APK: caffè con Google Play, da consumare (si può offrire di nuovo)', async () => {
  const P = fakePlay();
  const B = createBilling({ plugin: () => P, native: () => true });
  const r = await B.buy('coffee', {});
  assert.strictEqual(r.ok, true);
  assert.deepStrictEqual(P.calls.find(c => c[0] === 'purchaseProduct')[1], { productIdentifier: 'caffe', productType: 'inapp', isConsumable: true });
});

t('APK: annullato, in attesa, prodotto non creato, telefono senza Google Play', async () => {
  assert.strictEqual((await createBilling({ plugin: () => fakePlay({ buy: 'cancel' }) }).buy('premium')).reason, 'cancelled');
  assert.strictEqual((await createBilling({ plugin: () => fakePlay({ buy: 'pending' }) }).buy('premium')).reason, 'pending');
  assert.strictEqual((await createBilling({ plugin: () => fakePlay({ noProducts: true }) }).buy('premium')).reason, 'product');
  assert.strictEqual((await createBilling({ plugin: () => fakePlay({ supported: false }) }).buy('coffee')).reason, 'unsupported');
  assert.strictEqual((await createBilling({ plugin: () => fakePlay({ buy: 'error' }) }).buy('coffee')).reason, 'product');
  const api = fakeApi();
  const noPlugin = createBilling({ plugin: () => null, native: () => true, fetchImpl: api.fetchImpl });
  assert.strictEqual(noPlugin.where(), null);
  assert.strictEqual((await noPlugin.buy('premium', { email: 'a@b.it' })).reason, 'unsupported');
  assert.strictEqual(api.calls.length, 0, 'APK senza plugin: mai Stripe');
  for (const k of ['cancelled', 'pending', 'unsupported', 'product', 'config', 'offline', 'email', 'failed']) assert.ok(BUY_MSG[k], 'manca il messaggio ' + k);
});

t('APK: abbonamento attivo sul telefono (all\'apertura), prezzi veri di Google Play, disdetta', async () => {
  const on = fakePlay({ owned: [{ productIdentifier: 'premium_stagione', purchaseState: 'PURCHASED' }] });
  assert.strictEqual(await createBilling({ plugin: () => on }).playActive(), true);
  assert.strictEqual(await createBilling({ plugin: () => fakePlay({ owned: [{ productIdentifier: 'premium_stagione', purchaseState: 'PENDING' }] }) }).playActive(), false);
  assert.strictEqual(await createBilling({ plugin: () => fakePlay() }).playActive(), false);
  assert.strictEqual(await createBilling({ plugin: () => null }).playActive(), null, 'sul sito non si sa');
  assert.deepStrictEqual(await createBilling({ plugin: () => on }).prices(), { premium: '6,00 €', coffee: '2,00 €' });
  assert.strictEqual(await createBilling({ plugin: () => on }).manage(), true);
  assert.ok(on.calls.some(c => c[0] === 'manageSubscriptions'));
});

t('sito: Stripe con la nostra funzione, poi la pagina di pagamento; errori spiegati', async () => {
  const api = fakeApi(), opened = [];
  const B = createBilling({ plugin: () => null, native: () => false, fetchImpl: api.fetchImpl, go: u => opened.push(u) });
  assert.strictEqual(B.where(), 'stripe');
  assert.deepStrictEqual(await B.buy('premium', { email: 'a@b.it', token: 'x' }), { ok: true, via: 'stripe', redirect: true });
  assert.deepStrictEqual(api.calls[0], { url: 'https://bt-app-2.vercel.app/api/stripe-checkout', body: { kind: 'premium', email: 'a@b.it' } });
  assert.deepStrictEqual(opened, ['https://checkout.stripe.com/c/pay/cs_1']);
  const cfg = createBilling({ fetchImpl: fakeApi({ ok: false, reason: 'config' }, 503).fetchImpl, go: u => opened.push(u) });
  assert.strictEqual((await cfg.buy('coffee')).reason, 'config');
  const off = createBilling({ fetchImpl: fakeApi('offline').fetchImpl, go: u => opened.push(u) });
  assert.strictEqual((await off.buy('coffee')).reason, 'offline');
  assert.strictEqual(opened.length, 1);
  assert.strictEqual(PRODUCTS.premium.id, 'premium_stagione');
});

t('sconto della festa: offerta di Google Play con lo stesso nome (prezzo e acquisto), senza offerta il prezzo pieno', async () => {
  const P = fakePlay();
  const getP = P.getProducts;
  P.getProducts = async o => { const r = await getP(o); if (o.productType === 'subs') r.products.push({ identifier: 'premium_stagione', planIdentifier: 'stagione', offerId: 'blackfriday', offerToken: 'tok-bf', priceString: '3,00 €' }); return r; };
  const B = createBilling({ plugin: () => P });
  assert.deepStrictEqual((await B.prices('blackfriday')).sale, { id: 'blackfriday', price: '3,00 €' });
  assert.strictEqual((await B.prices('natale')).sale, undefined, 'senza offerta di Natale niente sconto');
  await B.buy('premium', { sale: 'blackfriday' });
  assert.strictEqual(P.calls.filter(c => c[0] === 'purchaseProduct').pop()[1].offerToken, 'tok-bf');
  const api = fakeApi();
  await createBilling({ fetchImpl: api.fetchImpl, go: () => {} }).buy('premium', { email: 'a@b.it', sale: 'natale' });
  assert.strictEqual(api.calls[0].body.sale, 'natale', 'sul sito lo sconto va alla funzione di Stripe');
});

(async () => {
  const filter = process.argv[2] ? new RegExp(process.argv[2], 'i') : null;
  for (const [name, fn] of tests) {
    if (filter && !filter.test(name)) continue;
    try { await fn(); pass++; console.log('PASS  ' + name); }
    catch (e) { fail++; console.log('FAIL  ' + name + '\n      → ' + String(e.message).split('\n')[0].slice(0, 300)); }
  }
  console.log(`\n${pass} passati, ${fail} falliti`);
  process.exit(fail ? 1 : 0);
})();
