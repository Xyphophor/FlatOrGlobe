// Les nombres calculés des textes de l'onglet ref (span.cv[data-v] de la page, {{clé}} des cartes) : radiosondages IGRA 2,
// section laser, Caussols ; les lignes réciproques de Schott et Clarke sont dans l'onglet surv depuis le 2026-11-29
// (src/tabs/surv/zenith.js), la section laser en cite encore le k de nuit et d'après-midi de Round Top – Jackson Butte.
// Sans DOM, pour que les cartes les lisent aussi.
import { zenValues as survZenValues, ZEN_ALL } from "../surv/zenith.js";
import { REF_IGRA, REF_IGRA_ST } from "../../data/presets/ref-igra.js";
import { lasValues } from "./laser.js";
import { causValues } from "./caussols-air.js";
import { bordValues } from "./bord-air.js";

export { ZEN_ALL };

/** Les nombres de la section des radiosondages, et ceux des lignes réciproques (onglet surv) que la page cite encore. */
export function zenValues(lang = "en") {
  const nf = (x, d = 0) => x.toLocaleString(lang, { minimumFractionDigits: d, maximumFractionDigits: d });
  return { ...survZenValues(lang),
    // radiosondages IGRA 2 de 2026 (fog build ref-igra)
    igN: nf(REF_IGRA.soundings), igSt: nf(REF_IGRA.stations), igDay: nf(REF_IGRA.lowDay.med, 2), igNight: nf(REF_IGRA.lowNight.med, 2),
    igDayQ1: nf(REF_IGRA.lowDay.q1, 2), igDayQ3: nf(REF_IGRA.lowDay.q3, 2), igKmDay: nf(REF_IGRA.kmDay.med, 2), igKmNight: nf(REF_IGRA.kmNight.med, 2),
    igGe1N: nf(REF_IGRA.lowNight.ge1 * 100, 1), igGe1D: nf(REF_IGRA.lowDay.ge1 * 100, 1),
    // epic40/UC04 : ρ = R/k en km, sans rayon (503 = R · 78,95 × 10⁻⁶), et la part des sondages où le plan aurait son air
    igRhoDay: nf(Math.round(6371 / REF_IGRA.lowDay.med / 100) * 100), igRhoNight: nf(Math.round(6371 / REF_IGRA.lowNight.med / 100) * 100),
    igRhoDayQ: `${nf(Math.round(6371 / REF_IGRA.lowDay.q3 / 100) * 100)}–${nf(Math.round(6371 / REF_IGRA.lowDay.q1 / 100) * 100)}`,
    igRhoKmDay: nf(Math.round(6371 / REF_IGRA.kmDay.med / 100) * 100), igRhoKmNight: nf(Math.round(6371 / REF_IGRA.kmNight.med / 100) * 100),
    igUpN: nf(REF_IGRA.lowNight.hist.slice(0, 3).reduce((a, b) => a + b, 0)), igUpD: nf(REF_IGRA.lowDay.hist.slice(0, 3).reduce((a, b) => a + b, 0)),
    igNegD: nf(REF_IGRA.lowDay.neg * 100, 1), igNegN: nf(REF_IGRA.lowNight.neg * 100, 1),
    igConc: nf(Math.round((REF_IGRA_ST.find((r) => /CONCORDIA/.test(r[1]))?.[12] ?? 0) * 100), 0) };
}

/** Bordighera (2026-11-13) ; les nombres de la statistique (rs*) arrivent avec les lignes des contributions
 * (air-stats-fig.js, mountAirStats). */
export const airValues = (lang = "en") => ({ ...bordValues(lang) });

/** Toutes les valeurs, pour les cartes (card.values). */
export function refValueLookup(lang = "en") {
  const v = { ...zenValues(lang), ...lasValues(lang), ...causValues(lang), ...airValues(lang) };
  return (k) => v[k] ?? k;
}
