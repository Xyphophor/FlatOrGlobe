// Package atmopress measures how the air's pressure falls with height (atmo tab, section "atmo-h2press", 2026-12-03): the
// pressure gradient read from instruments, not from the standard atmosphere.
//
// # Data
//
//   - Every 2026 sounding of the Integrated Global Radiosonde Archive, version 2 (IGRA 2, NOAA NCEI; I. Durre, X. Yin,
//     R. S. Vose, S. Applequist and J. Arnfield, J. Atmos. Oceanic Technol. 35 (2018) 1753), the same files as the ref
//     tab's dataset ref-igra (data/atmo/press/raw is a link to data/ref/igra/raw). Pa, tenths of °C and geopotential
//     metres as printed.
//   - data/atmo/press/transcription/historical.csv: F. Périer's five readings of a mercury barometer on the way up the
//     Puy de Dôme, 19 September 1648 (his letter to Pascal, printed in the Récit de la grande expérience de l'équilibre
//     des liqueurs, 1648), and the pressure read on the summit of Mount Everest on 24 October 1981 (J. B. West et al.,
//     J. Appl. Physiol. 54 (1983) 1188).
//
// # Method
//
// Three independent looks at the same law, dp/dh = −ρg, whose solution for air at a temperature T is p = p₀ e^(−h/H)
// with the scale height H = R_d T / g (R_d = 287.05 J kg⁻¹ K⁻¹, g = 9.80665 m s⁻²; R_d/g = 29.27 m/K):
//
//  1. Barometers on the ground. Each IGRA station records the station pressure and temperature at the launch (the
//     surface level, record type x1), read by the station's barometer, and the station list gives its elevation above
//     mean sea level from levelling. The median over the year of each station's surface pressure, against its
//     elevation, is fitted by ln p = ln p₀ − h/H (least squares); stations further than 3 standard deviations from the
//     line fitted on the others are set aside (the site's rule, one at a time, worst first). The radiosonde itself is
//     not used.
//  2. The column above each station. At every whole kilometre of geopotential height from 0 to 40 km, each sounding
//     whose PRINTED heights bracket it gives ln p and T by linear interpolation in height between the two printed
//     levels; levels without a printed height are not used, and no height is computed here. Per kilometre: the median
//     pressure, its 5 and 95 % quantiles, the median temperature. The local scale height −dz/d ln p is taken between
//     adjacent kilometres of medians and compared with 29.27 T̄. Caveat, stated on the page: inside a radiosonde, height
//     and pressure are not independent — older sondes compute the height from p and T by the hypsometric equation,
//     GPS sondes often compute p from the GPS height the same way — so this comparison shows the archive's
//     consistency, not a test of the law. Test 1 and the historical readings are the independent ones.
//  3. Périer's ratio. His mercury heights in lignes (12 to the pouce), against his heights above the lowest station in
//     toises of Paris (1.949 m): H from a line through the origin of ln(p₀/p) against h. Périer himself says the heights
//     were measured much less exactly than the mercury.
//
// Rule 10: nothing here involves the Earth's radius; the section answers an objection about a container for the air and
// carries no evidence badge.
package atmopress

import (
	"archive/zip"
	"bufio"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"

	"flatorglobe/tools/internal/csvx"
	"flatorglobe/tools/internal/preset"
	"flatorglobe/tools/internal/pyjson"
)

const (
	Dir        = "data/atmo/press"
	RawDir     = Dir + "/raw"
	Stations   = RawDir + "/igra2-station-list.txt"
	Historical = Dir + "/transcription/historical.csv"
	Out        = "src/data/presets/atmo-press.js"

	RdOverG = 287.05 / 9.80665 // m/K
	Toise   = 1.949            // m (toise de Paris)
	KmMax   = 40
	MinN    = 30 // soundings a station needs to count
)

type stInfo struct {
	name           string
	lat, lon, elev float64
}

func readStations(path string) (map[string]stInfo, error) {
	b, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("%w (fog fetch ref-igra)", err)
	}
	out := map[string]stInfo{}
	for _, ln := range strings.Split(string(b), "\n") {
		if len(ln) < 71 {
			continue
		}
		f := func(a, b int) float64 { v, _ := strconv.ParseFloat(strings.TrimSpace(ln[a:b]), 64); return v }
		out[ln[0:11]] = stInfo{strings.TrimSpace(ln[41:71]), f(12, 20), f(21, 30), f(31, 37)}
	}
	return out, nil
}

func num(s string) (float64, bool) {
	v, err := strconv.Atoi(strings.TrimSpace(s))
	if err != nil || v == -9999 || v == -8888 {
		return 0, false
	}
	return float64(v), true
}

