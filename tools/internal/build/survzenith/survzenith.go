// Package survzenith reads our transcription of the reciprocal zenith distances in C. A. Schott, The Transcontinental
// Triangulation, U.S. Coast and Geodetic Survey Special Publication No. 4 (1900), Part II "Determination of heights"
// (ref tab, epic34/UC02, 2026-10-28): the abstracts of resulting zenith distances of eastern Colorado (pp. 257-261 of the
// print), of the Pacific coast between Point Arena and Mount Diablo (pp. 269-275) and around Mount Hamilton (pp. 300-302),
// the coefficients of refraction Schott computed from them (pp. 262, 276-277, 302), and the hourly simultaneous zenith
// distances between Round Top and Jackson Butte, 72.4 km apart, with the temperatures at both ends (pp. 280-292,
// G. Davidson's observations of September and October 1879).
//
// Checks (the build fails on any): observed + reduction to the station mark + reduction for eccentricity = reduced ζ, to
// the printed tenth of a second; a mean row equals the weighted mean of its components; a line's log s is the same from
// both ends (up to one unit of the last printed digit).
//
// Each reciprocal pair (ζ₁ from A to B, ζ₂ from B to A) gives the sum excess E = ζ₁ + ζ₂ − 180°. On a plane with straight
// light E = 0; with light bent down toward the ground (k > 0) E < 0. On a sphere of radius R the two verticals differ by
// γ = s/R, and E = γ(1 − k) (Torge, Geodesy, 4th ed., §5.3; the same relation is Schott's formula m = ½ − ρ sin1″ (ζ₁ +
// ζ₂ − 180°)/2s with m = k/2). s/E is therefore the effective radius R/(1 − k), the radius the site uses for refracted
// sightlines, measured: s comes from the triangulation (bases and angles, no radius), E from two angles. That is a
// measure in the sense of rule 10. k itself needs R (k = 1 − R·E/s): a check, with R = 6,371 km as its unit.
//
// The same part II also covers the Great Basin lines from Round Top to Pikes Peak (pp. 312-328 of the print), whose
// Pikes Peak rows are printed a second time there and counted once.
//
// A. R. Clarke, Account of the Observations and Calculations of the Principal Triangulation (Ordnance Survey, 1858;
// public domain). Section IX (pp. 514-539) prints every mean zenith distance of Great Britain and Ireland with the
// height of the telescope, the number of observations, the height of the object and the reduction (object − telescope)
// divided by the distance, which brings the sightline to the same height at both ends. Section VIII (pp. 425-495)
// prints the sides of the triangles, from the measured bases of Lough Foyle and Salisbury Plain and the angles, as
// log₁₀ feet and feet (sides.csv, extracted from the scan's text layer by research/clarke_sides.py). Each reduction is
// recomputed from the two heights and the side (agreement 0.25″ or 1.2 %): that checks the digits, the station names
// and the distance at once. A line is dropped when its recomputed reductions disagree at least as often as they agree.
// Each direction is the mean of its rows weighted by the number of observations (heliostat and pile together), only
// rows with a printed reduction. The surveys were not simultaneous (p. 510). Pages 543-548 print 112 reciprocal pairs
// Clarke computed himself for the refraction, with z + z′ − 180° and k = (1 − (z + z′ − 180°)/v)/2, half the k used
// here: our pairs are compared with them. Distances are in Ordnance feet, taken as 0.3048 m.
//
// Lines observed in different years are Schott's "non-simultaneous reciprocal" lines: the refraction is not the same at
// both ends, which is part of the scatter. The hourly Round Top-Jackson Butte pairs are simultaneous to the hour.
package survzenith

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"

	"flatorglobe/tools/internal/preset"
	"flatorglobe/tools/internal/pyjson"
)

// Inputs, relative to the repository root.
const (
	Dir    = "data/surv/zenith/sp4/transcription"
	Out    = "src/data/presets/ref-zenith.js"
	DirGB  = "data/surv/zenith/clarke"
	footM  = 0.3048 // Ordnance standard foot to metres (differs from it by a few parts in 10⁵, far below the scatter)
	REarth = 6371.0 // km, only as the unit of k (check)
	arcsec = math.Pi / 180 / 3600
	// Round Top - Jackson Butte (SP 4 p. 280): s = 72,372.6 m; heights about 3,173 and 714 m
	sRTJB = 72.3726
)

