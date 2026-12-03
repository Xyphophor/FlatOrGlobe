// Package physg builds src/data/presets/phys-g.js (phys tab, section "phys-h2G", 2026-12-03): the constant of gravitation G
// measured, from Cavendish's own table of 1798 to the sixteen measurements of CODATA 2022.
//
// # Data
//
//   - H. Cavendish, "Experiments to determine the Density of the Earth", Phil. Trans. R. Soc. 88 (1798) 469-526, the table of
//     results p. 520: for each of his 29 determinations, the arm's motion when the lead weights were moved (divisions of
//     the ivory scale, corrected p. 519) and the time of one vibration (data/phys/g/cavendish1798.csv).
//   - Nineteenth- and twentieth-century laboratory results (A. S. Mackenzie, The Laws of Gravitation, 1900, pp. 115-140;
//     P. R. Heyl 1930; P. R. Heyl and P. Chrzanowski 1942) and the sixteen input data of CODATA 2022 (P. J. Mohr et al.,
//     Rev. Mod. Phys. 97 (2025) 025002, Table XXX), with the recommended value (measurements.csv).
//
// # Method
//
// Cavendish's density, his own way (p. 517): D = N²/(10 844 B), N the time of one vibration in seconds, B the arm's motion
// in divisions when the weights go from the midway to a near position (half the motion from one near position to the
// other). The build recomputes the 29 printed densities from the transcribed motions and times and fails if one differs by
// more than 0.0105 (his two decimals): that checks the transcription and our reading of the braces of his table.
//
// G directly, with no Earth: a torsion pendulum whose swing (half period) lasts N seconds returns a ball pushed aside by x
// with a force F = m k π² x / N² (k = 1.0353, his allowance for the inertia of the arm, p. 513); the weight of mass M at
// r = 8.85 inches pulls with F = G M m c / r² (c = 0.9779 × 1.0199, his allowances for the weights not quite facing the
// balls, p. 510, and for the arm, the far ball and the copper rods, p. 515). The ball's mass m cancels:
//
//	G = k π² x r² / (c M N²),   x = B × (1/20 inch) × 36.65 / 38.3
//
// (one division of the scale, 38.3 inches from the centre, carried to the balls, 36.65 inches from it; Cavendish's p. 519
// prints 36.35 there, a misprint for the 36.65 of p. 509). M = 2 439 000 grains (p. 510); 1 inch = 0.0254 m, 1 grain =
// 64.798 91 mg (the international definitions of 1959). Neither the Earth's size nor g enters.
//
// The densities of the nineteenth century need the Earth to become G: G = GM⊕ / (ρ_w D V⊕), with GM⊕ = 3.986 004 418 × 10¹⁴
// m³/s² (IERS Conventions 2010, table 1.1), V⊕ = (4/3) π a² b of the GRS80 ellipsoid (H. Moritz, J. Geodesy 74 (2000)
// 128) and ρ_w = 1000 kg/m³. That conversion is a check (the radius enters); the page says so.
package physg

import (
	"fmt"
	"math"
	"path/filepath"
	"sort"
	"strconv"
	"strings"

	"flatorglobe/tools/internal/csvx"
	"flatorglobe/tools/internal/preset"
	"flatorglobe/tools/internal/pyjson"
)

const (
	Dir  = "data/phys/g"
	Cav  = Dir + "/cavendish1798.csv"
	List = Dir + "/measurements.csv"
	Out  = "src/data/presets/phys-g.js"
)

// Cavendish's apparatus (Phil. Trans. 88, 1798) and the units.
const (
	Inch     = 0.0254
	Grain    = 64.79891e-6
	MWeight  = 2439000 * Grain // each leaden weight, p. 510
	MBall    = 11262 * Grain   // each small ball, p. 513 (cancels; for the page's forces)
	RDist    = 8.85 * Inch     // weight centre to the case's middle line, p. 510
	ArmHalf  = 36.65 * Inch    // ball centre to the centre of motion, p. 509
	ScaleArm = 38.3 * Inch     // ivory scale to the centre of motion, p. 509
	Div      = Inch / 20       // one division of the scale
	KArm     = 1.0353          // inertia of the arm, p. 513
	COffset  = 0.9779          // weights not opposite the balls, p. 510
	CArm     = 1.0199          // attraction on the arm, the far ball and the rods, p. 515
	DConst   = 10844           // D = N²/(10844 B), p. 517
	GMEarth  = 3.986004418e14  // m³/s², IERS 2010
	GRS80a   = 6378137.0
	GRS80b   = 6356752.3141
	RhoWater = 1000.0
)

