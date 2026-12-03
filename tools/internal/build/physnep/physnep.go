// Package physnep builds src/data/presets/phys-neptune.js (phys tab, section "phys-h2nep", 2026-12-03): Neptune found in
// 1846 by the law of gravitation, from the irregularities of Uranus.
//
// # Data
//
//   - U. Le Verrier's elements of the unknown planet (Comptes rendus 23, 31 August 1846) and the places they give, and
//     J. G. Galle's first three nights on the planet (Berlin, 23-25 September 1846), both as printed by J. F. Encke,
//     Astronomische Nachrichten 25 (1847) No. 580, cols. 49-52 (data/phys/neptune/leverrier1846.csv, galle1846.csv).
//   - JPL DE440 (R. S. Park et al., Astron. J. 161 (2021) 105; the file of moon-eclcraters), and the masses of
//     gm_de440.tpc (NAIF): the planets' true positions, against which the 1846 numbers are checked, and the perturbers of
//     Uranus for the reconstruction below.
//
// # Method
//
// Galle's places: the planet's offset from the star (a) = Piazzi XXI 344 is added to the star's mean place for 1846
// (British Catalogue, Encke's choice); DE440's astrometric geocentric place of Neptune (light time iterated) at the same
// instant (Berlin mean time − 0 h 53 m 34.9 s, ΔT = 6 s) is precessed from J2000 to the mean equator of 1846.0 (P03,
// N. Capitaine et al., Astron. Astrophys. 412 (2003) 567). Aberration and nutation cancel in a differential measurement
// against a star at its mean place.
//
// Le Verrier's prediction: DE440's heliocentric ecliptic longitude of date for 1847 January 1 (Paris mean noon) against
// his 326°32′, and the geocentric one for 1846 September 23.5 (Berlin) against the 324°58′ Encke computed from his elements
// and the 325°52′.75 observed.
//
// Uranus without Neptune (a reconstruction, not the 1846 observations): Uranus is integrated (RK4, 4-day step) in the
// heliocentric frame, r̈ = −GM☉(1 + m♅/M☉) r/r³ + Σ GMₖ[(rₖ − r)/|rₖ − r|³ − rₖ/rₖ³], with Jupiter and Saturn at their
// DE440 places, and its six initial conditions (1800.0) are fitted by Gauss-Newton to DE440's own Uranus, heliocentric
// longitude and latitude every 60 days. Four cases: no Neptune, fitted on 1781-1820 (the modern observations Bouvard's
// tables of 1821 rested on); no Neptune, fitted on 1690-1845 (all the observations Le Verrier had); Le Verrier's planet
// (his elements, a Kepler orbit in the ecliptic, mass M☉/9300) added, fitted on 1690-1845; DE440's Neptune added (the check
// of the integrator: the residual must vanish). The residual in longitude is what an astronomer of 1845 saw as Uranus
// straying from its tables.
package physnep

import (
	"fmt"
	"math"
	"path/filepath"
	"strconv"
	"strings"

	"flatorglobe/tools/internal/build/starhist"
	"flatorglobe/tools/internal/csvx"
	"flatorglobe/tools/internal/preset"
	"flatorglobe/tools/internal/pyjson"
	"flatorglobe/tools/internal/spk"
)

const (
	Dir   = "data/phys/neptune"
	LV    = Dir + "/leverrier1846.csv"
	Galle = Dir + "/galle1846.csv"
	DE440 = "data/moon/eclcraters/raw/de440.bsp" // the file of moon-eclcraters (fog fetch moon-eclcraters)
	Out   = "src/data/presets/phys-neptune.js"
)

