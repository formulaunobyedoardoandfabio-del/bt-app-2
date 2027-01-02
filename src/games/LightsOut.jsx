// Lights Out: schermate. Regole, tempi e statistiche in src/games/lights.js.
import React, { useEffect, useReducer, useRef, useState } from "react";
import { fx } from "../services/fx";
import { Icon, memoFmt, useBack } from "../App";
import L from "./lights";
import { Confirm, SaveState, Sheet, Top, whereSaved } from "./ui";

const ms = v => (v == null ? "–" : v + " ms");
const pct = v => (v == null ? "–" : String(v).replace(".", ",") + "%");
const falls = n => (n === 1 ? "1 falsa partenza" : n + " false partenze");
const early = l => l.filter(v => v == null).length;
const HEAD = { ready: ["Pronto?", "Tocca per far partire le luci."], lights: ["Aspetta lo spegnimento", "Le luci si stanno accendendo. Non toccare ancora."], hold: ["Aspetta lo spegnimento", "Tutte e cinque le luci sono accese."], go: ["Via!", "Tocca adesso."], result: ["Tempo", "Il tuo tempo di reazione."], early: ["Partenza anticipata", "Hai toccato troppo presto: il tentativo è consumato, senza tempo."], done: ["Sessione completata", "Ecco il tuo risultato."] };

// Il tasto per andare avanti compare proprio sotto il dito che ha appena fermato il tempo: quel dito, alzandosi, lo
// premerebbe e il risultato sparirebbe subito. Conta solo una pressione nuova, iniziata dopo READ_MS dalla comparsa.
const READ_MS = 600;
function Next({ onGo, children }) {
  const born = useRef(performance.now()), press = useRef(null);
  return <button type="button" className="b1" data-lo-next="" onPointerDown={() => { press.current = performance.now(); }} onClick={e => { if (!e.detail || (press.current == null ? performance.now() : press.current) - born.current > READ_MS) onGo(); }}>{children}</button>;
}

