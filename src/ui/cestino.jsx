// 27/12, designs "Sector 4: Cestino animato" (Pagina che finisce nel cestino, Notizie: scorri per nascondere): i pezzi
// disegnati in comune. La pallina di carta accartocciata, il cestino col coperchio che si apre e la freccia di Annulla.
// Le animazioni sono in src/cestino.css (solo transform e opacity); con "Rimuovi animazioni" chi le usa salta alla fine.
import React from "react";
import "../cestino.css";

export const reducedMotion = () => { try { return !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch (e) { return false; } };

// La pagina accartocciata (dal design): poligoni grigi con due pieghe rosse. accent: il colore della piega piccola.
export function PaperBall({ size = 120, accent = "#a3101c", style, className }) {
  return (
    <svg aria-hidden="true" className={className} width={size} height={size} viewBox="0 0 120 120" style={style}>
      <polygon points="60,6 92,18 112,48 106,84 80,110 44,112 14,90 8,54 24,20" fill="#2a2a31" />
      <polygon points="60,6 92,18 66,46" fill="#3b3b44" />
      <polygon points="92,18 112,48 66,46" fill="#24242a" />
      <polygon points="112,48 106,84 66,46" fill="#34343c" />
      <polygon points="106,84 80,110 66,46" fill="#1d1d22" />
      <polygon points="80,110 44,112 66,46" fill="#2e2e36" />
      <polygon points="44,112 14,90 66,46" fill="#3f3f48" />
      <polygon points="14,90 8,54 66,46" fill="#26262c" />
      <polygon points="8,54 24,20 66,46" fill="#45454f" />
      <polygon points="24,20 60,6 66,46" fill="#30303a" />
      <polygon points="38,30 58,22 54,44" fill={accent} />
      <polygon points="70,60 96,66 82,88" fill="#8a0d17" />
    </svg>
  );
}

// Il foglio quasi accartocciato: la sagoma dell'ultimo fotogramma del design (lì era un clip-path, qui un disegno che
// compare mentre il foglio vero sparisce, così si anima solo l'opacità).
export function PaperCrumple({ fill = "#141418", className, style }) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 100 100" preserveAspectRatio="none" style={style}>
      <polygon points="17.5,30.2 34.2,27.5 50,23 65.5,27.9 82.5,30.2 89.5,37.5 97.8,45 86.6,51.9 82.5,59.8 66.2,62.8 50,67 34.3,62.3 18.1,59.6 11.7,52.2 2.6,45 13,38" fill={fill} stroke="#2f2f36" strokeWidth=".6" />
      <path d="M20 34L48 52L80 33M30 60L52 40L70 61M12 45L90 46" fill="none" stroke="rgba(0,0,0,.45)" strokeWidth=".8" />
    </svg>
  );
}

// Cestino (24 px) col coperchio che si apre: lid = animazione CSS del coperchio.
export function BinGlyph({ lid = "none", color = "currentColor" }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ overflow: "visible" }}>
      <g style={{ transformOrigin: "18px 6px", transformBox: "view-box", animation: lid }}><path d="M4 7h16M9 7V4h6v3" /></g>
      <path d="M6 7l1 13h10l1-13M10 11v6M14 11v6" />
    </svg>
  );
}

export function UndoGlyph({ size = 24, sw = 2 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 14L4 9l5-5" /><path d="M4 9h10a6 6 0 0 1 0 12h-3" /></svg>;
}
