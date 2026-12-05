#!/usr/bin/env python3
"""Cale la photo de Marc Bret (Pic de Finestrelles → les Alpes, 16 juillet 2016, 06:15:56,
Panasonic DMC-FZ72, 215 mm = 1 260 mm équivalent ; billet Beyond Horizons du 3 août 2016)
sur le profil d'horizon de research/lidar_horizon.py finestrelles (2026-12-04, onglet elev).

1. Ligne de ciel des Alpes : sur le canal ROUGE (le ciel est rose, les Alpes gris bleuté : le
   rouge y chute de 30 à 50 niveaux), voir alps_skyline().
2. Appareil : la focale de l'EXIF (1 260 mm sur 36 mm pour la largeur de l'image, 1 521 px)
   -- la même pour tous les modèles ; azimut ANCRÉ sur la Barre des Écrins (ANCHOR, le même pour
   tous) ; pour CHAQUE modèle (règle 2), inclinaison et rotation au mieux sur cette seule ligne
   des Alpes. (Cap libre, la ligne seule est ambiguë : 10 px de résidu à plusieurs azimuts, et le
   plan s'y cale à 51,6° -- l'identification des sommets tranche, pas le résidu.)
3. Contrôle jamais utilisé au calage : la crête proche (Pyrénées, moins de 60 km), bord
   supérieur du relief sombre en bas de l'image, contre le relief < 60 km des couches du rendu.
   Ses angles ne dépendent presque pas du modèle (60 km de courbure : ~0,2°), ceux des Alpes
   (440 km) de 1,7° : l'écart vertical Alpes - crête proche est le test.

Usage : python3 research/finestrelles/fit.py <photo.jpg> src/data/dem/finestrelles-view.json \
          src/data/dem/finestrelles-view-layers.json
"""
import json, subprocess, sys
import numpy as np

SEUIL = 16.0
F35 = 1260.0        # mm équivalent 24 × 36 (EXIF FocalLengthIn35mmFormat)
# ANCRE : le sommet de la Barre des Écrins (4 102 m, 439,5 km ; azimut 49,182° depuis le point de vue,
# sommet Copernicus 44,9226° N, 6,3584° E), le bloc le plus haut de la photo, « au milieu à gauche »
# selon le billet de Marc Bret ; colonne x 594 = le haut de ce bloc dans la ligne lue. Contrôle : les
# trois autres bosses (x 306, 951, 1 335) tombent alors à 48,87°, 49,59° et 50,00°, sur les Baronnies
# (328 km), le massif du Pic de Bure (390 km) et le Pic de Bure (392 km) du profil globe -- à 0,04° près.
ANCHOR = (594.0, 49.182)


def load(path):
    w, h = map(int, subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=width,height", "-of", "csv=p=0", path],
                                   capture_output=True, text=True, check=True).stdout.strip().split(","))
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(h, w, 3).astype(float), w, h


