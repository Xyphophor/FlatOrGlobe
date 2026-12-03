// Package dipsextant builds src/data/presets/dip-sextant.js (dip tab, section "dip-sx-h2", 2026-12-03): the dip of the sea
// horizon measured directly, with no value of the Earth's radius.
//
// # Data
//
//   - J. Huddart, Phil. Trans. R. Soc. 87 (1797) 29-42, the example of pp. 40-41: the Sun's nearest limb measured with a
//     sextant from the south and from the north sea horizon at noon, with his corrections (refraction, the sextant's error,
//     the Sun's semidiameter) and his printed intermediate results (data/dip/sextant/huddart1797.csv).
//   - The Maine Surveyor (2019), as published by MCToon, "Horizon dip measured 1": a theodolite at 21.986 m, the dip of the
//     sea horizon from 20 readings on both faces (maine2019.csv).
//
// # Method
//
// Huddart: the two distances meet at the Sun, so with both horizons at eye level they would add up to 180°; each sea horizon
// lies one dip D below the true horizontal, so α_S + α_N = 180° + 2D (J. Huddart, p. 40; W. H. Wollaston, Phil. Trans. 93
// (1803) 1-11, for the back observation). Refraction raises the Sun by the same amount on both sides and cancels; the
// instrument's error and the semidiameter of the limb observed are added to both. The build recomputes Huddart's printed
// distances corrected for refraction and his printed sum, and fails if a single second differs: that is the check of the
// transcription. The Maine reading is copied as given; the page compares it with 1.76′√h and with the bare globe.
package dipsextant

import (
	"fmt"
	"math"
	"path/filepath"
	"strconv"
	"strings"

	"flatorglobe/tools/internal/csvx"
	"flatorglobe/tools/internal/preset"
	"flatorglobe/tools/internal/pyjson"
)

const (
	Dir     = "data/dip/sextant"
	Huddart = Dir + "/huddart1797.csv"
	Maine   = Dir + "/maine2019.csv"
	Out     = "src/data/presets/dip-sextant.js"
)

// Arcsec reads "+d m s" (sign optional, seconds may be decimal) as arcseconds.
func Arcsec(s string) (float64, error) {
	s = strings.TrimSpace(s)
	neg := strings.HasPrefix(s, "-")
	f := strings.Fields(strings.TrimLeft(s, "+-"))
	if len(f) != 3 {
		return 0, fmt.Errorf("angle %q: want \"d m s\"", s)
	}
	var v [3]float64
	for i, x := range f {
		var err error
		if v[i], err = strconv.ParseFloat(x, 64); err != nil {
			return 0, fmt.Errorf("angle %q", s)
		}
	}
	if v[1] >= 60 || v[2] >= 60 {
		return 0, fmt.Errorf("angle %q: minutes or seconds ≥ 60", s)
	}
	a := v[0]*3600 + v[1]*60 + v[2]
	if neg {
		a = -a
	}
	return a, nil
}

// Result of the build.
type Result struct {
	South, North       float64 // observed, arcsec
	Refr, Index, Semi  float64 // corrections (south side; refraction is opposite on the north), arcsec
	Sum, TwoD, D       float64 // reduced sum, twice the dip, the dip, arcsec
	Checked            int
	Bad                []string
	MaineEye, MaineDip float64 // m, arcsec
	MaineSD            float64 // arcsec
	MaineN             int
	MaineLat, MaineLon float64 // deg
}

