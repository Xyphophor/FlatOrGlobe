package gravarcs

import (
	"encoding/csv"
	"fmt"
	"math"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"flatorglobe/tools/internal/pyjson"
)

// Clarke's compilation (epic40/UC03, 2026-11-29): A. R. Clarke, Account of the Principal Triangulation of Great Britain and
// Ireland (Ordnance Survey, 1858), chapter "Figure of the Earth", printed pp. 743-759 (pdf pp. 772-788 of the archive.org
// scan): for every arc he used, its stations, latitudes, amplitudes and distances, as printed (data/grav/arcs/clarke.csv, our
// transcription), and in the text the numbers that tie them together (data/grav/arcs/clarke-text.csv).

// InClarke and InClarkeText are the two transcriptions.
const (
	InClarke     = "data/grav/arcs/clarke.csv"
	InClarkeText = "data/grav/arcs/clarke-text.csv"
)

// Station is one row of Clarke's tables. Lat is signed (south negative) in degrees; Amp is the printed amplitude from the
// reference station of the table in arcseconds, signed like the distance (NaN on the reference row); Dist is the printed
// distance from the reference station in the arc's unit.
type Station struct {
	Name   string
	Lat    float64
	Dec    int // decimals of the printed arcseconds of the latitude
	Amp    float64
	Dist   float64
	PM     float64 // probable error of the distance as printed (Russian arc), NaN otherwise
	Pdf    int
	Page   int
	HasAmp bool
}

// Seg is a stretch of a Clarke arc between two stations.
type Seg struct {
	Arc, From, To string
	N             int
	AmpSec        float64 // θ, arcseconds
	L             float64 // metres, as printed (Clarke's unit ratios)
	DegKm, RKm    float64
	DegKmG, RKmG  float64 // with the largest reduction of the arc's bases undone (equal to the published when none is printed)
	MeanLat       float64 // mean of the two end latitudes in absolute value, degrees
	Indep         bool
}

// CArc is one arc of the compilation.
type CArc struct {
	ID, Title, Unit string
	Role            string // indep, dup:delambre, dup:struve, overlap
	Pdf, Page       int
	St              []Station
	Ref             int
	Fmin, Fmax      float64 // sea-level reductions of the bases the arc leans on, NaN when not printed
	FromWhere       string  // which bases
	Segs            []Seg
	Whole           Seg
}

// Cross is one comparison of a number of Clarke's with the same quantity in an arc already transcribed from another
// publication, or an internal tie of his text. Known marks a difference that is printed as such and kept (the tolerance
// is then the printed difference, rounded up).
type Cross struct {
	What, Unit    string
	Clarke, Other float64
	Diff, Tol     float64
	Known         bool
	Note          string
}

// LatFit is the length of a degree against mean latitude, no ellipsoid assumed: a straight line in the latitude φ and in sin²φ.
type LatFit struct {
	N, Dropped             int
	A, B, SeB, T, Rms      float64 // degree = A + B·φ (km, km per degree of latitude), standard error of B, B/SeB, rms residual (km)
	A2, B2, SeB2, T2, Rms2 float64 // degree = A2 + B2·sin²φ
	AG, BG, SeBG, TG       float64 // the line in φ with every arc's largest reduction undone
	SD0, Mean0             float64 // the same degrees about their one mean (a sphere: no slope): standard deviation, mean (km)
	Dev                    string  // the arc dropped at 3 SD of the others (leave-one-out), if any
}

// LatPt is one independent stretch placed by its mean latitude.
type LatPt struct {
	Src, Label       string
	Lat, DegKm, DegG float64
	AmpSec, Lkm, RKm float64
	Kept             bool
}

func parseLat(sign, d, m, s string) (float64, int, bool) {
	a, ok1 := num(d)
	b, ok2 := num(m)
	c, ok3 := num(s)
	if !ok1 || !ok2 || !ok3 {
		return math.NaN(), 0, false
	}
	dec := 0
	if i := strings.IndexByte(strings.TrimSpace(s), '.'); i >= 0 {
		dec = len(strings.TrimSpace(s)) - i - 1
	}
	v := a + b/60 + c/3600
	if strings.TrimSpace(sign) == "-" {
		v = -v
	}
	return v, dec, true
}