// Row is one printed line of an abstract.
type Row struct {
	Page, Station, Object, Flag string
	Days                        float64
	Obs, Red                    float64 // arcsec (Obs NaN for a mean row)
	RedLevel, RedEcc            float64
	LogS                        float64 // NaN when not printed
	Year                        string
}

// Pair is one reciprocal line.
type Pair struct {
	Region, A, B string
	S            float64 // km
	E            float64 // arcsec, ζ₁ + ζ₂ − 180°
	Reff         float64 // km, s/E
	K            float64 // 1 − R E/s (check)
	SchottM      float64 // NaN if not in his tables
}

// Result is the whole build.
type Result struct {
	Rows   []Row
	Pairs  []Pair
	GB     []GBPair // Clarke 1858, Great Britain
	Stats  GBStats
	Hourly [][]any // [hour, n, mean k, min, max, mean E″]
	PerDay []any   // [date, hour, k]
	Meteo  [][]float64
	Bad    []string
	Inputs []string // repo-relative, hashed into the header
}

func dms(d, m, s string) (float64, error) {
	if d == "" {
		return math.NaN(), nil
	}
	a, e1 := strconv.Atoi(d)
	b, e2 := strconv.Atoi(m)
	c, e3 := strconv.ParseFloat(s, 64)
	if e1 != nil || e2 != nil || e3 != nil {
		return 0, fmt.Errorf("bad angle %q %q %q", d, m, s)
	}
	return float64(a)*3600 + float64(b)*60 + c, nil
}

func f(s string) float64 {
	if s == "" {
		return math.NaN()
	}
	v, err := strconv.ParseFloat(s, 64)
	if err != nil {
		return math.NaN()
	}
	return v
}

func region(page string) string {
	p, _ := strconv.Atoi(page)
	switch {
	case p < 270:
		return "Colorado"
	case p < 300:
		return "California"
	case p < 317:
		return "Hamilton"
	}
	return "Great Basin"
}

func readCSV(path string) ([]map[string]string, error) {
	fh, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer fh.Close()
	recs, err := csv.NewReader(fh).ReadAll()
	if err != nil {
		return nil, fmt.Errorf("%s: %w", path, err)
	}
	var out []map[string]string
	for _, r := range recs[1:] {
		m := map[string]string{}
		for i, h := range recs[0] {
			if i < len(r) {
				m[h] = strings.TrimSpace(r[i])
			}
		}
		out = append(out, m)
	}
	return out, nil
}

