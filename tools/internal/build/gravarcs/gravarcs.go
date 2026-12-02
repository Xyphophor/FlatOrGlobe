// Package gravarcs builds src/data/presets/grav-arcs.js (grav tab, section gv-h1, epic40/UC03, 2026-11-29): fifteen arcs of
// meridian as their publications print them (Delambre and Méchain, Maclear, Struve), with what the globe put into each
// length and the length with that put back to the ground.
//
// # Data
//
// Our transcription (data/grav/arcs/arcs.csv, typed from the scans) of the arcs' lengths, the astronomic latitudes of their
// end stations (or the printed amplitude) and the figures each publication gives to check them:
//
//   - Delambre and Méchain, Base du système métrique décimal, t. 3 (1810) p. 89: the four partial arcs between Dunkerque, the
//     Panthéon, Évaux, Carcassonne and Montjouy (toises, astronomic latitudes to 0.01″, his degree of each arc), and p. 77,
//     the whole arc, "551584 toises" (the Commission's mean of four computations), with the 11.476 toises of its reduction to
//     the parallel (pp. 74-75).
//   - T. Maclear, Verification and Extension of La Caille's Arc of Meridian at the Cape of Good Hope (1866), p. 624: the
//     meridional distances Rogge Bay - Klip Fontein and Royal Observatory - Klip Fontein in feet with the amplitudes of
//     Bradley's sector and the value of one degree he derives (the two overlap; the second carries the pull of Table
//     Mountain, he says so, and only the first is used in the pooled fit).
//   - F. G. W. Struve, Arc du méridien de 25° 20′ entre le Danube et la mer Glaciale, t. 1 (1860) pp. 321 and 328-330: the
//     eight partial arcs between nine astronomic points (Staro-Nekrassowka to Mäki-päälys), each distance of the two parallels
//     computed twice (Dᵃ from the triangle ABC, Dᵇ from BAF), their printed difference u (§ 68), the latitudes of the points
//     as given to the calculation (to the second) and the logarithm of the geodesic line r between the points.
//
// The reductions to sea level of the bases come from package survexcess (Base.Red, printed in the same volumes: Delambre t. 2
// pp. 43-44 and 54-55, Maclear p. 358 and p. 317, Struve t. 1 p. 76), not from a second typing.
//
// # Method
//
//  1. Amplitude. θ = φ₁ − φ₂ of the end stations' astronomic latitudes (the angle between the two plumb lines, read on the stars,
//     which needs no length), or the printed amplitude (Maclear).
//  2. The length as published L is the length of the arc projected on the meridian, built on bases reduced to sea level. A chain
//     of triangles is scaled by its bases: a base reduced by the fraction f = |Red|/L shortens every side of the chain by f. The
//     length as measured on the ground is therefore L(1 + f); each publication has several bases, and which of them a given arc
//     leans on is not printed, so the page gives the range from the smallest to the largest f of that publication (Delambre 2.9e-6
//     to 1.3e-5, Maclear 9.1e-6, Struve 8.4e-6 to 4.5e-5). The reduction of a base to sea level is L·h/R (Torge and Müller,
//     Geodesy, 4th ed., de Gruyter 2012, on the reduction of measured lengths to the ellipsoid; Maclear p. 317 and Struve p. 76
//     give the numbers used); it is the only place where a radius enters the lengths here, and it is undone to the printed
//     precision, without recomputing it.
//  3. Length of a degree: L/θ in degrees, and the radius of the arc R = L/θ (θ in radians), the radius of the circle that has
//     length L at the angle θ (the arc of a circle, s = Rθ: Torge and Müller, ibid., the meridian arc; Delambre p. 89 and Maclear
//     p. 624 print the degree L/θ in toises and feet, our value is compared with theirs).
//  4. Pooled: the independent arcs (every partial arc, not the total of Delambre, not the second Cape arc) are fitted by θ = L/R
//     through zero (R = ΣL²/ΣLθ, the least squares line through the origin) and by θ = a + L/R with a free offset a (ordinary
//     least squares); against it the plane, which gives θ = 0 for every L: its root mean square θ is the one of the data. The
//     scatter of the radii of the arcs is kept (honest imperfection): the mean, the standard deviation, and the same without
//     the arcs further than three standard deviations of the others (leave-one-out, package stats.KeepLOO).
//
// # Checks (the build fails on any)
//
//   - Delambre: each amplitude is the difference of the printed latitudes (0.01″); the four partial arcs add to 551584 toises
//     (the printed total, to a toise) and their amplitudes to that of the whole arc; L/θ is the printed degree (to half a toise: his degree of arc 3, 56977.80, is 0.44 toise from his own length over his own amplitude, and the four lengths do add up to his total, so the print is kept as it is).
//   - Maclear: L/θ is the printed value of one degree (to half a foot), and the amplitudes differ by the 48.34″ he prints between
//     Rogge Bay and the Royal Observatory.
//   - Struve: Dᵇ − Dᵃ is the printed u (to 0.0002 toise), the end latitude of an arc is the start of the next, and the geodesic
//     line r = 10^(lg r) is not shorter than D.
//
// # Clarke's compilation (clarke.go)
//
// A. R. Clarke, Account of the Principal Triangulation of Great Britain and Ireland (Ordnance Survey, 1858), chapter "Figure of the
// Earth", printed pp. 743-759 (pdf pp. 772-788 of the archive.org scan, data/surv/zenith/clarke/raw/clarke-1858.pdf, not in git):
// the stations, latitudes, amplitudes and distances of the nine arcs he uses (data/grav/arcs/clarke.csv, our transcription, one row
// per station with its pdf and printed page; the numbers of his text that tie them together in clarke-text.csv). The English arc
// (28 stations, feet of the Ordnance Standard O₁, p. 743), the French arc (6, toises, p. 744; Delambre's without Évaux, with
// Barcelona and Formentera), the Russian arc (13, toises with the probable error of each distance, p. 752; Struve's, with the
// latitudes not yet final), the Indian arc (8, feet, from Daumergida, south negative, p. 757) and Lambton's first arc (2, p. 758,
// which overlaps the Indian one), the Prussian (3, Bessel), Peruvian (2), Hanoverian (2) and Danish (2) arcs (pp. 758-759).
// He prints no table for the Cape: "not yet sufficiently advanced" (p. 778).
//
//   - Units: his own, the metre = 3.28087463 feet of O₁ and the toise = 6.39454378 feet of O₁ (p. 745, from Baily's and Murphy's
//     comparisons), so a toise is 1.949036309 m, the law of 1799 (864/443.296 = 1.949036310) to 0.0003 parts per million.
//   - Per stretch: the stations are walked in the order of the table and a stretch is closed at the first station at least one
//     degree of latitude beyond the last cut (a shorter remainder joins the last stretch): θ is the difference of the two printed
//     latitudes, L the difference of the two printed distances, R = L/θ and the degree L/θ in kilometres. The stretches of the English, Indian, Prussian,
//     Peruvian, Hanoverian and Danish arcs, with the thirteen of Delambre, Maclear and Struve, are independent; Clarke's French and
//     Russian arcs are the arcs of Delambre and Struve again (kept, not counted twice), Lambton's overlaps the Indian.
//   - The degree against the mean latitude φ, no ellipsoid assumed: the straight line degree = A + Bφ and degree = A₂ + B₂ sin²φ
//     through every independent stretch (ordinary least squares, standard error of the slope from the residuals), with the stretches
//     further than three standard deviations of the others' residuals left out one at a time (none is). A sphere has B = 0.
//     A plane has no degree: θ = 0 at every L, so L/θ is infinite at every latitude.
//   - Reductions: the English arc leans on the two compensation bases (p. 422), whose reductions to sea level Clarke prints, Lough
//     Foyle 0.0355 ft in 41,640.9228 ft (p. 214) and Salisbury Plain 1849 0.6294 ft in 36,578.4875 ft (p. 225); the range is undone.
//     The French and Russian arcs take Delambre's and Struve's ranges. The Indian, Prussian, Peruvian, Hanoverian and Danish
//     arcs are not undone: Clarke prints no reduction of their bases and no altitude of them; Delambre's third volume, which
//     we have, prints no altitude of the Peruvian bases either (Yarouqui, Tarqui). A base at height h is shortened by h/R of its length,
//     1.57 × 10⁻⁴ per kilometre of height.
//   - Not undone: the projection of the chains on the meridian and their reduction to the spheroid. For a chain at a distance x from the meridian of its
//     ends, Napier's rule for the right spherical triangle, cos(r/R) = cos(L/R)cos(x/R) (I. Todhunter, Spherical Trigonometry,
//     Macmillan, 1859), gives r² = L² + x² − L²x²/(3R²): the sphere moves the length by at most x²/(6R²) of it, 4.1 × 10⁻⁵ at x = 100 km, 3.7 × 10⁻⁴ at 300 km
//     (ARC_PROJ), which Struve's printed r/D − 1 measures for his arcs.
//
// # Checks of the Clarke tables (the build fails on any)
//
//   - Amplitude = difference of the printed latitudes (to a unit of the last printed decimal), distances and latitudes increasing
//     along each arc, the reference row at 0, the probable errors of the Russian distances not decreasing.
//   - The 66 stations: § IV (p. 760) minimises "the 66 corrections", and the coefficients of its first equations (34, 13, 8, 2, 3, 2, 2, 2) are
//     the stations of each group.
//   - Against the arcs transcribed from other publications: the French arc against Delambre (Pantheon, Carcassonne, Montjouy latitudes, the
//     three distances and the whole 551,584 toises, to 0.05 toise; Dunkirk is 0.79″ lower in Clarke, 51° 2′ 8.41″ against 51° 2′ 9.20″, kept as
//     printed); the Russian arc against Struve (cumulative distance of seven stations to 0.002 toise, latitudes to the second).
//   - Ties of his text: Everest's feet × 0.00000974 = his corrections, Everest's feet + correction = the Indian table, the Indian latitudes against
//     Bessel's (two differ, which Clarke says Everest redetermined: kept), the two later amplitudes of Everest, Lough Foyle and Salisbury Plain 1849 reductions
//     against the table of bases, Peru's latitudes of Delambre plus his additions and the two authors' amplitudes.
//
// # References
//
//   - [Clarke 1858] A. R. Clarke, Account of the Observations and Calculations of the Principal Triangulation (Ordnance Survey, 1858), pp. 214, 225, 422,
//     743-760 (archive.org clarke-1858-account-of-the-observations-and-calculat).
//   - [Torge and Müller 2012] W. Torge, J. Müller, Geodesy, 4th ed., de Gruyter (2012): the length of a meridian arc, the
//     reduction of measured lengths to the ellipsoid.
//   - [Delambre 1810] J.-B. J. Delambre, Base du système métrique décimal, t. 3 (Paris, 1810), pp. 74-77 and 89.
//   - [Maclear 1866] T. Maclear, Verification and Extension of La Caille's Arc of Meridian at the Cape of Good Hope (London,
//     1866), pp. 358 and 624.
//   - [Struve 1860] F. G. W. Struve, Arc du méridien de 25° 20′ entre le Danube et la mer Glaciale, t. 1 (St Petersburg, 1860),
//     pp. 321 and 328-330.
package gravarcs

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"

	"flatorglobe/tools/internal/build/survexcess"
	"flatorglobe/tools/internal/preset"
	"flatorglobe/tools/internal/pyjson"
	"flatorglobe/tools/internal/stats"
)

