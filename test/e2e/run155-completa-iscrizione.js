// 13/12 (QA): iscrizione con email interrotta fra Authentication e il profilo (l'app chiusa a metà). Nel Firebase finto
// un account di Authentication senza users/<email>: entrando con email e password compare "Completa l'iscrizione"
// (stessa schermata di "Ultimo passo" di Google: nome, data di nascita, che tifoso sei) e dopo si entra nell'app;
// Annulla esce; REGISTRATI con la stessa email e la stessa password finisce l'iscrizione interrotta.
// Uso: node test/build-test.js && node test/e2e/run155-completa-iscrizione.js [filtro]
const { open, w, text, tapText, tapSel, login, skipTour, assert, run } = require('./helpers');

const SEED = { users: { 'a@b.it': { pw: 'x', uid: 'uid-a' }, 'zeta@b.it': { pw: 'zzzzzz12', uid: 'uid-z' } } };
const doc = (p, path) => p.evaluate(x => window.firebase.__fake.doc(x), path);
const authState = p => p.evaluate(() => window.firebase.__fake.authState());

run({
  async 'accesso senza profilo: "Completa l\'iscrizione", poi nome e data di nascita e si entra'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p, { email: 'zeta@b.it', pw: 'zzzzzz12' });
    const t1 = await text(p);
    const pane = await p.evaluate(() => { const e = document.querySelector('[data-social-finish]'); return e && e.getAttribute('data-social-finish'); });
    assert(pane === 'password', 'manca la schermata da completare: ' + pane + ' | ' + t1.slice(0, 200));
    assert(/Completa l'iscrizione/.test(t1) && /Manca qualche dato per finire l'iscrizione\./.test(t1) && !/Ultimo passo/.test(t1), 'titolo o riga: ' + t1.slice(0, 300));
    assert(!(await doc(p, 'users/zeta@b.it')), 'profilo minimo creato entrando');
    await p.screenshot({ path: '/tmp/bt/completa-iscrizione.png' });
    await tapSel(p, '[data-social-done]'); await w(p, 300);
    assert(/Compila tutti i campi/.test(await text(p)), 'senza nome non chiede di compilare');
    await p.fill('#socName', 'Zeta');
    await tapSel(p, '[data-social-done]'); await w(p, 300);
    assert(/data di nascita/i.test(await text(p)), 'senza data non chiede la data');
    await p.fill('#socBirth', '04/05/2000');
    await tapSel(p, '[data-fan-option="vivo"]'); await w(p, 150);
    await tapSel(p, '[data-social-done]'); await w(p, 1800);
    await skipTour(p);
    const d = await doc(p, 'users/zeta@b.it');
    const still = !!(await p.$('[data-login]'));
    await ctx.close();
    assert(d && d.name === 'Zeta' && d.uid === 'uid-z' && d.about.birthDate === '2000-05-04' && !d.via, 'profilo: ' + JSON.stringify(d));
    assert(!still, 'è ancora sulla schermata di accesso');
    assert(!errs.length, errs.join(' | '));
  },
  async 'Completa l\'iscrizione: Annulla torna all\'accesso e si esce'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p, { email: 'zeta@b.it', pw: 'zzzzzz12' });
    assert(await p.$('[data-social-finish="password"]'), 'manca la schermata da completare');
    await tapSel(p, '[data-social-cancel]'); await w(p, 400);
    const st = await authState(p), t = await text(p), d = await doc(p, 'users/zeta@b.it');
    await ctx.close();
    assert(st.current == null, 'sessione rimasta aperta');
    assert(!/Completa l'iscrizione/.test(t) && !!(t.match(/ACCEDI/)), 'non è tornato all\'accesso: ' + t.slice(0, 200));
    assert(!d, 'profilo creato annullando');
    assert(!errs.length, errs.join(' | '));
  },
  async 'Completa l\'iscrizione: la freccia verso l\'entrata non c\'è più, si esce con Annulla'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await login(p, { email: 'zeta@b.it', pw: 'zzzzzz12' });
    assert(await p.$('[data-social-finish="password"]') && !(await p.$('[data-login-door]')), 'manca la schermata da completare o resta la vecchia freccia');
    await tapSel(p, '[data-social-cancel]'); await w(p, 400);
    const st = await authState(p), d = await doc(p, 'users/zeta@b.it');
    await ctx.close();
    assert(st.current == null, 'sessione rimasta aperta');
    assert(!d, 'profilo creato uscendo');
    assert(!errs.length, errs.join(' | '));
  },
  async 'REGISTRATI con la stessa email e password: finisce l\'iscrizione interrotta e si entra'(b) {
    const { ctx, p, errs } = await open(b, { seed: SEED });
    await tapText(p, 'REGISTRATI', { exact: true }); await w(p, 300);
    await p.fill('#regName', 'Zeta'); await p.fill('#authEmail', 'zeta@b.it'); await p.fill('#authPw', 'zzzzzz12'); await p.fill('#regPw2', 'zzzzzz12');
    await p.fill('#regBirth', '15/06/2000');
    await tapSel(p, '[data-fan-option="vivo"]'); await w(p, 150);
    await tapText(p, 'CREA ACCOUNT', { exact: true }); await w(p, 1500);
    await skipTour(p);
    const d = await doc(p, 'users/zeta@b.it'), st = await authState(p), still = !!(await p.$('[data-login]'));
    await ctx.close();
    assert(d && d.name === 'Zeta' && d.uid === 'uid-z' && d.about.birthDate === '2000-06-15', 'profilo: ' + JSON.stringify(d));
    assert(st.users['zeta@b.it'].uid === 'uid-z' && st.current === 'zeta@b.it', 'account di Authentication: ' + JSON.stringify(st.users['zeta@b.it']));
    assert(!still, 'è ancora sulla schermata di accesso');
    assert(!errs.length, errs.join(' | '));
  },
});