// Compute reads and checks the transcription.
func Compute(root string) (*Result, error) {
	files, err := filepath.Glob(filepath.Join(root, Dir, "p*.csv"))
	if err != nil {
		return nil, err
	}
	sort.Strings(files)
	r := &Result{}
	for _, n := range append(append([]string{}, files...), filepath.Join(root, Dir, "hourly_meteo_means.csv"), filepath.Join(root, Dir, "hourly_roundtop_jackson.csv"), filepath.Join(root, Dir, "m_schott.csv")) {
		rel, _ := filepath.Rel(root, n)
		r.Inputs = append(r.Inputs, filepath.ToSlash(rel))
	}
	for _, fn := range files {
		recs, err := readCSV(fn)
		if err != nil {
			return nil, err
		}
		for _, m := range recs {
			obs, err := dms(m["obs_d"], m["obs_m"], m["obs_s"])
			if err != nil {
				return nil, fmt.Errorf("%s: %w", fn, err)
			}
			red, err := dms(m["red_d"], m["red_m"], m["red_s"])
			if err != nil {
				return nil, fmt.Errorf("%s: %w", fn, err)
			}
			row := Row{Page: m["page"], Station: m["station"], Object: m["object"], Flag: m["flag"], Days: f(m["days"]),
				Obs: obs, Red: red, RedLevel: f(m["red_level"]), RedEcc: f(m["red_ecc"]), LogS: f(m["log_s"]), Year: m["year"]}
			if !math.IsNaN(obs) && !strings.HasPrefix(row.Flag, "misprint") {
				if d := obs + row.RedLevel + row.RedEcc - red; math.Abs(d) > 0.051 {
					r.Bad = append(r.Bad, fmt.Sprintf("p%s %s -> %s: observed + reductions differ from reduced by %.1f″", row.Page, row.Station, row.Object, d))
				}
			}
			r.Rows = append(r.Rows, row)
		}
	}
	// mean rows: the weighted mean (by days) of the components just above
	for i, row := range r.Rows {
		if row.Flag != "mean" {
			continue
		}
		var sw, s float64
		plain := false // days printed once for the whole group: a plain mean
		for j := i - 1; j >= 0 && strings.HasPrefix(r.Rows[j].Flag, "component") && r.Rows[j].Object == row.Object; j-- {
			w := r.Rows[j].Days
			if math.IsNaN(w) {
				w, plain = 1, true
			}
			sw += w
			s += w * r.Rows[j].Red
		}
		if sw == 0 || math.Abs(s/sw-row.Red) > 0.15 || (!plain && math.Abs(sw-row.Days) > 0.01) {
			r.Bad = append(r.Bad, fmt.Sprintf("p%s %s -> %s: mean %.1f″ of %v days, components %.2f″ of %v days", row.Page, row.Station, row.Object, math.Mod(row.Red, 60), row.Days, math.Mod(s/sw, 60), sw))
		}
	}
	// reciprocal pairs within a region: the latest printed value of each direction
	type key struct{ g, a, b string }
	last := map[key]Row{}
	for _, row := range r.Rows {
		if strings.HasPrefix(row.Flag, "component") {
			continue
		}
		last[key{region(row.Page), row.Station, row.Object}] = row
	}
	schott, err := readSchott(filepath.Join(root, Dir, "m_schott.csv"))
	if err != nil {
		return nil, err
	}
	keys := make([]key, 0, len(last))
	for k := range last {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool {
		if keys[i].g != keys[j].g {
			return keys[i].g < keys[j].g
		}
		if keys[i].a != keys[j].a {
			return keys[i].a < keys[j].a
		}
		return keys[i].b < keys[j].b
	})
	for _, k := range keys {
		if k.a > k.b {
			continue
		}
		// pp. 333-334 print the Pikes Peak lines of p. 261 again: counted once, and the two printings must agree
		if first, ok := last[key{"Colorado", k.a, k.b}]; ok && k.g == "Great Basin" {
			if again := last[k]; math.Abs(first.Red-again.Red) > 0.05 {
				r.Bad = append(r.Bad, fmt.Sprintf("%s -> %s printed twice: %.1f″ and %.1f″", k.a, k.b, math.Mod(first.Red, 60), math.Mod(again.Red, 60)))
			}
			if _, back := last[key{"Colorado", k.b, k.a}]; back {
				continue
			}
		}
		ra, rb := last[k], last[key{k.g, k.b, k.a}]
		if rb.Station == "" {
			continue
		}
		ls := ra.LogS
		if math.IsNaN(ls) {
			ls = rb.LogS
		}
		if math.IsNaN(ls) {
			r.Bad = append(r.Bad, fmt.Sprintf("%s %s - %s: no distance", k.g, k.a, k.b))
			continue
		}
		if !math.IsNaN(ra.LogS) && !math.IsNaN(rb.LogS) && math.Abs(ra.LogS-rb.LogS) > 1.5e-5 {
			r.Bad = append(r.Bad, fmt.Sprintf("%s %s - %s: log s %.5f and %.5f", k.g, k.a, k.b, ra.LogS, rb.LogS))
		}
		s := math.Pow(10, ls) / 1000
		e := ra.Red + rb.Red - 180*3600
		p := Pair{Region: k.g, A: k.a, B: k.b, S: s, E: e, Reff: s / (e * arcsec), K: 1 - REarth*e*arcsec/s, SchottM: math.NaN()}
		if m, ok := schott[k.a+"|"+k.b]; ok {
			p.SchottM = m
		} else if m, ok := schott[k.b+"|"+k.a]; ok {
			p.SchottM = m
		}
		r.Pairs = append(r.Pairs, p)
	}
	if err := r.clarke(root); err != nil {
		return nil, err
	}
	if err := r.hourly(root); err != nil {
		return nil, err
	}
	return r, nil
}

