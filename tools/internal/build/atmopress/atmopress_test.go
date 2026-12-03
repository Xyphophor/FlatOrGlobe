package atmopress

import (
	"math"
	"os"
	"path/filepath"
	"testing"
)

// An exponential atmosphere with one station far off the line: the fit recovers H and sets that station aside.
func TestFit(t *testing.T) {
	var rows []Row
	for i := 0; i < 40; i++ {
		h := float64(i) * 100
		rows = append(rows, Row{Elev: h, P: 1013 * math.Exp(-h/8400) * (1 + 0.002*math.Sin(float64(i)))})
	}
	rows = append(rows, Row{Elev: 500, P: 800})
	l := Fit(rows)
	if math.Abs(-1/l.B-8400) > 60 || math.Abs(math.Exp(l.A)-1013) > 2 {
		t.Errorf("H %v p0 %v", -1/l.B, math.Exp(l.A))
	}
	if !rows[len(rows)-1].Out {
		t.Error("the station off the line was kept")
	}
}

// Périer's own differences are recovered from the transcription: ½, 2½, 15½ and 37½ lignes below the Minimes.
func TestPerierDifferences(t *testing.T) {
	root := "../../../.."
	hs, err := readHist(filepath.Join(root, Historical))
	if err != nil {
		if os.IsNotExist(err) {
			t.Skip(err)
		}
		t.Fatal(err)
	}
	want := map[float64]float64{7: 0.5, 27: 2.5, 150: 15.5, 500: 37.5}
	n := 0
	for _, h := range hs {
		if h.Source != "perier1648" || h.H == 0 {
			continue
		}
		d := want[math.Round(h.H/Toise)]
		if math.Abs(315.5-h.P-d) > 1e-9 {
			t.Errorf("%s: %v lignes below the Minimes, Périer says %v", h.Site, 315.5-h.P, d)
		}
		n++
	}
	if n != 4 {
		t.Errorf("%d Périer readings above the Minimes, want 4", n)
	}
}