// okFlag accepts a blank flag or the archive's A/B quality flags (climatological checks passed).
func okFlag(c byte) bool { return c == ' ' || c == 'A' || c == 'B' }

type lev struct{ lp, t, z float64 } // ln(p/hPa), K, m

// Station is one station's year.
type Station struct {
	ID, Name       string
	Lat, Lon, Elev float64
	P, T           []float64 // surface pressure (hPa) and temperature (K) of each sounding
}

// Result is the whole computation.
type Result struct {
	Stations []Station
	Km       [KmMax + 1][]float64 // ln p interpolated at each whole km, all soundings
	KmT      [KmMax + 1][]float64
	N        int // soundings read
	Inputs   []string
	Hist     []Hist
}

// Hist is one historical reading.
type Hist struct {
	Source, Site string
	H            float64 // m (Périer: above his lowest station)
	P            float64 // hPa for Everest; lignes of mercury for Périer
}

func (r *Result) readZip(path string, info map[string]stInfo) error {
	zr, err := zip.OpenReader(path)
	if err != nil {
		return err
	}
	defer zr.Close()
	var st *Station
	for _, zf := range zr.File {
		rc, err := zf.Open()
		if err != nil {
			return err
		}
		sc := bufio.NewScanner(rc)
		sc.Buffer(make([]byte, 1<<16), 1<<20)
		var lv []lev
		flush := func() {
			// interpolate ln p and T at each whole km bracketed by two printed heights
			for i := 1; i < len(lv); i++ {
				a, b := lv[i-1], lv[i]
				if b.z <= a.z {
					continue
				}
				for k := int(math.Ceil(a.z / 1000)); float64(k*1000) < b.z && k <= KmMax; k++ {
					if k < 0 {
						continue
					}
					f := (float64(k*1000) - a.z) / (b.z - a.z)
					r.Km[k] = append(r.Km[k], a.lp+f*(b.lp-a.lp))
					r.KmT[k] = append(r.KmT[k], a.t+f*(b.t-a.t))
				}
			}
			lv = lv[:0]
		}
		for sc.Scan() {
			ln := sc.Text()
			if strings.HasPrefix(ln, "#") {
				flush()
				id := ln[1:12]
				if st == nil || st.ID != id {
					in := info[id]
					r.Stations = append(r.Stations, Station{ID: id, Name: in.name, Lat: in.lat, Lon: in.lon, Elev: in.elev})
					st = &r.Stations[len(r.Stations)-1]
				}
				r.N++
				continue
			}
			if len(ln) < 28 || st == nil {
				continue
			}
			p, okp := num(ln[9:15])
			t, okt := num(ln[22:27])
			if !okp || p <= 0 || !okflag3(ln) {
				continue
			}
			if ln[1] == '1' && okt && okFlag(ln[27]) { // the surface: the station's barometer and thermometer
				st.P = append(st.P, p/100)
				st.T = append(st.T, t/10+273.15)
			}
			z, okz := num(ln[16:21])
			if !okz || !okFlag(ln[21]) || !okt || !okFlag(ln[27]) {
				continue
			}
			if len(lv) > 0 && math.Log(p/100) >= lv[len(lv)-1].lp {
				continue // levels must climb
			}
			lv = append(lv, lev{math.Log(p / 100), t/10 + 273.15, z})
		}
		flush()
		rc.Close()
		if err := sc.Err(); err != nil {
			return fmt.Errorf("%s: %w", path, err)
		}
	}
	return nil
}

func okflag3(ln string) bool { return okFlag(ln[15]) }

func readHist(path string) ([]Hist, error) {
	tab, err := csvx.ReadFile(path)
	if err != nil {
		return nil, err
	}
	var out []Hist
	for _, row := range tab.Rows {
		g := func(k string) string { v, _ := row.Get(k); return strings.TrimSpace(v) }
		h, err := strconv.ParseFloat(g("h"), 64)
		if err != nil {
			return nil, fmt.Errorf("%s line %d: h %q", path, row.Line, g("h"))
		}
		switch g("h_unit") {
		case "toise":
			h *= Toise
		case "m":
		default:
			return nil, fmt.Errorf("%s line %d: unit %q", path, row.Line, g("h_unit"))
		}
		var p float64
		switch g("p_unit") {
		case "pouce ligne":
			f := strings.Fields(g("p"))
			if len(f) != 2 {
				return nil, fmt.Errorf("%s line %d: want 'pouces lignes', got %q", path, row.Line, g("p"))
			}
			po, e1 := strconv.ParseFloat(f[0], 64)
			li, e2 := strconv.ParseFloat(f[1], 64)
			if e1 != nil || e2 != nil || li >= 12 {
				return nil, fmt.Errorf("%s line %d: %q", path, row.Line, g("p"))
			}
			p = 12*po + li // lignes
		case "Torr":
			v, err := strconv.ParseFloat(g("p"), 64)
			if err != nil {
				return nil, fmt.Errorf("%s line %d: %q", path, row.Line, g("p"))
			}
			p = v * 101325 / 760 / 100 // hPa
		default:
			return nil, fmt.Errorf("%s line %d: unit %q", path, row.Line, g("p_unit"))
		}
		out = append(out, Hist{g("source"), g("site"), h, p})
	}
	return out, nil
}

