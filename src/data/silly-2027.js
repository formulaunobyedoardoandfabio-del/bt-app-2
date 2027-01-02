// Mercato piloti 2027 com'è finito (controllato il 2/1/2027): i sedili che a ottobre erano aperti. Valgono dal giorno `at`;
// un comunicato registrato dal Pannello Admin per lo stesso sedile vale di più.
// Fonti: RACER 15/10/2026 (Câmara), grandprixpicks.com (Racing Bulls 12/11, Bearman 26/11), RacingNews365 e
// grandepremio.com (griglia completa dal 26/11). Mercedes non ha mai fatto un comunicato: `note` lo dice.
const day = s => Date.parse(s + "T12:00:00Z");
const MERCEDES = "Mercedes non ha fatto un comunicato: vale la griglia 2027 completa dal 26/11/2026.";
const NEWS = {
  ocon: { driver: "altro", name: "Rafael Câmara", at: day("2026-10-15") },
  lawson: { driver: "lawson", at: day("2026-11-12") },
  lindblad: { driver: "lindblad", at: day("2026-11-12") },
  bearman: { driver: "bearman", at: day("2026-11-26") },
  russell: { driver: "russell", at: day("2026-11-26"), note: MERCEDES },
  antonelli: { driver: "antonelli", at: day("2026-11-26"), note: MERCEDES },
};
const sillyNews = now => Object.fromEntries(Object.entries(NEWS).filter(([, o]) => o.at <= now));
module.exports = { sillyNews };