// Inputs, relative to the repository root.
const (
	In  = "data/grav/arcs/arcs.csv"
	Out = "src/data/presets/grav-arcs.js"
)

// Arc is one arc of meridian.
type Arc struct {
	Pub, Kind   string
	N           int
	From, To    string
	Lat1, Lat2  float64 // degrees, NaN when the publication prints only the amplitude
	AmpSec      float64 // amplitude θ, arcseconds
	L           float64 // as published, metres
	Fmin, Fmax  float64 // sea-level reductions of the bases of the publication, as fractions
	DegKm       float64 // L/θ in kilometres per degree, as published
	DegKmGround float64 // the same with the largest reduction undone
	RKm         float64 // radius of the arc L/θ, as published
	RKmGround   float64 // with the largest reduction undone
	PrintedDeg  float64 // the publication's own degree, in km per degree (NaN if not printed)
	Proj        float64 // |r/D − 1|, the projection of the geodesic line on the meridian (Struve), NaN if not printed
	Page        string
}

// Pub describes one publication's bases.
type PubBases struct {
	ID         string
	N          int
	Fmin, Fmax float64
	RedMin     float64 // metres, smallest and largest reduction
	RedMax     float64
	Cite       string
}

// Pool is the fit of the independent arcs.
type Pool struct {
	N                                int
	RThroughZero, RThroughZeroGround float64 // km, θ = L/R
	ROffset, OffsetSec               float64 // km and arcseconds, θ = a + L/R
	RmsTheta, RmsResid               float64 // arcseconds: the plane (θ = 0) and the line through zero
	Mean, SD, MeanKept, SDKept       float64 // of the radii of the arcs, km
	Dropped                          int
	MinR, MaxR                       float64
	MinRArc, MaxRArc                 string
	Lmin, Lmax, ThetaMin, ThetaMax   float64 // km and arcseconds, extent of the independent arcs
}