// Compute reads every station file and the historical readings.
func Compute(root string) (*Result, error) {
	info, err := readStations(filepath.Join(root, Stations))
	if err != nil {
		return nil, err
	}
	files, err := filepath.Glob(filepath.Join(root, RawDir, "*-data-beg2026.txt.zip"))
	if err != nil {
		return nil, err
	}
	if len(files) == 0 {
		return nil, fmt.Errorf("no %s/*-data-beg2026.txt.zip (fog fetch ref-igra, then the link data/atmo/press/raw)", RawDir)
	}
	sort.Strings(files)
	r := &Result{Inputs: []string{Stations, Historical}}
	for _, f := range files {
		r.Inputs = append(r.Inputs, RawDir+"/"+filepath.Base(f))
		if err := r.readZip(f, info); err != nil {
			return nil, err
		}
	}
	if r.Hist, err = readHist(filepath.Join(root, Historical)); err != nil {
		return nil, err
	}
	return r, nil
}

func quant(x []float64, q float64) float64 {
	if len(x) == 0 {
		return math.NaN()
	}
	y := append([]float64(nil), x...)
	sort.Float64s(y)
	i := q * float64(len(y)-1)
	lo := int(math.Floor(i))
	if lo+1 >= len(y) {
		return y[lo]
	}
	return y[lo] + (i-float64(lo))*(y[lo+1]-y[lo])
}

// Row is a station kept for the fit.
type Row struct {
	ID, Name             string
	Lat, Lon, Elev, P, T float64
	N                    int
	Out                  bool // set aside by the 3-SD rule
}

// Rows returns the stations with a known elevation and enough soundings, with their medians.
func (r *Result) Rows() []Row {
	var out []Row
	for _, s := range r.Stations {
		if len(s.P) < MinN || s.Elev < -998 || s.Name == "" {
			continue
		}
		out = append(out, Row{ID: s.ID, Name: s.Name, Lat: s.Lat, Lon: s.Lon, Elev: s.Elev, P: quant(s.P, .5), T: quant(s.T, .5), N: len(s.P)})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].ID < out[j].ID })
	return out
}

// Line is a least-squares fit y = a + b x.
type Line struct{ A, B, SA, SB, SD float64 }

func fit(x, y []float64) Line {
	n := float64(len(x))
	var mx, my float64
	for i := range x {
		mx += x[i]
		my += y[i]
	}
	mx /= n
	my /= n
	var sxx, sxy float64
	for i := range x {
		sxx += (x[i] - mx) * (x[i] - mx)
		sxy += (x[i] - mx) * (y[i] - my)
	}
	b := sxy / sxx
	a := my - b*mx
	var ss float64
	for i := range x {
		e := y[i] - a - b*x[i]
		ss += e * e
	}
	sd := math.Sqrt(ss / (n - 2))
	return Line{a, b, sd * math.Sqrt(1/n+mx*mx/sxx), sd / math.Sqrt(sxx), sd}
}

// Fit fits ln p against elevation, setting aside one at a time the station furthest from the line fitted on the others
// while it lies more than 3 SD from it.
func Fit(rows []Row) Line {
	for {
		var x, y []float64
		idx := []int{}
		for i, w := range rows {
			if !w.Out {
				x, y, idx = append(x, w.Elev), append(y, math.Log(w.P)), append(idx, i)
			}
		}
		worst, wz := -1, 3.0
		for k, i := range idx {
			xs := append(append([]float64(nil), x[:k]...), x[k+1:]...)
			ys := append(append([]float64(nil), y[:k]...), y[k+1:]...)
			l := fit(xs, ys)
			if z := math.Abs(y[k]-l.A-l.B*x[k]) / l.SD; z > wz {
				worst, wz = i, z
			}
		}
		if worst < 0 {
			return fit(x, y)
		}
		rows[worst].Out = true
	}
}

