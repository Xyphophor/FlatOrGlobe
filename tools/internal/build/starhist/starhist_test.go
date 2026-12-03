package starhist

import (
	"math"
	"testing"
)

func TestSexa(t *testing.T) {
	for s, want := range map[string]float64{"060:10.0": 60 + 10.0/60, "+66:00": 66, "-12:30": -12.5, "009:36.6": 9.61} {
		got, err := Sexa(s)
		if err != nil || math.Abs(got-want) > 1e-9 {
			t.Errorf("%s: %v %v", s, got, err)
		}
	}
	if _, err := Sexa("12"); err == nil {
		t.Error("an angle without minutes is accepted")
	}
}

// The IAU general precession: 5,028.8″ a century; P03 is the identity at J2000.
func TestPrecession(t *testing.T) {
	if d := -PA(1900) * 3600; math.Abs(d-5028.8) > 2 { // 5,028.796 − 1.105 (the T² term) for T = −1
		t.Errorf("p_A over a century %v″", d)
	}
	u := unit(1, 0.3)
	v := OfDate(u, 2000)
	for i := range u {
		if math.Abs(u[i]-v[i]) > 1e-9 {
			t.Fatalf("OfDate(J2000) is not the identity: %v %v", u, v)
		}
	}
	// a star on the ecliptic at J2000 slides back by p_A in longitude of date and stays near the ecliptic
	l0 := 100.0
	e := Eps0 * d2r
	w := vec{math.Cos(l0 * d2r), math.Sin(l0*d2r) * math.Cos(e), math.Sin(l0*d2r) * math.Sin(e)}
	_, _, _, eps := P03(1601)
	l, b := Ecl(OfDate(w, 1601), eps)
	if math.Abs(wrap(l-l0)-PA(1601)) > 0.02 || math.Abs(b) > 0.1 {
		t.Errorf("1601: λ − λ0 = %v (p_A %v), β = %v", wrap(l-l0), PA(1601), b)
	}
}

// Proper motion: a star moving 1″/yr north gains 1° of declination in 3,600 years.
func TestProperMotion(t *testing.T) {
	s := Star{RA: 30, Dec: 0, PMDe: 1000}
	u := s.At(HipEp + 3600)
	if d := math.Asin(u[2]) / d2r; math.Abs(d-1) > 1e-3 {
		t.Errorf("declination after 3,600 yr: %v", d)
	}
}