// Una sessione di tentativi: fa andare le luci e misura il tocco. `send` manda gli eventi alla macchina a stati.
function Track({ s, send, record, name }) {
  const sref = useRef(s); sref.current = s;
  useEffect(() => {
    if (s.phase === "lights") { const t = setTimeout(() => { send({ type: "light" }); fx.play("tick"); }, L.LIGHT_MS); return () => clearTimeout(t); }
    if (s.phase === "hold") {
      let raf = 0;   // il tempo parte nel fotogramma in cui le luci si spengono
      const t = setTimeout(() => { raf = requestAnimationFrame(() => send({ type: "out", at: performance.now() })); }, L.holdMs());
      return () => { clearTimeout(t); cancelAnimationFrame(raf); };
    }
    return undefined;
  }, [s.phase, s.on]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { const h = () => { if (document.hidden) send({ type: "abort" }); }; document.addEventListener("visibilitychange", h); return () => document.removeEventListener("visibilitychange", h); }, []);   // eslint-disable-line react-hooks/exhaustive-deps
  const running = ["lights", "hold", "go"].includes(s.phase), last = s.list[s.list.length - 1], n = Math.min(s.tries, s.list.length + (s.phase === "ready" || running ? 1 : 0));
  const tap = () => { const at = performance.now(), was = sref.current; if (!["lights", "hold", "go"].includes(was.phase)) return; send({ type: "tap", at }); fx.buzz(was.phase === "go" ? "select" : "error"); };
  const key = e => { if ((e.key === "Enter" || e.key === " ") && running) { e.preventDefault(); if (!e.repeat) tap(); } };
  const [h, sub] = HEAD[s.phase], best = L.best(s.list);
  return <div className="body scrollcol" data-lo-phase={s.phase} data-lo-count={s.list.length}>
    {name && <h2 style={{ textAlign: "center" }} data-lo-name="">{name}</h2>}
    <div className="card" style={{ textAlign: "center" }}>
      <div className="lights" role="img" aria-label={`${s.on} luci rosse accese su 5`}>{[0, 1, 2, 3, 4].map(i => <i key={i} className={i < s.on ? "on" : ""} />)}</div>
      <div role="status"><h2 style={{ fontSize: 22 }}>{h}</h2><p>{sub}</p></div>
      {s.phase === "result" && <div data-lo-ms={last} style={{ marginTop: 8, fontSize: 42, fontWeight: 900 }}>{last} ms</div>}
      {s.phase === "done" && <div data-lo-best={best == null ? "" : best} style={{ marginTop: 8, fontSize: best == null ? 24 : 42, fontWeight: 900 }}>{best == null ? "Nessun tempo valido" : best + " ms"}</div>}
    </div>
    {(s.phase === "ready" || running) && <button type="button" data-lo-pad="" className={"pad " + (s.phase === "ready" ? "" : s.phase === "go" ? "go" : "wait")} onPointerDown={tap} onKeyDown={key} onClick={() => { if (s.phase === "ready") send({ type: "start" }); }}>{s.phase === "ready" ? "TOCCA PER INIZIARE" : s.phase === "go" ? "TOCCA!" : "ATTENDI"}</button>}
    {(s.phase === "result" || s.phase === "early") && <Next key={s.list.length} onGo={() => send({ type: "next" })}>{s.list.length < s.tries ? "Prossimo tentativo" : "Vedi il risultato"}</Next>}
    <div className="card grid2">
      <div className="kpi" style={{ padding: 0 }}><span>Tentativo</span><b>{n}/{s.tries}</b></div>
      <div className="kpi" style={{ padding: 0 }}><span>Migliore sessione</span><b data-lo-session="">{ms(best)}</b></div>
      {record !== undefined && <div className="kpi" style={{ padding: 0 }}><span>Record personale</span><b>{ms(record)}</b></div>}
      <div className="kpi" style={{ padding: 0 }}>{s.phase === "done" ? <><span>Media</span><b>{ms(L.mean(s.list))}</b></> : <><span>Ultimo tempo</span><b data-lo-last="">{last === null ? "Falsa partenza" : ms(last)}</b></>}</div>
    </div>
  </div>;
}

function Solo({ record, store, onSave, onBack }) {
  const [s, send] = useReducer(L.step, null, () => L.session(L.TRIES.solo));
  const [ask, setAsk] = useState(false), saved = useRef(false);
  useEffect(() => { if (s.phase === "done" && !saved.current) { saved.current = true; onSave({ mode: "solo", list: s.list }); } }, [s.phase]);   // eslint-disable-line react-hooks/exhaustive-deps
  const back = () => { if (s.phase !== "done" && s.list.length) { send({ type: "abort" }); setAsk(true); } else onBack(); };
  useBack(!ask, back);
  return <>
    <Top title="Solo" onBack={back} />
    <Track s={s} send={send} record={record} />
    {s.phase === "done" && <div className="stack" style={{ padding: "0 16px 16px" }}><button type="button" className="b1" data-lo-home="" onClick={onBack}>Fatto</button><SaveState store={store} /></div>}
    {ask && <Confirm title="Uscire dalla sessione?" text="I tentativi fatti finora non si salvano." yes="Esci" onYes={onBack} onClose={() => setAsk(false)} />}
  </>;
}

