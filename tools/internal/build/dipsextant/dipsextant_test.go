package dipsextant

import "testing"

func TestArcsec(t *testing.T) {
	for s, want := range map[string]float64{"+78 36 30": 282990, "-0 0 11": -11, "0 7 39": 459, "43 37 26.5": 157046.5} {
		got, err := Arcsec(s)
		if err != nil || got != want {
			t.Errorf("%s: %v %v", s, got, err)
		}
	}
	for _, s := range []string{"12 30", "1 60 0", "a b c"} {
		if _, err := Arcsec(s); err == nil {
			t.Errorf("%q accepted", s)
		}
	}
}

// Huddart's printed example: 180°12′50″, twice a dip of 6′25″.
func TestHuddart(t *testing.T) {
	r, err := Compute("../../../..")
	if err != nil {
		t.Skip(err)
	}
	if len(r.Bad) > 0 {
		t.Fatal(r.Bad)
	}
	if r.TwoD != 770 || r.D != 385 {
		t.Errorf("2D = %v″, D = %v″", r.TwoD, r.D)
	}
}
