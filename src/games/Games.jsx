// Minigiochi del Garage (2/1/2027, Edoardo): si aprono a tutta pagina dal Garage. Un solo salvataggio per tutti
// (src/games/store.js), separato per account. Non danno punti Fanta.
import React, { useEffect, useMemo, useRef } from "react";
import { createStore } from "./store";
import CircuitChallenge from "./CircuitChallenge";
import Crossword from "./Crossword";
import LightsOut from "./LightsOut";
import { GAMES_CSS } from "./ui";

const PAGES = { circuit: CircuitChallenge, cross: Crossword, lights: LightsOut };

// cloud: la copia dell'account (o null, ospite); ready: i dati dell'account sono arrivati; onCloud: li manda all'account.
export default function Games({ game, who = null, cloud = null, ready = false, onCloud = null, onBack }) {
  const now = useRef(null); now.current = { cloud, onCloud };
  const store = useMemo(() => createStore({ who, initial: now.current.cloud, push: who ? d => now.current.onCloud && now.current.onCloud(d) : null }), [who]);
  useEffect(() => { if (ready) { store.absorb(now.current.cloud); store.send(); } }, [store, ready]);   // quello che l'account non ha ancora parte subito
  useEffect(() => {
    const f = () => store.flush(), vis = () => { if (document.hidden) f(); };
    window.addEventListener("pagehide", f); document.addEventListener("visibilitychange", vis);
    return () => { window.removeEventListener("pagehide", f); document.removeEventListener("visibilitychange", vis); setTimeout(f, 0); };   // dopo gli ultimi salvataggi dei giochi che si chiudono
  }, [store]);
  const Page = PAGES[game];
  return <div className="gm" data-games={game} data-swipe-own=""><style>{GAMES_CSS}</style><Page key={who || "ospite"} store={store} who={who} onBack={onBack} /></div>;
}