// Constants: NAIF gm_de440.tpc (km³/s²), IAU 2012 au, J2000 obliquity (IAU 2006).
const (
	GMSun = 1.3271244004127942e11
	GMJup = 1.2671276409999998e8
	GMSat = 3.7940584841799997e7
	GMUra = 5.7945563999999985e6
	GMNep = 6.8365271005803989e6
	AU    = 149597870.7
	Eps0  = 84381.406 / 3600 // deg
	Day   = 86400.0
	J2000 = 2451545.0
	DT    = 6.0               // s, TT − UT about 1846
	Berl  = 3214.9 / Day      // Berlin observatory, 13°23′44″ E = 0 h 53 m 34.9 s (days)
	Paris = (9*60 + 21) / Day // Paris observatory, 2°20′14″ E = 0 h 9 m 21 s (days)
	d2r   = math.Pi / 180
)

type v3 = [3]float64

func sub(a, b v3) v3            { return v3{a[0] - b[0], a[1] - b[1], a[2] - b[2]} }
func add(a, b v3) v3            { return v3{a[0] + b[0], a[1] + b[1], a[2] + b[2]} }
func scl(a v3, k float64) v3    { return v3{a[0] * k, a[1] * k, a[2] * k} }
func norm(a v3) float64         { return math.Sqrt(a[0]*a[0] + a[1]*a[1] + a[2]*a[2]) }
func unit(a v3) v3              { return scl(a, 1/norm(a)) }
func wrap(d float64) float64    { return math.Mod(math.Mod(d+180, 360)+360, 360) - 180 }
func tdb(jdTT float64) float64  { return (jdTT - J2000) * Day }
func jdYear(y float64) float64  { return J2000 + (y-2000)*365.25 }
func yearOf(jd float64) float64 { return 2000 + (jd-J2000)/365.25 }

// JD is the Julian date of a Gregorian calendar date at 0 h (Meeus, Astronomical Algorithms, ch. 7).
func JD(y, m, d int) float64 {
	if m <= 2 {
		y--
		m += 12
	}
	a := y / 100
	b := 2 - a + a/4
	return math.Floor(365.25*float64(y+4716)) + math.Floor(30.6001*float64(m+1)) + float64(d) + float64(b) - 1524.5
}

// eclJ2000 turns an ICRF vector into longitude and latitude (deg) on the ecliptic of J2000.
func eclJ2000(u v3) (float64, float64) { return starhist.Ecl(unit(u), Eps0) }

// eclOfDate turns an ICRF vector into longitude and latitude (deg) on the mean ecliptic and equinox of a year.
func eclOfDate(u v3, year float64) (float64, float64) {
	_, _, _, eps := starhist.P03(year)
	return starhist.Ecl(starhist.OfDate(unit(u), year), eps)
}

func radec(u v3) (float64, float64) {
	u = unit(u)
	ra := math.Atan2(u[1], u[0]) / d2r
	if ra < 0 {
		ra += 360
	}
	return ra, math.Asin(u[2]) / d2r
}

