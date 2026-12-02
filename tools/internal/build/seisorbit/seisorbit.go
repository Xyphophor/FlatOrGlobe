// Package seisorbit builds src/data/presets/seis-orbit.js (epic40/UC05, 2026-11-29): the angle between an
// earthquake and a station, read off the station's own clock, with no distance, no speed and no origin time.
//
// A great earthquake sends long-period Rayleigh waves both ways round the Earth. A station at an angle Δ from the
// source sees the wave that came the short way (R1), then the one that came the long way (R2), then the first one
// again after a full lap (R3), and so on (Aki & Richards 2002, Quantitative Seismology, §7.3 and fig. 7.6; Shearer
// 2019, Introduction to Seismology, §8.2 and fig. 8.6). With one group speed v along every great circle:
//
//	R1 = t₀ + Δ/v,   R2 = t₀ + (2π − Δ)/v,   R3 = t₀ + (2π + Δ)/v
//
// so the lap is T = R3 − R1 = 2π/v and
//
//	(R2 − R1)/(R3 − R1) = (2π − 2Δ)/2π   ⇒   Δ = π (1 − (R2 − R1)/(R3 − R1)),
//
// three times read on one clock, as for the laps of a pressure wave. t₀ and v cancel. On a plane no wave comes back
// from the other side; a flat disc can send an echo back from its rim, whose delay depends on where the source and the
// station are on the disc: that echo is fitted here as R2, with its speed and the map's centre free (steel-man).
//
// The records are the long-period vertical channel (LHZ, one sample a second) of GSN stations (networks IU and II,
// EarthScope FDSN). Each is band-passed to 100-200 s (4-pole Butterworth, zero phase), squared and averaged over
// 400 s, the square root of which is its envelope. Picks, without travel-time tables:
//
//	R1  the highest point of the envelope in the record;
//	T   the lap common to all records: the delay after R1 at which the stack of every record's envelope,
//	    divided by its R1 peak, is highest, searched between 1 and 6 h;
//	R3  the highest point within 20 min of R1 + T, on each record;
//	R2  the highest point between R1 + 15 min and R3 − 15 min, kept only if it stands out: at least 1.5 times
//	    the lowest envelope on each side of it, before R1 and R3.
//
// A record is kept when its R3 also stands out (1.5 times the lowest envelope between R2 and R3, or R1 and R3),
// and when its gaps add up to under 2 % of the window (filled by straight lines). The epicentre (ISC) and the
// stations' coordinates enter only afterwards, as angles, to compare Δ from the clocks with the great-circle Δ.
package seisorbit

import (
	"bufio"
	"bytes"
	"errors"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"sort"
	"strconv"
	"strings"
	"time"

	"flatorglobe/tools/internal/build/seiswaves"
	"flatorglobe/tools/internal/preset"
	"flatorglobe/tools/internal/pyjson"
)

const (
	tap      = 300 // s, cosine taper at each end
	lead     = 600 // s, the window starts this long before the ISC origin time
	d2r      = math.Pi / 180
	fLo      = 1.0 / 200 // Hz
	fHi      = 1.0 / 100
	envWin   = 400  // s
	sepR2    = 900  // s, R2 kept this far from R1 and R3
	r3Half   = 1200 // s, R3 searched within this of R1 + T
	lapTol   = 300  // s, a train's return looked for within this of one lap
	prom     = 1.5
	maxGap   = 0.02
	lapMin   = 3600.0
	lapMax   = 6 * 3600.0
	envStep  = 60 // s, envelopes shipped at this step
	echoRimN = 1440
)

// Shown are the records whose envelopes are shipped, for the figure (Tōhoku: from 22° to 143°; nearer and farther
// stations, where two trains merge, are in the scatter only).
var Shown = map[string][]string{"tohoku2011": {"TATO", "COLA", "KEV", "ANMO", "PAB", "LSZ", "SUR", "ASCN"}}

var (
	errNoData = errors.New("no record")
	errGaps   = errors.New("gaps")
)