// Result is what Compute returns.
type Result struct {
	Arcs   []Arc
	Pubs   []PubBases
	Pool   Pool
	Bad    []string
	Inputs []string

	// Clarke 1858 (clarke.go)
	CArcs                           []CArc
	Cross                           []Cross
	Lat                             LatFit
	LatPts                          []LatPt
	Proj                            [][2]float64
	MetreFt, ToiseFt, FootM, ToiseM float64
	ToiseVsLawPPM                   float64
	fr                              map[string][2]float64
	unit                            map[string]float64
}

const rad = math.Pi / 180

func num(s string) (float64, bool) {
	s = strings.TrimSpace(s)
	if s == "" {
		return math.NaN(), false
	}
	v, err := strconv.ParseFloat(s, 64)
	if err != nil {
		return math.NaN(), false
	}
	return v, true
}

func dms(d, m, s string) (float64, bool) {
	a, ok1 := num(d)
	b, ok2 := num(m)
	c, ok3 := num(s)
	if !ok1 || !ok2 || !ok3 {
		return math.NaN(), false
	}
	sign := 1.0
	if a < 0 {
		sign = -1
	}
	return sign * (math.Abs(a) + b/60 + c/3600), true
}

// Compute reads the transcription and works every arc out.
func Compute(root string) (*Result, error) {
	f, err := os.Open(filepath.Join(root, In))
	if err != nil {
		return nil, err
	}
	defer f.Close()
	rows, err := csv.NewReader(f).ReadAll()
	if err != nil {
		return nil, err
	}
	res := &Result{Inputs: []string{In}}
	col := map[string]int{}
	for i, h := range rows[0] {
		col[h] = i
	}
	get := func(r []string, k string) string { return r[col[k]] }
	bad := func(format string, a ...any) { res.Bad = append(res.Bad, fmt.Sprintf(format, a...)) }

	// bases of each publication, from survexcess
	unit := map[string]float64{}
	fr := map[string][2]float64{}
	for _, p := range survexcess.Pubs {
		var lo, hi = math.Inf(1), 0.0
		rlo, rhi := math.Inf(1), 0.0
		n := 0
		for _, b := range p.Bases {
			if math.IsNaN(b.Red) {
				continue
			}
			fx := math.Abs(b.Red) / b.L
			lo, hi = math.Min(lo, fx), math.Max(hi, fx)
			rlo, rhi = math.Min(rlo, math.Abs(b.Red)*p.Unit), math.Max(rhi, math.Abs(b.Red)*p.Unit)
			n++
		}
		unit[p.ID] = p.Unit
		if n > 0 {
			fr[p.ID] = [2]float64{lo, hi}
			if p.ID == "delambre" || p.ID == "maclear" || p.ID == "struve" {
				res.Pubs = append(res.Pubs, PubBases{ID: p.ID, N: n, Fmin: lo, Fmax: hi, RedMin: rlo, RedMax: rhi, Cite: p.Cite})
			}
		}
	}
	sort.Slice(res.Pubs, func(i, j int) bool { return res.Pubs[i].ID < res.Pubs[j].ID })

	for _, r := range rows[1:] {
		a := Arc{Pub: get(r, "pub"), Kind: get(r, "kind"), From: get(r, "from"), To: get(r, "to"), Page: get(r, "page")}
		a.N, _ = strconv.Atoi(get(r, "arc"))
		u, ok := unit[a.Pub]
		if !ok {
			return nil, fmt.Errorf("%s: no such publication in survexcess", a.Pub)
		}
		tag := fmt.Sprintf("%s %d (%s - %s)", a.Pub, a.N, a.From, a.To)
		a.Lat1, _ = dms(get(r, "lat1_d"), get(r, "lat1_m"), get(r, "lat1_s"))
		a.Lat2, _ = dms(get(r, "lat2_d"), get(r, "lat2_m"), get(r, "lat2_s"))
		amp, hasAmp := dms(get(r, "amp_d"), get(r, "amp_m"), get(r, "amp_s"))
		hasLat := !math.IsNaN(a.Lat1) && !math.IsNaN(a.Lat2)
		switch {
		case hasLat && hasAmp:
			if d := math.Abs(math.Abs(a.Lat1-a.Lat2)-amp) * 3600; d > 0.0051 {
				bad("%s: amplitude %.2f″ is not the difference of the latitudes (%.2f″)", tag, amp*3600, math.Abs(a.Lat1-a.Lat2)*3600)
			}
			a.AmpSec = amp * 3600
		case hasLat:
			a.AmpSec = math.Abs(a.Lat1-a.Lat2) * 3600
		case hasAmp:
			a.AmpSec = amp * 3600
		default:
			bad("%s: neither latitudes nor amplitude", tag)
			continue
		}
		l1, _ := num(get(r, "L1"))
		l2, has2 := num(get(r, "L2"))
		lp := l1
		if has2 {
			lp = (l1 + l2) / 2 // Struve: D = (Dᵃ + Dᵇ)/2, "Moyenne" of § 67
			uu, _ := num(get(r, "u"))
			if d := math.Abs((l2 - l1) - uu); d > 0.00021 {
				bad("%s: Db − Da = %.4f, printed u %.4f", tag, l2-l1, uu)
			}
			if lg, ok := num(get(r, "lgr")); ok {
				rr := math.Pow(10, lg)
				if rr < lp {
					bad("%s: geodesic line %.1f shorter than D %.1f", tag, rr, lp)
				}
				a.Proj = rr/lp - 1
			}
		} else {
			a.Proj = math.NaN()
		}
		a.L = lp * u
		fm := fr[a.Pub]
		a.Fmin, a.Fmax = fm[0], fm[1]
		deg := a.AmpSec / 3600
		a.DegKm = a.L / deg / 1000
		a.DegKmGround = a.L * (1 + a.Fmax) / deg / 1000
		th := a.AmpSec / 3600 * rad
		a.RKm = a.L / th / 1000
		a.RKmGround = a.L * (1 + a.Fmax) / th / 1000
		a.PrintedDeg = math.NaN()
		if pd, ok := num(get(r, "deg_printed")); ok {
			a.PrintedDeg = pd * u / 1000
			tol := 0.5*u/1000 + 1e-9 // arc 3 of Delambre: his degree is 0.44 toise off his own length over his own amplitude, kept as printed
			if math.Abs(a.DegKm-a.PrintedDeg) > tol {
				bad("%s: L/θ = %.4f km, printed degree %.4f km", tag, a.DegKm, a.PrintedDeg)
			}
		}
		res.Arcs = append(res.Arcs, a)
	}
	res.fr, res.unit = fr, unit
	res.crossChecks(bad)
	res.pool()
	if err := res.clarke(root, bad); err != nil {
		return nil, err
	}
	return res, nil
}

