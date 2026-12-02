// Où le rayon pourrait entrer dans chaque calcul de rayon (propriétaire, 2026-11-29 : « pour chaque calcul de rayon en
// mesure, indiquer clairement avec un encadré si la réfraction entre en jeu, même si ça n'a pas de sens, et si les distances
// sont calculées avec le rayon ; quand un des drapeaux bascule, c'est une validation ; sur les figures et les animations »).
// Trois drapeaux par calcul, toujours les mêmes, dans cet ordre :
//   refr  : la réfraction. absent (aucun rayon lumineux), uncorrected (de la lumière, rien de corrigé : le résultat porte
//           l'air, ex. R/(1 − k)), free (corrigée par un modèle où le rayon n'entre pas : combinaison sans ionosphère,
//           retard de l'air ajusté sur les données), radius (corrigée avec k = 0,13, mesuré en connaissant le rayon, ou par
//           des rayons tracés sur une sphère : BASCULE) ;
//   dist  : les distances. none, angles (latitudes et longitudes prises comme angles, aucun km), ground (longueurs mesurées
//           au sol), reduced (mesurées, mais réduites au niveau de la mer ou par un excès calculé : le rayon y entre à la
//           taille `size`), radius (km tirés de coordonnées, d'une carte, d'un MNT, d'un ellipsoïde : BASCULE) ;
//   other : les autres entrées (proposition du 2026-11-29, après l'objection « les triangles sont forcés sur l'ellipsoïde »).
//           raw (tel qu'observé), local (corrections d'instrument ou de station, sans figure de la Terre), globe (ajusté ou
//           étalonné sur un globe : compensation sur l'ellipsoïde, éphémérides, GRS80, vitesse établie avec des distances du
//           globe : BASCULE).
// Un calcul dont un drapeau bascule est une validation (règle 10) ; src/core/rflags.test.js le vérifie contre
// src/data/evidence.js. Textes : src/i18n/<langue>/rflags.json (libellés des états, et une note par drapeau et par calcul).
// Clé : "<onglet>/<clé du titre de section>".

/** Les états qui font basculer un calcul en validation. */
export const FLIPS = { refr: ["radius"], dist: ["radius"], other: ["globe"] };
/**
 * Une réduction au niveau de la mer (le rayon à 3 × 10⁻⁷ – 3 × 10⁻⁴ près dans une longueur mesurée, onglet surv : sans elle, 6 384 km au lieu de 6 383) ne bascule PAS : choix du
 * propriétaire du 2026-11-29 (les distances tirées de bases mesurées comptent comme mesure), montré en orange avec sa taille.
 * Passer à true ferait des trois sections de surv des validations.
 */
export const REDUCED_FLIPS = false;

export const RF_STATES = { refr: ["absent", "uncorrected", "free", "radius"], dist: ["none", "angles", "ground", "reduced", "radius"], other: ["raw", "local", "globe"] };