var arcTitle = map[string]string{
	"english": "English arc (St. Agnes to Saxavord)", "french": "French arc (Formentera to Dunkirk)", "russian": "Russian arc (Staro-Nekrassowka to Fuglenaes)",
	"indian": "Indian arc (Punnoe to Kaliana, Everest)", "lambton": "Indian arc, Lambton's first arc (Trivandeporum to Paudree)", "prussian": "Prussian arc (Trunz to Memel)",
	"peruvian": "Peruvian arc (Tarqui to Cotchesqui)", "hanoverian": "Hanoverian arc (Göttingen to Altona)", "danish": "Danish arc (Lauenburg to Lysabbell)",
}

var arcRole = map[string]string{"french": "dup:delambre", "russian": "dup:struve", "lambton": "overlap"}

func (r *Result) clarke(root string, bad func(string, ...any)) error {
	txt, err := readKV(filepath.Join(root, InClarkeText))
	if err != nil {
		return err
	}
	r.Inputs = append(r.Inputs, InClarke, InClarkeText)
	tv := func(k string) float64 {
		e, ok := txt[k]
		if !ok {
			bad("clarke-text.csv: no row %q", k)
			return math.NaN()
		}
		return e.val
	}
	tl := func(k string) float64 {
		e, ok := txt[k]
		if !ok {
			bad("clarke-text.csv: no row %q", k)
			return math.NaN()
		}
		return e.lat
	}
	// units: Clarke's own ratio, the metre and the toise in feet of the Ordnance Standard O1
	r.MetreFt, r.ToiseFt = tv("metre_ft"), tv("toise_ft")
	r.FootM = 1 / r.MetreFt
	r.ToiseM = r.ToiseFt / r.MetreFt
	law := 864 / 443.296 // the toise of Peru in metres by the law of 1799 (survexcess, Delambre, Struve)
	r.ToiseVsLawPPM = (r.ToiseM/law - 1) * 1e6
	if math.Abs(r.ToiseM/law-1) > 2e-6 {
		bad("clarke: toise/metre = %.9f m, the law of 1799 gives %.9f (differ by %.2f ppm)", r.ToiseM, law, r.ToiseVsLawPPM)
	}

	f, err := os.Open(filepath.Join(root, InClarke))
	if err != nil {
		return err
	}
	defer f.Close()
	rows, err := csv.NewReader(f).ReadAll()
	if err != nil {
		return err
	}
	col := map[string]int{}
	for i, h := range rows[0] {
		col[h] = i
	}
	get := func(rw []string, k string) string { return rw[col[k]] }
	byID := map[string]*CArc{}
	var order []string
	for _, rw := range rows[1:] {
		id := get(rw, "arc")
		a := byID[id]
		if a == nil {
			a = &CArc{ID: id, Title: arcTitle[id], Unit: get(rw, "unit"), Role: arcRole[id], Ref: -1, Fmin: math.NaN(), Fmax: math.NaN()}
			if a.Role == "" {
				a.Role = "indep"
			}
			byID[id] = a
			order = append(order, id)
		}
		lat, dec, ok := parseLat(get(rw, "lat_sign"), get(rw, "lat_d"), get(rw, "lat_m"), get(rw, "lat_s"))
		if !ok {
			bad("clarke %s %s: no latitude", id, get(rw, "station"))
			continue
		}
		s := Station{Name: get(rw, "station"), Lat: lat, Dec: dec, Amp: math.NaN(), PM: math.NaN()}
		if v, ok := num(get(rw, "amp_s")); ok {
			d, _ := num(get(rw, "amp_d"))
			m, _ := num(get(rw, "amp_m"))
			s.Amp = d*3600 + m*60 + v
			if strings.TrimSpace(get(rw, "amp_sign")) == "-" {
				s.Amp = -s.Amp
			}
			s.HasAmp = true
		}
		s.Dist, _ = num(get(rw, "dist"))
		if v, ok := num(get(rw, "dist_pm")); ok {
			s.PM = v
		}
		s.Pdf, _ = strconv.Atoi(get(rw, "pdf"))
		s.Page, _ = strconv.Atoi(get(rw, "printed"))
		a.Pdf, a.Page = s.Pdf, s.Page
		if a.Unit != get(rw, "unit") {
			bad("clarke %s: two units", id)
		}
		a.St = append(a.St, s)
	}
	for _, id := range order {
		a := byID[id]
		unitM := r.FootM
		if a.Unit == "toise" {
			unitM = r.ToiseM
		}
		// the reference row, the amplitudes against the latitudes, the distances and amplitudes increasing
		for i, s := range a.St {
			if !s.HasAmp {
				if a.Ref >= 0 {
					bad("clarke %s: two reference rows", id)
				}
				a.Ref = i
			}
		}
		if a.Ref < 0 {
			bad("clarke %s: no reference row", id)
			continue
		}
		ref := a.St[a.Ref]
		if ref.Dist != 0 {
			bad("clarke %s: the distance at %s is %v, not 0", id, ref.Name, ref.Dist)
		}
		for i, s := range a.St {
			if i != a.Ref {
				want := (s.Lat - ref.Lat) * 3600
				tol := 1.01 * math.Pow(10, -float64(s.Dec))
				if d := math.Abs(want - s.Amp); d > tol {
					bad("clarke %s %s: printed amplitude %.3f″, difference of the printed latitudes %.3f″", id, s.Name, s.Amp, want)
				}
			}
			if i > 0 {
				p := a.St[i-1]
				if !(s.Dist > p.Dist) {
					bad("clarke %s: the distance does not increase from %s (%v) to %s (%v)", id, p.Name, p.Dist, s.Name, s.Dist)
				}
				if !(s.Lat > p.Lat) {
					bad("clarke %s: the latitude does not increase from %s to %s", id, p.Name, s.Name)
				}
				if !math.IsNaN(s.PM) && !(s.PM >= p.PM) {
					bad("clarke %s: the probable error of the distance falls from %s to %s", id, p.Name, s.Name)
				}
			}
		}
		// the whole arc and its stretches
		seg := func(i, j int) Seg {
			p, q := a.St[i], a.St[j]
			th := math.Abs(q.Lat-p.Lat) * 3600
			L := (q.Dist - p.Dist) * unitM
			s := Seg{Arc: id, From: p.Name, To: q.Name, AmpSec: th, L: L, MeanLat: math.Abs((p.Lat + q.Lat) / 2)}
			s.DegKm = L / (th / 3600) / 1000
			s.RKm = L / (th / 3600 * rad) / 1000
			s.DegKmG, s.RKmG = s.DegKm, s.RKm
			return s
		}
		a.Whole = seg(0, len(a.St)-1)
		// stretches of at least a degree between stations, in the order of the table; a shorter remainder joins the last one
		i := 0
		for i < len(a.St)-1 {
			j := i + 1
			for j < len(a.St)-1 && math.Abs(a.St[j].Lat-a.St[i].Lat) < 1 {
				j++
			}
			if j == len(a.St)-1 && len(a.Segs) > 0 && math.Abs(a.St[j].Lat-a.St[i].Lat) < 1 {
				last := a.Segs[len(a.Segs)-1]
				k := 0
				for a.St[k].Name != last.From {
					k++
				}
				a.Segs[len(a.Segs)-1] = seg(k, j)
				break
			}
			a.Segs = append(a.Segs, seg(i, j))
			i = j
		}
		for k := range a.Segs {
			a.Segs[k].N = k + 1
			a.Segs[k].Indep = a.Role == "indep"
		}
	}

	// the bases each arc leans on: the sea-level reductions printed by Clarke or by the publication the arc comes from
	e := byID["english"]
	lfF := math.Abs(tv("lf_red")) / tv("lf_measured")
	spBase := tv("sp49_measured") + tv("sp49_back") // the whole measured distance less what was measured back
	spF := math.Abs(tv("sp49_red")) / spBase
	e.Fmin, e.Fmax = math.Min(lfF, spF), math.Max(lfF, spF)
	e.FromWhere = "Lough Foyle (0.0355 ft on 41,640.9 ft, p. 214) and Salisbury Plain 1849 (0.6294 ft on 36,578.5 ft, p. 225), the two bases the adopted scale rests on (p. 422)"
	if fm, ok := r.fr["delambre"]; ok {
		byID["french"].Fmin, byID["french"].Fmax = fm[0], fm[1]
		byID["french"].FromWhere = "Delambre's two bases (Melun, Perpignan), as for the arcs of Delambre"
	}
	if fm, ok := r.fr["struve"]; ok {
		byID["russian"].Fmin, byID["russian"].Fmax = fm[0], fm[1]
		byID["russian"].FromWhere = "Struve's six bases, as for the arcs of Struve"
	}
	for _, id := range order {
		a := byID[id]
		if math.IsNaN(a.Fmax) {
			continue
		}
		a.Whole.DegKmG, a.Whole.RKmG = a.Whole.DegKm*(1+a.Fmax), a.Whole.RKm*(1+a.Fmax)
		for k := range a.Segs {
			a.Segs[k].DegKmG, a.Segs[k].RKmG = a.Segs[k].DegKm*(1+a.Fmax), a.Segs[k].RKm*(1+a.Fmax)
		}
	}

	// ties of Clarke's own text
	cross := func(what, unit string, clarke, other, tol float64, known bool, note string) {
		c := Cross{What: what, Unit: unit, Clarke: clarke, Other: other, Diff: clarke - other, Tol: tol, Known: known, Note: note}
		if math.Abs(c.Diff) > tol {
			bad("clarke cross-check %s: %.4f against %.4f (%.4f, tolerance %.4f)", what, clarke, other, c.Diff, tol)
		}
		r.Cross = append(r.Cross, c)
	}
	// every station: § IV (printed p. 760) minimises "the 66 corrections", its first equation has 34.0000 x₁ (the English and the French arcs share the
	// latitude of St. Agnes), then 13, 8, 2, 3, 2, 2, 2 for the Russian, Indian, Lambton, Prussian, Peruvian, Hanoverian and Danish arcs
	cross("number of stations: English + French (the coefficient of x₁, p. 760)", "stations", float64(len(byID["english"].St)+len(byID["french"].St)), 34, 0, false, "")
	for i, id := range []string{"russian", "indian", "lambton", "prussian", "peruvian", "hanoverian", "danish"} {
		cross("number of stations: "+id+" (the coefficient of x"+strconv.Itoa(i+2)+", p. 760)", "stations", float64(len(byID[id].St)), []float64{13, 8, 2, 3, 2, 2, 2}[i], 0, false, "")
	}
	total := 0
	for _, id := range order {
		total += len(byID[id].St)
	}
	cross("number of stations in all his tables (\"the 66 corrections\", p. 760)", "stations", float64(total), 66, 0, false, "")
	// Indian: Everest's feet reduced to the Ordnance Standard by 1 − 0.00000974
	ind := byID["indian"]
	for _, k := range []struct{ key, st string }{{"daumergida_takal", "Takal Khera"}, {"daumergida_kalianpur", "Kalianpur"}, {"daumergida_kaliana", "Kaliana"}} {
		ev, corr := tv("india_everest_"+k.key), tv("india_corr_"+k.key)
		cross("Indian arc: Everest's length × 0.00000974 = his printed correction, Daumergida to "+k.st, "ft", -ev*tv("india_factor"), corr, 0.051, false, "")
		for _, s := range ind.St {
			if s.Name == k.st {
				cross("Indian arc: Everest's length plus the correction = the table, Daumergida to "+k.st, "ft", ev+corr, s.Dist, 0.051, false, "")
			}
		}
	}
	// Indian latitudes against Bessel's, and the later amplitudes of Everest
	for _, s := range ind.St {
		if e, ok := txt["bessel_lat_"+s.Name]; ok {
			d := (s.Lat - e.lat) * 3600
			switch s.Name {
			case "Daumergida", "Kalianpur":
				cross("Indian arc: latitude of "+s.Name+", table (Everest, later) minus Bessel", "″", d, 0, 1.0, true, "Clarke: both were redetermined by Everest (p. 757)")
			default:
				cross("Indian arc: latitude of "+s.Name+", table minus Bessel", "″", d, 0, 0.0011, false, "")
			}
		}
	}
	cross("Indian arc: Kalianpur − Daumergida, the table against the amplitude printed in the text (p. 757)", "″", (ind.St[6].Lat-ind.St[4].Lat)*3600, tl("india_amp_daum_kal")*3600, 0.0011, false, "")
	cross("Indian arc: Kaliana − Kalianpur, the table against the amplitude printed in the text (p. 757)", "″", (ind.St[7].Lat-ind.St[6].Lat)*3600, tl("india_amp_kal_kaliana")*3600, 0.0011, false, "")
	// British bases: the reduction undone gives the length the table of bases prints
	cross("Lough Foyle base: 41,640.9228 − 0.0355 = the printed final length (p. 214)", "ft", tv("lf_measured")+tv("lf_red"), tv("lf_final"), 0.00006, false, "")
	cross("Lough Foyle base: the final length against the table of bases (p. 422)", "ft", tv("lf_final"), tv("lf_table"), 0.0006, false, "")
	cross("Salisbury Plain base 1849: measured − measured back + reduction = the table of bases (pp. 225, 422)", "ft", spBase+tv("sp49_red"), tv("sp49_table"), 0.0011, false, "")
	// Peru: Delambre's two latitudes and Clarke's two small additions give the table
	pe := byID["peruvian"]
	cross("Peruvian arc: Delambre's Tarqui + the printed addition = the table (p. 759)", "″", tl("peru_delambre_tarqui")*3600+tv("peru_corr_tarqui"), -pe.St[0].Lat*3600, 0.0006, false, "")
	cross("Peruvian arc: Delambre's Cotchesqui + the printed addition = the table (p. 759)", "″", tl("peru_delambre_cotchesqui")*3600+tv("peru_corr_cotchesqui"), pe.St[1].Lat*3600, 0.0006, false, "")
	cross("Peruvian arc: the adopted amplitude is the mean of Delambre's and Von Zach's, which differ by 0.67″ (pp. 758-759): twice its distance from Delambre's", "″", 2*(pe.St[1].Amp-(tl("peru_delambre_tarqui")+tl("peru_delambre_cotchesqui"))*3600), tv("peru_ampdiff"), 0.0011, false, "")

	// French arc against Delambre (t. 3, p. 89, already in arcs.csv): the same stations, the same toises
	fr := byID["french"]
	st := func(a *CArc, name string) Station {
		for _, s := range a.St {
			if s.Name == name {
				return s
			}
		}
		bad("clarke %s: no station %s", a.ID, name)
		return Station{}
	}
	del := func(n int) *Arc { return r.find("delambre", n) }
	if d1, d2, d3, d4 := del(1), del(2), del(3), del(4); d1 != nil && d4 != nil {
		for _, c := range []struct {
			name string
			lat  float64
		}{{"Pantheon", d1.Lat2}, {"Carcassonne", d3.Lat2}, {"Montjouy", d4.Lat2}} {
			cross("French arc: latitude of "+c.name+", Clarke minus Delambre (t. 3 p. 89)", "″", (st(fr, c.name).Lat-c.lat)*3600, 0, 0.0051, false, "")
		}
		cross("French arc: latitude of Dunkirk, Clarke minus Delambre (t. 3 p. 89)", "″", (st(fr, "Dunkirk").Lat-d1.Lat1)*3600, 0, 0.80, true, "Clarke's table gives 51 2 8.41, Delambre 51 2 9.20; the pages read do not say why")
		toise := r.unitOf("delambre")
		dunk, pan, car, mon := st(fr, "Dunkirk"), st(fr, "Pantheon"), st(fr, "Carcassonne"), st(fr, "Montjouy")
		cross("French arc: Dunkirk to Pantheon, Clarke minus Delambre", "toise", dunk.Dist-pan.Dist, d1.L/toise, 0.051, false, "")
		cross("French arc: Pantheon to Carcassonne, Clarke minus Delambre (his two arcs added)", "toise", pan.Dist-car.Dist, (d2.L+d3.L)/toise, 0.051, false, "")
		cross("French arc: Carcassonne to Montjouy, Clarke minus Delambre", "toise", car.Dist-mon.Dist, d4.L/toise, 0.051, false, "")
		if t := r.find("delambre", 5); t != nil {
			cross("French arc: Dunkirk to Montjouy, Clarke minus Delambre's printed whole (551,584 toises)", "toise", dunk.Dist-mon.Dist, t.L/toise, 0.51, false, "")
		}
	}
	// Russian arc against Struve (t. 1 pp. 321, 328-330, already in arcs.csv)
	ru := byID["russian"]
	cum := 0.0
	toise := r.unitOf("struve")
	for n := 1; n <= 7; n++ { // Struve's eighth arc ends at Mäki-päälys, which Clarke's table does not have (his ninth station is Hogland)
		sa := r.find("struve", n)
		if sa == nil {
			continue
		}
		cum += sa.L / toise
		name := ru.St[n].Name
		cl := ru.St[n]
		cross("Russian arc: latitude of "+name+", Clarke minus Struve (to the second)", "″", (cl.Lat-sa.Lat2)*3600, 0, 0.551, false, "")
		cross("Russian arc: distance from Staro-Nekrassowka to "+name+", Clarke minus the sum of Struve's D", "toise", cl.Dist, cum, 0.003, false, "")
	}
	cross("Russian arc: latitude of Staro-Nekrassowka, Clarke minus Struve (to the second)", "″", (ru.St[0].Lat-r.find("struve", 1).Lat1)*3600, 0, 0.551, false, "")

	for _, id := range order {
		r.CArcs = append(r.CArcs, *byID[id])
	}
	r.latFit()
	r.projBound()
	return nil
}

