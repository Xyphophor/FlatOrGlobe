// Package starhist compares four historical star catalogues with Hipparcos (star tab, section "sky-h2d", 2026-12-03):
// the stars' longitudes drift with the precession of the equinoxes, their angles to one another stay, and a few bright
// stars have moved by themselves since Ptolemy, as Halley found in 1718.
//
// # Data
//
// The machine-readable catalogues of F. Verbunt and R. H. van Gent, with their identification of each entry with a
// Hipparcos star: Ptolemy's Almagest (Astron. Astrophys. 544 (2012) A31, epoch of the catalogue AD 137, the first year of
// Antoninus), Ulugh Beg (same paper, Samarkand, 1437), Tycho Brahe (516 (2010) A28, 1601) and Hevelius (516 (2010) A29,
// 1661), read from VizieR; and the Hipparcos main catalogue (ESA SP-1200, 1997, VizieR I/239) for every star brighter than
// V = 6.5. Only identifications Verbunt and van Gent call secure (flag I = 1) are used, and Ulugh Beg's entries taken from
// Ptolemy through al-Sufi (n_U = c) are left out.
//
// # Method
//
//  1. Precession measured. Each Hipparcos star is moved back to the catalogue's date by its own proper motion (a straight
//     line on the sky, the catalogue's standard model without radial velocity, ESA SP-1200 vol. 1 § 1.5.5), turned into
//     ecliptic coordinates of J2000 (obliquity 23.4392911°), and the old longitude is subtracted: Δλ = λ_J2000 − λ_cat.
//     No precession model enters. Entries more than 3 robust standard deviations (1.4826 × the median absolute deviation)
//     from the median are set aside, the site's rule; the mean of the others, divided by the catalogue's age in years,
//     is the rate. The rates are compared with the IAU 2006 general precession in longitude, p_A = 5028.796195 T +
//     1.1054348 T² arcseconds (N. Capitaine, P. T. Wallace and J. Chapront, Astron. Astrophys. 412 (2003) 567-586).
//  2. Shapes. For every pair of retained stars of a catalogue less than 15° apart, the angle between them in the
//     catalogue against the same angle in Hipparcos (at the catalogue's date): angles do not depend on the frame, so the
//     difference measures the catalogue's own accuracy, and nothing else.
//  3. Proper motion (Halley, Phil. Trans. 30 (1718) 736). For Arcturus, Sirius, Procyon and Aldebaran, the catalogue's
//     position against the Hipparcos star carried to the ecliptic and equinox of the catalogue's date by the IAU 2006
//     precession (P03 angles ζ_A, z_A, θ_A and the obliquity ε_A of Capitaine et al. 2003), once with its proper motion and
//     once without; each catalogue's median offset over all its stars is removed first (its zero point: Ptolemy's
//     longitudes, for example, are about a degree off as a whole). Over 19 centuries the P03 polynomials are good to well
//     under the old catalogues' arcminutes.
//
// Rule 10: no radius, no Ω and no astronomical unit enter or come out; the section carries no evidence badge.
package starhist

