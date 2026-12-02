package seisorbit

import (
	"math"
	"testing"
)

// A synthetic envelope: four trains at a, b, a+T, b+T and a body-wave precursor just before R1, on a low coda.
func TestPickSynthetic(t *testing.T) {
	const n, lap = Hours * 3600, 11060
	a, b := 3200, 9100
	e := make([]float64, n)
	g := func(t0 int, amp, w float64) {
		for i := range e {
			e[i] += amp * math.Exp(-0.5*math.Pow(float64(i-t0)/w, 2))
		}
	}
	for i := range e {
		e[i] = 0.02
	}
	g(2150, 0.24, 150) // precursor
	g(a, 1, 150)
	g(b, 0.22, 200)
	g(a+lap, 0.11, 220)
	g(b+lap+40, 0.03, 250)
	i1, i2, i3, i4, why := pick(e, lap)
	if why != "" {
		t.Fatal(why)
	}
	if abs(i1-a) > 5 || abs(i2-b) > 5 || abs(i3-a-lap) > 5 || abs(i4-b-lap-40) > 5 {
		t.Fatalf("picks %d %d %d %d", i1, i2, i3, i4)
	}
	d := 180 * (1 - float64(i2-i1)/float64(i3-i1))
	if want := 180 * (1 - float64(b-a)/lap); math.Abs(d-want) > 0.2 {
		t.Fatalf("Δ %.2f, want %.2f", d, want)
	}
}

// On a disc of radius 180 about the source, the shortest path by the rim to a point at r is 180 + (180 − r):
// 360 − 2r longer than the direct path.
func TestEchoFromCentre(t *testing.T) {
	c := [2]float64{90, 0}
	for _, lat := range []float64{60, 0, -45} {
		r := 90 - lat
		if got, want := echo(c, c, [2]float64{lat, 30}), 360-2*r; math.Abs(got-want) > 0.01 {
			t.Fatalf("lat %v: echo %.3f, want %.3f", lat, got, want)
		}
	}
}

func TestGC(t *testing.T) {
	if d := GC(0, 0, 0, 90); math.Abs(d-90) > 1e-9 {
		t.Fatal(d)
	}
	if d := GC(90, 0, -90, 0); math.Abs(d-180) > 1e-9 {
		t.Fatal(d)
	}
}
