// Sources de l'onglet star, portées VERBATIM du bloc .srcs du legacy
// (ids n1..nN = numéros d'origine ; extrait par research/extract_prose.py).
export const SOURCES = [
  { id: "n1", html: "<a href=\"http://tdc-www.harvard.edu/catalogs/bsc5.html\">Yale Bright Star Catalogue, 5th revised edition</a> (Hoffleit &amp; Warren) — the 49 stars used here, J2000, as published." },
  { id: "n2", html: "<a href=\"https://www.cosmos.esa.int/web/hipparcos\">ESA, Hipparcos catalogue</a> — used as an independent check of every line above; the largest disagreement is 2.4″, except α Centauri at 21″, which is its proper motion between catalogue epochs." },
  { id: "n3", html: "<a href=\"https://www.naturalearthdata.com/\">Natural Earth, 1:10m populated places</a>, public domain — the twelve cities, the same dataset as the coastlines used elsewhere on this page." },
  { id: "n4", html: "<a href=\"https://www.iers.org/\">IERS</a> — the sidereal day and the 15.041°/h figure." },
  { id: "n5", html: "<a href=\"https://aa.usno.navy.mil/data/AltAz\">U.S. Naval Observatory, altitude and azimuth service</a> — check any line of any table here against it without taking this page's word for anything." },
  { id: "n6", html: "<a href=\"https://msi.nga.mil/Publications/APN\">Bowditch, <em>The American Practical Navigator</em></a> — the pole's altitude equals the latitude; the celestial navigation tab argues it." },
  { id: "n7", html: "<a href=\"https://cdsarc.cds.unistra.fr/viz-bin/cat/I/239\">ESA, <em>The Hipparcos and Tycho Catalogues</em>, ESA SP-1200 (1997)</a>, VizieR I/239 — the 960 stars brighter than V = 4.55 and six fast-moving stars of the celestial sphere drawn here, positions and proper motions as published." },
  { id: "n8", html: "<a href=\"https://doi.org/10.1051/0004-6361:20031539\">N. Capitaine, P. T. Wallace &amp; J. Chapront, Expressions for IAU 2000 precession quantities, <em>Astronomy &amp; Astrophysics</em> 412 (2003) 567–586</a> — the precession in longitude, 5,028.796″ per century, and the obliquity." },
  { id: "n9", html: "Ptolemy, <em>Almagest</em>, VII 2–3, trans. G. J. Toomer (Duckworth, 1984) — Hipparchus's discovery of precession from the position of Spica measured by Timocharis and by himself." },
  { id: "n10", html: "<a href=\"https://doi.org/10.1098/rstl.1717.0025\">E. Halley, Considerations on the change of the latitudes of some of the principal fixt stars, <em>Philosophical Transactions</em> 30 (1718) 736–738</a> — the discovery of proper motion." },
  { id: "n11", html: "<a href=\"http://classics.mit.edu/Aristotle/heavens.2.ii.html\">Aristotle, <em>On the Heavens</em>, II 14 (297b–298a)</a> — stars seen in Egypt and near Cyprus that are not seen in the northerly regions." },
  // quatre catalogues historiques (2026-12-03)
  { id: "n12", html: "F. Verbunt and R. H. van Gent, <a href=\"https://doi.org/10.1051/0004-6361/201219596\">“The star catalogues of Ptolemaios and Ulugh Beg. Machine-readable versions and comparison with the modern Hipparcos Catalogue”</a>, <em>Astronomy &amp; Astrophysics</em> 544 (2012) A31; <a href=\"https://cdsarc.cds.unistra.fr/viz-bin/cat/J/A+A/544/A31\">VizieR J/A+A/544/A31</a>: the two catalogues typed in, each entry matched to a Hipparcos star, and the question of Ptolemy's longitudes discussed." },
  { id: "n13", html: "F. Verbunt and R. H. van Gent, <a href=\"https://doi.org/10.1051/0004-6361/201014002\">“Three editions of the star catalogue of Tycho Brahe”</a>, <em>Astronomy &amp; Astrophysics</em> 516 (2010) A28; <a href=\"https://cdsarc.cds.unistra.fr/viz-bin/cat/J/A+A/516/A28\">VizieR J/A+A/516/A28</a>: Kepler's 1627 edition, emended from the manuscript, for the equinox of 1601." },
  { id: "n14", html: "F. Verbunt and R. H. van Gent, <a href=\"https://doi.org/10.1051/0004-6361/201014003\">“The star catalogue of Hevelius”</a>, <em>Astronomy &amp; Astrophysics</em> 516 (2010) A29; <a href=\"https://cdsarc.cds.unistra.fr/viz-bin/cat/J/A+A/516/A29\">VizieR J/A+A/516/A29</a>: the <em>Prodromus astronomiae</em> (1690), for 1661." },
];

export const READING = [
];
