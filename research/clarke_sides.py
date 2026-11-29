"""Sides of the Principal Triangulation (Clarke 1858, section VIII) used with the reciprocal zenith distances.

Reads the OCR text layer of the archive.org scan (pdf pp. 455-524: triangles, with each side printed as a logarithm
and in feet) and writes data/surv/zenith/clarke/sides.csv, read by `fog build surv-zenith`. A side is kept only if
its logarithm equals log10 of the feet printed beside it ("feet"), or two readings agree (another triangle, or the
law of sines from a verified side of the same triangle, "sines"), or it is also printed in the refraction table
("table", our transcription). Needs pdftotext and the PDF (data/surv/zenith/clarke/raw/, not in git).

    python3 research/clarke_sides.py
"""
import collections, csv, difflib, glob, html, math, os, re, subprocess, tempfile

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "surv", "zenith", "clarke")
PDF = os.path.join(BASE, "raw", "clarke-1858.pdf")
ALIAS = {"wisphill": "wisp", "whittlehill": "whittle", "butser": "butserhill", "crowlebeacon": "crowle",
         "benmoreuist": "benmoresouthuist", "benmorcuist": "benmoresouthuist", "blackcomb": "blackcomb",
         "ronaldshaysouth": "southronaldshay", "savel": "sawel", "harttell": "hartfell", "tittyhill": "fittyhill",
         "tashven": "fashven", "scatell": "scafell", "goattell": "goatfell", "leithtower": "leithhilltower",
         "leithhill": "leithhilltower", "dunkerybeacon": "dunkery"}
ROWALIAS = {"Leith Hill": "Leith Hill Tower", "Maker Church Tower": "Maker Tower", "Bardon": "Bardon Hill",
            "Swaffham Tower": "Swaffham Spire"}  # the same table as in the Go build