import (
	"bufio"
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

const (
	Dir     = "data/star/hist"
	HipFile = Dir + "/raw/hip.tsv"
	Out     = "src/data/presets/star-hist.js"
	d2r     = math.Pi / 180
	mas     = d2r / 3600000
	Eps0    = 23.4392911 // deg, obliquity of J2000 (IAU 1980, as in star-hip)
	HipEp   = 1991.25
	SepMax  = 15.0 // deg
)

// Catalogue describes one input file.
type Catalogue struct {
	ID, Name string
	File     string
	Epoch    float64
	ColHIP   string
	ColMag   string
	Skip     string // column whose non-blank value removes the entry (Ulugh Beg's n_U)
}

var Catalogues = []Catalogue{
	{"ptolemy", "Ptolemy", Dir + "/raw/ptolemy.tsv", 137, "HIP", "VP", ""},
	{"ulughbeg", "Ulugh Beg", Dir + "/raw/ulughbeg.tsv", 1437, "HIP", "VU", "n_U"},
	{"tycho", "Tycho Brahe", Dir + "/raw/tycho.tsv", 1601, "HIP", "VB", ""},
	{"hevelius", "Hevelius", Dir + "/raw/hevelius.tsv", 1661, "HIP", "VH", ""},
}

// Halley's stars and the asterisms drawn on the page (HIP numbers; lines join pairs of indices).
var (
	Movers = []struct {
		HIP  int
		Name string
	}{{69673, "Arcturus"}, {32349, "Sirius"}, {37279, "Procyon"}, {21421, "Aldebaran"}}
	Asterisms = []struct {
		ID    string
		HIP   []int
		Lines [][2]int
	}{
		{"ori", []int{27989, 25336, 26207, 25930, 26311, 26727, 24436, 27366}, [][2]int{{0, 1}, {0, 2}, {1, 2}, {1, 3}, {3, 4}, {4, 5}, {5, 0}, {3, 6}, {5, 7}}},
		{"uma", []int{54061, 53910, 58001, 59774, 62956, 65378, 67301}, [][2]int{{0, 1}, {1, 2}, {2, 3}, {3, 0}, {3, 4}, {4, 5}, {5, 6}}},
		{"cas", []int{746, 3179, 4427, 6686, 8886}, [][2]int{{0, 1}, {1, 2}, {2, 3}, {3, 4}}},
		{"leo", []int{49669, 49583, 50583, 50335, 48455, 47908, 54872, 54879, 57632}, [][2]int{{0, 1}, {1, 2}, {2, 3}, {3, 4}, {4, 5}, {2, 6}, {6, 7}, {7, 0}, {6, 8}, {8, 7}}},
	}
)

// table reads a VizieR tab-separated answer: '#' comments, a header of names, a line of units, a rule of dashes, rows.
func table(path string) ([]map[string]string, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, fmt.Errorf("%w (fog fetch star-hist)", err)
	}
	defer f.Close()
	var head []string
	state := 0
	var rows []map[string]string
	sc := bufio.NewScanner(f)
	sc.Buffer(make([]byte, 1<<16), 1<<20)
	for sc.Scan() {
		ln := sc.Text()
		if strings.HasPrefix(ln, "#") || strings.TrimSpace(ln) == "" {
			continue
		}
		c := strings.Split(ln, "\t")
		switch state {
		case 0:
			head = c
			state = 1
		case 1:
			if strings.HasPrefix(strings.TrimSpace(ln), "--") {
				state = 2
			}
		default:
			if len(c) != len(head) {
				return nil, fmt.Errorf("%s: %d columns, header has %d: %q", path, len(c), len(head), ln)
			}
			m := map[string]string{}
			for i, h := range head {
				m[h] = strings.TrimSpace(c[i])
			}
			rows = append(rows, m)
		}
	}
	return rows, sc.Err()
}

// Sexa reads "ddd:mm.m" or "+dd:mm" as degrees.
func Sexa(s string) (float64, error) {
	s = strings.TrimSpace(s)
	neg := strings.HasPrefix(s, "-")
	s = strings.TrimLeft(s, "+-")
	p := strings.Split(s, ":")
	if len(p) != 2 {
		return 0, fmt.Errorf("angle %q", s)
	}
	d, e1 := strconv.ParseFloat(p[0], 64)
	m, e2 := strconv.ParseFloat(p[1], 64)
	if e1 != nil || e2 != nil || m >= 60 {
		return 0, fmt.Errorf("angle %q", s)
	}
	v := d + m/60
	if neg {
		v = -v
	}
	return v, nil
}

// Star is a Hipparcos entry.
type Star struct{ V, RA, Dec, PMRA, PMDe float64 }

func readHip(path string) (map[int]Star, error) {
	rows, err := table(path)
	if err != nil {
		return nil, err
	}
	out := map[int]Star{}
	for _, r := range rows {
		h, err := strconv.Atoi(r["HIP"])
		if err != nil {
			return nil, fmt.Errorf("%s: HIP %q", path, r["HIP"])
		}
		var s Star
		ok := true
		for _, c := range []struct {
			k string
			v *float64
		}{{"Vmag", &s.V}, {"RAICRS", &s.RA}, {"DEICRS", &s.Dec}, {"pmRA", &s.PMRA}, {"pmDE", &s.PMDe}} {
			if *c.v, err = strconv.ParseFloat(r[c.k], 64); err != nil {
				ok = false
			}
		}
		if ok {
			out[h] = s
		}
	}
	return out, nil
}

type vec [3]float64