// trace reads one record: LHZ at 1 sps, from the window start, gaps filled by straight lines.
func trace(b []byte, start time.Time, n int) ([]float64, float64, error) {
	rs, err := seiswaves.Decode(b)
	if err != nil {
		return nil, 0, err
	}
	x := make([]float64, n)
	have := make([]bool, n)
	for _, r := range rs {
		if r.Cha != "LHZ" || math.Abs(r.Rate-1) > 1e-6 {
			continue
		}
		i0 := int(math.Round(r.Start.Sub(start).Seconds()))
		for k, v := range r.X {
			if i := i0 + k; i >= 0 && i < n {
				x[i], have[i] = float64(v), true
			}
		}
	}
	miss, last := 0, -1
	for i := 0; i < n; i++ {
		if !have[i] {
			miss++
			continue
		}
		if last >= 0 && i-last > 1 {
			for j := last + 1; j < i; j++ {
				x[j] = x[last] + (x[i]-x[last])*float64(j-last)/float64(i-last)
			}
		} else if last < 0 {
			for j := 0; j < i; j++ {
				x[j] = x[i]
			}
		}
		last = i
	}
	if last < 0 {
		return nil, 1, errNoData
	}
	for j := last + 1; j < n; j++ {
		x[j] = x[last]
	}
	return x, float64(miss) / float64(n), nil
}

// envelope: band-pass 100-200 s, square, running mean over envWin, square root.
func envelope(x []float64) []float64 {
	n := len(x)
	var m float64
	for _, v := range x {
		m += v
	}
	m /= float64(n)
	y := make([]float64, n)
	for i, v := range x {
		w := 1.0
		if i < tap {
			w = 0.5 * (1 - math.Cos(math.Pi*float64(i)/float64(tap)))
		} else if n-1-i < tap {
			w = 0.5 * (1 - math.Cos(math.Pi*float64(n-1-i)/float64(tap)))
		}
		y[i] = (v - m) * w
	}
	y = seiswaves.Bandpass(y, fLo, fHi, 1)
	cs := make([]float64, n+1)
	for i, v := range y {
		cs[i+1] = cs[i] + v*v
	}
	e := make([]float64, n)
	h := envWin / 2
	for i := range e {
		a, b := max(0, i-h), min(n, i+h)
		e[i] = math.Sqrt((cs[b] - cs[a]) / float64(b-a))
	}
	// the taper's ramps are not data
	for i := 0; i < tap && i < n; i++ {
		e[i], e[n-1-i] = 0, 0
	}
	return e
}

func argmax(e []float64, a, b int) int {
	a, b = max(a, 0), min(b, len(e))
	k := -1
	for i := a; i < b; i++ {
		if k < 0 || e[i] > e[k] {
			k = i
		}
	}
	return k
}

func minIn(e []float64, a, b int) float64 {
	a, b = max(a, 0), min(b, len(e))
	m := math.Inf(1)
	for i := a; i < b; i++ {
		m = math.Min(m, e[i])
	}
	return m
}

// interior: a maximum not on the edge of its search interval.
func interior(k, a, b int) bool { return k > a+30 && k < b-30 }

type chanInfo struct{ lat, lon float64 }

func readCoords(b []byte, loc string) (chanInfo, error) {
	sc := bufio.NewScanner(bytes.NewReader(b))
	for sc.Scan() {
		l := sc.Text()
		if strings.HasPrefix(l, "#") || l == "" {
			continue
		}
		f := strings.Split(l, "|")
		if len(f) < 6 {
			continue
		}
		if strings.TrimSpace(f[2]) == strings.Trim(loc, "-") {
			la, e1 := strconv.ParseFloat(f[4], 64)
			lo, e2 := strconv.ParseFloat(f[5], 64)
			if e1 != nil || e2 != nil {
				return chanInfo{}, fmt.Errorf("coordinates %q", l)
			}
			return chanInfo{la, lo}, nil
		}
	}
	return chanInfo{}, errNoData
}

// Rec is one record.
type Rec struct {
	Quake, Sta     string
	Lat, Lon       float64
	R1, R2, R3, R4 float64 // s after the window start
	DeltaClock     float64 // degrees, from the three times
	DeltaCoord     float64 // degrees, great circle from the coordinates taken as angles
	Echo           float64 // flat disc: rim echo minus direct path, in map degrees, on the best map
	EchoPole       float64 // the same on the North Pole map
	Env            []float64
	env            []float64
	Gap            float64
}