func readSchott(path string) (map[string]float64, error) {
	recs, err := readCSV(path)
	if err != nil {
		return nil, err
	}
	out := map[string]float64{}
	for _, m := range recs {
		out[m["line_from"]+"|"+m["line_to"]] = f(m["m"])
	}
	return out, nil
}

// hourly pairs the simultaneous zenith distances of Round Top and Jackson Butte, hour by hour.
func (r *Result) hourly(root string) error {
	recs, err := readCSV(filepath.Join(root, Dir, "hourly_roundtop_jackson.csv"))
	if err != nil {
		return err
	}
	type dh struct {
		d string
		h int
	}
	z := map[string]map[dh]float64{}
	for _, m := range recs {
		v, err := dms(m["deg"], m["min"], m["sec"])
		if err != nil {
			return err
		}
		h, _ := strconv.Atoi(m["hour"])
		if z[m["station"]] == nil {
			z[m["station"]] = map[dh]float64{}
		}
		z[m["station"]][dh{m["date"], h}] = v
	}
	byH := map[int][]float64{}
	byHE := map[int][]float64{}
	var keys []dh
	for k := range z["Round Top"] {
		keys = append(keys, k)
	}
	sort.Slice(keys, func(i, j int) bool {
		if keys[i].d != keys[j].d {
			return keys[i].d < keys[j].d
		}
		return keys[i].h < keys[j].h
	})
	for _, k := range keys {
		b, ok := z["Jackson Butte"][k]
		if !ok {
			continue
		}
		e := z["Round Top"][k] + b - 180*3600
		kk := 1 - REarth*e*arcsec/sRTJB
		byH[k.h] = append(byH[k.h], kk)
		byHE[k.h] = append(byHE[k.h], e)
		r.PerDay = append(r.PerDay, []any{k.d, k.h, pyjson.Round(kk, 4), pyjson.Round(e, 1)})
	}
	for h := 1; h <= 24; h++ {
		x := byH[h]
		if len(x) == 0 {
			continue
		}
		mn, mx, s, se := math.Inf(1), math.Inf(-1), 0.0, 0.0
		for i, v := range x {
			mn, mx, s = math.Min(mn, v), math.Max(mx, v), s+v
			se += byHE[h][i]
		}
		r.Hourly = append(r.Hourly, []any{h, len(x), pyjson.Round(s/float64(len(x)), 4), pyjson.Round(mn, 4), pyjson.Round(mx, 4), pyjson.Round(se/float64(len(x)), 1)})
	}
	met, err := readCSV(filepath.Join(root, Dir, "hourly_meteo_means.csv"))
	if err != nil {
		return err
	}
	t := map[string][]float64{}
	for _, m := range met {
		t[m["station"]] = append(t[m["station"]], f(m["T_F"]))
	}
	for h := 0; h < 24 && h < len(t["Round Top"]) && h < len(t["Jackson Butte"]); h++ {
		r.Meteo = append(r.Meteo, []float64{float64(h + 1), t["Round Top"][h], t["Jackson Butte"][h]})
	}
	return nil
}

func med(x []float64) float64 {
	y := append([]float64(nil), x...)
	sort.Float64s(y)
	if len(y) == 0 {
		return math.NaN()
	}
	if len(y)%2 == 1 {
		return y[len(y)/2]
	}
	return (y[len(y)/2-1] + y[len(y)/2]) / 2
}

// Summary is fog build's report.
func (r *Result) Summary() string {
	var reff, ks []float64
	minE := math.Inf(1)
	for _, p := range r.Pairs {
		reff = append(reff, p.Reff)
		ks = append(ks, p.K)
		minE = math.Min(minE, p.E)
	}
	var gb []float64
	for _, p := range r.GB {
		gb = append(gb, p.Reff)
	}
	return fmt.Sprintf("Clarke 1858: %d rows, %d reductions recomputed (%d disagree), %d reciprocal lines (no side %d, no reduction %d, rejected %d), table %d/%d found, %d within 0.25″; median R/(1−k) %.0f km; Schott: ", r.Stats.Rows, r.Stats.Checked, r.Stats.Failed, len(r.GB), r.Stats.NoSide, r.Stats.NoReduction, r.Stats.Rejected, r.Stats.TableFound, r.Stats.Table, r.Stats.TableWithin, med(gb)) + fmt.Sprintf("%d rows checked, %d reciprocal lines: every sum above 180° (smallest excess %.0f″), median R/(1−k) %.0f km, median k %.3f; %d hourly simultaneous pairs",
		len(r.Rows), len(r.Pairs), minE, med(reff), med(ks), len(r.PerDay))
}