def triangles(path):
    xml = os.path.join(path, "tri.html")
    subprocess.run(["pdftotext", "-f", "455", "-l", "524", "-bbox", PDF, xml], check=True)
    rows = []
    for page in open(xml).read().split("<page ")[1:]:
        W = float(re.search(r'width="([\d.]+)"', page).group(1))
        words = [(float(a), float(b), float(c), float(d), html.unescape(t)) for a, b, c, d, t in
                 re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)</word>', page)]
        xs = sorted(w[0] for w in words if re.match(r"^[45][·.*]\d{4}", w[4]))
        if not xs:
            continue
        angx = xs[len(xs) // 2] - 0.17 * W

        def group(ws):
            lines = []
            for w in sorted(ws, key=lambda w: ((w[1] + w[3]) / 2, w[0])):
                y = (w[1] + w[3]) / 2
                if lines and abs(y - lines[-1][0]) < 3.5:
                    lines[-1][1].append(w)
                    lines[-1][0] = (lines[-1][0] * (len(lines[-1][1]) - 1) + y) / len(lines[-1][1])
                else:
                    lines.append([y, [w]])
            return lines

        names = []
        for y, ws in group([w for w in words if w[0] < angx - 2]):
            t = " ".join(w[4] for w in sorted(ws))
            t = re.sub(r"(\.\s*){2,}.*$", "", t)
            t = re.sub(r"[^A-Za-z'’ \-,]", " ", t)
            t = " ".join(w for w in t.split() if len(w) > 1 and w not in ("II", "IO", "III"))
            if len(t) > 2:
                names.append((y, t))
        for y, ws in group([w for w in words if w[0] >= angx - 2]):
            c = " ".join(w[4] for w in sorted(ws)).replace("I", "1").replace("l1", "11")
            m = re.search(r"(?<![\d.])([45])\s*[·.*•]\s*((?:\d\s*){8})(?!\d)", c)
            if not m:
                if re.search(r"\b1\s?[8B]0\b", c):
                    rows.append(None)
                continue
            lg = float(m.group(1) + "." + m.group(2).replace(" ", ""))
            feet = False
            for fm in re.finditer(r"(\d[\d ]{3,8})\s*[·.\- ]\s*(\d{2})\b", c[m.end():]):
                if abs(math.log10(float(fm.group(1).replace(" ", "") + "." + fm.group(2))) - lg) < 3e-6:
                    feet = True
                    break
            near = min(names, key=lambda n: abs(n[0] - y), default=(1e9, ""))
            a = re.search(r"(\d{1,3}) +(\d{1,2}) +(\d{1,2}) ?[.·] ?(\d{3})", c[: m.start()])
            ang = int(a[1]) + int(a[2]) / 60 + (int(a[3]) + int(a[4]) / 1000) / 3600 if a else None
            rows.append((near[1] if abs(near[0] - y) < 6.5 else "", ang, lg, feet))
    out, run = [], []
    for r in rows + [None]:
        if r is None:
            if run and len(run) % 3 == 0:
                out += [run[i: i + 3] for i in range(0, len(run), 3)]
            run = []
        else:
            run.append(r)
    return out


def main():
    names = set()
    for fn in glob.glob(os.path.join(BASE, "angles", "*.csv")):
        for r in csv.DictReader(open(fn)):
            names |= {r["station"], ROWALIAS.get(r["object"], r["object"])}
    norm = lambda n: re.sub(r"[^a-z]", "", n.lower())
    key = {norm(n): n for n in sorted(names)}

    def canon(n):
        k = ALIAS.get(norm(n), norm(n))
        if k in key:
            return key[k]
        m = difflib.get_close_matches(k, list(key), 1, 0.82)
        return key[m[0]] if m else None

    sides = collections.defaultdict(list)
    with tempfile.TemporaryDirectory() as tmp:
        for t in triangles(tmp):
            nm = [canon(r[0]) for r in t]
            ang = [r[1] for r in t]
            for i, r in enumerate(t):
                a, b = [nm[j] for j in range(3) if j != i]
                if not a or not b or a == b:
                    continue
                k = tuple(sorted((a, b)))
                if all(x is not None for x in ang) and 0 <= sum(ang) - 180 < 0.1:
                    eps = sum(ang) - 180
                    for j in range(3):
                        if j != i and t[j][3]:
                            sides[k].append(("sines", t[j][2] + math.log10(math.sin(math.radians(ang[i] - eps / 3)))
                                             - math.log10(math.sin(math.radians(ang[j] - eps / 3)))))
                sides[k].append(("feet" if r[3] else "log", r[2]))
    for fn in glob.glob(os.path.join(BASE, "transcription", "p5*.csv")):
        for m in csv.DictReader(open(fn)):
            a, b = canon(m["station_a"]), canon(m["station_b"])
            if a and b:
                sides[tuple(sorted((a, b)))].append(("table", float(m["log_s_ft"])))
    kept = []
    for k, v in sorted(sides.items()):
        best = max((x for _, x in v), key=lambda c: (sum(abs(c - y) < 2e-5 for _, y in v),
                                                      sum(s in ("feet", "table") and abs(c - y) < 2e-5 for s, y in v)))
        group = [(s, y) for s, y in v if abs(best - y) < 2e-5]
        sure = [(s, y) for s, y in group if s in ("table", "feet")]
        if sure or len(group) >= 2:
            s, y = sure[0] if sure else group[0]
            kept.append([k[0], k[1], f"{y:.5f}", s if sure else "agreeing"])
    with open(os.path.join(BASE, "sides.csv"), "w") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["station_a", "station_b", "log_s_ft", "source"])
        w.writerows(kept)
    # the names of the refraction table, as they are matched to those of section IX
    alias = {}
    for fn in glob.glob(os.path.join(BASE, "transcription", "p5*.csv")):
        for m in csv.DictReader(open(fn)):
            for n in (m["station_a"], m["station_b"]):
                if canon(n) and canon(n) != n:
                    alias[n] = canon(n)
    with open(os.path.join(BASE, "table_names.csv"), "w") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(["table", "section_ix"])
        w.writerows(sorted(alias.items()))
    print(len(kept), "sides;", len(alias), "table names renamed")


main()