// Result is the whole computation.
type Result struct {
	Recs      []*Rec
	Lap       float64 // s, the common lap from the stack
	Stack     []float64
	Missing   []string
	RmsGlobe  float64 // min, R2 − R1 predicted from the station's own lap and the great-circle Δ
	RmsFlat   float64 // min, R2 − R1 as a rim echo, speed and map centre free (per quake: speed)
	RmsPole   float64
	BestC     [2]float64
	Speed     map[string]float64 // flat echo speed, map degrees per hour, per quake
	SpeedPole map[string]float64
	LapSD     float64 // s, spread of R3 − R1 over the records
	MedDc     float64 // median |Δ clock − Δ coordinates| (deg)
	Within5   float64 // share within 5°
	Within10  float64
	MedGlobe  float64 // min, median |R2 − R1 residual|: globe, nothing fitted
	MedFlat   float64 // the same, flat rim echo on the best map (speed per quake, centre fitted)
	MedPole   float64 // the same on the North Pole map
	Log       string
}

func vec(la, lo float64) [3]float64 {
	return [3]float64{math.Cos(la*d2r) * math.Cos(lo*d2r), math.Cos(la*d2r) * math.Sin(lo*d2r), math.Sin(la * d2r)}
}

// GC is the great-circle angle (degrees) between two points given as angles.
func GC(la1, lo1, la2, lo2 float64) float64 {
	a, b := vec(la1, lo1), vec(la2, lo2)
	c := a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
	return math.Acos(math.Max(-1, math.Min(1, c))) / d2r
}

// ae: azimuthal equidistant plane about c (degrees of arc as the unit; rim of the disc at 180).
func ae(c [2]float64, la, lo float64) (float64, float64) {
	r := GC(c[0], c[1], la, lo)
	// bearing from c to the point
	y := math.Sin((lo-c[1])*d2r) * math.Cos(la*d2r)
	x := math.Cos(c[0]*d2r)*math.Sin(la*d2r) - math.Sin(c[0]*d2r)*math.Cos(la*d2r)*math.Cos((lo-c[1])*d2r)
	az := math.Atan2(y, x)
	return r * math.Sin(az), r * math.Cos(az)
}

var rimCos, rimSin [echoRimN]float64

func init() {
	for i := range rimCos {
		a := 2 * math.Pi * float64(i) / echoRimN
		rimCos[i], rimSin[i] = math.Cos(a), math.Sin(a)
	}
}

// echo: on the disc of radius 180 about c, the shortest path from a to b by way of the rim, minus the direct path.
func echo(c [2]float64, a, b [2]float64) float64 {
	ax, ay := ae(c, a[0], a[1])
	bx, by := ae(c, b[0], b[1])
	best := math.Inf(1)
	for i := range rimCos {
		px, py := 180*rimSin[i], 180*rimCos[i]
		if l := math.Hypot(px-ax, py-ay) + math.Hypot(px-bx, py-by); l < best {
			best = l
		}
	}
	return best - math.Hypot(ax-bx, ay-by)
}

// fitSpeed: R2 − R1 = echo / v, least squares in 1/v; returns v (deg/h) and the residuals (min).
func fitSpeed(dt, ech []float64) (float64, []float64) {
	var sxy, sxx float64
	for i := range dt {
		sxy += ech[i] * dt[i]
		sxx += ech[i] * ech[i]
	}
	s := sxy / sxx // s per degree
	res := make([]float64, len(dt))
	for i := range dt {
		res[i] = (dt[i] - s*ech[i]) / 60
	}
	return 3600 / s, res
}

func rms(x []float64) float64 {
	var s float64
	for _, v := range x {
		s += v * v
	}
	return math.Sqrt(s / float64(len(x)))
}