function Outcome({ names, lists }) {
  const v = L.verdict(lists), who = v.winner == null ? null : names[v.winner];
  const title = who ? "Vincitore: " + who : v.why === "tie" ? "Pareggio" : "Nessun vincitore";
  const text = { best: `${who} ha il tempo più basso.`, only: `${who} vince perché è l'unico giocatore con un tempo valido.`, tie: "Avete fatto lo stesso tempo migliore.", none: "Nessuno dei due ha un tempo valido: sono tutte false partenze." }[v.why];
  return <div data-lo-verdict={v.why} data-lo-winner={v.winner == null ? "" : v.winner}>
    <h2 style={{ fontSize: 22, color: "var(--a)" }}>{title}</h2><p>{text}</p>
    {names.map((n, i) => { const b = L.best(lists[i]), one = lists[i].indexOf(b); return (
      <div key={i} data-lo-player={i} style={{ marginTop: 14, paddingTop: 14, borderTop: "1px solid var(--line)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}><b style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere", fontSize: 17 }}>{n}</b>{v.winner === i && <Icon name="trophy" size={18} color="#E5B82A" />}</div>
        <div style={{ fontSize: 16, fontWeight: 700 }}>{b == null ? "Nessun tempo valido" : "Migliore: " + b + " ms"}</div>
        <p style={{ fontSize: 14 }}>Media: {ms(L.mean(lists[i]))}, {falls(early(lists[i]))}</p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "2px 12px", fontSize: 14, color: "var(--muted)" }}>{lists[i].map((t, k) => <span key={k} style={b != null && k === one ? { color: "var(--a)", fontWeight: 700 } : undefined}>{t == null ? "Falsa partenza" : t + " ms"}</span>)}</div>
      </div>
    ); })}
  </div>;
}

function Vs({ store, onSave, onBack }) {
  const [names, setNames] = useState(["", ""]), [me, setMe] = useState(null), [shown, setShown] = useState(false);
  const [v, send] = useReducer((s, e) => (e.type === "new" ? L.newVs(e.names, e.me) : e.type === "reset" ? null : L.vsStep(s, e)), null);
  const [ask, setAsk] = useState(false), saved = useRef(false);
  const chk = L.checkSetup({ names, me }), err = shown ? chk.err : {};
  useEffect(() => {
    if (!v) { saved.current = false; return; }
    if (v.phase === "over" && !saved.current) { saved.current = true; onSave({ mode: "vs", names: v.names, me: v.me, a: v.runs[0].list, b: v.runs[1].list }); }
  }, [v && v.phase]);   // eslint-disable-line react-hooks/exhaustive-deps
  const back = () => { if (v && v.phase !== "over") { send({ type: "abort" }); setAsk(true); } else onBack(); };
  useBack(!ask, back);
  const i = v && v.phase === "p1" ? 1 : 0, run = v && v.runs[i], msg = k => err[k] && <span role="alert" style={{ display: "block", marginTop: 4, fontSize: 14, color: "#FF8A80" }}>{err[k]}</span>;
  return <>
    <Top title="VS" onBack={back} />
    {!v ? (
      <form className="body scrollcol" data-lo-setup="" noValidate onSubmit={e => { e.preventDefault(); if (!chk.ok) { setShown(true); return; } send({ type: "new", names: chk.names, me }); }}>
        <p>Due giocatori, un telefono solo: {L.TRIES.vs} tentativi a testa. Vince il singolo tempo valido più basso.</p>
        {[0, 1].map(k => <label key={k} style={{ fontSize: 14 }}>Giocatore {k + 1}<input className="in" data-lo-input={k} autoComplete="off" maxLength={L.NAME_MAX} value={names[k]} onChange={e => setNames(a => a.map((x, j) => (j === k ? e.target.value : x)))} style={{ marginTop: 6 }} /><span style={{ display: "block", marginTop: 4, textAlign: "right", fontSize: 13, color: "var(--muted)" }}>{names[k].length}/{L.NAME_MAX}</span>{msg("name" + k)}</label>)}
        <div role="radiogroup" aria-label="Tu sei"><div style={{ fontSize: 14, marginBottom: 6 }}>Tu sei</div>
          <div className="stack">{[[0, names[0].trim() || "Giocatore 1"], [1, names[1].trim() || "Giocatore 2"], ["none", "Sto solo organizzando"]].map(([k, t]) => <button key={k} type="button" role="radio" aria-checked={me === k ? "true" : "false"} data-lo-me={k} className="b2" onClick={() => setMe(k)} style={{ textAlign: "left", fontWeight: 600, ...(me === k ? { borderColor: "var(--a)", color: "var(--a)" } : {}) }}>{t}</button>)}</div>{msg("me")}
        </div>
        <p style={{ fontSize: 14 }}>Nelle tue statistiche vanno solo i tuoi tentativi. Se organizzi e basta, non cambia niente.</p>
        <button type="submit" className="b1" data-lo-go="">Inizia</button>
      </form>
    ) : v.phase === "pass" ? (
      <div className="body" data-lo-pass="" style={{ justifyContent: "center", textAlign: "center" }}><h2 style={{ fontSize: 24, overflowWrap: "anywhere" }}>Passa il dispositivo a {v.names[1]}</h2><p>Il risultato di {v.names[0]} resta nascosto fino alla fine.</p><button type="button" className="b1" data-lo-ready="" onClick={() => send({ type: "ready" })}>Sono {v.names[1]}, pronto</button></div>
    ) : v.phase === "over" ? (
      <div className="body scrollcol"><div className="card"><Outcome names={v.names} lists={v.runs.map(r => r.list)} /></div><button type="button" className="b1" data-lo-again="" onClick={() => send({ type: "reset" })}>Nuovo incontro</button><button type="button" className="b2" onClick={onBack}>Fatto</button><SaveState store={store} /></div>
    ) : <>
      <Track key={v.phase} s={run} send={send} name={v.names[i]} />
      {run.phase === "done" && <div style={{ padding: "0 16px 16px" }}><button type="button" className="b1" data-lo-handover="" onClick={() => send({ type: "pass" })}>{i === 0 ? "Passa il dispositivo" : "Vedi chi ha vinto"}</button></div>}
    </>}
    {ask && <Confirm title="Uscire dall'incontro?" text="L'incontro non finito non si salva." yes="Esci" onYes={onBack} onClose={() => setAsk(false)} />}
  </>;
}