func (r *Result) find(pub string, n int) *Arc {
	for i := range r.Arcs {
		if r.Arcs[i].Pub == pub && r.Arcs[i].N == n {
			return &r.Arcs[i]
		}
	}
	return nil
}

// crossChecks: the sums and the chains that tie the rows together.
func (r *Result) crossChecks(bad func(string, ...any)) {
	var sumL, sumA float64
	for n := 1; n <= 4; n++ {
		if a := r.find("delambre", n); a != nil {
			sumL += a.L
			sumA += a.AmpSec
		}
	}
	if t := r.find("delambre", 5); t != nil {
		if d := math.Abs(sumL-t.L) / survexcess.Pubs[indexOf("delambre")].Unit; d > 1 {
			bad("delambre: the four arcs add to %.1f toises, printed total %.0f", sumL/survexcess.Pubs[indexOf("delambre")].Unit, t.L/survexcess.Pubs[indexOf("delambre")].Unit)
		}
		if d := math.Abs(sumA - t.AmpSec); d > 0.0051 {
			bad("delambre: amplitudes add to %.2f″, whole arc %.2f″", sumA, t.AmpSec)
		}
	}
	m1, m2 := r.find("maclear", 1), r.find("maclear", 2)
	if m1 != nil && m2 != nil {
		if d := math.Abs((m2.AmpSec - m1.AmpSec) - 48.34); d > 0.0051 {
			bad("maclear: the amplitudes differ by %.2f″, he prints 48.34″", m2.AmpSec-m1.AmpSec)
		}
	}
	for n := 1; n < 8; n++ {
		a, b := r.find("struve", n), r.find("struve", n+1)
		if a != nil && b != nil && math.Abs(a.Lat2-b.Lat1) > 1e-9 {
			bad("struve: arc %d ends at %.5f°, arc %d starts at %.5f°", n, a.Lat2, n+1, b.Lat1)
		}
	}
}