// Compute reads every record, stacks the lap, picks the three trains and compares the two models.
func Compute(root string) (*Result, error) {
	sts, err := ReadStations(root)
	if err != nil {
		return nil, err
	}
	res := &Result{Speed: map[string]float64{}, SpeedPole: map[string]float64{}}
	n := Hours * 3600
	for _, q := range Quakes {
		for _, s := range sts {
			raw := filepath.Join(root, RawDir, q.Key, s.Sta)
			b, err := os.ReadFile(raw + ".mseed")
			if err != nil {
				return nil, fmt.Errorf("%s/%s: %w (run fog fetch seis-orbit)", q.Key, s.Sta, err)
			}
			if len(b) == 0 {
				res.Missing = append(res.Missing, q.Key+"/"+s.Sta+": no LHZ record")
				continue
			}
			meta, err := os.ReadFile(raw + ".txt")
			if err != nil {
				return nil, err
			}
			rs, err := seiswaves.Decode(b)
			if err != nil || len(rs) == 0 {
				res.Missing = append(res.Missing, q.Key+"/"+s.Sta+": unreadable")
				continue
			}
			ci, err := readCoords(meta, rs[0].Loc)
			if err != nil {
				return nil, fmt.Errorf("%s/%s: %w", q.Key, s.Sta, err)
			}
			x, gap, err := trace(b, q.Start, n)
			if err != nil || gap > maxGap {
				res.Missing = append(res.Missing, fmt.Sprintf("%s/%s: gaps %.0f %%", q.Key, s.Sta, 100*gap))
				continue
			}
			e := envelope(x)
			r := &Rec{Quake: q.Key, Sta: s.Sta, Lat: ci.lat, Lon: ci.lon, env: e, Gap: gap}
			r.DeltaCoord = GC(q.Epi[0], q.Epi[1], ci.lat, ci.lon)
			res.Recs = append(res.Recs, r)
		}
	}
	// the common lap: median over the records of each envelope's autocorrelation, between 1 and 6 h
	nl := int(lapMax-lapMin)/10 + 1
	res.Stack = make([]float64, nl)
	acs := make([][]float64, len(res.Recs))
	for j, r := range res.Recs {
		e := r.env
		var e2 float64
		for _, v := range e {
			e2 += v * v
		}
		acs[j] = make([]float64, nl)
		for i := range acs[j] {
			tau := int(lapMin) + 10*i
			var s float64
			for k := 0; k+tau < len(e); k += 5 {
				s += e[k] * e[k+tau]
			}
			acs[j][i] = 5 * s / e2
		}
	}
	for i := range res.Stack {
		v := make([]float64, len(acs))
		for j := range acs {
			v[j] = acs[j][i]
		}
		sort.Float64s(v)
		res.Stack[i] = v[len(v)/2]
	}
	res.Lap = lapMin + 10*float64(argmax(res.Stack, 0, nl))
	lap := int(res.Lap)
	var kept []*Rec
	for _, r := range res.Recs {
		e := r.env
		i1, i2, i3, i4, why := pick(e, lap)
		if why != "" {
			res.Missing = append(res.Missing, r.Quake+"/"+r.Sta+": "+why)
			continue
		}
		r.R1, r.R2, r.R3, r.R4 = float64(i1), float64(i2), float64(i3), float64(i4)
		r.DeltaClock = 180 * (1 - (r.R2-r.R1)/(r.R3-r.R1))
		kept = append(kept, r)
	}
	res.Recs = kept
	if len(kept) < 10 {
		return nil, fmt.Errorf("only %d records with three trains", len(kept))
	}
	// the globe: R2 − R1 = (R3 − R1)(1 − Δ/180), Δ from the coordinates; nothing fitted
	var gres, laps []float64
	for _, r := range kept {
		gres = append(gres, ((r.R2-r.R1)-(r.R3-r.R1)*(1-r.DeltaCoord/180))/60)
		laps = append(laps, r.R3-r.R1)
	}
	res.RmsGlobe = rms(gres)
	var m float64
	for _, v := range laps {
		m += v
	}
	m /= float64(len(laps))
	for _, v := range laps {
		res.LapSD += (v - m) * (v - m)
	}
	res.LapSD = math.Sqrt(res.LapSD / float64(len(laps)-1))
	// the flat disc: R2 as the rim echo; one speed per quake, one map centre for all (swept), steel-man
	cost := func(c [2]float64, keep bool) float64 {
		var all []float64
		for _, q := range Quakes {
			var dt, ech []float64
			var sub []*Rec
			for _, r := range kept {
				if r.Quake == q.Key {
					dt, ech, sub = append(dt, r.R2-r.R1), append(ech, echo(c, q.Epi, [2]float64{r.Lat, r.Lon})), append(sub, r)
				}
			}
			if len(dt) == 0 {
				continue
			}
			v, rr := fitSpeed(dt, ech)
			all = append(all, rr...)
			if keep {
				for i, r := range sub {
					if c == [2]float64{90, 0} {
						r.EchoPole = ech[i]
						res.SpeedPole[q.Key] = v
					} else {
						r.Echo = ech[i]
						res.Speed[q.Key] = v
					}
				}
			}
		}
		return rms(all)
	}
	pole := [2]float64{90, 0}
	res.RmsPole = cost(pole, true)
	best, bv := pole, res.RmsPole
	for la := -85.0; la <= 90; la += 10 {
		for lo := -180.0; lo < 180; lo += 10 {
			if v := cost([2]float64{la, lo}, false); v < bv {
				best, bv = [2]float64{la, lo}, v
			}
		}
	}
	for _, st := range []float64{5, 2, 1} {
		c0 := best
		for a := -2 * st; a <= 2*st; a += st {
			for o := -2 * st; o <= 2*st; o += st {
				if la := c0[0] + a; math.Abs(la) <= 90 {
					c := [2]float64{la, math.Mod(c0[1]+o+540, 360) - 180}
					if v := cost(c, false); v < bv {
						best, bv = c, v
					}
				}
			}
		}
	}
	res.BestC, res.RmsFlat = best, cost(best, true)
	// envelopes shipped for the figure
	for _, r := range kept {
		for _, s := range Shown[r.Quake] {
			if s == r.Sta {
				for i := 0; i < len(r.env); i += envStep {
					r.Env = append(r.Env, r.env[i]/r.env[int(r.R1)])
				}
			}
		}
	}
	var dc, adc []float64
	for _, r := range kept {
		dc = append(dc, r.DeltaClock-r.DeltaCoord)
		adc = append(adc, math.Abs(r.DeltaClock-r.DeltaCoord))
		if math.Abs(r.DeltaClock-r.DeltaCoord) <= 5 {
			res.Within5++
		}
		if math.Abs(r.DeltaClock-r.DeltaCoord) <= 10 {
			res.Within10++
		}
	}
	res.Within5 /= float64(len(kept))
	res.Within10 /= float64(len(kept))
	res.MedDc = median(adc)
	var ag []float64
	for _, v := range gres {
		ag = append(ag, math.Abs(v))
	}
	res.MedGlobe = median(ag)
	res.MedFlat = res.medEcho(false)
	res.MedPole = res.medEcho(true)
	res.Log = fmt.Sprintf("%d records with R1, R2, R3 (%d set aside); lap %.0f s (sd %.0f s over records); |Δ clock − Δ coordinates| median %.1f°, %.0f %% within 5°, %.0f %% within 10° (rms %.1f°); R2 − R1: globe %.1f min rms, median %.1f (nothing fitted), flat rim echo %.1f min rms, median %.1f (North Pole map %.1f, %.1f), best centre %v",
		len(kept), len(res.Missing), res.Lap, res.LapSD, res.MedDc, 100*res.Within5, 100*res.Within10, rms(dc), res.RmsGlobe, res.MedGlobe, res.RmsFlat, res.MedFlat, res.RmsPole, res.MedPole, res.BestC)
	return res, nil
}