// Angle reads "d m s" (sign optional, decimals allowed in the last field) as degrees; "m s" when two fields.
func Angle(s string) (float64, error) {
	s = strings.TrimSpace(s)
	neg := strings.HasPrefix(s, "-")
	f := strings.Fields(strings.TrimLeft(s, "+-"))
	if len(f) < 1 || len(f) > 3 {
		return 0, fmt.Errorf("angle %q", s)
	}
	for len(f) < 3 {
		f = append([]string{"0"}, f...)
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
	a := v[0] + v[1]/60 + v[2]/3600
	if neg {
		a = -a
	}
	return a, nil
}

// eph wraps DE440 with heliocentric helpers (km, ICRF).
type eph struct{ f *spk.File }

func (e eph) bary(body int, jdTT float64) v3 {
	p, err := e.f.Bary(body, tdb(jdTT))
	if err != nil {
		panic(err)
	}
	return p
}
func (e eph) helio(body int, jdTT float64) v3 { return sub(e.bary(body, jdTT), e.bary(spk.Sun, jdTT)) }

// astrometric is the geocentric astrometric position of a body (light time iterated, km).
func (e eph) astrometric(body int, jdTT float64) v3 {
	E := e.bary(spk.Earth, jdTT)
	t := jdTT
	var p v3
	for k := 0; k < 4; k++ {
		p = sub(e.bary(body, t), E)
		t = jdTT - norm(p)/299792.458/Day
	}
	return p
}

// LVPlanet is Le Verrier's planet: a Kepler orbit in the ecliptic from his elements (mean ecliptic of 1847.0).
type LVPlanet struct {
	A, E, Peri, L0, P, Mass float64 // AU, -, deg, deg (1847 Jan 1), sidereal years, M☉ = 1
}

// Pos is its heliocentric position (km) in the ICRF at a TT Julian date: the longitudes are carried from the equinox of
// 1847 to J2000 by the general precession; the plane is J2000's ecliptic (his orbit had no inclination).
func (p LVPlanet) Pos(jd float64) v3 {
	ep := JD(1847, 1, 1) + 0.5 - Paris // Paris mean noon
	n := 360 / (p.P * 365.25636)
	shift := -starhist.PA(1847.0)
	M := (p.L0 - p.Peri + n*(jd-ep)) * d2r
	E := M
	for k := 0; k < 30; k++ {
		E -= (E - p.E*math.Sin(E) - M) / (1 - p.E*math.Cos(E))
	}
	r := p.A * (1 - p.E*math.Cos(E)) * AU
	nu := 2 * math.Atan2(math.Sqrt(1+p.E)*math.Sin(E/2), math.Sqrt(1-p.E)*math.Cos(E/2))
	l := nu + (p.Peri+shift)*d2r
	x, y := r*math.Cos(l), r*math.Sin(l)
	e := Eps0 * d2r
	return v3{x, y * math.Cos(e), y * math.Sin(e)}
}

// GalleObs is one night.
type GalleObs struct {
	Date            string
	JDUT            float64
	RA, Dec         float64 // star + offset, mean 1846, deg
	RATrue, DecTrue float64 // Encke's true places, deg
	DERA, DEDec     float64 // DE440, mean 1846, deg
	DRA, DDec       float64 // (observed − DE440) arcsec, RA × cos δ
}

// Case is one fit of Uranus.
type Case struct {
	Name     string
	From, To float64 // fitted years
	Res      []float64
	RMSFit   float64 // arcsec, in the fitted years
	MaxAll   float64 // arcsec, |residual| over 1690-1846
	Iter     int
}

// Result of the build.
type Result struct {
	Galle                                   []GalleObs
	LVHelio, DEHelio, LVR, DER              float64 // 1847 Jan 1: deg, deg, AU, AU
	LVGeo, ObsGeo, DEGeo, DEGeoLat          float64 // 1846 Sep 23.5, deg
	ObsGeoLat                               float64
	LVMass                                  float64
	Years                                   []float64
	Cases                                   []Case
	UraLon, UraR, NepLon, NepR, LVLon, LVR2 []float64 // every year 1780-1850: heliocentric J2000 ecliptic (deg, AU)
	OrbYears                                []float64
	PullRatio                               float64 // Neptune's pull on Uranus at closest approach / the Sun's
	PullYear                                float64
	MinSep                                  float64 // AU
}

func readLV(root string) (map[string]string, error) {
	t, err := csvx.ReadFile(filepath.Join(root, LV))
	if err != nil {
		return nil, err
	}
	m := map[string]string{}
	for _, row := range t.Rows {
		n, _ := row.Get("name")
		v, _ := row.Get("value")
		m[strings.TrimSpace(n)] = strings.TrimSpace(v)
	}
	return m, nil
}

// Compute runs the checks and the reconstruction.
func Compute(root string) (*Result, error) {
	lvm, err := readLV(root)
	if err != nil {
		return nil, err
	}
	num := func(k string) (float64, error) {
		v, ok := lvm[k]
		if !ok {
			return 0, fmt.Errorf("%s: no %q", LV, k)
		}
		if strings.HasPrefix(v, "1/") {
			d, err := strconv.ParseFloat(v[2:], 64)
			return 1 / d, err
		}
		if strings.Contains(v, " ") {
			return Angle(v)
		}
		return strconv.ParseFloat(v, 64)
	}
	var lv LVPlanet
	r := &Result{}
	for _, c := range []struct {
		k string
		p *float64
	}{{"semi-major axis", &lv.A}, {"eccentricity", &lv.E}, {"longitude of perihelion", &lv.Peri}, {"mean longitude 1847 Jan 1", &lv.L0},
		{"period", &lv.P}, {"mass", &lv.Mass}, {"true heliocentric longitude 1847 Jan 1", &r.LVHelio}, {"radius vector 1847 Jan 1", &r.LVR},
		{"predicted geocentric longitude 1846 Sep 23.5", &r.LVGeo}, {"observed geocentric longitude 1846 Sep 23.5", &r.ObsGeo},
		{"observed geocentric latitude 1846 Sep 23.5", &r.ObsGeoLat}} {
		if *c.p, err = num(c.k); err != nil {
			return nil, fmt.Errorf("%s %q: %w", LV, c.k, err)
		}
	}
	r.LVMass = lv.Mass
	// his own check: Kepler's third law links his a and P (P² = a³ in years and AU, to the mass of the planet)
	if math.Abs(lv.P*lv.P/(lv.A*lv.A*lv.A)-1) > 2e-3 {
		return nil, fmt.Errorf("%s: P² ≠ a³ (%.5f): a misread element?", LV, lv.P*lv.P/(lv.A*lv.A*lv.A))
	}
	// and the true longitude he derived from his mean longitude
	ep := JD(1847, 1, 1) + 0.5 - Paris
	if lt, _ := eclJ2000(lv.Pos(ep)); math.Abs(wrap(lt+starhist.PA(1847.0)-r.LVHelio)) > 0.05 {
		return nil, fmt.Errorf("%s: his true longitude %.3f° not recovered from his elements (%.3f°)", LV, r.LVHelio, lt+starhist.PA(1847.0))
	}

	f, err := spk.Open(filepath.Join(root, DE440))
	if err != nil {
		return nil, fmt.Errorf("%w (fog fetch moon-eclcraters downloads it)", err)
	}
	defer f.Close()
	E := eph{f}

	// Le Verrier's numbers against DE440
	h := E.helio(spk.Nep, ep+DT/Day)
	r.DEHelio, _ = eclOfDate(h, 1847.0)
	r.DER = norm(h) / AU
	jd235 := JD(1846, 9, 23) + 1.0 - Berl + DT/Day // Sept 23.5 astronomical = Sept 24 0 h civil, Berlin
	r.DEGeo, r.DEGeoLat = eclOfDate(E.astrometric(spk.Nep, jd235), yearOf(jd235))

	// Galle's nights
	g, err := csvx.ReadFile(filepath.Join(root, Galle))
	if err != nil {
		return nil, err
	}
	var starRA, starDec float64
	haveStar := false
	for _, row := range g.Rows {
		get := func(k string) string { v, _ := row.Get(k); return strings.TrimSpace(v) }
		switch get("kind") {
		case "star":
			if haveStar {
				continue // Bessel's zone, printed beside; Encke used the first
			}
			if starRA, err = Angle(get("ra")); err != nil {
				return nil, err
			}
			if starDec, err = Angle(get("dec")); err != nil {
				return nil, err
			}
			haveStar = true
		case "obs":
			if !haveStar {
				return nil, fmt.Errorf("%s: an observation before the star", Galle)
			}
			o := GalleObs{Date: get("date")}
			var y, mo, d int
			if _, err := fmt.Sscanf(o.Date, "%d-%d-%d", &y, &mo, &d); err != nil {
				return nil, fmt.Errorf("%s line %d: date", Galle, row.Line)
			}
			t, err := Angle(get("bmt")) // h m s read as an angle: hours
			if err != nil {
				return nil, err
			}
			o.JDUT = JD(y, mo, d) + 0.5 + t/24 - Berl // astronomical day from noon
			dra, err1 := Angle(get("ra"))
			ddec, err2 := Angle(get("dec"))
			o.RATrue, _ = Angle(get("ra_true"))
			o.DecTrue, _ = Angle(get("dec_true"))
			if err1 != nil || err2 != nil {
				return nil, fmt.Errorf("%s line %d: offsets", Galle, row.Line)
			}
			o.RA, o.Dec = starRA+dra, starDec+ddec
			u := starhist.OfDate(unit(E.astrometric(spk.Nep, o.JDUT+DT/Day)), 1846.0)
			o.DERA, o.DEDec = radec(u)
			o.DRA = wrap(o.RA-o.DERA) * 3600 * math.Cos(o.Dec*d2r)
			o.DDec = (o.Dec - o.DEDec) * 3600
			r.Galle = append(r.Galle, o)
		}
	}
	if len(r.Galle) != 3 {
		return nil, fmt.Errorf("%s: %d nights, want 3", Galle, len(r.Galle))
	}

	// Uranus without Neptune
	if err := r.uranus(E, lv); err != nil {
		return nil, err
	}
	return r, nil
}

// grid of perturber positions every half step
type grid struct {
	t0, dt float64 // JD TT
	pos    map[string][]v3
}

func (g *grid) at(name string, jd float64) v3 {
	k := int(math.Round((jd - g.t0) / g.dt))
	return g.pos[name][k]
}

const (
	step  = 4.0       // days
	jdA   = 2338340.5 // 1690 Jan 1 (Gregorian), rounded to the grid below
	yrEnd = 1847.0
)

func (r *Result) uranus(E eph, lv LVPlanet) error {
	t0 := JD(1800, 1, 1)
	tA := t0 - step*math.Ceil((t0-JD(1690, 1, 1))/step)
	tB := t0 + step*math.Ceil((JD(1847, 1, 1)-t0)/step)
	G := &grid{t0: tA, dt: step / 2, pos: map[string][]v3{}}
	nh := int(math.Round((tB-tA)/(step/2))) + 1
	for _, b := range []struct {
		n string
		f func(jd float64) v3
	}{{"J", func(jd float64) v3 { return E.helio(spk.Jup, jd) }}, {"S", func(jd float64) v3 { return E.helio(spk.Sat, jd) }},
		{"N", func(jd float64) v3 { return E.helio(spk.Nep, jd) }}, {"L", lv.Pos}} {
		p := make([]v3, nh)
		for k := range p {
			p[k] = b.f(tA + float64(k)*step/2)
		}
		G.pos[b.n] = p
	}
	gm := map[string]float64{"J": GMJup, "S": GMSat, "N": GMNep, "L": GMSun * lv.Mass}
	// the samples: every 60 days
	var samp []float64
	for t := t0; t >= tA; t -= 60 {
		samp = append([]float64{t}, samp...)
	}
	for t := t0 + 60; t <= tB; t += 60 {
		samp = append(samp, t)
	}
	truthL := make([]float64, len(samp))
	truthB := make([]float64, len(samp))
	for i, t := range samp {
		truthL[i], truthB[i] = eclJ2000(E.helio(spk.Ura, t))
	}
	x0 := E.helio(spk.Ura, t0)
	dt := 1.0 / Day
	x1, x2 := E.helio(spk.Ura, t0+dt), E.helio(spk.Ura, t0-dt)
	v0 := scl(sub(x1, x2), 1/(2*dt*Day)) // km/s
	mu := GMSun + GMUra
	// integrate from t0 to both ends, returning λ, β at the samples
	run := func(state [6]float64, bodies []string) ([]float64, []float64) {
		acc := func(x v3, jd float64) v3 {
			rr := norm(x)
			a := scl(x, -mu/(rr*rr*rr))
			for _, b := range bodies {
				p := G.at(b, jd)
				d := sub(p, x)
				dn, pn := norm(d), norm(p)
				a = add(a, scl(add(scl(d, 1/(dn*dn*dn)), scl(p, -1/(pn*pn*pn))), gm[b]))
			}
			return a
		}
		L := make([]float64, len(samp))
		B := make([]float64, len(samp))
		idx := map[int]int{}
		for i, t := range samp {
			idx[int(math.Round((t-t0)/step))] = i
		}
		for _, dir := range []float64{1, -1} {
			x := v3{state[0], state[1], state[2]}
			v := v3{state[3], state[4], state[5]}
			jd := t0
			hS := dir * step * Day
			k := 0
			for {
				if i, ok := idx[k]; ok && (dir > 0 || k <= 0) {
					L[i], B[i] = eclJ2000(x)
				}
				if (dir > 0 && jd+step > tB+1e-9) || (dir < 0 && jd-step < tA-1e-9) {
					break
				}
				hd := dir * step
				a1 := acc(x, jd)
				x2 := add(x, scl(v, hS/2))
				v2 := add(v, scl(a1, hS/2))
				a2 := acc(x2, jd+hd/2)
				x3 := add(x, scl(v2, hS/2))
				v3_ := add(v, scl(a2, hS/2))
				a3 := acc(x3, jd+hd/2)
				x4 := add(x, scl(v3_, hS))
				v4 := add(v, scl(a3, hS))
				a4 := acc(x4, jd+hd)
				x = add(x, scl(add(add(v, scl(add(v2, v3_), 2)), v4), hS/6))
				v = add(v, scl(add(add(a1, scl(add(a2, a3), 2)), a4), hS/6))
				jd += hd
				k += int(dir)
			}
		}
		return L, B
	}
	year := func(t float64) float64 { return yearOf(t) }
	fit := func(name string, bodies []string, from, to float64) Case {
		st := [6]float64{x0[0], x0[1], x0[2], v0[0], v0[1], v0[2]}
		var use []int
		for i, t := range samp {
			if y := year(t); y >= from && y < to {
				use = append(use, i)
			}
		}
		resid := func(L, B []float64) []float64 {
			out := make([]float64, 0, 2*len(use))
			for _, i := range use {
				cb := math.Cos(truthB[i] * d2r)
				out = append(out, wrap(truthL[i]-L[i])*3600*cb, (truthB[i]-B[i])*3600)
			}
			return out
		}
		c := Case{Name: name, From: from, To: to}
		dp := [6]float64{1e3, 1e3, 1e3, 1e-5, 1e-5, 1e-5}
		for it := 0; it < 8; it++ {
			L, B := run(st, bodies)
			res := resid(L, B)
			J := make([][6]float64, len(res))
			for j := 0; j < 6; j++ {
				s2 := st
				s2[j] += dp[j]
				L2, B2 := run(s2, bodies)
				r2 := resid(L2, B2)
				for i := range res {
					J[i][j] = (res[i] - r2[i]) / dp[j]
				}
			}
			// normal equations
			var N [6][6]float64
			var b [6]float64
			for i := range res {
				for a := 0; a < 6; a++ {
					b[a] += J[i][a] * res[i]
					for bb := 0; bb < 6; bb++ {
						N[a][bb] += J[i][a] * J[i][bb]
					}
				}
			}
			d := solve6(N, b)
			move := 0.0
			for j := 0; j < 6; j++ {
				st[j] += d[j]
				move = math.Max(move, math.Abs(d[j]/dp[j]))
			}
			c.Iter = it + 1
			if move < 1e-3 {
				break
			}
		}
		L, _ := run(st, bodies)
		var ss float64
		for _, i := range use {
			e := wrap(truthL[i]-L[i]) * 3600
			ss += e * e
		}
		c.RMSFit = math.Sqrt(ss / float64(len(use)))
		// the residual in longitude every half year
		c.Res = make([]float64, 0, len(r.Years))
		for _, y := range r.Years {
			t := jdYear(y)
			k := 0
			for k+1 < len(samp) && samp[k+1] <= t {
				k++
			}
			if k+1 >= len(samp) {
				k = len(samp) - 2
			}
			w := (t - samp[k]) / (samp[k+1] - samp[k])
			e0, e1 := wrap(truthL[k]-L[k])*3600, wrap(truthL[k+1]-L[k+1])*3600
			e := e0 + (e1-e0)*w
			c.Res = append(c.Res, pyjson.Round(e, 1))
			c.MaxAll = math.Max(c.MaxAll, math.Abs(e))
		}
		return c
	}
	for y := 1690.0; y <= 1846.51; y += 0.5 {
		r.Years = append(r.Years, y)
	}
	r.Cases = []Case{
		fit("bouvard", []string{"J", "S"}, 1781, 1821),
		fit("all", []string{"J", "S"}, 1690, 1846),
		fit("leverrier", []string{"J", "S", "L"}, 1690, 1846),
		fit("neptune", []string{"J", "S", "N"}, 1690, 1846),
	}
	if c := r.Cases[3]; c.MaxAll > 2 {
		return fmt.Errorf("with DE440's Neptune the integration should follow DE440's Uranus: residual up to %.1f″", c.MaxAll)
	}
	// the orbits, every year 1780-1850, and the closest approach
	r.MinSep = math.Inf(1)
	for y := 1780.0; y <= 1850.01; y++ {
		t := jdYear(y)
		u, n, l := E.helio(spk.Ura, t), E.helio(spk.Nep, t), lv.Pos(t)
		ul, _ := eclJ2000(u)
		nl, _ := eclJ2000(n)
		ll, _ := eclJ2000(l)
		r.OrbYears = append(r.OrbYears, y)
		r.UraLon, r.UraR = append(r.UraLon, pyjson.Round(ul, 3)), append(r.UraR, pyjson.Round(norm(u)/AU, 4))
		r.NepLon, r.NepR = append(r.NepLon, pyjson.Round(nl, 3)), append(r.NepR, pyjson.Round(norm(n)/AU, 4))
		r.LVLon, r.LVR2 = append(r.LVLon, pyjson.Round(ll, 3)), append(r.LVR2, pyjson.Round(norm(l)/AU, 4))
	}
	for t := JD(1800, 1, 1); t < JD(1845, 1, 1); t += 10 {
		u, n := E.helio(spk.Ura, t), E.helio(spk.Nep, t)
		if s := norm(sub(n, u)) / AU; s < r.MinSep {
			r.MinSep, r.PullYear = s, yearOf(t)
			ru := norm(u) / AU
			r.PullRatio = (GMNep / (s * s)) / (GMSun / (ru * ru))
		}
	}
	return nil
}

// solve6 solves a 6×6 symmetric system by Gaussian elimination with partial pivoting.
func solve6(a [6][6]float64, b [6]float64) [6]float64 {
	for i := 0; i < 6; i++ {
		p := i
		for k := i + 1; k < 6; k++ {
			if math.Abs(a[k][i]) > math.Abs(a[p][i]) {
				p = k
			}
		}
		a[i], a[p] = a[p], a[i]
		b[i], b[p] = b[p], b[i]
		for k := i + 1; k < 6; k++ {
			f := a[k][i] / a[i][i]
			for j := i; j < 6; j++ {
				a[k][j] -= f * a[i][j]
			}
			b[k] -= f * b[i]
		}
	}
	var x [6]float64
	for i := 5; i >= 0; i-- {
		s := b[i]
		for j := i + 1; j < 6; j++ {
			s -= a[i][j] * x[j]
		}
		x[i] = s / a[i][i]
	}
	return x
}

// Summary is fog build's report.
func (r *Result) Summary() string {
	var s []string
	for _, c := range r.Cases {
		s = append(s, fmt.Sprintf("%s rms %.1f″ max %.0f″", c.Name, c.RMSFit, c.MaxAll))
	}
	return fmt.Sprintf("Le Verrier 1847.0: %.3f° vs DE440 %.3f° (%.0f′), r %.2f vs %.2f AU; Sept 23.5 geocentric: predicted %.3f°, observed %.3f°, DE440 %.3f°; "+
		"Galle − DE440: %.1f″/%.1f″, %.1f″/%.1f″, %.1f″/%.1f″; Uranus: %s; closest %.1f AU in %.1f, pull %.2e of the Sun's",
		r.LVHelio, r.DEHelio, wrap(r.LVHelio-r.DEHelio)*60, r.LVR, r.DER, r.LVGeo, r.ObsGeo, r.DEGeo,
		r.Galle[0].DRA, r.Galle[0].DDec, r.Galle[1].DRA, r.Galle[1].DDec, r.Galle[2].DRA, r.Galle[2].DDec, strings.Join(s, "; "), r.MinSep, r.PullYear, r.PullRatio)
}

// File writes the preset.
func (r *Result) File() preset.File {
	rd := pyjson.Round
	galle := make([]any, 0, 3)
	for _, o := range r.Galle {
		galle = append(galle, pyjson.Obj{{K: "date", V: o.Date}, {K: "jd", V: rd(o.JDUT, 5)}, {K: "ra", V: rd(o.RA, 6)}, {K: "dec", V: rd(o.Dec, 6)},
			{K: "deRa", V: rd(o.DERA, 6)}, {K: "deDec", V: rd(o.DEDec, 6)}, {K: "dRa", V: rd(o.DRA, 1)}, {K: "dDec", V: rd(o.DDec, 1)}})
	}
	cases := make([]any, 0, len(r.Cases))
	for _, c := range r.Cases {
		cases = append(cases, pyjson.Obj{{K: "name", V: c.Name}, {K: "from", V: c.From}, {K: "to", V: c.To}, {K: "rms", V: rd(c.RMSFit, 1)},
			{K: "max", V: rd(c.MaxAll, 1)}, {K: "res", V: c.Res}})
	}
	obj := pyjson.Obj{
		{K: "lv", V: pyjson.Obj{{K: "helio", V: rd(r.LVHelio, 4)}, {K: "r", V: r.LVR}, {K: "geo", V: rd(r.LVGeo, 4)}, {K: "mass", V: rd(r.LVMass, 9)}}},
		{K: "de", V: pyjson.Obj{{K: "helio", V: rd(r.DEHelio, 4)}, {K: "r", V: rd(r.DER, 3)}, {K: "geo", V: rd(r.DEGeo, 4)}, {K: "geoLat", V: rd(r.DEGeoLat, 4)},
			{K: "mass", V: rd(GMNep/GMSun, 9)}}},
		{K: "obs", V: pyjson.Obj{{K: "geo", V: rd(r.ObsGeo, 4)}, {K: "geoLat", V: rd(r.ObsGeoLat, 4)}}},
		{K: "galle", V: galle},
		{K: "years", V: pyjson.Obj{{K: "from", V: r.Years[0]}, {K: "step", V: 0.5}, {K: "n", V: len(r.Years)}}},
		{K: "cases", V: cases},
		{K: "orbits", V: pyjson.Obj{{K: "from", V: r.OrbYears[0]}, {K: "ura", V: pyjson.Obj{{K: "lon", V: r.UraLon}, {K: "r", V: r.UraR}}},
			{K: "nep", V: pyjson.Obj{{K: "lon", V: r.NepLon}, {K: "r", V: r.NepR}}}, {K: "lv", V: pyjson.Obj{{K: "lon", V: r.LVLon}, {K: "r", V: r.LVR2}}}}},
		{K: "pull", V: pyjson.Obj{{K: "year", V: rd(r.PullYear, 1)}, {K: "sep", V: rd(r.MinSep, 2)}, {K: "ratio", V: rd(r.PullRatio, 8)}}},
	}
	return preset.File{
		Out: Out, Command: "build phys-neptune", Inputs: []string{LV, Galle, DE440},
		Notes: []string{"Neptune found by the law of gravitation. lv: Le Verrier's numbers (AN 25, 1846); de: JPL DE440 at the same instants;",
			"galle: his three nights (star + offset, mean 1846) against DE440 (arcsec); cases: Uranus's residual in heliocentric",
			"longitude (arcsec, every half year from 1690) after the best orbit without Neptune, with Le Verrier's planet, with Neptune;",
			"orbits: heliocentric J2000 ecliptic longitude (deg) and distance (AU) every year from 1780."},
		Body: "export const PHYS_NEPTUNE = " + pyjson.Dumps(obj, pyjson.Compact) + ";\n",
	}
}
