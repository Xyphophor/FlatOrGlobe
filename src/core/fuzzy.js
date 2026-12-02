// Recherche floue à la fzf (2026-12-02, la recherche de l'accueil) : les lettres de la requête doivent apparaître
// dans l'ordre dans le texte, pas forcément côte à côte. Insensible à la casse et aux accents (« eclipse » trouve
// « éclipse »). Score : une lettre qui suit la précédente, ou qui commence un mot, compte plus ; un trou coûte.
// Plusieurs mots dans la requête : chacun doit trouver sa place (dans n'importe quel ordre), les scores s'ajoutent.

// lettres sans décomposition Unicode, ramenées à une lettre de base (Rømer → romer)
const SOLO = { "ø": "o", "Ø": "O", "ł": "l", "Ł": "L", "đ": "d", "Đ": "D", "ı": "i" };

/** minuscules sans accents, même longueur que l'entrée (les positions restent valables pour le surlignage) */
export function fold(s) {
  let o = "";
  for (const ch of String(s)) {
    const b = (SOLO[ch] ?? ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "")).toLowerCase();
    o += b.length === ch.length ? b : ch.toLowerCase().slice(0, ch.length).padEnd(ch.length, " ");
  }
  return o;
}

const isWord = (c) => /[\p{L}\p{N}]/u.test(c);
// barème (à la fzf) : une lettre trouvée, en début de mot, à la suite de la précédente ; un trou et sa longueur
const HIT = 16, WORD = 8, RUN = 10, GAP = 3, GAP_EXT = 1;
// le score d'un mot pris tel quel au début d'un mot du texte, et la part de ce score exigée
const ideal = (n) => HIT + WORD + (n - 1) * (HIT + RUN);
const MIN_SHARE = 0.55;

/**
 * Meilleur placement d'un mot (déjà replié) dans un texte (déjà replié) : programmation dynamique sur les
 * positions, comme fzf v2 en plus simple. Renvoie {score, pos} ou null.
 */
export function matchWord(q, t) {
  const n = q.length, m = t.length;
  if (!n) return { score: 0, pos: [] };
  if (n > m) return null;
  // bonus d'une position : début du texte ou d'un mot
  const bonus = new Float64Array(m);
  for (let j = 0; j < m; j++) bonus[j] = j === 0 || !isWord(t[j - 1]) ? WORD : 0;
  // cur[j] : meilleur score avec q[i] posé en t[j] ; from[j] : où était q[i - 1] (pour le surlignage)
  let prev = null;
  const back = [];
  for (let i = 0; i < n; i++) {
    const cur = new Float64Array(m).fill(-Infinity);
    const from = new Int32Array(m).fill(-1);
    // trou de k à j : prev[k] − GAP − GAP_EXT·(j − k − 1) ; on tient le max de prev[k] + GAP_EXT·k pour k ≤ j − 2
    let best = -Infinity, bestJ = -1;
    for (let j = i; j < m; j++) {
      if (i > 0 && j >= 2 && prev[j - 2] + GAP_EXT * (j - 2) > best) { best = prev[j - 2] + GAP_EXT * (j - 2); bestJ = j - 2; }
      if (t[j] !== q[i]) continue;
      if (i === 0) { cur[j] = HIT + bonus[j] - Math.min(j, 20) * 0.2; continue; }
      const adj = prev[j - 1] + HIT + Math.max(bonus[j], RUN);                     // la lettre suit la précédente
      const gap = best + HIT + bonus[j] - GAP - GAP_EXT * (j - 1);                 // après un trou
      if (adj >= gap && adj > -Infinity) { cur[j] = adj; from[j] = j - 1; }
      else if (gap > -Infinity) { cur[j] = gap; from[j] = bestJ; }
    }
    back.push(from); prev = cur;
  }
  let score = -Infinity, j = -1;
  for (let k = 0; k < m; k++) if (prev[k] > score) { score = prev[k]; j = k; }
  if (j < 0) return null;
  const pos = new Array(n);
  for (let i = n - 1; i >= 0; i--) { pos[i] = j; j = back[i][j]; }
  // un placement trop éparpillé (des lettres prises une à une dans des mots sans rapport) n'est pas une réponse
  if (score < MIN_SHARE * ideal(n)) return null;
  return { score, pos };
}

/**
 * Note un texte pour une requête de un ou plusieurs mots.
 * @returns {{score:number, pos:number[]}|null} positions (triées, dans le texte d'origine) à surligner
 */
export function fuzzyScore(query, text) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return null;
  const t = fold(text);
  let score = 0; const pos = new Set();
  for (const w of words) {
    const r = matchWord(w, t);
    if (!r) return null;
    score += r.score; for (const p of r.pos) pos.add(p);
  }
  return { score, pos: [...pos].sort((a, b) => a - b) };
}

/**
 * Cherche dans des entrées {title, more} : chaque mot de la requête se place dans le titre (plein score) ou, à
 * défaut, dans les mots de plus (sous-titres, nom de l'onglet : 0,6 du score) ; un mot qui ne se place nulle part
 * écarte l'entrée. Les titres courts passent un peu devant à score égal.
 * @returns {{item, score, pos:number[]}[]} triées par score décroissant, au plus `limit` ; pos = lettres du titre
 */
export function fuzzySearch(query, items, { limit = 12, title = (x) => x.title, more = (x) => x.more || "" } = {}) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const out = [];
  for (const it of items) {
    const tt = title(it), ft = fold(tt), fm = fold(more(it));
    let score = 0; const pos = new Set();
    for (const w of words) {
      const a = matchWord(w, ft), b = matchWord(w, fm);
      if (!a && !b) { score = -Infinity; break; }
      if (a && (!b || a.score >= 0.6 * b.score)) { score += a.score; for (const p of a.pos) pos.add(p); }
      else score += 0.6 * b.score;
    }
    if (score > -Infinity) out.push({ item: it, score: score / Math.sqrt(1 + tt.length / 60), pos: [...pos].sort((x, y) => x - y) });
  }
  out.sort((x, y) => y.score - x.score);
  return out.slice(0, limit);
}

/** le titre en HTML, lettres trouvées dans <mark> (le texte est échappé) */
export function highlight(text, pos) {
  const esc = (c) => c === "&" ? "&amp;" : c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "\"" ? "&quot;" : c;
  const set = new Set(pos); let o = "", open = false, i = 0;
  for (const ch of String(text)) {
    const on = set.has(i);
    if (on && !open) { o += "<mark>"; open = true; } else if (!on && open) { o += "</mark>"; open = false; }
    o += esc(ch); i += ch.length;
  }
  return open ? o + "</mark>" : o;
}