func r1(x float64) float64 { return pyjson.Round(x, 1) }
func r2(x float64) float64 { return pyjson.Round(x, 2) }
func r3(x float64) float64 { return pyjson.Round(x, 3) }

// File renders the preset.
func (res *Result) File() preset.File {
	var rows []any
	env := pyjson.Obj{}
	for _, r := range res.Recs {
		rows = append(rows, []any{r.Quake, r.Sta, r2(r.Lat), r2(r.Lon), r.R1, r.R2, r.R3, r.R4, r2(r.DeltaClock), r2(r.DeltaCoord), r2(r.Echo), r2(r.EchoPole)})
		if r.Env != nil {
			v := make([]any, len(r.Env))
			for i, x := range r.Env {
				v[i] = r3(x)
			}
			env = append(env, pyjson.KV{K: r.Quake + "/" + r.Sta, V: v})
		}
	}
	var qs []any
	for _, q := range Quakes {
		qs = append(qs, pyjson.Obj{{K: "key", V: q.Key}, {K: "name", V: q.Name}, {K: "epi", V: []any{q.Epi[0], q.Epi[1]}},
			{K: "start", V: q.Start.Format("2006-01-02T15:04:05Z")}, {K: "vFlat", V: r1(res.Speed[q.Key])}, {K: "vPole", V: r1(res.SpeedPole[q.Key])}})
	}
	st := make([]any, 0, len(res.Stack)/6+1)
	for i := 0; i < len(res.Stack); i += 6 {
		st = append(st, r3(res.Stack[i]))
	}
	miss := make([]any, len(res.Missing))
	for i, m := range res.Missing {
		miss[i] = m
	}
	o := pyjson.Obj{{K: "hours", V: Hours}, {K: "envStep", V: envStep}, {K: "band", V: []any{100, 200}},
		{K: "lap", V: res.Lap}, {K: "lapSD", V: r1(res.LapSD)},
		{K: "stack", V: pyjson.Obj{{K: "from", V: lapMin}, {K: "step", V: 60}, {K: "v", V: st}}},
		{K: "rms", V: pyjson.Obj{{K: "globe", V: r2(res.RmsGlobe)}, {K: "flat", V: r2(res.RmsFlat)}, {K: "pole", V: r2(res.RmsPole)}}},
		{K: "med", V: pyjson.Obj{{K: "globe", V: r2(res.MedGlobe)}, {K: "flat", V: r2(res.MedFlat)}, {K: "pole", V: r2(res.MedPole)}}},
		{K: "dc", V: pyjson.Obj{{K: "med", V: r2(res.MedDc)}, {K: "within5", V: r3(res.Within5)}, {K: "within10", V: r3(res.Within10)}}},
		{K: "best", V: []any{r1(res.BestC[0]), r1(res.BestC[1])}},
		{K: "quakes", V: qs}, {K: "missing", V: miss}, {K: "recs", V: rows}, {K: "env", V: env}}
	compact := pyjson.Opts{Item: ",", Key: ":", ASCII: true}
	return preset.File{
		Out: Out, Command: "build seis-orbit", Inputs: []string{Dir + "/stations.txt", Dir + "/inputs.lock"},
		Notes: []string{
			"Five great earthquakes at GSN stations (IU, II; EarthScope FDSN), long-period vertical (LHZ), band 100-200 s:",
			"R1, R2, R3 = the Rayleigh wave the short way, the long way, and after a lap, picked on each envelope without",
			"travel times. recs: [quake, sta, lat, lon, R1, R2, R3, R4 (s after the window start), delta from the clocks",
			"pi(1 - (R2-R1)/(R3-R1)) in degrees, great-circle delta from the coordinates (comparison only), flat rim echo",
			"minus direct path in map degrees on the best map, the same on the North Pole map]. Method: go doc ./internal/build/seisorbit.",
		},
		Body: "export const SEIS_ORBIT = " + pyjson.Dumps(o, compact) + ";\n",
	}
}

