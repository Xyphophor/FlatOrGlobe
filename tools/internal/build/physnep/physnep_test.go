package physnep

import (
	"math"
	"testing"
)

func TestAngle(t *testing.T) {
	for s, want := range map[string]float64{"326 32 0": 326 + 32.0/60, "-0 31 54": -(31.0/60 + 54.0/3600), "0 21 21.5": (21 + 21.5/60) / 60, "1 36.8": (1 + 36.8/60) / 60} {
		if got, err := Angle(s); err != nil || math.Abs(got-want) > 1e-12 {
			t.Errorf("%s: %v %v", s, got, err)
		}
	}
}

func TestJD(t *testing.T) {
	if JD(2000, 1, 1)+0.5 != J2000 || JD(1846, 9, 23) != 2395562.5 {
		t.Errorf("JD %v %v", JD(2000, 1, 1), JD(1846, 9, 23))
	}
}

// Needs DE440 (fog fetch moon-eclcraters): skipped without it.
func TestBuild(t *testing.T) {
	r, err := Compute("../../../..")
	if err != nil {
		t.Skip(err)
	}
	for _, o := range r.Galle {
		if math.Abs(o.DRA) > 10 || math.Abs(o.DDec) > 10 {
			t.Errorf("%s: Galle − DE440 %v″, %v″", o.Date, o.DRA, o.DDec)
		}
	}
	if d := math.Abs(wrap(r.LVGeo-r.DEGeo)) * 60; d < 40 || d > 70 {
		t.Errorf("Le Verrier's place %v′ from Neptune", d)
	}
	if b := r.Cases[0]; b.RMSFit > 5 || b.MaxAll < 100 {
		t.Errorf("without Neptune: rms %v″ in the fit, max %v″", b.RMSFit, b.MaxAll)
	}
}
