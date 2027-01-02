// Il terminale del Box in un posto solo (13/12, Edoardo: Enzo "esattamente uguale" al terminale, solo per gli admin):
// cosa succede quando si invia una riga (codici, comandi, righe di risposta, conteggio dei codici sbagliati e blocco di
// 30 secondi). Lo usano sia HackTerminal (src/App.jsx) sia Enzo (src/ui/guida.jsx, modalità terminale), così il
// comportamento è uguale per costruzione: stessi codici, stesse risposte, stessi effetti, stesso blocco (salvato sul
// telefono, quindi condiviso). Le cose che cambiano da un chiamante all'altro (dove scrivere le righe, come aprire il
// pannello) arrivano da fuori: env (cose dell'app, una volta) e d / io (a ogni riga).
//
// env: { SecretCodes, fx, errLog, BtPromo, PROMO_WHY, adminCode, nowMs, getGuard(), setGuard(g) }
// d:   { isAdmin, unlocks, custom, onToggle, onAdmin, onTour, onDemoRace, onPublish, onReset, onNotify, onEmergency, onPromo }
// io:  { say([[testo, tono]...]), setState(s), shake(), setVideo(bool), opening: { current }, guard(g) }
// tono: "cmd" | "ok" | "red" | "dim". Ritorna false se la riga è vuota (o se sta già aprendo qualcosa): non si cancella.

