// Cartes autonomes de l'onglet moon (2026-12-04) : la poussière du rover d'Apollo 16, une par animation et le graphe des g.
// Textes : src/i18n/<langue>/moon-cards.json ; {{clé}} = valeur de dustValues (src/tabs/moon/lrvdust.js).
import { dustValues } from "../../tabs/moon/lrvdust.js";

const V = (lang) => { const v = dustValues(lang); return (k) => String(v[k] ?? k); };

export const SOURCES = {
  alsj: "E. M. Jones (ed.), Apollo 16 Lunar Surface Journal, “Grand Prix” (NASA, rev. 2017): the camera set to 24 frames/s, the crew's marks, Houston's timing, the speedometer.",
  film: "The Grand Prix 16-mm film (NASA, C. Duke, 21 April 1972), Apollo Lunar Surface Journal transfer (K. Glover, M. Gray), a16grand_prix_16mm.MPG.",
  lrv: "NASA NSSDCA, The Apollo Lunar Roving Vehicle: wheels 81.8 cm, wheelbase 2.3 m (7 ft 6 in).",
  hsu: "H.-W. Hsu & M. Horányi, Ballistic motion of dust particles in the Lunar Roving Vehicle dust trails, Am. J. Phys. 80 (2012) 452.",
  mich: "A. Michelotti & A. Simon, Lunar Rover Grand Prix Sequence in Apollo XVI Footage, Qeios (2024), doi:10.32388/CJ59FP.",
  drag: "L. Schiller & A. Naumann, Z. Ver. Dtsch. Ing. 77 (1933) 318: the drag of a sphere; U.S. Standard Atmosphere 1976.",
  soil: "W. D. Carrier III, G. R. Olhoeft & W. Mendell, Physical properties of the lunar surface, Lunar Sourcebook (1991), ch. 9.",
  moon: "NASA NSSDCA, Moon Fact Sheet: surface gravity 1.62 m/s².",
};
export const CARDS = [
  { id: "dustframe", figs: ["moonAnimDustFrame"], fx: ["moon-fx-dust"], fxFigs: false, values: V, src: ["film", "lrv", "alsj", "moon", "hsu"] },
  { id: "dustfilm", figs: ["moonAnimDustFilm"], fx: ["moon-fx-dust"], fxFigs: false, values: V, src: ["film", "lrv", "alsj", "hsu"] },
  // la démarche, une carte par étape (2026-12-04, propriétaire : « des cartes qui expliquent la démarche »)
  { id: "dustmethod", figs: ["moonFxDust"], fx: ["moon-fx-dust"], fxFigs: false, values: V, src: ["hsu", "film", "lrv"] },
  { id: "dusttime", figs: ["moonFxSlow"], fx: ["moon-fx-slow"], fxFigs: false, values: V, src: ["alsj", "film"] },
  { id: "dustair", figs: ["moonFxDrag"], fx: ["moon-fx-drag"], fxFigs: false, values: V, src: ["drag", "soil", "film"] },
  { id: "dustslow", figs: ["moonAnimDustEarth", "moonFxSlow"], fx: ["moon-fx-slow", "moon-fx-drag"], fxFigs: false, labels: true, values: V, src: ["alsj", "film", "drag", "soil"] },
  { id: "dustg", figs: ["moonFigDustG"], fx: ["moon-fx-dust"], fxFigs: false, values: V, src: ["film", "hsu", "mich", "moon"] },
];