type kv struct{ val, lat float64 }

func readKV(path string) (map[string]kv, error) {
	f, err := os.Open(path)
	if err != nil {
		return nil, err
	}
	defer f.Close()
	rows, err := csv.NewReader(f).ReadAll()
	if err != nil {
		return nil, err
	}
	col := map[string]int{}
	for i, h := range rows[0] {
		col[h] = i
	}
	out := map[string]kv{}
	for _, rw := range rows[1:] {
		e := kv{math.NaN(), math.NaN()}
		if v, ok := num(rw[col["value"]]); ok {
			e.val = v
		}
		if l, _, ok := parseLat("", rw[col["d"]], rw[col["m"]], rw[col["s"]]); ok {
			e.lat = l
		}
		out[rw[col["key"]]] = e
	}
	return out, nil
}

func (r *Result) unitOf(pub string) float64 { return r.unit[pub] }

// olsXY is the least-squares line y = a + b x with the standard error of b and the rms residual.
func olsXY(x, y []float64) (a, b, se, rms float64) {
	n := float64(len(x))
	var sx, sy, sxx, sxy float64
	for i := range x {
		sx += x[i]
		sy += y[i]
		sxx += x[i] * x[i]
		sxy += x[i] * y[i]
	}
	b = (n*sxy - sx*sy) / (n*sxx - sx*sx)
	a = (sy - b*sx) / n
	var rss float64
	for i := range x {
		d := y[i] - a - b*x[i]
		rss += d * d
	}
	rms = math.Sqrt(rss / n)
	mx := sx / n
	var sxc float64
	for i := range x {
		sxc += (x[i] - mx) * (x[i] - mx)
	}
	se = math.Sqrt(rss/(n-2)) / math.Sqrt(sxc)
	return
}