func unit(ra, dec float64) vec {
	return vec{math.Cos(dec) * math.Cos(ra), math.Cos(dec) * math.Sin(ra), math.Sin(dec)}
}
func norm(v vec) vec {
	n := math.Sqrt(v[0]*v[0] + v[1]*v[1] + v[2]*v[2])
	return vec{v[0] / n, v[1] / n, v[2] / n}
}

// At moves a Hipparcos star to a Julian year along its proper motion and returns its ICRS unit vector.
func (s Star) At(year float64) vec {
	a, d := s.RA*d2r, s.Dec*d2r
	t := year - HipEp
	ea := vec{-math.Sin(a), math.Cos(a), 0}
	ed := vec{-math.Sin(d) * math.Cos(a), -math.Sin(d) * math.Sin(a), math.Cos(d)}
	u := unit(a, d)
	for i := range u {
		u[i] += t * (s.PMRA*mas*ea[i] + s.PMDe*mas*ed[i])
	}
	return norm(u)
}

// Ecl turns an equatorial unit vector into ecliptic longitude and latitude (deg) for an obliquity eps (deg).
func Ecl(u vec, eps float64) (float64, float64) {
	e := eps * d2r
	y := u[1]*math.Cos(e) + u[2]*math.Sin(e)
	z := -u[1]*math.Sin(e) + u[2]*math.Cos(e)
	l := math.Atan2(y, u[0]) / d2r
	if l < 0 {
		l += 360
	}
	return l, math.Asin(math.Max(-1, math.Min(1, z))) / d2r
}

// P03 returns the precession angles ζ_A, z_A, θ_A and the obliquity ε_A (deg) of Capitaine et al. (2003) for a year.
func P03(year float64) (zeta, z, theta, eps float64) {
	T := (year - 2000) / 100
	poly := func(c ...float64) float64 {
		s, p := 0.0, 1.0
		for _, k := range c {
			s += k * p
			p *= T
		}
		return s / 3600
	}
	return poly(2.650545, 2306.083227, 0.2988499, 0.01801828, -0.000005971, -0.0000003173),
		poly(-2.650545, 2306.077181, 1.0927348, 0.01826837, -0.000028596, -0.0000002904),
		poly(0, 2004.191903, -0.4294934, -0.04182264, -0.000007089, -0.0000001274),
		poly(84381.406, -46.836769, -0.0001831, 0.00200340, -0.000000576, -0.0000000434)
}

// PA is the IAU 2006 general precession in longitude (deg) from J2000 to a year.
func PA(year float64) float64 {
	T := (year - 2000) / 100
	return (5028.796195*T + 1.1054348*T*T + 0.00007964*T*T*T) / 3600
}

// OfDate precesses a J2000 equatorial unit vector to the mean equator of a year: R3(−z) R2(θ) R3(−ζ).
func OfDate(u vec, year float64) vec {
	zeta, z, th, _ := P03(year)
	r3 := func(v vec, a float64) vec { // rotation of the frame about z by a (deg)
		c, s := math.Cos(a*d2r), math.Sin(a*d2r)
		return vec{c*v[0] + s*v[1], -s*v[0] + c*v[1], v[2]}
	}
	r2 := func(v vec, a float64) vec {
		c, s := math.Cos(a*d2r), math.Sin(a*d2r)
		return vec{c*v[0] - s*v[2], v[1], s*v[0] + c*v[2]}
	}
	return r3(r2(r3(u, -zeta), th), -z)
}

func wrap(d float64) float64 { return math.Mod(math.Mod(d+180, 360)+360, 360) - 180 }

// Entry is one retained catalogue entry.
type Entry struct {
	HIP        int
	Lon, Lat   float64 // catalogue
	HLon, HLat float64 // Hipparcos at the epoch (proper motion), ecliptic J2000
	DLon, DLat float64 // Hipparcos − catalogue, deg
	Out        bool
}

// Cat is one catalogue's result.
type Cat struct {
	Catalogue
	Entries  []Entry
	N, NOut  int
	NoAstro  int                // identified with a Hipparcos entry that has no position
	Drawn    map[int][2]float64 // every identified entry (any flag), for the asterisms only
	MeanDLon float64            // deg, retained entries
	SE       float64            // deg, standard error of the mean
	SD       float64            // deg, robust SD
	Rate     float64            // arcsec per year
	RateSE   float64
	IAU      float64 // deg, −p_A at the epoch
	SepMed   float64 // arcmin, median |Δ separation|
	SepN     int
	ZeroLon  float64 // deg, median offset from the IAU model with proper motion
	ZeroLat  float64
	SDLat    float64      // arcmin, robust SD of latitude residuals against that model
	Movers   [][5]float64 // per mover: residual dβ and dλcosβ without proper motion (arcmin), and the proper motion's share (arcmin), age
}