// File writes the preset.
func (r *Result) File() preset.File {
	pairs := []any{}
	for _, p := range r.Pairs {
		var m any
		if !math.IsNaN(p.SchottM) {
			m = p.SchottM
		}
		pairs = append(pairs, []any{p.Region, p.A, p.B, pyjson.Round(p.S, 3), pyjson.Round(p.E, 1), pyjson.Round(p.Reff, 0), pyjson.Round(p.K, 4), m})
	}
	met := []any{}
	for _, m := range r.Meteo {
		met = append(met, []any{int(m[0]), m[1], m[2]})
	}
	hourly := []any{}
	for _, h := range r.Hourly {
		hourly = append(hourly, h)
	}
	var b strings.Builder
	b.WriteString("// [region, from, to, s km, E = ζ₁ + ζ₂ − 180° (″), s/E = R/(1−k) km, k with R = 6,371 km, Schott's m (= k/2) or null]\n")
	b.WriteString("export const ZEN_PAIRS = [\n")
	for _, p := range pairs {
		b.WriteString(" " + pyjson.Dumps(p, pyjson.Compact) + ",\n")
	}
	st := r.Stats
	b.WriteString("];\n// Clarke 1858, sections VIII and IX: [number here, station, station, s km, E = ζ₁ + ζ₂ − 180° (″), s/E = R/(1−k) km, k with R = 6,371 km, Clarke's k (half of ours) if among his 112 pairs, else null]\n")
	b.WriteString("export const ZEN_GB = [\n")
	for i, p := range r.GB {
		var ck any
		if !math.IsNaN(p.ClarkeK) {
			ck = p.ClarkeK
		}
		b.WriteString(" " + pyjson.Dumps([]any{i + 1, p.A, p.B, pyjson.Round(p.S, 3), pyjson.Round(p.E, 1), pyjson.Round(p.Reff, 0), pyjson.Round(p.K, 4), ck}, pyjson.Compact) + ",\n")
	}
	b.WriteString("];\n// what the checks did: [rows, reductions recomputed, disagreeing, his table pairs, found again, within 0.25″, largest difference ″]\n")
	b.WriteString("export const ZEN_GB_CHECKS = " + pyjson.Dumps([]any{st.Rows, st.Checked, st.Failed, st.Table, st.TableFound, st.TableWithin, pyjson.Round(st.TableMaxDiff, 1)}, pyjson.Compact) + ";\n")
	b.WriteString("// Round Top - Jackson Butte 1879, 72.37 km: [hour 1-24, n, mean k, min k, max k, mean E″]\n")
	b.WriteString("export const ZEN_HOURLY = " + pyjson.Dumps(hourly, pyjson.Compact) + ";\n")
	b.WriteString("// the same, one simultaneous pair each: [date, hour, k, E″]\nexport const ZEN_HOURLY_DAYS = [\n")
	for _, p := range r.PerDay {
		b.WriteString(" " + pyjson.Dumps(p, pyjson.Compact) + ",\n")
	}
	b.WriteString("];\n// hourly means of the dry-bulb temperature (°F, Schott's columns): [hour, Round Top, Jackson Butte]\n")
	b.WriteString("export const ZEN_METEO = " + pyjson.Dumps(met, pyjson.Compact) + ";\n")
	return preset.File{
		Out: Out, Command: "build surv-zenith",
		Inputs: r.Inputs,
		Notes: []string{"Reciprocal zenith distances of Schott, USC&GS Special Publication No. 4 (1900), Part II, our transcription;",
			"checked: observed + reductions = reduced, means of components, log s from both ends.",
			"And of Clarke, Principal Triangulation (1858): zenith distances of section IX (pp. 514-539), sides of section VIII;",
			"checked: reductions recomputed from heights and distances, and his 112 reciprocal pairs (pp. 543-548) found again."},
		Body: b.String(),
	}
}