// VEarth is the volume of the GRS80 ellipsoid (m³).
var VEarth = 4.0 / 3 * math.Pi * GRS80a * GRS80a * GRS80b

// GFromDensity converts a mean density of the Earth (water = 1) into G (m³ kg⁻¹ s⁻²).
func GFromDensity(d float64) float64 { return GMEarth / (RhoWater * d * VEarth) }

// GDirect is G (m³ kg⁻¹ s⁻²) from one of Cavendish's lines: B divisions (midway to near), N seconds of one vibration.
func GDirect(b, n float64) float64 {
	x := b * Div * ArmHalf / ScaleArm
	return KArm * math.Pi * math.Pi * x * RDist * RDist / (COffset * CArm * MWeight * n * n)
}

// Density is Cavendish's own formula (p. 517).
func Density(b, n float64) float64 { return n * n / (DConst * b) }

// CavRow is one printed line of Cavendish's table.
type CavRow struct {
	Exp, Wire   int
	Motion      string
	B, N        float64 // divisions (midway to near), seconds
	D, DPrinted float64
	G           float64
}

// Meas is one later measurement.
type Meas struct {
	ID, Authors, Method, Quantity, Group, Source, Where string
	Year                                                int
	Value, Unc                                          float64
	HasUnc                                              bool
	G, UG                                               float64 // in 1e-11 m³ kg⁻¹ s⁻²
}

// Result of the build.
type Result struct {
	Cav                  []CavRow
	MeanD, MeanG, SDG    float64 // all 29
	MeanG1, MeanG2       float64 // first wire, second wire
	N1, N2               int
	MeanDP1, MeanDP2     float64 // printed densities, means per wire
	List                 []Meas
	CodataG, CodataU     float64
	CodataMin, CodataMax float64
	MaxDiff              float64
}

func minsec(s string) (float64, error) {
	f := strings.Fields(s)
	if len(f) != 2 {
		return 0, fmt.Errorf("time %q: want \"min sec\"", s)
	}
	m, err1 := strconv.Atoi(f[0])
	sec, err2 := strconv.ParseFloat(f[1], 64)
	if err1 != nil || err2 != nil || sec >= 60 {
		return 0, fmt.Errorf("time %q", s)
	}
	return float64(m)*60 + sec, nil
}