func abs(x int) int {
	if x < 0 {
		return -x
	}
	return x
}

// EnvOf is the envelope of one record (for inspection).
func EnvOf(root, quake, sta string) ([]float64, error) {
	for _, q := range Quakes {
		if q.Key == quake {
			b, err := os.ReadFile(filepath.Join(root, RawDir, q.Key, sta+".mseed"))
			if err != nil {
				return nil, err
			}
			x, _, err := trace(b, q.Start, Hours*3600)
			if err != nil {
				return nil, err
			}
			return envelope(x), nil
		}
	}
	return nil, errNoData
}

// peaksOf lists the clear peaks of an envelope, in time order: local maxima (10 s steps) higher than prom times the
// higher of the two lowest points between them and the nearest higher point on either side (the edge of the record
// when there is none).
func peaksOf(e []float64) []int {
	const st = 10
	var idx []int
	for i := st; i+st < len(e); i += st {
		if e[i] > e[i-st] && e[i] >= e[i+st] && e[i] > 0 {
			idx = append(idx, argmax(e, i-st, i+st+1))
		}
	}
	var out []int
	for _, i := range idx {
		v := e[i]
		lo, hi := v, v
		for j := i - 1; j >= 0 && e[j] <= v; j-- {
			lo = math.Min(lo, e[j])
		}
		for j := i + 1; j < len(e) && e[j] <= v; j++ {
			hi = math.Min(hi, e[j])
		}
		if v >= prom*math.Max(lo, hi) {
			out = append(out, i)
		}
	}
	return out
}