// Compute reads the two transcriptions and checks Huddart's printed arithmetic.
func Compute(root string) (*Result, error) {
	t, err := csvx.ReadFile(filepath.Join(root, Huddart))
	if err != nil {
		return nil, err
	}
	r := &Result{}
	var corrS, corrN float64
	printed := map[string][2]float64{}
	var printedSum float64
	got := map[string]bool{}
	for _, row := range t.Rows {
		g := func(k string) string { v, _ := row.Get(k); return strings.TrimSpace(v) }
		kind, name := g("kind"), g("row")
		s, err := Arcsec(g("south"))
		if err != nil {
			return nil, fmt.Errorf("%s line %d: %w", Huddart, row.Line, err)
		}
		var n float64
		if kind != "printed_sum" {
			if n, err = Arcsec(g("north")); err != nil {
				return nil, fmt.Errorf("%s line %d: %w", Huddart, row.Line, err)
			}
		}
		switch kind {
		case "observed":
			r.South, r.North = s, n
		case "correction":
			corrS += s
			corrN += n
			switch {
			case strings.HasPrefix(name, "refraction"):
				r.Refr = s
			case strings.HasPrefix(name, "error"):
				r.Index = s
			case strings.Contains(name, "semidiameter"):
				r.Semi = s
			}
			if kind == "correction" && strings.HasPrefix(name, "refraction") {
				// the printed "distances corrected for refraction" follow this row
				printed["refr"] = [2]float64{r.South + s, r.North + n}
			}
		case "printed":
			got["printed"] = true
			want := printed["refr"]
			r.Checked += 2
			if want[0] != s || want[1] != n {
				r.Bad = append(r.Bad, fmt.Sprintf("distances corrected for refraction: printed %v/%v″, recomputed %v/%v″", s, n, want[0], want[1]))
			}
		case "printed_sum":
			printedSum = s
			got["sum"] = true
		default:
			return nil, fmt.Errorf("%s line %d: kind %q", Huddart, row.Line, kind)
		}
	}
	if !got["printed"] || !got["sum"] {
		return nil, fmt.Errorf("%s: the printed rows are missing", Huddart)
	}
	r.Sum = r.South + r.North + corrS + corrN
	r.Checked++
	if math.Abs(r.Sum-printedSum) > 0.5 {
		r.Bad = append(r.Bad, fmt.Sprintf("reduced sum: printed %v″, recomputed %v″", printedSum, r.Sum))
	}
	r.TwoD = r.Sum - 180*3600
	r.D = r.TwoD / 2
	m, err := csvx.ReadFile(filepath.Join(root, Maine))
	if err != nil {
		return nil, err
	}
	if len(m.Rows) != 1 {
		return nil, fmt.Errorf("%s: %d rows, want 1", Maine, len(m.Rows))
	}
	row := m.Rows[0]
	g := func(k string) string { v, _ := row.Get(k); return strings.TrimSpace(v) }
	if r.MaineEye, err = strconv.ParseFloat(g("eye_m"), 64); err != nil {
		return nil, fmt.Errorf("%s: eye_m %q", Maine, g("eye_m"))
	}
	if r.MaineDip, err = Arcsec(g("dip")); err != nil {
		return nil, fmt.Errorf("%s: %w", Maine, err)
	}
	if r.MaineSD, err = strconv.ParseFloat(g("dip_sd_arcsec"), 64); err != nil {
		return nil, fmt.Errorf("%s: dip_sd_arcsec", Maine)
	}
	if r.MaineN, err = strconv.Atoi(g("n")); err != nil {
		return nil, fmt.Errorf("%s: n", Maine)
	}
	for _, c := range []struct {
		k string
		v *float64
	}{{"lat", &r.MaineLat}, {"lon", &r.MaineLon}} {
		a, err := Arcsec(g(c.k))
		if err != nil {
			return nil, fmt.Errorf("%s: %w", Maine, err)
		}
		*c.v = a / 3600
	}
	return r, nil
}

// Summary is fog build's report.
func (r *Result) Summary() string {
	return fmt.Sprintf("Huddart: sum 180° + %.0f″, dip %.1f″ (%d printed values checked); Maine: %.0f″ at %.3f m",
		r.TwoD, r.D, r.Checked, r.MaineDip, r.MaineEye)
}

// File writes the preset.
func (r *Result) File() preset.File {
	rd := pyjson.Round
	obj := pyjson.Obj{
		{K: "huddart", V: pyjson.Obj{{K: "south", V: r.South}, {K: "north", V: r.North}, {K: "refr", V: r.Refr}, {K: "index", V: r.Index},
			{K: "semi", V: r.Semi}, {K: "sum", V: r.Sum}, {K: "twoD", V: r.TwoD}, {K: "D", V: r.D}, {K: "checked", V: r.Checked}}},
		{K: "maine", V: pyjson.Obj{{K: "eye", V: r.MaineEye}, {K: "dip", V: r.MaineDip}, {K: "sd", V: r.MaineSD}, {K: "n", V: r.MaineN},
			{K: "lat", V: rd(r.MaineLat, 6)}, {K: "lon", V: rd(r.MaineLon, 6)}}},
	}
	return preset.File{
		Out: Out, Command: "build dip-sextant", Inputs: []string{Huddart, Maine},
		Notes: []string{"The dip measured directly. Huddart (Phil. Trans. 87, 1797, pp. 40-41): the Sun's nearest limb from the south and north",
			"sea horizons at noon and his corrections, arcsec; sum = 180° + 2D (his printed values recomputed by the build).",
			"Maine Surveyor (2019, via mctoon.net): theodolite eye height (m) and dip (arcsec) as given."},
		Body: "export const DIP_SEXTANT = " + pyjson.Dumps(obj, pyjson.Compact) + ";\n",
	}
}