function History({ list, onRemove, onBack }) {
  const [del, setDel] = useState(null), [open, setOpen] = useState(null);
  const when = at => memoFmt("it-IT", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(at));
  return <>
    <Top title="Risultati precedenti" onBack={onBack} />
    <div className="body scrollcol" data-lo-history={list.length}>
      <p style={{ fontSize: 14 }}>Le tue statistiche nascono da questi risultati: eliminandone uno si ricalcolano.</p>
      {!list.length && <div className="card"><p>Ancora nessun risultato.</p></div>}
      {list.map(r => { const v = r.mode === "vs" ? L.verdict([r.a, r.b]) : null; return (
        <div key={r.id} className="card" data-lo-rec={r.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "12px 12px 12px 16px" }}>
          <button type="button" onClick={() => setOpen(r)} style={{ flex: 1, minWidth: 0, minHeight: 44, padding: 0, border: 0, background: "none", textAlign: "left" }}>
            <b style={{ display: "block", fontSize: 16, overflowWrap: "anywhere" }}>{r.mode === "solo" ? "Solo: " + (L.best(r.list) == null ? "nessun tempo valido" : L.best(r.list) + " ms") : r.names.join(" contro ")}</b>
            <small style={{ fontSize: 13, color: "var(--muted)" }}>{when(r.at)}{v ? ", " + (v.winner != null ? "vince " + r.names[v.winner] : v.why === "tie" ? "pareggio" : "nessun vincitore") : ""}</small>
          </button>
          <button type="button" className="ib" data-lo-del={r.id} aria-label={"Elimina il risultato del " + when(r.at)} onClick={() => setDel(r)}><Icon name="close" size={16} /></button>
        </div>
      ); })}
    </div>
    {open && <Sheet title={open.mode === "solo" ? "Sessione Solo" : "Incontro VS"} onClose={() => setOpen(null)}>{open.mode === "vs" ? <Outcome names={open.names} lists={[open.a, open.b]} /> : <p>{open.list.map(t => (t == null ? "Falsa partenza" : t + " ms")).join(", ")}</p>}<button type="button" className="b2" onClick={() => setOpen(null)}>Chiudi</button></Sheet>}
    {del && <Confirm title="Eliminare il risultato?" text="Non si può recuperare." yes="Elimina" onYes={() => { onRemove(del.id); setDel(null); }} onClose={() => setDel(null)} />}
  </>;
}