func quant(x []float64, q float64) float64 {
	y := append([]float64(nil), x...)
	sort.Float64s(y)
	if len(y) == 0 {
		return math.NaN()
	}
	i := q * float64(len(y)-1)
	lo := int(math.Floor(i))
	if lo+1 >= len(y) {
		return y[lo]
	}
	return y[lo] + (i-float64(lo))*(y[lo+1]-y[lo])
}

func robust(x []float64) (med, sd float64) {
	med = quant(x, .5)
	d := make([]float64, len(x))
	for i, v := range x {
		d[i] = math.Abs(v - med)
	}
	return med, 1.4826 * quant(d, .5)
}

// sep returns the angle (deg) between two points given in degrees.
func sep(l1, b1, l2, b2 float64) float64 {
	a, b := unit(l1*d2r, b1*d2r), unit(l2*d2r, b2*d2r)
	dot := a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
	cr := vec{a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]}
	return math.Atan2(math.Sqrt(cr[0]*cr[0]+cr[1]*cr[1]+cr[2]*cr[2]), dot) / d2r
}

// model returns the ecliptic-of-date position (deg) of a Hipparcos star at a year, with or without its proper motion.
func model(s Star, year float64, pm bool) (float64, float64) {
	u := s.At(year)
	if !pm {
		u = s.At(HipEp)
	}
	_, _, _, eps := P03(year)
	return Ecl(OfDate(u, year), eps)
}

// Result of the build.
type Result struct {
	Cats   []*Cat
	Hip    map[int]Star
	Inputs []string
}