export const RADIUS_FLAGS = {
  // ---- mesures ----
  "surv/sv-hsp4": { refr: "uncorrected", dist: "reduced", size: "3 × 10⁻⁴", other: "local" },
  "surv/sv-h2rapp": { refr: "uncorrected", dist: "reduced", size: "2 × 10⁻⁶", other: "raw" },
  "surv/sv-h2tri": { refr: "uncorrected", dist: "reduced", size: "3 × 10⁻⁴", other: "local" },
  "avia/avia-h2rf": { refr: "absent", dist: "angles", other: "local" },
  "avia/avia-h2m": { refr: "absent", dist: "none", other: "local" },
  "dip/84acea2b": { refr: "uncorrected", dist: "ground", other: "raw" },
  "atmo/tg-h1": { refr: "absent", dist: "none", other: "local" },
  "atmo/kr-h1": { refr: "absent", dist: "none", other: "local" },
  "atmo/lp-h1": { refr: "absent", dist: "none", other: "local" },
  "sat/sat-h2res": { refr: "free", dist: "none", other: "local" },
  "sat/sat-h2ball": { refr: "free", dist: "none", other: "local" },
  // ---- validations (au moins un drapeau bascule) ----
  "surv/sv-h2laser": { refr: "radius", dist: "reduced", size: "3 × 10⁻⁴", other: "local" },
  "seis/sq-h7": { refr: "absent", dist: "angles", other: "globe" },
  "seis/sq-h8": { refr: "absent", dist: "angles", other: "globe" },
  "seis/ms-h2": { refr: "absent", dist: "none", other: "globe" },
  "ct/ct-h2h": { refr: "radius", dist: "radius", other: "local" },
  "avia/avia-h2eo": { refr: "absent", dist: "angles", other: "globe" },
  "dip/dip-own-h2": { refr: "radius", dist: "radius", other: "local" },
  "obs/obs-30": { refr: "radius", dist: "radius", other: "globe" },
  "moon/moon-h2llr": { refr: "free", dist: "none", other: "globe" },
  "orb/orb-h2dop": { refr: "absent", dist: "none", other: "globe" },
  "gps/gps-raw-h2": { refr: "free", dist: "none", other: "globe" },
  "rx/rx-h2-4": { refr: "free", dist: "none", other: "globe" },
  "rx/rx-h2-b": { refr: "free", dist: "none", other: "globe" },
  "contrib/fd-h2": { refr: "radius", dist: "radius", other: "local" },
};

/** Le drapeau bascule-t-il ? */
export function flips(which, state) { return FLIPS[which].includes(state) || (REDUCED_FLIPS && which === "dist" && state === "reduced"); }
/** La classe qu'imposent les drapeaux d'un calcul : "check" dès qu'un drapeau bascule, sinon "measure". */
export function flagClass(f) { return ["refr", "dist", "other"].some((w) => flips(w, f[w])) ? "check" : "measure"; }

// ---- Le globe retiré (epic40, propriétaire, 2026-11-29 : « montrer que même si on enlève complètement le globe de
// l'équation, on n'arrive quand même pas à du plat »). Pour chaque calcul dont un drapeau bascule ou entre un peu (◐), et
// pour quelques autres validations : ce qui reste quand on retire ce que le globe y a mis (un rayon fini, un signe, un
// rapport). "done" = le calcul refait sans lui (textes ng.<clé> court, ng.<clé>.note détail, ng.<clé>.fit facultatif, une
// ligne de l'encadré d'ajustement) ; "none" = pas faisable ici, faute de données (ng.<clé> dit pourquoi). Un check reste un
// check (règle 10) : on montre seulement que retirer le globe ne donne pas un plan. Textes : src/i18n/<langue>/rflags.json.
export const NO_GLOBE = {
  "surv/sv-hsp4": "done", "surv/sv-h2rapp": "done", "surv/sv-h2tri": "done", "surv/sv-h2laser": "done",
  "avia/avia-h2eo": "done", "moon/moon-h2llr": "done", "contrib/fd-h2": "done",
  "gps/gps-raw-h2": "done", "rx/rx-h2-4": "done", "rx/rx-h2-b": "done",
  "seis/ms-h2": "done", "seis/sq-h7": "done", "seis/sq-h8": "done",
  "ct/ct-h2h": "none", "dip/dip-own-h2": "none", "obs/obs-30": "none", "orb/orb-h2dop": "none",
  // validations sans drapeaux de rayon (distances lues sur des cartes)
  "mag/mg-obs-h": "done", "mag/mg-obs-hF": "done", "ref/rf-h6": "done", "ref/rf-higra": "done",
  "grav/gv-h1": "done",
  "hh/hh-tabh": "done", "hh/bd-h2": "done", "curv/curv-h2z": "done", "cases/p2p-h": "done",
};
/** Le calcul doit-il dire ce qui reste sans le globe ? (un drapeau qui bascule, ou une réduction ◐) */
export const needsNoGlobe = (f) => flagClass(f) === "check" || f.dist === "reduced";