function createTerminal(env) {
  const { SecretCodes, fx, errLog, BtPromo, PROMO_WHY, adminCode, nowMs } = env;
  const promoBusy = { current: false };   // codice promo scritto nel terminale, risposta in arrivo

  function run(raw, d, io) {
    if (io.opening.current) return false;
    const guard = env.getGuard();
    const now = nowMs(), typed = SecretCodes.norm(raw);
    const r = SecretCodes.check(raw, { adminCode, isAdmin: !!d.isAdmin, guard, now, custom: d.custom || [] });
    if (r.kind === "empty") return false;
    const keepGuard = g => { env.setGuard(g); if (io.guard) io.guard(g); };
    const echo = ["> " + "*".repeat(Math.min(typed.length, 12)), "cmd"];
    if (r.kind === "locked") {
      io.setState("locked"); fx.buzz("error");
      io.say([echo, ["FIREWALL ATTIVO: riprova tra " + Math.ceil(r.ms / 1000) + " s", "red"]]);
      return true;
    }
    // 25/11 (Edoardo: "metti sul terminale un codice promo"): 6 cifre che non sono un codice del terminale si provano
    // come codice promo (lo stesso di Profilo, Codice promo). Un codice promo che non esiste conta come sbagliato.
    if (r.kind === "denied" && d.onPromo && BtPromo.CODE_RE.test(typed) && !promoBusy.current) {
      promoBusy.current = true;
      io.say([echo, ["controllo del codice promo...", "dim"]]);
      Promise.resolve(d.onPromo(typed)).then(res => res, () => ({ ok: false, why: "rete" })).then(res => {
        promoBusy.current = false;
        if (res && res.ok) {
          keepGuard(SecretCodes.afterTry(env.getGuard(), true, nowMs()));
          io.setState("granted"); fx.play("go"); fx.buzz("success");
          io.say([["CODICE PROMO ACCETTATO", "ok"], [`${res.days} ${res.days === 1 ? "giorno" : "giorni"} di Funzioni Pro`, "ok"]]);
          return;
        }
        const why = (res && res.why) || "rete";
        if (why !== "nessuno") { io.setState("idle"); fx.buzz("error"); io.say([[PROMO_WHY[why] || PROMO_WHY.rete, "red"]]); return; }
        const g = SecretCodes.afterTry(env.getGuard(), false, nowMs());
        keepGuard(g);
        io.setState(g.until > nowMs() ? "locked" : "denied"); fx.play("abort"); fx.buzz("error");
        io.say([["ACCESSO NEGATO: codice non riconosciuto", "red"]]);
      });
      return true;
    }
    if (r.kind === "denied") {
      const g = SecretCodes.afterTry(guard, false, now);
      keepGuard(g);
      const left = SecretCodes.MAX_FAILS - g.fails;
      io.setState(g.until > now ? "locked" : "denied");
      io.shake();
      fx.play("abort"); fx.buzz("error");
      io.say([echo, ["ACCESSO NEGATO: codice non riconosciuto", "red"], g.until > now ? ["FIREWALL ATTIVO: terminale chiuso per 30 s", "red"] : ["tentativi prima del firewall: " + left, "dim"]]);
      return true;
    }
    keepGuard(SecretCodes.afterTry(guard, true, now));
    if (r.kind === "admin") {
      io.opening.current = true;
      io.setState("granted"); fx.play("go"); fx.buzz("success");
      io.say([echo, ["ACCESSO CONSENTITO", "ok"], ["apertura del pannello admin...", "dim"]]);
      setTimeout(d.onAdmin, 1100);
      return true;
    }
    const runAction = id => {
      if (id === "video") io.setVideo(true);
      if (id === "tour" && d.onTour) { io.opening.current = true; setTimeout(d.onTour, 700); }
      if (id === "demo" && d.onDemoRace) { io.opening.current = true; setTimeout(d.onDemoRace, 700); }
      // 15/11: codici 04-08
      if (id === "publish" && d.onPublish) { io.opening.current = true; setTimeout(d.onPublish, 700); }
      if (id === "reset" && d.onReset) setTimeout(d.onReset, 900);
      if (id === "notify" && d.onNotify) d.onNotify();
      if (id === "errors") {
        const L = errLog.list().slice(-12);
        io.say(L.length ? L.map(x => [`${new Date(x.at).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })} ${x.kind.toUpperCase()}${x.n > 1 ? " x" + x.n : ""}: ${x.msg}`, "dim"]) : [["nessun errore registrato su questo telefono", "ok"]]);
      }
      if (id === "emergency" && d.onEmergency) d.onEmergency().then(on => io.say([[on ? "MANUTENZIONE ACCESA: gli utenti vedono la schermata di manutenzione" : "MANUTENZIONE SPENTA: l'app è di nuovo aperta a tutti", on ? "red" : "ok"]]), () => io.say([["salvataggio non riuscito: riprova", "red"]]));
    };
    if (r.kind === "admin-only") {   // 15/11: 04, 06, 08 solo per l'admin
      io.setState("denied"); fx.buzz("error");
      io.say([echo, ["CODICE RISERVATO ALL'ADMIN", "red"]]);
      return true;
    }
    if (r.kind === "action") {
      const act = SecretCodes.actionOf(r.id);
      io.setState("granted"); fx.play("done"); fx.buzz("success");
      io.say([echo, ["ESEGUITO: " + act.title.toUpperCase(), "ok"], [act.say, "dim"]]);
      runAction(r.id);
      return true;
    }
    // 15/11: codice aggiunto dall'admin nel Pannello: il suo titolo, il suo messaggio e al massimo un'azione di serie
    if (r.kind === "custom") {
      io.setState("granted"); fx.play("done"); fx.buzz("success");
      io.say([echo, ["CODICE ACCETTATO: " + r.title.toUpperCase(), "ok"], ...(r.say ? [[r.say, "dim"]] : [])]);
      if (r.action) runAction(r.action);
      return true;
    }
    const u = SecretCodes.unlockOf(r.id), turningOn = !(d.unlocks || []).includes(r.id);
    d.onToggle(r.id);
    io.setState("granted"); fx.play(turningOn ? "done" : "tick"); fx.buzz("success");
    io.say([echo, [turningOn ? "SBLOCCATO: " + u.title.toUpperCase() : "BLOCCATO DI NUOVO: " + u.title.toUpperCase(), "ok"], [turningOn ? u.on : u.off, "dim"]]);
    return true;
  }
  // Vero se la riga è esattamente un codice del terminale (di serie, dell'admin o aggiunto nel Pannello): serve a Enzo per
  // sapere se una riga di un admin è un codice. Non guarda il blocco (con il blocco attivo run risponde "FIREWALL") né il promo.
  function isCode(raw, d) {
    const r = SecretCodes.check(raw, { adminCode, isAdmin: !!(d && d.isAdmin), guard: null, now: nowMs(), custom: (d && d.custom) || [] });
    return r.kind !== "empty" && r.kind !== "denied";
  }
  return { run, isCode };
}

module.exports = { createTerminal };
