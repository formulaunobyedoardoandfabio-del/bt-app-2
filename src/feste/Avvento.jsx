// Griglia dell'Avvento (1/12): la sorpresa del tema di Natale, dalla carta "NATALE" in cima alla Home. Fino a oggi la
// carta non aveva il tasto perché la schermata non c'era: la logica (src/logic/advent.js) e il trofeo sì.
// Design: docs/design/temi-feste.html (24 caselle come la griglia di partenza, due colonne sfalsate; oggi rossa col
// bordo d'oro, aperte verdi). Dentro: i fatti veri della stagione 2026 (vincitore e pole di ogni GP, record) presi dai
// dati dell'app. Una casella al giorno di dicembre (giorno di Roma); quelle passate si possono aprire anche dopo.
// Tutte e 24 aperte: trofeo segreto "Pole di Natale". Caricata con React.lazy (pezzo "avvento") e withBtData.
import React, { useMemo, useState } from "react";
import BtAdvent from "../logic/advent";
import { fx } from "../services/fx";
import { local } from "../services/firebase";
import { C, DRIVERS, F_BODY, F_HEAD, SubHeader, driverCode, nowMs, prefersReduced, useBack } from "../App";

const RED = "#D7263D", GOLD = "#F2C766", OPEN = "#12301F", SHUT = "#0D1F16";
const KEY = "bt-advent-2026";

export default function AvventoScreen({ weekend, races = [], onBack, onAllOpen }) {
  const facts = useMemo(() => {
    const nameOf = code => { const d = DRIVERS.find(x => driverCode(x) === code); return d ? d.full : code; };
    const gpOf = cid => { const r = races.find(x => x && x.circuitId === cid); return r ? r.name : cid; };
    return BtAdvent.adventFacts({ races: (weekend && weekend.races) || [], quali: (weekend && weekend.quali) || [], nameOf, gpOf });
  }, [weekend, races]);
  const upTo = BtAdvent.openableUpTo(nowMs());
  const [opened, setOpened] = useState(() => { const v = local.get(KEY); return Array.isArray(v) ? v.filter(n => Number.isInteger(n)) : []; });
  const [shown, setShown] = useState(null);
  useBack(shown != null, () => setShown(null));
  const open = n => {
    if (n > upTo) { fx.play("abort"); return; }
    fx.play(opened.includes(n) ? "tick" : "done");
    setShown(n);
    if (!opened.includes(n)) {
      const next = [...opened, n].sort((a, b) => a - b);
      setOpened(next); local.set(KEY, next);
      if (BtAdvent.allOpen(next) && onAllOpen) onAllOpen();
    }
  };
  const reduced = prefersReduced();
  return (
    <div data-advent="" style={{ height: "100%", display: "flex", flexDirection: "column", background: C.bg }}>
      <SubHeader title="GRIGLIA DELL'AVVENTO" onBack={onBack} />
      <div className="scrollcol" style={{ flex: 1, overflowY: "auto", padding: "0 18px 28px" }}>
        <p style={{ fontFamily: F_BODY, fontSize: 13, color: C.muted, lineHeight: 1.5, margin: "0 0 4px" }}>24 caselle come la griglia di partenza: una al giorno. Dentro, i fatti veri della stagione 2026.</p>
        <p data-advent-count="" style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 12, color: GOLD, margin: "0 0 14px", letterSpacing: .3 }}>
          {upTo ? `APERTE ${opened.length} SU 24 · OGGI CASELLA ${upTo}` : "SI APRE IL 1° DICEMBRE"}
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", columnGap: 18, rowGap: 10 }}>
          {Array.from({ length: 24 }, (_, i) => {
            const n = i + 1, isOpen = opened.includes(n), today = n === upTo, locked = n > upTo;
            return (
              <button key={n} className="press" data-advent-box={n} data-state={isOpen ? "open" : locked ? "locked" : "ready"} onClick={() => open(n)}
                aria-label={locked ? `Casella ${n}, si apre il ${n} dicembre` : `Casella ${n}${isOpen ? ", aperta" : ""}`}
                style={{ marginTop: i % 2 ? 22 : 0, height: 56, borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 14px",
                  background: today && !isOpen ? RED : isOpen ? OPEN : SHUT, border: `1.5px solid ${today ? GOLD : "rgba(255,255,255,.1)"}`, opacity: locked ? .55 : 1,
                  fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", color: "#fff", cursor: locked ? "default" : "pointer" }}>
                <span style={{ fontSize: 18 }}>P{n}</span>
                <span aria-hidden="true" style={{ fontSize: 12, color: isOpen ? "#7FD69B" : today ? GOLD : "rgba(255,255,255,.5)" }}>{isOpen ? "APERTA" : locked ? `${n} DIC` : "APRI"}</span>
              </button>
            );
          })}
        </div>
        <p style={{ fontFamily: F_BODY, fontSize: 11.5, color: C.dim, lineHeight: 1.5, margin: "18px 0 0" }}>Apri tutte le 24 caselle per il trofeo segreto.</p>
      </div>
      {shown != null && (
        <div data-advent-open={shown} role="dialog" aria-modal="true" aria-label={`Casella ${shown}`} onClick={e => { if (e.target === e.currentTarget) setShown(null); }}
          style={{ position: "absolute", inset: 0, zIndex: 700, background: "rgba(4,10,7,.72)", display: "flex", alignItems: "flex-end" }}>
          <div className={reduced ? "" : "adv-up"} style={{ width: "100%", background: "#0D1F16", borderTop: `2px solid ${GOLD}`, borderRadius: "24px 24px 0 0", padding: "20px 22px 26px" }}>
            <div style={{ fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 12, color: GOLD, letterSpacing: .5 }}>CASELLA {shown} · {shown} DICEMBRE</div>
            <p data-advent-fact="" style={{ fontFamily: F_BODY, fontSize: 16, color: "#fff", lineHeight: 1.5, margin: "10px 0 18px" }}>{facts[shown - 1]}</p>
            <button className="press" onClick={() => setShown(null)} style={{ width: "100%", padding: "14px 0", borderRadius: 14, background: RED, fontFamily: F_HEAD, fontWeight: 900, fontStyle: "italic", fontSize: 14, color: "#fff" }}>CHIUDI</button>
          </div>
        </div>
      )}
    </div>
  );
}