// Compute reads the five files.
func Compute(root string) (*Result, error) {
	hip, err := readHip(filepath.Join(root, HipFile))
	if err != nil {
		return nil, err
	}
	r := &Result{Hip: hip}
	for _, c := range Catalogues {
		r.Inputs = append(r.Inputs, c.File)
	}
	r.Inputs = append(r.Inputs, HipFile)
	for _, cd := range Catalogues {
		rows, err := table(filepath.Join(root, cd.File))
		if err != nil {
			return nil, err
		}
		c := &Cat{Catalogue: cd, Drawn: map[int][2]float64{}}
		for _, row := range rows {
			if row[cd.ColHIP] != "" && (cd.Skip == "" || row[cd.Skip] == "") {
				if h, err := strconv.Atoi(row[cd.ColHIP]); err == nil {
					l, e1 := Sexa(row["Elon"])
					b, e2 := Sexa(row["Elat"])
					if _, seen := c.Drawn[h]; e1 == nil && e2 == nil && (!seen || row["I"] == "1") {
						c.Drawn[h] = [2]float64{l, b}
					}
				}
			}
			if row["I"] != "1" || row[cd.ColHIP] == "" || (cd.Skip != "" && row[cd.Skip] != "") {
				continue
			}
			h, err := strconv.Atoi(row[cd.ColHIP])
			if err != nil {
				return nil, fmt.Errorf("%s: HIP %q", cd.File, row[cd.ColHIP])
			}
			s, ok := hip[h]
			if !ok { // no astrometric solution in hip_main (close binaries such as xi UMa, HIP 55203): counted, left out
				c.NoAstro++
				continue
			}
			lon, err1 := Sexa(row["Elon"])
			lat, err2 := Sexa(row["Elat"])
			if err1 != nil || err2 != nil {
				return nil, fmt.Errorf("%s: HIP %d: %v %v", cd.File, h, err1, err2)
			}
			hl, hb := Ecl(s.At(cd.Epoch), Eps0)
			c.Entries = append(c.Entries, Entry{HIP: h, Lon: lon, Lat: lat, HLon: hl, HLat: hb, DLon: wrap(hl - lon), DLat: hb - lat})
		}
		var dl []float64
		for _, e := range c.Entries {
			dl = append(dl, e.DLon)
		}
		med, sd := robust(dl)
		c.SD = sd
		var sum, sum2 float64
		for i := range c.Entries {
			e := &c.Entries[i]
			if math.Abs(e.DLon-med) > 3*sd {
				e.Out = true
				c.NOut++
				continue
			}
			c.N++
			sum += e.DLon
			sum2 += e.DLon * e.DLon
		}
		c.MeanDLon = sum / float64(c.N)
		c.SE = math.Sqrt((sum2/float64(c.N) - c.MeanDLon*c.MeanDLon) / float64(c.N-1))
		age := 2000 - cd.Epoch
		c.Rate, c.RateSE = c.MeanDLon*3600/age, c.SE*3600/age
		c.IAU = -PA(cd.Epoch)
		// shapes: pairs of retained stars less than SepMax apart
		var ds []float64
		for i := range c.Entries {
			a := c.Entries[i]
			if a.Out {
				continue
			}
			for j := i + 1; j < len(c.Entries); j++ {
				b := c.Entries[j]
				if b.Out || a.HIP == b.HIP {
					continue
				}
				s0 := sep(a.Lon, a.Lat, b.Lon, b.Lat)
				if s0 > SepMax {
					continue
				}
				ds = append(ds, math.Abs(s0-sep(a.HLon, a.HLat, b.HLon, b.HLat))*60)
			}
		}
		c.SepMed, c.SepN = quant(ds, .5), len(ds)
		// zero point against the IAU model with proper motion, then the movers
		var zl, zb []float64
		for _, e := range c.Entries {
			if e.Out {
				continue
			}
			ml, mb := model(hip[e.HIP], cd.Epoch, true)
			zl, zb = append(zl, wrap(e.Lon-ml)), append(zb, e.Lat-mb)
		}
		c.ZeroLon = quant(zl, .5)
		var sdb float64
		c.ZeroLat, sdb = robust(zb)
		c.SDLat = sdb * 60
		for _, mv := range Movers {
			var e *Entry
			for i := range c.Entries {
				if c.Entries[i].HIP == mv.HIP {
					e = &c.Entries[i]
					break
				}
			}
			if e == nil {
				return nil, fmt.Errorf("%s: %s (HIP %d) not among the secure identifications", cd.ID, mv.Name, mv.HIP)
			}
			s := hip[mv.HIP]
			l0, b0 := model(s, cd.Epoch, false)
			l1, b1 := model(s, cd.Epoch, true)
			cb := math.Cos(e.Lat * d2r)
			c.Movers = append(c.Movers, [5]float64{(e.Lat - b0 - c.ZeroLat) * 60, wrap(e.Lon-l0-c.ZeroLon) * cb * 60, (b1 - b0) * 60, wrap(l1-l0) * cb * 60, age})
		}
		r.Cats = append(r.Cats, c)
	}
	return r, nil
}

// Combined is the rate from the three later catalogues, a least-squares line through the origin weighted by the
// standard errors.
func (r *Result) Combined(withPtolemy bool) (float64, float64) {
	var sw, swx float64
	for _, c := range r.Cats {
		if c.ID == "ptolemy" && !withPtolemy {
			continue
		}
		age := 2000 - c.Epoch
		w := 1 / (c.SE * c.SE)
		sw += w * age * age
		swx += w * age * c.MeanDLon
	}
	return swx / sw * 3600, 3600 / math.Sqrt(sw)
}

func rd(x float64, n int) float64 { return pyjson.Round(x, n) }

// Summary is fog build's report.
func (r *Result) Summary() string {
	var b strings.Builder
	for _, c := range r.Cats {
		fmt.Fprintf(&b, "%s %d (%d out): Δλ %.3f° = %.2f″/yr (IAU %.3f°), pairs %.1f′; ", c.ID, c.N, c.NOut, c.MeanDLon, c.Rate, c.IAU, c.SepMed)
	}
	p, s := r.Combined(false)
	fmt.Fprintf(&b, "combined (no Ptolemy) %.2f ± %.2f ″/yr", p, s)
	return b.String()
}