func median(v []float64) float64 {
	w := append([]float64(nil), v...)
	sort.Float64s(w)
	n := len(w)
	if n == 0 {
		return math.NaN()
	}
	if n%2 == 1 {
		return w[n/2]
	}
	return (w[n/2-1] + w[n/2]) / 2
}

// medEcho: median |R2 − R1 − echo/v| (min) with the speeds already fitted, on the best map or on the North Pole map.
func (res *Result) medEcho(pole bool) float64 {
	var a []float64
	for _, r := range res.Recs {
		v, ech := res.Speed[r.Quake], r.Echo
		if pole {
			v, ech = res.SpeedPole[r.Quake], r.EchoPole
		}
		a = append(a, math.Abs((r.R2-r.R1)-ech/v*3600)/60)
	}
	return median(a)
}

// pick finds R1, R2, R3, R4 on one envelope (1 sample/s) for a lap of lap seconds; why says why not.
func pick(e []float64, lap int) (i1, i2, i3, i4 int, why string) {
	// A train is a point where the envelope stands out from its surroundings: contrast c(t) = e(t) over the mean
	// envelope 600 to 1500 s before and after, at least prom. R1 and R2 are the pair (a, b), sepR2 ≤ b − a ≤
	// T − sepR2, both standing out, each with a return one lap later (the highest point within lapTol) that also
	// stands out, whose four envelopes have the largest product.
	n := len(e)
	cs := make([]float64, n+1)
	for i, v := range e {
		cs[i+1] = cs[i] + v
	}
	mean := func(a, b int) float64 {
		a, b = max(0, a), min(n, b)
		if b <= a {
			return 0
		}
		return (cs[b] - cs[a]) / float64(b-a)
	}
	contrast := func(t int) float64 {
		m := (mean(t-1500, t-600) + mean(t+600, t+1500)) / 2
		if m <= 0 {
			return 0
		}
		return e[t] / m
	}
	nr := n - lap - lapTol
	if nr <= sepR2 {
		return -1, -1, -1, -1, "record too short"
	}
	type cand struct {
		t, back int
		v       float64
	}
	var cands []cand
	for t := tap; t < nr; t += 20 {
		if contrast(t) < prom {
			continue
		}
		q := argmax(e, t+lap-lapTol, t+lap+lapTol)
		if !interior(q, t+lap-lapTol, t+lap+lapTol) || contrast(q) < prom {
			continue
		}
		cands = append(cands, cand{t, q, math.Log(e[t]) + math.Log(e[q])})
	}
	best := math.Inf(-1)
	i1, i2, i3, i4 = -1, -1, -1, -1
	for x := range cands {
		for y := x + 1; y < len(cands); y++ {
			d := cands[y].t - cands[x].t
			if d < sepR2 || d > lap-sepR2 {
				continue
			}
			if cands[x].t > lead+lap/2+lead {
				continue // R1 comes the short way: within half a lap of the origin (window start + lead)
			}
			if v := cands[x].v + cands[y].v; v > best {
				best, i1, i2, i3, i4 = v, cands[x].t, cands[y].t, cands[x].back, cands[y].back
			}
		}
	}
	if i1 < 0 {
		return -1, -1, -1, -1, "fewer than two trains come back"
	}
	i1, i2 = argmax(e, i1-200, i1+200), argmax(e, i2-200, i2+200)
	if e[i2] < prom*minIn(e, i1, i2) || e[i2] < prom*minIn(e, i2, i3) {
		return -1, -1, -1, -1, "R2 does not stand out"
	}
	if e[i3] < prom*minIn(e, i2, i3) {
		return -1, -1, -1, -1, "R3 does not stand out"
	}
	return i1, i2, i3, i4, ""
}
