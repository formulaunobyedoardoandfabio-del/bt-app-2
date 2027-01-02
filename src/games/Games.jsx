// Minigiochi del Garage (2/1/2027, Edoardo): si aprono a tutta pagina dal Garage. Un solo salvataggio per tutti
// (src/games/store.js), separato per account. Non danno punti Fanta.
import React, { useEffect, useMemo } from "react";
import { createStore } from "./store";
import CircuitChallenge from "./CircuitChallenge";
import Crossword from "./Crossword";
import LightsOut from "./LightsOut";
import { GAMES_CSS } from "./ui";

const PAGES = { circuit: CircuitChallenge, cross: Crossword, lights: LightsOut };

export default function Games({ game, who = null, onBack }) {
  const store = useMemo(() => createStore({ who }), [who]);
  useEffect(() => { const f = () => store.flush(); window.addEventListener("pagehide", f); return () => { window.removeEventListener("pagehide", f); setTimeout(f, 0); }; }, [store]);   // dopo gli ultimi salvataggi dei giochi che si chiudono
  const Page = PAGES[game];
  return <div className="gm" data-games={game} data-swipe-own=""><style>{GAMES_CSS}</style><Page key={who || "ospite"} store={store} onBack={onBack} /></div>;
}
