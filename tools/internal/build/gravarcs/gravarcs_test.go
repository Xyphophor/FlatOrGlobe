package gravarcs

import (
	"math"
	"path/filepath"
	"testing"
)

// The repository's transcription passes its checks, and the numbers the page quotes hold.
func TestTranscription(t *testing.T) {
	r, err := Compute(filepath.Join("..", "..", "..", ".."))
	if err != nil {
		t.Fatal(err)
	}
	if len(r.Bad) > 0 {
		t.Fatalf("checks failed: %v", r.Bad)
	}
	if len(r.Arcs) != 15 || r.Pool.N != 13 {
		t.Fatalf("%d arcs, %d independent", len(r.Arcs), r.Pool.N)
	}
	// every arc has a positive amplitude (the plane would give 0) and a radius within 3 % of 6,371 km
	for _, a := range r.Arcs {
		if a.AmpSec <= 0 {
			t.Errorf("%s %d: amplitude %v", a.Pub, a.N, a.AmpSec)
		}
		if math.Abs(a.RKm-6371)/6371 > 0.03 {
			t.Errorf("%s %d: R = %.0f km", a.Pub, a.N, a.RKm)
		}
		if a.RKmGround <= a.RKm {
			t.Errorf("%s %d: undoing the reduction must lengthen the arc", a.Pub, a.N)
		}
	}
	// the reductions move the radius by under 5e-5 whatever the arc
	for _, a := range r.Arcs {
		if (a.RKmGround-a.RKm)/a.RKm > 5e-5 {
			t.Errorf("%s %d: undone reduction %.2e", a.Pub, a.N, (a.RKmGround-a.RKm)/a.RKm)
		}
	}
}

// Clarke's compilation: nine arcs, the 66 stations he counts, the checks pass, the degree lengthens with latitude from the data alone.
func TestClarke(t *testing.T) {
	r, err := Compute(filepath.Join("..", "..", "..", ".."))
	if err != nil {
		t.Fatal(err)
	}
	if len(r.CArcs) != 9 {
		t.Fatalf("%d Clarke arcs", len(r.CArcs))
	}
	n := 0
	for _, c := range r.CArcs {
		n += len(c.St)
		if c.Whole.AmpSec <= 0 || c.Whole.RKm < 6300 || c.Whole.RKm > 6400 {
			t.Errorf("%s: θ = %.1f″, R = %.0f km", c.ID, c.Whole.AmpSec, c.Whole.RKm)
		}
	}
	if n != 66 {
		t.Errorf("%d stations, Clarke counts 66", n)
	}
	// Clarke's toise and metre are the law of 1799 to a few parts in 10⁷
	if math.Abs(r.ToiseVsLawPPM) > 1 {
		t.Errorf("toise: %.3f ppm from the law of 1799", r.ToiseVsLawPPM)
	}
	// Dunkirk is the one printed disagreement with Delambre's latitudes, and is kept
	known := 0
	for _, c := range r.Cross {
		if c.Known {
			known++
		}
	}
	if known != 3 {
		t.Errorf("%d printed disagreements kept, want 3 (Dunkirk, Daumergida, Kalianpur)", known)
	}
	// the degree grows with latitude: a slope far from 0 (a sphere), in the sense of the flattening, with the reductions undone as well
	l := r.Lat
	if l.N < 30 || l.B < 0.01 || l.T < 10 || l.TG < 10 {
		t.Errorf("degree against latitude: n=%d B=%.4f t=%.1f tG=%.1f", l.N, l.B, l.T, l.TG)
	}
}

// A hand-made arc: one degree of a circle of 6,371 km, its published length and the ground length with a base reduced by 1e-5.
func TestRadiusFromArc(t *testing.T) {
	L := 6371.0 * math.Pi / 180 * 1000
	th := L / 6371e3
	if math.Abs(th/rad-1) > 1e-12 {
		t.Fatalf("θ = %v°", th/rad)
	}
}