export default function LightsOut({ store, who, onBack }) {
  const [list, setList] = useState(() => store.get("lights") || []);
  const [page, setPage] = useState("hub"), [open, setOpen] = useState(null);   // pagina: hub | solo | vs | history; foglio: mode | help
  const first = useRef(true), home = () => setPage("hub");
  useEffect(() => { if (first.current) { first.current = false; return; } store.set("lights", list); }, [list]);   // eslint-disable-line react-hooks/exhaustive-deps
  useBack(page === "history", home);
  const save = r => setList(a => { const at = Date.now(); return L.add(a, { id: at.toString(36) + a.length, at, ...r }); });
  const s = L.stats(list);
  if (page === "solo") return <Solo record={s.best} store={store} onSave={save} onBack={home} />;
  if (page === "vs") return <Vs store={store} onSave={save} onBack={home} />;
  if (page === "history") return <History list={list} onRemove={id => { store.set("gone", [...(store.get("gone") || []), id]); setList(a => L.remove(a, id)); }} onBack={home} />;
  const pick = p => { setOpen(null); setPage(p); };
  return <>
    <Top title="Lights Out" onBack={onBack} right={<button type="button" className="lk" onClick={() => setOpen("help")}>Aiuto</button>} />
    <div className="body scrollcol" data-lo-hub="">
      <h2>Le tue statistiche</h2>
      <div className="grid2" data-lo-stats="">{[["best", ms(s.best), "Record personale"], ["avg", ms(s.avg), "Media"], ["early", pct(s.early), "False partenze"], ["fast", pct(s.fast), "Sotto i 250 ms"]].map(([k, v, t]) => <div key={k} className="card kpi" data-lo-stat={k}><b>{v}</b><span>{t}</span></div>)}</div>
      <button type="button" className="b1" data-lo-start="" onClick={() => setOpen("mode")}>Inizia una nuova partita</button>
      <button type="button" className="b2" data-lo-old="" onClick={() => setPage("history")}>Risultati precedenti</button>
      <SaveState store={store} />
    </div>
    {open === "mode" && <Sheet title="Come vuoi giocare?" onClose={() => setOpen(null)}><div>
      <button type="button" className="rowb" data-lo-mode="solo" onClick={() => pick("solo")}><span>Solo<small>{L.TRIES.solo} tentativi, contro il tuo record</small></span><i>Gioca</i></button>
      <button type="button" className="rowb" data-lo-mode="vs" onClick={() => pick("vs")}><span>VS<small>In due sullo stesso telefono, {L.TRIES.vs} tentativi a testa</small></span><i>Gioca</i></button></div></Sheet>}
    {open === "help" && <Sheet title="Cos'è Lights Out?" onClose={() => setOpen(null)}>
      <p>Un gioco sui tempi di reazione, come alla partenza di una gara.</p>
      <p><b style={{ color: "var(--text)" }}>Aspetta lo spegnimento.</b> Le cinque luci si accendono una alla volta. Tocca solo quando si spengono tutte.</p>
      <p><b style={{ color: "var(--text)" }}>Reagisci.</b> Il tempo è in millisecondi: più è basso, meglio è.</p>
      <p><b style={{ color: "var(--text)" }}>Niente false partenze.</b> Un tocco in anticipo consuma il tentativo. Vale anche sotto i {L.MIN_MS} ms: nessuno reagisce così in fretta, è stato tirato a caso.</p>
      <p>{whereSaved(who)}</p>
      <button type="button" className="b1" onClick={() => setOpen(null)}>Ho capito</button></Sheet>}
  </>;
}