def box(a, r):
    """moyenne glissante 2D (2r+1)², bords recopiés"""
    k = 2 * r + 1; p = np.pad(a, r, mode="edge"); c = p.cumsum(0).cumsum(1)
    c = np.pad(c, ((1, 0), (1, 0)))
    return (c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / k / k


def alps_skyline(img):
    """canal rouge lissé (±5 px en largeur, ±1 en hauteur) ; dans chaque colonne, la première ligne
    (lignes 325-410) dont les 4 pixels suivants sont à plus de SEUIL sous la médiane du ciel juste
    au-dessus (lignes y-14 à y-5) : le ciel est un dégradé, la référence le suit"""
    R = img[:, :, 0]; h, w = R.shape; k = 5
    c = np.pad(np.pad(R, ((1, 1), (k, k)), mode="edge").cumsum(1), ((0, 0), (1, 0)))
    Rh = (c[:, 2 * k + 1:] - c[:, :-2 * k - 1]) / (2 * k + 1)
    Rs = np.vstack([Rh[1:2], (Rh[:-2] + Rh[1:-1] + Rh[2:]) / 3, Rh[-2:-1]])
    ys = np.full(w, np.nan)
    for x in range(w):
        for y in range(325, 410):
            if (Rs[y:y + 4, x] < np.median(Rs[y - 14:y - 4, x]) - SEUIL).all():
                ys[x] = y; break
    return ys


def near_ridge(img):
    """bord supérieur du relief sombre proche : en remontant chaque colonne depuis le bas, la
    dernière ligne encore sombre (luminance < 60) avant la mer, plus claire"""
    Lm = box(img.mean(2), 2); h, w = Lm.shape
    ys = np.full(w, np.nan)
    for x in range(w):
        y = h - 1
        while y > 420 and Lm[y, x] < 60: y -= 1
        if y < h - 5 and y > 420: ys[x] = y + 0.5
    return ys


def project(u, v, cam, f):
    """(u, v) px depuis le centre de l'image (v vers le bas) -> (azimut, hauteur) en degrés ;
    le même appareil que src/core/landscape.js (rotation défaite, échelle 1/f)"""
    yaw, pitch, roll = cam; r = np.radians(roll)
    return (yaw + np.degrees((u * np.cos(r) + v * np.sin(r)) / f),
            pitch + np.degrees((u * np.sin(r) - v * np.cos(r)) / f))


def residual(ys, xs, cam, f, xc, yc, az0, step, prof):
    """écart vertical (px) entre la ligne lue et le profil, au même azimut"""
    u, v = xs - xc, ys - yc
    az, alt = project(u, v, cam, f)
    p = np.interp(az, az0 + step * np.arange(len(prof)), prof)
    return (alt - p) * np.radians(1) * f        # > 0 : la photo est plus haute que le modèle


def fit(ys, xs, f, xc, yc, P, m, anchor):
    """inclinaison et rotation au mieux sur la ligne des Alpes ; le cap suit de l'ANCRE (colonne X
    de la photo = azimut AZ, un sommet identifié : le même dans tous les modèles)"""
    prof = np.array(P[m]) / 60.0; X, AZ = anchor; best = None
    ua = X - xc; va = np.interp(X, xs[np.isfinite(ys)], ys[np.isfinite(ys)]) - yc
    for roll in np.arange(-3, 3.0001, 0.005):
        r_ = np.radians(roll); yaw = AZ - np.degrees((ua * np.cos(r_) + va * np.sin(r_)) / f)
        r = residual(ys, xs, (yaw, 0.0, roll), f, xc, yc, P["az0"], P["step"], prof)
        pitch = -np.median(r) / f / np.radians(1)
        rr = r + pitch * np.radians(1) * f
        s = float(np.sqrt(np.mean(rr ** 2)))
        if best is None or s < best[0]: best = (s, yaw, pitch, roll)
    return best


def main():
    photo, prof_p, lay_p = sys.argv[1:4]
    img, w, h = load(photo); P = json.load(open(prof_p)); L = json.load(open(lay_p))
    f = F35 / 36.0 * w                       # px (largeur 36 mm de l'équivalent)
    xc, yc = (w - 1) / 2, (h - 1) / 2
    sky = alps_skyline(img); xs = np.arange(w).astype(float)
    ok = np.isfinite(sky)
    print(f"photo {w}×{h}, f = {f:.0f} px ({np.radians(1) * f:.1f} px/°, champ {np.degrees(w / f):.3f}°) ; "
          f"ligne des Alpes lue sur {ok.sum()} colonnes")
    near = near_ridge(img); okn = np.isfinite(near)
    out = {}
    for m in ("globeK", "globe", "flat"):
        s, yaw, pitch, roll = fit(sky[ok], xs[ok], f, xc, yc, P, m, ANCHOR)
        cam = (yaw, pitch, roll)
        # contrôle : la crête proche (< 60 km) des couches, au même appareil
        bands = L["bandsKm"]; nb = sum(1 for b in bands[1:] if b <= 60)
        rows = np.array([[np.nan if v is None else v / 600.0 for v in L[m][b]] for b in range(nb)])
        top = np.nanmax(rows, 0); laz = L["az0"] + L["step"] * np.arange(top.size)
        u, v = xs[okn] - xc, near[okn] - yc
        az, alt = project(u, v, cam, f)
        pr = np.interp(az, laz, top)
        dn = (alt - pr) * np.radians(1) * f
        out[m] = {"yaw": round(yaw, 4), "pitch": round(pitch, 4), "roll": round(roll, 3), "rmsPx": round(s, 1),
                  "nearMedPx": round(float(np.median(dn)), 1)}
        print(f"  {m:7s} cap {yaw:.4f}°, inclinaison {pitch:+.4f}°, rotation {roll:+.3f}° ; ligne des Alpes rms {s:.1f} px "
              f"({s / f / np.radians(1) * 60:.2f}′) ; crête proche : photo − modèle, médiane {np.median(dn):+.0f} px "
              f"({np.median(dn) / f / np.radians(1) * 60:+.1f}′) sur {okn.sum()} colonnes")
    print(json.dumps({"w": w, "h": h, "f": round(f, 1), "models": out}))


if __name__ == "__main__":
    main()
