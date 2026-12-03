package physg

import (
	"math"
	"testing"
)

// Cavendish's first line (p. 520): 13.42 divisions, 14′55″, density 5.5.
func TestDensity(t *testing.T) {
	if d := Density(13.42, 895); math.Abs(d-5.504) > 5e-4 {
		t.Errorf("D = %v", d)
	}
	// G and D are tied by the Earth only: G·D = GM⊕/(ρ_w V⊕) × (his Earth, not ours) — within 1 %
	g := GDirect(13.42, 895)
	if r := g * Density(13.42, 895) / (GMEarth / (RhoWater * VEarth)); math.Abs(r-1) > 0.01 {
		t.Errorf("G·D/(GM/ρV) = %v", r)
	}
}

func TestBuild(t *testing.T) {
	r, err := Compute("../../../..")
	if err != nil {
		t.Skip(err)
	}
	if math.Abs(r.MeanD-5.448) > 0.001 {
		t.Errorf("mean of the printed densities %v, Baily's 5.448", r.MeanD)
	}
	if r.MeanG*1e11 < 6.6 || r.MeanG*1e11 > 6.9 {
		t.Errorf("Cavendish's G %v", r.MeanG)
	}
	if len(r.List) != 29 || r.CodataG != 6.6743 {
		t.Errorf("%d measurements, CODATA %v", len(r.List), r.CodataG)
	}
}