// Compute reads the two files and checks Cavendish's printed arithmetic.
func Compute(root string) (*Result, error) {
	t, err := csvx.ReadFile(filepath.Join(root, Cav))
	if err != nil {
		return nil, err
	}
	r := &Result{}
	var bad []string
	var s1, s2, sp1, sp2 float64
	for _, row := range t.Rows {
		g := func(k string) string { v, _ := row.Get(k); return strings.TrimSpace(v) }
		var c CavRow
		if c.Exp, err = strconv.Atoi(g("exp")); err != nil {
			return nil, fmt.Errorf("%s line %d: exp", Cav, row.Line)
		}
		if c.Wire, err = strconv.Atoi(g("wire")); err != nil || (c.Wire != 1 && c.Wire != 2) {
			return nil, fmt.Errorf("%s line %d: wire", Cav, row.Line)
		}
		c.Motion = g("motion")
		arm := g("arm_corr")
		if arm == "" {
			arm = g("arm")
		}
		if c.B, err = strconv.ParseFloat(arm, 64); err != nil {
			return nil, fmt.Errorf("%s line %d: arm %q", Cav, row.Line, arm)
		}
		switch c.Motion {
		case "m to +", "+ to m", "m to -", "- to m":
		case "+ to -", "- to +":
			c.B /= 2
		default:
			return nil, fmt.Errorf("%s line %d: motion %q", Cav, row.Line, c.Motion)
		}
		if c.N, err = minsec(g("time_used")); err != nil {
			return nil, fmt.Errorf("%s line %d: %w", Cav, row.Line, err)
		}
		if c.DPrinted, err = strconv.ParseFloat(g("density"), 64); err != nil {
			return nil, fmt.Errorf("%s line %d: density", Cav, row.Line)
		}
		c.D = Density(c.B, c.N)
		c.G = GDirect(c.B, c.N)
		if d := math.Abs(c.D - c.DPrinted); d > 0.0105 {
			bad = append(bad, fmt.Sprintf("experiment %d (%s): printed %.2f, recomputed %.3f", c.Exp, c.Motion, c.DPrinted, c.D))
		} else if d > r.MaxDiff {
			r.MaxDiff = d
		}
		r.Cav = append(r.Cav, c)
		r.MeanD += c.DPrinted
		r.MeanG += c.G
		if c.Wire == 1 {
			r.N1++
			s1 += c.G
			sp1 += c.DPrinted
		} else {
			r.N2++
			s2 += c.G
			sp2 += c.DPrinted
		}
	}
	if len(bad) > 0 {
		return nil, fmt.Errorf("%s: Cavendish's printed densities not recovered:\n  %s", Cav, strings.Join(bad, "\n  "))
	}
	n := float64(len(r.Cav))
	if len(r.Cav) != 29 {
		return nil, fmt.Errorf("%s: %d lines, the table has 29", Cav, len(r.Cav))
	}
	r.MeanD /= n
	r.MeanG /= n
	for _, c := range r.Cav {
		r.SDG += (c.G - r.MeanG) * (c.G - r.MeanG)
	}
	r.SDG = math.Sqrt(r.SDG / (n - 1))
	r.MeanG1, r.MeanG2 = s1/float64(r.N1), s2/float64(r.N2)
	r.MeanDP1, r.MeanDP2 = sp1/float64(r.N1), sp2/float64(r.N2)

	l, err := csvx.ReadFile(filepath.Join(root, List))
	if err != nil {
		return nil, err
	}
	r.CodataMin, r.CodataMax = math.Inf(1), math.Inf(-1)
	for _, row := range l.Rows {
		g := func(k string) string { v, _ := row.Get(k); return strings.TrimSpace(v) }
		m := Meas{ID: g("id"), Authors: g("authors"), Method: g("method"), Quantity: g("quantity"), Group: g("group"), Source: g("source"), Where: g("where")}
		if m.Year, err = strconv.Atoi(g("year")); err != nil {
			return nil, fmt.Errorf("%s line %d: year", List, row.Line)
		}
		if m.Value, err = strconv.ParseFloat(g("value"), 64); err != nil {
			return nil, fmt.Errorf("%s line %d: value", List, row.Line)
		}
		if u := g("unc"); u != "" {
			if m.Unc, err = strconv.ParseFloat(u, 64); err != nil {
				return nil, fmt.Errorf("%s line %d: unc", List, row.Line)
			}
			m.HasUnc = true
		}
		switch m.Quantity {
		case "G":
			m.G, m.UG = m.Value, m.Unc
		case "density":
			m.G = GFromDensity(m.Value) * 1e11
			m.UG = m.G * m.Unc / m.Value
		default:
			return nil, fmt.Errorf("%s line %d: quantity %q", List, row.Line, m.Quantity)
		}
		switch m.Group {
		case "19th", "20th":
		case "codata":
			r.CodataMin, r.CodataMax = math.Min(r.CodataMin, m.G), math.Max(r.CodataMax, m.G)
		case "codata-value":
			r.CodataG, r.CodataU = m.G, m.UG
			continue
		default:
			return nil, fmt.Errorf("%s line %d: group %q", List, row.Line, m.Group)
		}
		r.List = append(r.List, m)
	}
	if r.CodataG == 0 {
		return nil, fmt.Errorf("%s: no codata-value line", List)
	}
	sort.SliceStable(r.List, func(i, j int) bool { return r.List[i].Year < r.List[j].Year })
	return r, nil
}