func indexOf(id string) int {
	for i, p := range survexcess.Pubs {
		if p.ID == id {
			return i
		}
	}
	return 0
}

// pool fits the independent arcs.
func (r *Result) pool() {
	var L, T []float64
	var rs []float64
	var names []string
	for _, a := range r.Arcs {
		if a.Kind != "partial" {
			continue
		}
		L = append(L, a.L/1000)
		T = append(T, a.AmpSec)
		rs = append(rs, a.RKm)
		names = append(names, fmt.Sprintf("%s %d", a.Pub, a.N))
	}
	p := &r.Pool
	p.N = len(L)
	var sll, slt, ssl, sst float64
	for i := range L {
		th := T[i] / 3600 * rad
		sll += L[i] * L[i]
		slt += L[i] * th
		ssl += L[i]
		sst += th
		p.RmsTheta += T[i] * T[i]
	}
	p.RmsTheta = math.Sqrt(p.RmsTheta / float64(p.N))
	p.RThroughZero = sll / slt
	// the same with the reductions undone: each arc's L(1 + fmax)
	var g1, g2 float64
	i := 0
	for _, a := range r.Arcs {
		if a.Kind != "partial" {
			continue
		}
		lg := a.L / 1000 * (1 + a.Fmax)
		th := a.AmpSec / 3600 * rad
		g1 += lg * lg
		g2 += lg * th
		i++
	}
	p.RThroughZeroGround = g1 / g2
	for i := range L {
		th := T[i] / 3600 * rad
		d := (th - L[i]/p.RThroughZero) / rad * 3600
		p.RmsResid += d * d
	}
	p.RmsResid = math.Sqrt(p.RmsResid / float64(p.N))
	// θ = a + L/R, ordinary least squares
	n := float64(p.N)
	den := n*sll - ssl*ssl
	slope := (n*slt - ssl*sst) / den
	icpt := (sst - slope*ssl) / n
	p.ROffset = 1 / slope
	p.OffsetSec = icpt / rad * 3600
	// scatter of the radii
	mean := func(x []float64) float64 {
		s := 0.0
		for _, v := range x {
			s += v
		}
		return s / float64(len(x))
	}
	sd := func(x []float64) float64 {
		m := mean(x)
		s := 0.0
		for _, v := range x {
			s += (v - m) * (v - m)
		}
		return math.Sqrt(s / float64(len(x)-1))
	}
	p.Mean, p.SD = mean(rs), sd(rs)
	kept, dropped := stats.KeepLOO(rs, 3, 0, 4)
	p.MeanKept, p.SDKept, p.Dropped = mean(kept), sd(kept), dropped
	p.MinR, p.MaxR = math.Inf(1), 0
	for i, v := range rs {
		if v < p.MinR {
			p.MinR, p.MinRArc = v, names[i]
		}
		if v > p.MaxR {
			p.MaxR, p.MaxRArc = v, names[i]
		}
	}
	p.Lmin, p.Lmax = math.Inf(1), 0
	p.ThetaMin, p.ThetaMax = math.Inf(1), 0
	for i := range L {
		p.Lmin, p.Lmax = math.Min(p.Lmin, L[i]), math.Max(p.Lmax, L[i])
		p.ThetaMin, p.ThetaMax = math.Min(p.ThetaMin, T[i]), math.Max(p.ThetaMax, T[i])
	}
}

