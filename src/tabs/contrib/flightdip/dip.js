// Les onze dips lus depuis des hublots dans le graphe « tous les dips mesurés » de l'onglet dip (2026-12-03, propriétaire :
// « un graphe avec tous les horizon dip qu'on a, contrib + sourcé + la photo »). Ce fichier appartient à la contribution :
// l'onglet dip le charge par le registre (crochet `dip`) sans la nommer.
//
// Le vrai dip = lecture + tilt (accélération de l'avion, voir la contribution), avec sa fourchette (écran et EXIF, ± 0,05°
// de lecture et ± σ du tilt) ; la hauteur est celle de l'avion au-dessus du sol de l'horizon (h − zhA), puisque l'horizon
// est un relief à 70-300 km et non la mer. Lectures brutes : le décalage constant que la contribution étudie n'est pas retiré.
import { FD_POINTS } from "../../../data/presets/contrib-flightdip.js";
import { flightDips } from "./air.js";

/** Le nom dans la légende du graphe. */
export const label = (lang) => (lang === "fr" ? "hublots d'avion (contribution, 11 lectures)" : "airliner windows (contribution, 11 readings)");

/** Un point par lecture : hauteur au-dessus du sol de l'horizon (m), dip et sa fourchette (minutes d'arc). */
export function points() {
  return FD_POINTS.map((p) => { const q = flightDips(p); return { h: p.h - p.zhA, dip: q.dip * 60, lo: q.lo * 60, hi: q.hi * 60 }; });
}