// Summary is fog build's report.
func (r *Result) Summary() string {
	return fmt.Sprintf("Cavendish: 29 printed densities recovered (largest difference %.3f), mean %.3f; G with no Earth %.3f ± %.3f (SD) × 1e-11 "+
		"(wire 1: %.3f, wire 2: %.3f); %d later measurements, CODATA's 16 between %.5f and %.5f (%.0f ppm of %.5f)",
		r.MaxDiff, r.MeanD, r.MeanG*1e11, r.SDG*1e11, r.MeanG1*1e11, r.MeanG2*1e11, len(r.List), r.CodataMin, r.CodataMax,
		(r.CodataMax-r.CodataMin)/r.CodataG*1e6, r.CodataG)
}

// File writes the preset.
func (r *Result) File() preset.File {
	rd := pyjson.Round
	cav := make([]any, 0, len(r.Cav))
	for _, c := range r.Cav {
		cav = append(cav, pyjson.Obj{{K: "exp", V: c.Exp}, {K: "wire", V: c.Wire}, {K: "motion", V: c.Motion}, {K: "B", V: rd(c.B, 4)},
			{K: "N", V: c.N}, {K: "D", V: rd(c.D, 4)}, {K: "Dp", V: c.DPrinted}, {K: "G", V: rd(c.G*1e11, 4)}})
	}
	list := make([]any, 0, len(r.List))
	for _, m := range r.List {
		o := pyjson.Obj{{K: "id", V: m.ID}, {K: "year", V: m.Year}, {K: "authors", V: m.Authors}, {K: "method", V: m.Method},
			{K: "q", V: m.Quantity}, {K: "value", V: m.Value}}
		if m.HasUnc {
			o = append(o, pyjson.KV{K: "unc", V: m.Unc})
		}
		o = append(o, pyjson.KV{K: "G", V: rd(m.G, 6)})
		if m.HasUnc {
			o = append(o, pyjson.KV{K: "uG", V: rd(m.UG, 6)})
		}
		o = append(o, pyjson.KV{K: "group", V: m.Group}, pyjson.KV{K: "src", V: m.Source}, pyjson.KV{K: "where", V: m.Where})
		list = append(list, o)
	}
	obj := pyjson.Obj{
		{K: "cav", V: pyjson.Obj{{K: "rows", V: cav}, {K: "meanD", V: rd(r.MeanD, 4)}, {K: "meanDp1", V: rd(r.MeanDP1, 4)}, {K: "meanDp2", V: rd(r.MeanDP2, 4)},
			{K: "meanG", V: rd(r.MeanG*1e11, 4)}, {K: "sdG", V: rd(r.SDG*1e11, 4)}, {K: "meanG1", V: rd(r.MeanG1*1e11, 4)}, {K: "meanG2", V: rd(r.MeanG2*1e11, 4)},
			{K: "n1", V: r.N1}, {K: "n2", V: r.N2}, {K: "maxDiff", V: rd(r.MaxDiff, 4)},
			{K: "M", V: rd(MWeight, 3)}, {K: "m", V: rd(MBall, 4)}, {K: "r", V: rd(RDist, 5)}, {K: "l", V: rd(ArmHalf, 5)}, {K: "scale", V: rd(ScaleArm, 5)}}},
		{K: "list", V: list},
		{K: "codata", V: pyjson.Obj{{K: "G", V: r.CodataG}, {K: "u", V: r.CodataU}, {K: "min", V: r.CodataMin}, {K: "max", V: r.CodataMax}}},
		{K: "earth", V: pyjson.Obj{{K: "GM", V: GMEarth}, {K: "V", V: VEarth}}},
	}
	return preset.File{
		Out: Out, Command: "build phys-g", Inputs: []string{Cav, List},
		Notes: []string{"The constant of gravitation measured. cav: Cavendish's 29 lines (Phil. Trans. 88, 1798, p. 520): B divisions (midway",
			"to near), N s (one vibration), D his formula N²/(10844 B), Dp printed, G (1e-11 SI) from his apparatus alone, no Earth.",
			"list: later laboratory results (G in 1e-11 SI; densities converted with GM⊕ and the GRS80 volume); codata: 2022 value."},
		Body: "export const PHYS_G = " + pyjson.Dumps(obj, pyjson.Compact) + ";\n",
	}
}