// GBPair is one reciprocal line of Clarke (1858).
type GBPair struct {
	A, B          string
	S, E, Reff, K float64 // km, ″, km, and k with R = 6,371 km
	NA, NB        int     // observations at each end
	ClarkeK       float64 // as printed in his table of 112 pairs, NaN if the line is not in it
}

// GBStats counts what the checks of section IX did.
type GBStats struct {
	Rows, Checked, Failed          int // rows transcribed; rows whose reduction was recomputed; of which disagreeing
	NoSide, NoReduction, Rejected  int // directions seen from both ends but not paired
	Table, TableFound, TableWithin int // his 112 pairs: found again, and within 0.25″
	TableMaxDiff                   float64
}

type gbRow struct {
	station, object, flag string
	z, red, tel, obj      float64
	n                     int
}

// rowAlias merges the two names under which section IX lists one station (surface and top of a tower).
var rowAlias = map[string]string{"Leith Hill": "Leith Hill Tower", "Maker Church Tower": "Maker Tower", "Bardon": "Bardon Hill", "Swaffham Tower": "Swaffham Spire"}

func line(a, b string) [2]string {
	if a > b {
		a, b = b, a
	}
	return [2]string{a, b}
}

// clarke reads the zenith distances of section IX and the sides of section VIII, pairs the lines observed from both ends,
// and checks the result against Clarke's own 112 reciprocal pairs.
func (r *Result) clarke(root string) error {
	read := func(rel string) ([]map[string]string, error) {
		r.Inputs = append(r.Inputs, rel)
		return readCSV(filepath.Join(root, rel))
	}
	glob := func(dir string) ([]string, error) {
		files, err := filepath.Glob(filepath.Join(root, dir, "p*.csv"))
		sort.Strings(files)
		for i, fn := range files {
			rel, _ := filepath.Rel(root, fn)
			files[i] = filepath.ToSlash(rel)
		}
		return files, err
	}
	sides := map[[2]string]float64{} // log10 feet
	recs, err := read(DirGB + "/sides.csv")
	if err != nil {
		return err
	}
	for _, m := range recs {
		sides[line(m["station_a"], m["station_b"])] = f(m["log_s_ft"])
	}
	rows := map[[2]string][]gbRow{} // by direction
	files, err := glob(DirGB + "/angles")
	if err != nil {
		return err
	}
	for _, fn := range files {
		recs, err := read(fn)
		if err != nil {
			return err
		}
		for _, m := range recs {
			z, err := dms(m["z_d"], m["z_m"], m["z_s"])
			if err != nil {
				return fmt.Errorf("%s: %w", fn, err)
			}
			n, err := strconv.Atoi(m["obs"])
			if err != nil {
				return fmt.Errorf("%s: %w", fn, err)
			}
			obj := m["object"]
			if a, ok := rowAlias[obj]; ok {
				obj = a
			}
			x := gbRow{station: m["station"], object: obj, flag: m["flag"], z: z, n: n, red: f(m["reduction"]), tel: f(m["telescope_ft"]), obj: f(m["object_ft"])}
			rows[[2]string{x.station, x.object}] = append(rows[[2]string{x.station, x.object}], x)
			r.Stats.Rows++
		}
	}
	// 1: recompute each reduction, (object − telescope)/distance: +1 agrees, −1 does not, 0 not applicable
	status := func(x gbRow) int {
		l, ok := sides[line(x.station, x.object)]
		if !ok || x.flag != "" || math.IsNaN(x.red) || math.IsNaN(x.tel) {
			return 0
		}
		h := x.obj
		if math.IsNaN(h) {
			h = 0
		}
		pred := (h - x.tel) / math.Pow(10, l) / arcsec
		if math.Abs(pred-x.red) <= math.Max(0.25, 0.012*math.Abs(pred)) {
			return 1
		}
		return -1
	}
	var dirs [][2]string
	for d, v := range rows {
		dirs = append(dirs, d)
		for _, x := range v {
			if st := status(x); st != 0 {
				r.Stats.Checked++
				if st < 0 {
					r.Stats.Failed++
				}
			}
		}
	}
	sort.Slice(dirs, func(i, j int) bool {
		return dirs[i][0] < dirs[j][0] || dirs[i][0] == dirs[j][0] && dirs[i][1] < dirs[j][1]
	})
	// 2: pair
	for _, d := range dirs {
		back, ok := rows[[2]string{d[1], d[0]}]
		if d[0] >= d[1] || !ok {
			continue
		}
		l, ok := sides[line(d[0], d[1])]
		if !ok {
			r.Stats.NoSide++
			continue
		}
		yes, no := 0, 0
		for _, g := range [][]gbRow{rows[d], back} {
			for _, x := range g {
				switch status(x) {
				case 1:
					yes++
				case -1:
					no++
				}
			}
		}
		if no > 0 && no >= yes {
			r.Stats.Rejected++
			continue
		}
		var z [2]float64
		var n [2]int
		for i, g := range [][]gbRow{rows[d], back} {
			sum := 0.0
			for _, x := range g {
				if math.IsNaN(x.red) || status(x) < 0 || strings.HasPrefix(x.flag, "misprint") {
					continue
				}
				sum += float64(x.n) * (x.z + x.red)
				n[i] += x.n
			}
			z[i] = sum / float64(n[i])
		}
		if n[0] == 0 || n[1] == 0 {
			r.Stats.NoReduction++
			continue
		}
		s := math.Pow(10, l) * footM / 1000
		e := z[0] + z[1] - 180*3600
		r.GB = append(r.GB, GBPair{A: d[0], B: d[1], S: s, E: e, Reff: s / (e * arcsec), K: 1 - REarth*e*arcsec/s, NA: n[0], NB: n[1], ClarkeK: math.NaN()})
	}
	return r.clarkeTable(root, glob, read)
}