// File writes the per-catalogue results, the asterisms and the movers.
func (r *Result) File() preset.File {
	cats := []any{}
	for _, c := range r.Cats {
		hist := make([]int, 41) // Δλ − mean, by 0.25° from −5° to +5°
		for _, e := range c.Entries {
			i := int(math.Floor((e.DLon-c.MeanDLon+5)/0.25 + 1e-9))
			if i >= 0 && i < 40 {
				hist[i]++
			}
		}
		mv := []any{}
		for _, m := range c.Movers {
			mv = append(mv, []any{rd(m[0], 1), rd(m[1], 1), rd(m[2], 1), rd(m[3], 1)})
		}
		ast := pyjson.Obj{}
		for _, a := range Asterisms {
			pts := []any{}
			for _, h := range a.HIP {
				if p, ok := c.Drawn[h]; ok {
					pts = append(pts, []any{rd(p[0], 3), rd(p[1], 3)})
				} else {
					pts = append(pts, nil)
				}
			}
			ast = append(ast, pyjson.KV{K: a.ID, V: pts})
		}
		cats = append(cats, pyjson.Obj{{K: "id", V: c.ID}, {K: "epoch", V: c.Epoch}, {K: "n", V: c.N}, {K: "out", V: c.NOut}, {K: "noAstro", V: c.NoAstro},
			{K: "dl", V: rd(c.MeanDLon, 3)}, {K: "se", V: rd(c.SE, 4)}, {K: "sd", V: rd(c.SD, 3)}, {K: "rate", V: rd(c.Rate, 2)}, {K: "rateSE", V: rd(c.RateSE, 2)},
			{K: "iau", V: rd(c.IAU, 3)}, {K: "sep", V: rd(c.SepMed, 1)}, {K: "sepN", V: c.SepN}, {K: "zl", V: rd(c.ZeroLon*60, 1)}, {K: "zb", V: rd(c.ZeroLat*60, 1)},
			{K: "sdb", V: rd(c.SDLat, 1)}, {K: "movers", V: mv}, {K: "hist", V: hist}, {K: "ast", V: ast}})
	}
	ast := []any{}
	for _, a := range r.asterismsJ2000() {
		ast = append(ast, a)
	}
	p, s := r.Combined(false)
	pP, sP := r.Combined(true)
	movers := []any{}
	for _, m := range Movers {
		st := r.Hip[m.HIP]
		movers = append(movers, []any{m.HIP, m.Name, rd(math.Hypot(st.PMRA, st.PMDe)/1000, 3)})
	}
	obj := pyjson.Obj{{K: "rate", V: rd(p, 2)}, {K: "rateSE", V: rd(s, 2)}, {K: "rateAll", V: rd(pP, 2)}, {K: "rateAllSE", V: rd(sP, 2)},
		{K: "iauRate", V: rd(PA(2001)*3600, 2)}, {K: "movers", V: movers}, {K: "asterisms", V: ast}, {K: "cats", V: cats}}
	return preset.File{
		Out: Out, Command: "build star-hist", Inputs: r.Inputs,
		Notes: []string{"Four historical catalogues (Verbunt and van Gent's machine-readable versions, secure identifications) against Hipparcos.",
			"dl: mean of Hipparcos (moved by proper motion to the epoch, ecliptic J2000) minus catalogue longitude, deg, 3-SD rule; rate in arcsec/yr.",
			"sep: median |angle between two stars < 15° apart, catalogue minus Hipparcos|, arcmin. movers: per star [dβ, dλcosβ] of the catalogue",
			"against Hipparcos precessed (IAU 2006) to the date WITHOUT proper motion, the catalogue's zero point removed, then the proper motion's",
			"own [dβ, dλcosβ] over the same years (arcmin). ast: (λ, β) of the drawn asterisms; asterisms: J2000 [id, hip, lines, points]."},
		Body: "export const STAR_HIST = " + pyjson.Dumps(obj, pyjson.Compact) + ";\n",
	}
}

func (r *Result) asterismsJ2000() []any {
	out := []any{}
	for _, a := range Asterisms {
		pts := []any{}
		for _, h := range a.HIP {
			l, b := Ecl(r.Hip[h].At(2000), Eps0)
			pts = append(pts, []any{rd(l, 3), rd(b, 3)})
		}
		lines := []any{}
		for _, l := range a.Lines {
			lines = append(lines, []any{l[0], l[1]})
		}
		hs := []any{}
		for _, h := range a.HIP {
			hs = append(hs, h)
		}
		out = append(out, []any{a.ID, hs, lines, pts})
	}
	return out
}