// latFit places every independent stretch (the thirteen of Delambre, Maclear and Struve, and those of Clarke's English, Indian, Prussian, Peruvian,
// Hanoverian and Danish arcs: not his French and Russian, which are Delambre's and Struve's again, not Lambton's, which overlaps the Indian) by its mean latitude and fits
// the length of a degree against it by a straight line, in φ and in sin²φ. A sphere gives a slope of 0; a plane gives no degree at all (θ = 0).
func (r *Result) latFit() {
	var pts []LatPt
	for _, a := range r.Arcs {
		if a.Kind != "partial" {
			continue
		}
		pts = append(pts, LatPt{Src: a.Pub, Label: fmt.Sprintf("%s %d: %s – %s", a.Pub, a.N, a.From, a.To), Lat: math.Abs((a.Lat1 + a.Lat2) / 2), DegKm: a.DegKm, DegG: a.DegKmGround, AmpSec: a.AmpSec, Lkm: a.L / 1000, RKm: a.RKm})
	}
	for _, c := range r.CArcs {
		if c.Role != "indep" {
			continue
		}
		for _, s := range c.Segs {
			pts = append(pts, LatPt{Src: "clarke-" + c.ID, Label: fmt.Sprintf("%s %d: %s – %s", c.ID, s.N, s.From, s.To), Lat: s.MeanLat, DegKm: s.DegKm, DegG: s.DegKmG, AmpSec: s.AmpSec, Lkm: s.L / 1000, RKm: s.RKm})
		}
	}
	fit := func(use []int, f func(p LatPt) float64) (a, b, se, rms float64) {
		var x, y []float64
		for _, i := range use {
			x = append(x, f(pts[i]))
			y = append(y, pts[i].DegKm)
		}
		return olsXY(x, y)
	}
	all := make([]int, len(pts))
	for i := range all {
		all[i] = i
	}
	// leave-one-out at 3 SD of the others' residuals: one pass, every stretch against the line of all the others
	lf := &r.Lat
	var dropped []string
	for _, i := range all {
		var rest []int
		for _, j := range all {
			if j != i {
				rest = append(rest, j)
			}
		}
		a, b, _, _ := fit(rest, func(p LatPt) float64 { return p.Lat })
		var res []float64
		for _, j := range rest {
			res = append(res, pts[j].DegKm-a-b*pts[j].Lat)
		}
		m, sd := meanSD(res)
		if d := pts[i].DegKm - a - b*pts[i].Lat; math.Abs(d-m) > 3*sd {
			dropped = append(dropped, pts[i].Label)
			pts[i].Kept = false
		} else {
			pts[i].Kept = true
		}
	}
	lf.Dropped = len(dropped)
	lf.Dev = strings.Join(dropped, "; ")
	var use []int
	for i := range pts {
		if pts[i].Kept {
			use = append(use, i)
		}
	}
	lf.N = len(use)
	lf.A, lf.B, lf.SeB, lf.Rms = fit(use, func(p LatPt) float64 { return p.Lat })
	lf.T = lf.B / lf.SeB
	lf.A2, lf.B2, lf.SeB2, lf.Rms2 = fit(use, func(p LatPt) float64 { s := math.Sin(p.Lat * rad); return s * s })
	lf.T2 = lf.B2 / lf.SeB2
	var x, y []float64
	for _, i := range use {
		x = append(x, pts[i].Lat)
		y = append(y, pts[i].DegG)
	}
	lf.AG, lf.BG, lf.SeBG, _ = olsXY(x, y)
	lf.TG = lf.BG / lf.SeBG
	var ds []float64
	for _, i := range use {
		ds = append(ds, pts[i].DegKm)
	}
	lf.Mean0, lf.SD0 = meanSD(ds)
	r.LatPts = pts
}