// PerierH is the scale height from Périer's readings: ln(p₀/p) = h/H through the origin.
func (r *Result) PerierH() (float64, []float64) {
	var p0 float64
	var sxx, sxy float64
	var each []float64
	for _, h := range r.Hist {
		if h.Source != "perier1648" {
			continue
		}
		if h.H == 0 {
			p0 = h.P
		}
	}
	for _, h := range r.Hist {
		if h.Source != "perier1648" || h.H == 0 {
			continue
		}
		y := math.Log(p0 / h.P)
		sxx += h.H * h.H
		sxy += h.H * y
		each = append(each, h.H/y)
	}
	return sxx / sxy, each
}

// Summary is fog build's report.
func (r *Result) Summary() string {
	rows := r.Rows()
	l := Fit(rows)
	out := 0
	for _, w := range rows {
		if w.Out {
			out++
		}
	}
	ph, _ := r.PerierH()
	return fmt.Sprintf("%d soundings, %d stations (%d set aside): p0 %.1f hPa, H %.0f ± %.0f m; Périer H %.0f m; %d values at 10 km",
		r.N, len(rows), out, math.Exp(l.A), -1/l.B, l.SB/(l.B*l.B), ph, len(r.Km[10]))
}

// File writes the station medians, the fit, the per-km profile and the historical readings.
func (r *Result) File() preset.File {
	rows := r.Rows()
	l := Fit(rows)
	var ts []float64
	nOut := 0
	for _, w := range rows {
		if !w.Out {
			ts = append(ts, w.T)
		} else {
			nOut++
		}
	}
	tMed := quant(ts, .5)
	ph, each := r.PerierH()
	for i := range each {
		each[i] = pyjson.Round(each[i], 0)
	}
	prof := []any{}
	for k := 0; k <= KmMax; k++ {
		if len(r.Km[k]) < 100 {
			continue
		}
		prof = append(prof, []any{k, len(r.Km[k]), pyjson.Round(math.Exp(quant(r.Km[k], .5)), 3), pyjson.Round(math.Exp(quant(r.Km[k], .05)), 3),
			pyjson.Round(math.Exp(quant(r.Km[k], .95)), 3), pyjson.Round(quant(r.KmT[k], .5), 1)})
	}
	hist := []any{}
	for _, h := range r.Hist {
		hist = append(hist, []any{h.Source, h.Site, pyjson.Round(h.H, 1), pyjson.Round(h.P, 2)})
	}
	obj := pyjson.Obj{
		{K: "soundings", V: r.N}, {K: "stations", V: len(rows)}, {K: "out", V: nOut},
		{K: "p0", V: pyjson.Round(math.Exp(l.A), 1)}, {K: "H", V: pyjson.Round(-1/l.B, 0)}, {K: "sH", V: pyjson.Round(l.SB/(l.B*l.B), 0)},
		{K: "sd", V: pyjson.Round(l.SD, 4)}, {K: "Tmed", V: pyjson.Round(tMed, 1)}, {K: "HT", V: pyjson.Round(RdOverG*tMed, 0)},
		{K: "perierH", V: pyjson.Round(ph, 0)}, {K: "perierEach", V: each},
		{K: "hist", V: hist}, {K: "prof", V: prof},
	}
	var b strings.Builder
	b.WriteString("export const ATMO_PRESS = " + pyjson.Dumps(obj, pyjson.Compact) + ";\n")
	b.WriteString("// [id, name, lat, lon, elevation m, soundings, median surface pressure hPa, median surface temperature K, set aside]\nexport const ATMO_PRESS_ST = [\n")
	for _, w := range rows {
		o := 0
		if w.Out {
			o = 1
		}
		b.WriteString(" " + pyjson.Dumps([]any{w.ID, w.Name, pyjson.Round(w.Lat, 2), pyjson.Round(w.Lon, 2), pyjson.Round(w.Elev, 0), w.N,
			pyjson.Round(w.P, 1), pyjson.Round(w.T, 1), o}, pyjson.Compact) + ",\n")
	}
	b.WriteString("];\n")
	return preset.File{
		Out: Out, Command: "build atmo-press", Inputs: r.Inputs,
		Notes: []string{"Pressure against height, measured: station barometers of every IGRA 2 station in 2026 against their levelled elevation",
			"(fit ln p = ln p0 - h/H, 3-SD rule), the soundings' pressure at each whole km of printed geopotential height (median, 5 and 95 %,",
			"median T: prof = [km, n, p50, p5, p95, T50]), Périer 1648 (Puy de Dôme, lignes of mercury against m above his lowest station)",
			"and Everest 1981 (hPa at 8,848 m): hist = [source, site, h m, p]. HT = (R_d/g) x median surface temperature."},
		Body: b.String(),
	}
}