// Summary is the line `fog build` prints.
func (r *Result) Summary() string {
	p := r.Pool
	l := r.Lat
	return fmt.Sprintf("Clarke: %d arcs, %d cross-checks, degree = %.2f + %.4f·φ km (t = %.0f, %d stretches); ", len(r.CArcs), len(r.Cross), l.A, l.B, l.T, l.N) + fmt.Sprintf("%d arcs (%d independent), %d publications; R = L/θ from %.0f to %.0f km (%s, %s), mean %.0f ± %.0f km; through zero %.0f km (reductions undone %.0f), free offset %.0f km with a = %.1f″; rms θ %.0f″ (plane) against %.0f″ (line); %d dropped at 3 SD",
		len(r.Arcs), p.N, len(r.Pubs), p.MinR, p.MaxR, p.MinRArc, p.MaxRArc, p.Mean, p.SD, p.RThroughZero, p.RThroughZeroGround, p.ROffset, p.OffsetSec, p.RmsTheta, p.RmsResid, p.Dropped)
}

func jn(v float64) any {
	if math.IsNaN(v) {
		return nil
	}
	return v
}

// File writes the preset.
func (r *Result) File() preset.File {
	var b strings.Builder
	b.WriteString("// the publications' bases: [id, number of bases with a reduction, smallest and largest reduction to sea level as a fraction of the base, the same in metres]\n")
	b.WriteString("export const ARC_PUBS = [\n")
	for _, p := range r.Pubs {
		b.WriteString(" " + pyjson.Dumps([]any{p.ID, p.N, pyjson.Round(p.Fmin, 9), pyjson.Round(p.Fmax, 9), pyjson.Round(p.RedMin, 4), pyjson.Round(p.RedMax, 4)}, pyjson.Compact) + ",\n")
	}
	b.WriteString("];\n// the arcs, as published: [publication, number, kind (partial, total, overlap), from, to, amplitude θ (″), L (m), degree L/θ (km), radius L/θ (km), smallest and largest reduction of the bases (fraction),\n")
	b.WriteString("//  degree and radius with the largest reduction undone (km), the degree the publication prints (km, null), projection |r/D − 1| of the geodesic line on the meridian (Struve, null), where]\n")
	b.WriteString("export const ARCS = [\n")
	for _, a := range r.Arcs {
		b.WriteString(" " + pyjson.Dumps([]any{a.Pub, a.N, a.Kind, a.From, a.To, pyjson.Round(a.AmpSec, 2), pyjson.Round(a.L, 1), pyjson.Round(a.DegKm, 4), pyjson.Round(a.RKm, 2),
			pyjson.Round(a.Fmin, 9), pyjson.Round(a.Fmax, 9), pyjson.Round(a.DegKmGround, 4), pyjson.Round(a.RKmGround, 2), jn(roundNaN(a.PrintedDeg, 4)), jn(roundNaN(a.Proj, 5)), a.Page}, pyjson.Compact) + ",\n")
	}
	p := r.Pool
	b.WriteString("];\n// the independent arcs pooled: n, R through zero (km), the same with the reductions undone, R with a free offset (km), the offset (″), rms θ (″: the plane), rms residual of the line through zero (″),\n")
	b.WriteString("//  mean and standard deviation of the arcs' radii (km), the same without the arcs beyond 3 SD of the others, how many dropped, smallest and largest radius (km) and their arcs, extent of L (km) and of θ (″)\n")
	b.WriteString("export const ARC_POOL = " + pyjson.Dumps([]any{p.N, pyjson.Round(p.RThroughZero, 1), pyjson.Round(p.RThroughZeroGround, 1), pyjson.Round(p.ROffset, 1), pyjson.Round(p.OffsetSec, 2), pyjson.Round(p.RmsTheta, 1), pyjson.Round(p.RmsResid, 2),
		pyjson.Round(p.Mean, 1), pyjson.Round(p.SD, 1), pyjson.Round(p.MeanKept, 1), pyjson.Round(p.SDKept, 1), p.Dropped, pyjson.Round(p.MinR, 1), pyjson.Round(p.MaxR, 1), p.MinRArc, p.MaxRArc,
		pyjson.Round(p.Lmin, 1), pyjson.Round(p.Lmax, 1), pyjson.Round(p.ThetaMin, 1), pyjson.Round(p.ThetaMax, 1)}, pyjson.Compact) + ";\n")
	b.WriteString(r.clarkeBody())
	return preset.File{
		Out: Out, Command: "build grav-arcs",
		Inputs: r.Inputs,
		Notes: []string{"Arcs of meridian as published (Delambre and Méchain 1810, Maclear 1866, Struve 1860), our transcription of their lengths and astronomic latitudes;",
			"the reductions of the bases to sea level are those of surv-excess (Base.Red); lengths with them undone are given as the range of the publication's bases.",
			"Checked: latitudes and amplitudes, partial arcs against the printed total, L/θ against the printed degree, Struve's Dᵃ and Dᵇ against his u."},
		Body: b.String(),
	}
}

func roundNaN(v float64, d int) float64 {
	if math.IsNaN(v) {
		return v
	}
	return pyjson.Round(v, d)
}
