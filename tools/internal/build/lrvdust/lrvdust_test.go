package lrvdust

import (
	"math"
	"testing"
)

func TestPoly(t *testing.T) {
	x := []float64{-2, -1, 0, 1, 2, 3}
	var y []float64
	for _, v := range x {
		y = append(y, 1+2*v-0.5*v*v)
	}
	c, _, rms := Poly(x, y, 2)
	if math.Abs(c[0]-1) > 1e-9 || math.Abs(c[1]-2) > 1e-9 || math.Abs(c[2]+0.5) > 1e-9 || rms > 1e-9 {
		t.Errorf("%v %v", c, rms)
	}
}

// A 0.5 mm grain at 2 m/s in sea-level air keeps its speed about a second; a 50 µm grain a tenth of that.
func TestDrag(t *testing.T) {
	if k := kappaDrag(5e-4, 2); k < 0.5 || k > 3 {
		t.Errorf("κ(0.5 mm) = %v /s", k)
	}
	if d := minGrain(kappaDrag(1e-4, 2), 2); math.Abs(d-1e-4)/1e-4 > 1e-6 {
		t.Errorf("minGrain inverts κ: %v", d)
	}
}

func TestBuild(t *testing.T) {
	r, err := Compute("../../../..")
	if err != nil {
		t.Skip(err)
	}
	t.Log("\n" + r.Log.String())
	t.Log(r.Summary())
	if r.FPS < 22 || r.FPS > 27 {
		t.Errorf("camera rate %v", r.FPS)
	}
	if r.GNear < 1 || r.GNear > 3 {
		t.Errorf("g %v", r.GNear)
	}
}
