// 30/11 (Edoardo: "metti la possibilità di accedere con Google, con GitHub"). Sul sito (popup di Firebase, qui
// finto con window.__btSocialNext): tasti nella schermata di accesso, prima volta con "Ultimo passo" (nome, data di
// nascita, che tifoso sei), account già esistente con la stessa email, annullato, eliminazione dell'account
// confermata con Google. Nell'APK senza il plugin nativo i tasti non compaiono.
// Uso: node test/e2e/run142-google-github.js [filtro]
const { open, w, text, tapSel, tapText, skipTour, assert, run } = require('./helpers');

const pick = (p, who) => p.evaluate(v => { window.__btSocialNext = v; }, who);

run({
  async 'Google, prima volta: Ultimo passo con nome e data di nascita, poi dentro'(b) {
    const { ctx, p } = await open(b);
    await pick(p, { 'google.com': { email: 'gio@gmail.com', name: 'Gio Rossi' } });
    const btns = await p.evaluate(() => [...document.querySelectorAll('[data-social]')].map(e => e.getAttribute('data-social')));
    assert(btns.join(',') === 'google.com,github.com', 'tasti Google e GitHub: ' + btns);
    await p.screenshot({ path: '/tmp/bt/social-login.png' });
    await tapSel(p, '[data-social="google.com"]'); await w(p, 600);
    const t1 = await text(p);
    assert(/Ultimo passo/.test(t1) && /gio@gmail\.com/.test(t1), 'manca "Ultimo passo": ' + t1.slice(0, 200));
    assert((await p.inputValue('#socName')) === 'Gio Rossi', 'nome da Google');
    await p.screenshot({ path: '/tmp/bt/social-finish.png' });
    await tapSel(p, '[data-social-done]'); await w(p, 300);
    assert(/data di nascita/i.test(await text(p)), 'senza data chiede la data');
    await p.fill('#socName', 'Gio');
    await p.fill('#socBirth', '04/05/2000');
    await tapSel(p, '[data-fan-option="vivo"]'); await w(p, 150);
    await tapSel(p, '[data-social-done]'); await w(p, 1800);
    await skipTour(p);
    const doc = await p.evaluate(() => window.firebase.__fake.doc('users/gio@gmail.com'));
    assert(doc && doc.name === 'Gio' && doc.via === 'google.com' && doc.about.birthDate === '2000-05-04', 'profilo: ' + JSON.stringify(doc));
    assert(!(await p.$('[data-login]')), 'è ancora sulla schermata di accesso');
    // eliminazione: niente password, conferma con Google
    await tapSel(p, '[aria-label="Profilo"]'); await w(p, 600);
    await tapText(p, 'Elimina account'); await w(p, 300);
    assert(await p.$('[data-del-social="google.com"]') && !(await p.$('#delPw')), 'chiede la password a un account Google');
    await tapText(p, 'ELIMINA DEFINITIVAMENTE'); await require('./helpers').waitDeleteWindow(p, 1200);
    const gone = await p.evaluate(() => window.firebase.__fake.doc('users/gio@gmail.com'));
    await ctx.close();
    assert(gone === undefined || gone === null, 'profilo non eliminato');
  },
  async 'Google con l\'email di un account esistente: entra nel suo profilo'(b) {
    const { ctx, p } = await open(b);
    await pick(p, { 'google.com': { email: 'a@b.it', name: 'Altro Nome' } });
    await tapSel(p, '[data-social="google.com"]'); await w(p, 1800);
    await skipTour(p);
    const doc = await p.evaluate(() => window.firebase.__fake.doc('users/a@b.it'));
    const t = await text(p);
    await ctx.close();
    assert(!/Ultimo passo/.test(t), 'chiede di nuovo il profilo');
    assert(doc && doc.name !== 'Altro Nome', 'profilo sovrascritto');
  },
  async 'annullato e GitHub senza email: resta sulla schermata, col messaggio giusto'(b) {
    const { ctx, p } = await open(b);
    await pick(p, { 'google.com': { cancel: true }, 'github.com': { email: '', name: 'anon' } });
    await tapSel(p, '[data-social="google.com"]'); await w(p, 500);
    const t1 = await text(p);
    await tapSel(p, '[data-social="github.com"]'); await w(p, 600);
    const t2 = await text(p);
    await ctx.close();
    assert(!/annullato/i.test(t1) && !/Errore/.test(t1), 'annullato: niente messaggio di errore');
    assert(/email/i.test(t2) && /GitHub/.test(t2), 'GitHub senza email: ' + t2.slice(0, 300));
  },
  async 'Ultimo passo: Annulla torna alla schermata di accesso e si esce'(b) {
    const { ctx, p } = await open(b);
    await pick(p, { 'github.com': { email: 'gh@x.it', name: 'gh' } });
    await tapSel(p, '[data-social="github.com"]'); await w(p, 600);
    await tapSel(p, '[data-social-cancel]'); await w(p, 400);
    const st = await p.evaluate(() => window.firebase.__fake.authState().current);
    const t = await text(p);
    await ctx.close();
    assert(st == null, 'sessione rimasta aperta');
    assert(/Bentornato/.test(t) && !/Ultimo passo/.test(t), 'non è tornato all\'accesso');
  },
  async 'APK senza il plugin nativo: niente tasti Google e GitHub'(b) {
    const { ctx, p } = await open(b, { capacitor: () => { window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins: {} }; } });
    const n = await p.evaluate(() => document.querySelectorAll('[data-social]').length);
    await ctx.close();
    assert(n === 0, 'tasti visibili senza plugin: ' + n);
  },
});
