// Recherche floue de l'accueil (2026-12-02) : un champ qui trouve un onglet ou une section par quelques lettres
// (« tonga », « fouc », « dip mlo »), sans accents ni ordre exact. L'index (titres des onglets et des sections,
// sous-titres en mots de plus) est écrit par scripts/build_search.mjs dans src/data/search/<langue>.js et chargé au
// premier usage du champ. Un résultat est un lien data-xref : l'écouteur délégué de main.js ouvre l'onglet et la
// section. Clavier : ↑ ↓ pour choisir, Entrée pour ouvrir, Échap pour vider ; « / » met le champ au premier plan.
import { fuzzySearch, highlight } from "../../core/fuzzy.js";

const loaders = {
  en: () => import("../../data/search/en.js"), fr: () => import("../../data/search/fr.js"),
  es: () => import("../../data/search/es.js"), pt: () => import("../../data/search/pt.js"),
  nl: () => import("../../data/search/nl.js"),
};

/** le HTML du champ ; t = textes de l'onglet home */
export function searchHtml(t) {
  return `<div class="hsearch" role="search">
    <label class="hsearch-lbl" for="homeSearch">${t("search-label")}</label>
    <input id="homeSearch" class="hsearch-in" type="search" autocomplete="off" spellcheck="false"
      placeholder="${t("search-ph")}" aria-controls="homeSearchRes" aria-autocomplete="list" aria-expanded="false" role="combobox">
    <ul id="homeSearchRes" class="hsearch-res" role="listbox" hidden></ul>
    <p class="hsearch-none" hidden>${t("search-none")}</p>
  </div>`;
}

/** branche le champ (une fois, au montage) ; labelOf(key) = nom de l'onglet ; renvoie une fonction de nettoyage */
export function wireSearch(root, lang, labelOf) {
  const inp = root.querySelector("#homeSearch"), ul = root.querySelector("#homeSearchRes"), none = root.querySelector(".hsearch-none");
  if (!inp) return () => {};
  let items = null, loading = null, hits = [], cur = -1;
  const load = () => loading ??= (loaders[lang] || loaders.en)().catch(() => loaders.en()).then((m) => {
    items = m.SEARCH.map(([tab, sec, title, more]) => ({ tab, sec, title, more: `${sec ? labelOf(tab) : ""} ${more}` }));
  });
  const setCur = (i) => {
    cur = i;
    [...ul.children].forEach((li, j) => li.firstElementChild.setAttribute("aria-selected", String(j === cur)));
    if (cur >= 0) { inp.setAttribute("aria-activedescendant", `hsr-${cur}`); ul.children[cur]?.scrollIntoView({ block: "nearest" }); }
    else inp.removeAttribute("aria-activedescendant");
  };
  const show = () => {
    const q = inp.value.trim();
    hits = q && items ? fuzzySearch(q, items, { limit: 12 }) : [];
    ul.innerHTML = hits.map((h, i) => {
      const { tab, sec, title } = h.item;
      return `<li role="presentation"><a id="hsr-${i}" role="option" aria-selected="false" href="#tab-${tab}${sec ? `/${sec}` : ""}" data-xref="${tab}"${sec ? ` data-sec="${sec}"` : ""}>` +
        `<span class="hsr-t">${highlight(title, h.pos)}</span><span class="hsr-tab">${sec ? labelOf(tab) : "↗"}</span></a></li>`;
    }).join("");
    ul.hidden = !hits.length; none.hidden = !q || !items || hits.length > 0;
    inp.setAttribute("aria-expanded", String(hits.length > 0));
    setCur(hits.length ? 0 : -1);
  };
  const onInput = () => { if (items) show(); else load().then(show); };
  const onKey = (e) => {
    if (e.key === "ArrowDown" && hits.length) { e.preventDefault(); setCur((cur + 1) % hits.length); }
    else if (e.key === "ArrowUp" && hits.length) { e.preventDefault(); setCur((cur - 1 + hits.length) % hits.length); }
    else if (e.key === "Enter" && cur >= 0) { e.preventDefault(); ul.children[cur].firstElementChild.click(); }
    else if (e.key === "Escape") { inp.value = ""; show(); }
  };
  // « / » ailleurs que dans un champ : aller à la recherche (l'accueil seulement : le champ est caché sinon)
  const onSlash = (e) => {
    if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || !inp.offsetParent) return;
    const a = document.activeElement; if (a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))) return;
    e.preventDefault(); inp.focus();
  };
  inp.addEventListener("focus", load, { once: true });
  inp.addEventListener("input", onInput);
  inp.addEventListener("keydown", onKey);
  document.addEventListener("keydown", onSlash);
  return () => document.removeEventListener("keydown", onSlash);
}