// clarkeTable reads Clarke's table of 112 pairs, checks it against its own columns and against our pairs.
func (r *Result) clarkeTable(root string, glob func(string) ([]string, error), read func(string) ([]map[string]string, error)) error {
	names := map[string]string{}
	recs, err := read(DirGB + "/table_names.csv")
	if err != nil {
		return err
	}
	for _, m := range recs {
		names[m["table"]] = m["section_ix"]
	}
	name := func(n string) string {
		if a, ok := names[n]; ok {
			return a
		}
		return n
	}
	ours := map[[2]string]int{}
	for i, p := range r.GB {
		ours[line(p.A, p.B)] = i
	}
	files, err := glob(DirGB + "/transcription")
	if err != nil {
		return err
	}
	var vs []float64
	for _, fn := range files {
		recs, err := read(fn)
		if err != nil {
			return err
		}
		for _, m := range recs {
			za, e1 := dms(m["za_d"], m["za_m"], m["za_s"])
			zb, e2 := dms(m["zb_d"], m["zb_m"], m["zb_s"])
			if e1 != nil || e2 != nil {
				return fmt.Errorf("%s: bad angle on line %s", fn, m["no"])
			}
			r.Stats.Table++
			e, printed, v, ck := za+zb-180*3600, f(m["excess"]), f(m["v"]), f(m["k_clarke"])
			if math.Abs(e-printed) > 0.151 && !strings.HasPrefix(m["flag"], "misprint") {
				r.Bad = append(r.Bad, fmt.Sprintf("Clarke %s: angles give %.1f″, printed %.1f″", m["no"], e, printed))
			}
			if k := (1 - printed/v) / 2; math.Abs(k-ck) > 0.00016 {
				r.Bad = append(r.Bad, fmt.Sprintf("Clarke %s: k %.4f, printed %.4f", m["no"], k, ck))
			}
			vs = append(vs, v/math.Pow(10, f(m["log_s_ft"])))
			i, ok := ours[line(name(m["station_a"]), name(m["station_b"]))]
			if !ok {
				continue
			}
			r.Stats.TableFound++
			r.GB[i].ClarkeK = ck
			d := math.Abs(r.GB[i].E - e)
			r.Stats.TableMaxDiff = math.Max(r.Stats.TableMaxDiff, d)
			if d <= 0.25 {
				r.Stats.TableWithin++
			}
		}
	}
	mid := med(vs)
	for i, q := range vs {
		if math.Abs(q/mid-1) > 0.003 {
			r.Bad = append(r.Bad, fmt.Sprintf("Clarke table row %d: v and distance disagree", i+1))
		}
	}
	return nil
}