func meanSD(x []float64) (m, s float64) {
	for _, v := range x {
		m += v
	}
	m /= float64(len(x))
	for _, v := range x {
		s += (v - m) * (v - m)
	}
	return m, math.Sqrt(s / float64(len(x)-1))
}

// projBound: the size of what is NOT undone. A chain whose stations lie at a distance x from the meridian of its ends,
// measured on a sphere of radius R by a geodesic line of length r, gives the meridian distance L by Napier's rule for the right
// spherical triangle, cos(r/R) = cos(L/R)·cos(x/R); expanding, r² = L² + x² − L²x²/(3R²), so the sphere changes r from the flat
// value √(L² + x²) by −L²x²/(6R²r), at most x²/(6R²) of r. The table gives that bound for a few x; Struve's own
// r/D − 1 (printed, arcs.csv) is the measured counterpart.
func (r *Result) projBound() {
	for _, x := range []float64{50, 100, 200, 300} {
		r.Proj = append(r.Proj, [2]float64{x, x * x / (6 * r.Pool.RThroughZero * r.Pool.RThroughZero)})
	}
}

// clarkeBody is the part of the preset that comes from Clarke.
func (r *Result) clarkeBody() string {
	var b strings.Builder
	rd := func(v float64, n int) any {
		if math.IsNaN(v) {
			return nil
		}
		return pyjson.Round(v, n)
	}
	b.WriteString("// Clarke 1858 (printed pp. 743-759): the unit ratios he states and uses: [feet of O1 in a metre, feet of O1 in a toise, a foot in metres, a toise in metres, the toise against the law of 1799 (parts per million)]\n")
	b.WriteString("export const CLARKE_UNITS = " + pyjson.Dumps([]any{pyjson.Round(r.MetreFt, 8), pyjson.Round(r.ToiseFt, 8), pyjson.Round(r.FootM, 9), pyjson.Round(r.ToiseM, 9), pyjson.Round(r.ToiseVsLawPPM, 4)}, pyjson.Compact) + ";\n")
	b.WriteString("// his arcs: [id, title, unit, role (indep, dup:delambre, dup:struve, overlap), pdf page, printed page, stations, first latitude, last latitude (signed, degrees),\n")
	b.WriteString("//  θ of the whole arc (″), L (km), degree L/θ (km), R = L/θ (km), mean latitude (degrees), smallest and largest reduction of the bases (fraction, null: not printed in the volumes at hand),\n")
	b.WriteString("//  degree and R with the largest reduction undone (null), which bases]\n")
	b.WriteString("export const CLARKE_ARCS = [\n")
	for _, c := range r.CArcs {
		w := c.Whole
		b.WriteString(" " + pyjson.Dumps([]any{c.ID, c.Title, c.Unit, c.Role, c.Pdf, c.Page, len(c.St), pyjson.Round(c.St[0].Lat, 6), pyjson.Round(c.St[len(c.St)-1].Lat, 6), pyjson.Round(w.AmpSec, 3), pyjson.Round(w.L/1000, 3),
			pyjson.Round(w.DegKm, 4), pyjson.Round(w.RKm, 2), pyjson.Round(w.MeanLat, 4), rd(c.Fmin, 9), rd(c.Fmax, 9), nilIf(c, w.DegKmG, 4), nilIf(c, w.RKmG, 2), c.FromWhere}, pyjson.Compact) + ",\n")
	}
	b.WriteString("];\n// the stretches of at least a degree between his stations: [arc, n, from, to, θ (″), L (km), degree (km), R (km), mean latitude (degrees), degree and R with the largest reduction undone (null), independent (1) or not (0)]\n")
	b.WriteString("export const CLARKE_SEGS = [\n")
	for _, c := range r.CArcs {
		for _, s := range c.Segs {
			ind := 0
			if s.Indep {
				ind = 1
			}
			b.WriteString(" " + pyjson.Dumps([]any{c.ID, s.N, s.From, s.To, pyjson.Round(s.AmpSec, 3), pyjson.Round(s.L/1000, 3), pyjson.Round(s.DegKm, 4), pyjson.Round(s.RKm, 2), pyjson.Round(s.MeanLat, 4), nilIf(c, s.DegKmG, 4), nilIf(c, s.RKmG, 2), ind}, pyjson.Compact) + ",\n")
		}
	}
	b.WriteString("];\n// every station of his tables: [arc, station, latitude (signed, degrees), amplitude as printed (″, null on the reference row), distance as printed (unit of the arc), probable error of the distance as printed (null)]\n")
	b.WriteString("export const CLARKE_STATIONS = [\n")
	for _, c := range r.CArcs {
		for _, s := range c.St {
			b.WriteString(" " + pyjson.Dumps([]any{c.ID, s.Name, pyjson.Round(s.Lat, 7), rd(s.Amp, 3), pyjson.Round(s.Dist, 3), rd(s.PM, 3)}, pyjson.Compact) + ",\n")
		}
	}
	b.WriteString("];\n// cross-checks against the arcs transcribed from other publications and ties of his text: [what, unit, Clarke's, the other, difference, tolerance, kept as printed (1), note]\n")
	b.WriteString("export const CLARKE_CROSS = [\n")
	for _, c := range r.Cross {
		k := 0
		if c.Known {
			k = 1
		}
		b.WriteString(" " + pyjson.Dumps([]any{c.What, c.Unit, pyjson.Round(c.Clarke, 4), pyjson.Round(c.Other, 4), pyjson.Round(c.Diff, 4), c.Tol, k, c.Note}, pyjson.Compact) + ",\n")
	}
	b.WriteString("];\n// every independent stretch of all the arcs, by mean latitude: [source, label, mean latitude (degrees), degree (km), degree with the largest reduction undone (km), θ (″), L (km), R (km), kept in the fit (1)]\n")
	b.WriteString("export const LAT_PTS = [\n")
	for _, p := range r.LatPts {
		k := 0
		if p.Kept {
			k = 1
		}
		b.WriteString(" " + pyjson.Dumps([]any{p.Src, p.Label, pyjson.Round(p.Lat, 4), pyjson.Round(p.DegKm, 4), pyjson.Round(p.DegG, 4), pyjson.Round(p.AmpSec, 2), pyjson.Round(p.Lkm, 2), pyjson.Round(p.RKm, 2), k}, pyjson.Compact) + ",\n")
	}
	l := r.Lat
	b.WriteString("];\n// the degree against the mean latitude, a straight line in φ (A km at 0°, B km per degree of latitude, its standard error, B/SE, rms residual km), the same in sin²φ, the line in φ with the reductions undone (A, B, SE, B/SE),\n")
	b.WriteString("//  the degrees about their one mean (a sphere): mean and standard deviation (km), number of stretches fitted, number dropped at 3 SD of the others (leave-one-out), which\n")
	b.WriteString("export const LAT_FIT = " + pyjson.Dumps([]any{pyjson.Round(l.A, 4), pyjson.Round(l.B, 6), pyjson.Round(l.SeB, 6), pyjson.Round(l.T, 2), pyjson.Round(l.Rms, 4),
		pyjson.Round(l.A2, 4), pyjson.Round(l.B2, 5), pyjson.Round(l.SeB2, 5), pyjson.Round(l.T2, 2), pyjson.Round(l.Rms2, 4),
		pyjson.Round(l.AG, 4), pyjson.Round(l.BG, 6), pyjson.Round(l.SeBG, 6), pyjson.Round(l.TG, 2), pyjson.Round(l.Mean0, 4), pyjson.Round(l.SD0, 4), l.N, l.Dropped, l.Dev}, pyjson.Compact) + ";\n")
	b.WriteString("// what is not undone: the bound on the projection of a chain on its meridian by the sphere, [distance x of the chain from the meridian (km), x²/(6R²) as a fraction of the length]\n")
	b.WriteString("export const ARC_PROJ = [\n")
	for _, p := range r.Proj {
		b.WriteString(" " + pyjson.Dumps([]any{p[0], pyjson.Round(p[1], 9)}, pyjson.Compact) + ",\n")
	}
	b.WriteString("];\n")
	return b.String()
}

func nilIf(c CArc, v float64, n int) any {
	if math.IsNaN(c.Fmax) {
		return nil
	}
	return pyjson.Round(v, n)
}
