// Package lrvdust builds src/data/presets/moon-lrvdust.js (moon tab, section "moon-h2dust", 2026-12-04): the dust
// thrown by the wheels of the Lunar Roving Vehicle in the Apollo 16 "Grand Prix" film, measured frame by frame: the
// acceleration that brings it down, and whether air slows it.
//
// # Data
//
//   - The 16 mm film of the Grand Prix (21 April 1972, 124:56:58 to 124:59:22 mission elapsed time), shot by Charles Duke
//     with the Data Acquisition Camera, in the transfer the Apollo Lunar Surface Journal publishes
//     (a16grand_prix_16mm.MPG, 640×480, 29.97 frames per second, 2 min 20 s; Ken Glover, from material provided by
//     Mark Gray; the Internet Archive's copy of 6 April 2023, since nasa.gov moved the Journal).
//   - The Journal's transcript of the air-to-ground loop (E. M. Jones, Apollo 16 Lunar Surface Journal, "Grand Prix",
//     rev. 2017): Duke setting the camera to 24 frames per second, his marks when the camera starts and stops, Houston
//     timing the first run, John Young reading the speedometer (alsj.csv, our transcription).
//   - The rover's dimensions: wheels 81.8 cm across and wheelbase 2.3 m (NASA NSSDCA, The Apollo Lunar Roving Vehicle;
//     7 ft 6 in = 2.286 m in Marshall Space Flight Center's LRV fact sheet). The tread, 1.83 m (72 in), is the figure commonly
//     given, which we could not find on a NASA page we could open; it only enters the allowance for the far wheel.
//   - picks.json: our choices (frames, clouds, the wheel's diameter read on one frame), each with why.
//
// # Method
//
// Time. The transfer does not show the film one frame per video frame. In most of it (beyond frame ~640) every video
// frame differs from the next and the frame differences beat with a period of 5.95 video frames: five film frames
// spread over six video frames, the film playing at rate = 29.97 (1 − f) frames per second, f the beat frequency
// (the peak of the spectrum of the differences, 0.12 to 0.22 cycles per frame). Before that, the transfer repeats
// whole frames (a video frame equal to the one before it: mean difference under 1 and under a quarter of the local
// median); each repeat is not a new film frame. A run's film frames are its new frames there plus its length times
// rate/29.97 after. Duke's marks ("DAC's on; Mark", "DAC off; Mark", picks.json) give each run's duration in mission
// time, to ±2 s per mark: the camera's rate is film frames / duration, against the 24 he set. A video frame is then
// (rate/29.97)/24 s of real time.
//
// Where. The rover drives left in profile, the dust rising behind its rear wheel over the black sky. The rear wheel is
// followed by template matching (OpenCV's normalised correlation coefficient, template from frame 3829); the dust's
// X is its distance in pixels behind the rear wheel's centre (the rover's frame: Galilean, the rover's speed is
// constant, see Speed). Its height Z is measured from the far skyline (a straight line fitted on the columns where it
// is clean, FindHorizon): the skyline is kilometres away, so the camera's shaking moves it with the dust, and the
// rover's bouncing does not enter.
//
// The dust. A cloud thrown at once, in a vacuum, carries every grain along r = r₀ + v t − ½ g t² ẑ: at time t the
// cloud is its distribution of launch velocities scaled by t and lowered by ½ g t² as a block. Its brightness is then
// the same shape at every time, so a contour at a fixed fraction of the cloud's own peak is a fixed contour of launch
// velocities: its top rises and falls on a parabola of the same g (H.-W. Hsu and M. Horányi, Am. J. Phys. 80 (2012) 452
// followed the top of the cloud by hand). In each frame: brightness = mean of R, G, B, Gaussian blur 5×5 (σ 1), minus
// the sky (median of rows 25-44); the peak is the brightest point of the column through the last top (±3 columns,
// from 170 px above the skyline to 6 px above it); in each column of a window around the last top, the first row
// from above that reaches the fraction of that peak (interpolated) is the cloud's edge; the top is the vertex of a
// parabola through the edge points within 8 columns of the highest. Three fractions are followed, 0.35, 0.5 and
// 0.65: a cloud is kept only if the three give the same g (χ² of the three against their weighted mean, p ≥ 0.01)
// and every fit of the height leaves under 1.5 px rms. That rule, stated before the numbers, rejects the clouds still fed by the
// wheel or overlapped by another, whose top is not one set of grains.
//
// Fits. Z(t) = Z₀ + w t − ½ a t², X(t) = X₀ + u t + ½ b t² (least squares, t in video frames); a in px per frame² is
// g in m/s² by g = a / (k dt²), k the scale in px per metre, dt the real time of a video frame.
//
// Scale. The rear wheel is 81.8 cm across; its diameter read on frame 3829 (picks.json) and the distance between the
// two wheels' centres there (2.286 m) give k. The wheel's apparent size, matched at scales 0.90-1.10 every other
// frame, says whether the rover's distance changes. The dust from the near rear wheel is at the wheel's distance;
// dust from the far one is 1.83 m farther, hence at a scale smaller by D/(D + 1.83), D the camera's distance (8 to
// 16 m, picks.json): g is given for the near wheel and for the far one.
//
// Speed. The ground in a band below the rover, averaged over 80 rows into one profile (minus its 41-px running mean),
// is correlated with the same band 3 frames later (shifts by 0.25 px, linear interpolation): the rover's speed over the
// ground is the wheel's shift minus the ground's. Against Young's speedometer, 10 km/h on the first run.
//
// Air. In air the dust's speed over the ground would die away: X(t) = X₀ + V t + u₀ (1 − e^(−κt))/κ, V the rover's
// speed, u₀ the dust's speed over the ground at the start. κ is scanned; its upper bound (Δχ² = 2.71, one-sided 95 %)
// says how long the dust kept its speed. A film of the Earth slowed s = √(9.81/g) times would have that time s times
// shorter and every speed s times larger; the drag of a sphere of diameter d and density 3.1 g/cm³ (lunar regolith,
// Carrier et al., Lunar Sourcebook, 1991, ch. 9) in sea-level air (ρ = 1.225 kg/m³, μ = 1.81e-5 Pa s),
// κ = 3 ρ C_D v / (4 ρ_p d), C_D = 24/Re (1 + 0.15 Re^0.687) (Schiller and Naumann, 1933; 0.44 above Re = 1000), gives
// the smallest grain that could have kept its speed that long: the finer dust a film of the Earth would also show
// would have stopped, and would hang (a 20 µm grain falls at a few cm/s).
package lrvdust

import (
	"bytes"
	"encoding/json"
	"fmt"
	"image"
	"image/color"
	"image/jpeg"
	"math"
	"os"
	"path/filepath"
	"strconv"
	"strings"

	"flatorglobe/tools/internal/csvx"
	"flatorglobe/tools/internal/preset"
	"flatorglobe/tools/internal/pyjson"
)

const (
	Dir     = "data/moon/lrvdust"
	Video   = Dir + "/raw/a16grand_prix_16mm.MPG"
	Picks   = Dir + "/picks.json"
	ALSJ    = Dir + "/alsj.csv"
	Out     = "src/data/presets/moon-lrvdust.js"
	PubDir  = "public/photos"
	RefJPG  = "moon-lrvdust-frame.jpg"
	Sprite  = "moon-lrvdust-sprite.jpg"
	VideoHz = 30000.0 / 1001 // the transfer's frames per second

	WheelD    = 0.818 // m, wheel diameter
	Wheelbase = 2.286 // m
	Track     = 1.83  // m
	GEarth    = 9.81  // m/s², standard 9.80665 rounded as the page writes it
	GMoon     = 1.62  // m/s², the Moon's surface gravity (for the page's comparison only: never fitted)
	DukeFPS   = 24.0  // the rate Duke set (124:55:20)
	YoungKmh  = 10.0  // the speedometer, 124:57:16

	RhoAir = 1.225   // kg/m³, sea level
	MuAir  = 1.81e-5 // Pa s
	RhoReg = 3100.0  // kg/m³, regolith grains
)

// Pick is picks.json.
type Pick struct {
	Runs []struct {
		ID          string `json:"id"`
		First, Last int
		On, Off     string
		Why         string `json:"why"`
	} `json:"runs"`
	MetUnc  float64 `json:"met_unc_s"`
	Episode struct {
		First, Last, Ref int
		Rear, Front      [2]float64
		Half             int
		WheelPx          float64 `json:"wheel_px"`
		WheelPxUnc       float64 `json:"wheel_px_unc"`
		Why              string
	} `json:"episode"`
	Clouds []struct {
		ID          string
		First, Last int
		X0          float64 `json:"x0"`
		Win         int
		Why         string
	} `json:"clouds"`
	Levels []float64 `json:"levels"`
	Speed  struct {
		First, Last, Step int
		Rmin              float64
		Why               string
	} `json:"speed"`
	Sprite struct {
		First, Last            int
		Xmin, Xmax, Zmin, Zmax int
	} `json:"sprite"`
	Lens struct {
		DMin  float64 `json:"d_min_m"`
		DMax  float64 `json:"d_max_m"`
		Track float64 `json:"track_m"`
	} `json:"lens"`
	Note string `json:"note"`
}

// Run is one camera run's time base.
type Run struct {
	ID          string
	First, Last int
	EndDup      int     // last video frame of the part that repeats frames (−1: none)
	Dups        int     // repeated video frames there
	Film        float64 // film frames in the run
	MetS        float64 // its duration by Duke's marks, s
	FPS, FPSUnc float64
	On, Off     string
}

// Level is one contour fraction's track and fits.
type Level struct {
	Frac       float64
	Pts        [][3]float64 // video frame, X px, Z px
	A, AUnc    float64      // px per video frame² (downward acceleration)
	B, BUnc    float64      // X curvature, px per frame²
	U, W       float64      // X and Z speeds at the middle frame, px per frame
	RmsZ, RmsX float64
	G, GUnc    float64 // m/s², near-wheel scale, 24 fps
	Lost       int     // frames where the top was not found
}

// Cloud is one dust cloud.
type Cloud struct {
	ID          string
	First, Last int
	Why         string
	Levels      []Level
	Chi2, P     float64
	Kept        bool
	Reason      string
	A, AUnc     float64 // weighted mean over the levels (inflated by √(χ²/2) when above 1)
	G, GUnc     float64
}

// Frame is the geometry of one video frame of the episode.
type Frame struct {
	N          int
	WX, WY, WR float64 // rear wheel centre, match score
	FX, FY     float64 // front wheel centre
	HA, HB     float64 // skyline y = HA + HB x
	HN         int
	HRms       float64
	Size       float64 // rear wheel's apparent size against frame Ref (0 when not measured)
}

// Result is everything the page shows.
type Result struct {
	Beat, Rate                        float64 // cycles per video frame, film frames per second of video
	Runs                              []Run
	FPS, FPSUnc                       float64 // both runs together
	Dt                                float64 // real seconds per video frame at 24 fps
	Frames                            []Frame
	KWheel, KWheelUnc, KBase, K, KUnc float64
	SpeedPx, SpeedSD                  float64
	SpeedN                            int
	SpeedMS, SpeedKmh                 float64
	Clouds                            []Cloud
	GNear, GNearUnc                   float64
	GFarLo, GFarHi                    float64 // far rear wheel, camera at 16 m and 8 m
	Kappa95, KappaBest, U0            float64 // per video frame, px per frame
	SlowS                             float64 // √(9.81/g): the slowing a film of the Earth would need
	VAirSlow, DMinSlow, DMinReal      float64 // m/s, m, m
	FallFine                          float64 // m/s, a 20 µm grain's terminal speed on Earth
	SpriteCols, SpriteW, SpriteH      int
	Sprite                            []Frame
	Inputs                            []string
	Log                               strings.Builder
}

func met(s string) (float64, error) {
	p := strings.Split(s, ":")
	if len(p) != 3 {
		return 0, fmt.Errorf("MET %q", s)
	}
	h, e1 := strconv.Atoi(p[0])
	m, e2 := strconv.Atoi(p[1])
	sec, e3 := strconv.Atoi(p[2])
	if e1 != nil || e2 != nil || e3 != nil {
		return 0, fmt.Errorf("MET %q", s)
	}
	return float64(h*3600 + m*60 + sec), nil
}

// Compute runs the whole measurement.
func Compute(root string) (*Result, error) {
	var pk Pick
	b, err := os.ReadFile(filepath.Join(root, Picks))
	if err != nil {
		return nil, err
	}
	if err := json.Unmarshal(b, &pk); err != nil {
		return nil, fmt.Errorf("%s: %w", Picks, err)
	}
	if _, err := csvx.ReadFile(filepath.Join(root, ALSJ)); err != nil {
		return nil, err
	}
	video := filepath.Join(root, Video)
	if _, err := os.Stat(video); err != nil {
		return nil, fmt.Errorf("%s missing: fog fetch moon-lrvdust", Video)
	}
	r := &Result{Inputs: []string{Video, Picks, ALSJ}}
	if err := r.timebase(video, &pk); err != nil {
		return nil, err
	}
	if err := r.episode(root, video, &pk); err != nil {
		return nil, err
	}
	return r, nil
}

// timebase: the transfer's film rate and each run's film frames against Duke's marks.
func (r *Result) timebase(video string, pk *Pick) error {
	const w, h = 160, 120
	var prev []byte
	var d []float64
	err := decode(video, 0, -1, w, h, true, func(n int, f []byte) error {
		if prev != nil {
			s := 0
			for i := range f {
				v := int(f[i]) - int(prev[i])
				if v < 0 {
					v = -v
				}
				s += v
			}
			d = append(d, float64(s)/float64(w*h))
		} else {
			prev = make([]byte, len(f))
		}
		copy(prev, f)
		return nil
	})
	if err != nil {
		return err
	}
	isDup := func(i int) bool {
		if i < 0 || i >= len(d) || d[i] >= 1.0 {
			return false
		}
		lo, hi := max(0, i-6), min(len(d), i+6)
		return d[i] < 0.25*median(d[lo:hi])
	}
	// the beat, on the long part of the first run that repeats nothing (frames 700-2040) and of the second
	spec := func(a, bb int) float64 {
		x := d[a:bb]
		m := 0.0
		for _, v := range x {
			m += v
		}
		m /= float64(len(x))
		best, bf := -1.0, 0.0
		for f := 0.12; f <= 0.22; f += 1e-5 {
			re, im := 0.0, 0.0
			for i, v := range x {
				ph := 2 * math.Pi * f * float64(i)
				re += (v - m) * math.Cos(ph)
				im += (v - m) * math.Sin(ph)
			}
			if p := re*re + im*im; p > best {
				best, bf = p, f
			}
		}
		return bf
	}
	f1, f2 := spec(700, 2040), spec(2080, 4080)
	r.Beat = (f1 + f2) / 2
	r.Rate = VideoHz * (1 - r.Beat)
	fmt.Fprintf(&r.Log, "  beat %.5f and %.5f cycles/frame: the film plays at %.3f frames/s\n", f1, f2, r.Rate)
	var film, metS float64
	for _, rn := range pk.Runs {
		on, err := met(rn.On)
		if err != nil {
			return err
		}
		off, err := met(rn.Off)
		if err != nil {
			return err
		}
		// the part that repeats frames: up to the last 90-frame window with ≥ 10 % repeats
		endDup := -1
		for s := rn.First; s+90 <= rn.Last; s += 10 {
			c := 0
			for i := s; i < s+90; i++ {
				if isDup(i) {
					c++
				}
			}
			if c >= 9 {
				endDup = s + 89
			}
		}
		dups := 0
		for i := rn.First; i <= endDup; i++ {
			if isDup(i) {
				dups++
			}
		}
		var nf float64
		if endDup >= 0 {
			nf = float64(endDup-rn.First+1-dups) + float64(rn.Last-endDup)*r.Rate/VideoHz
		} else {
			nf = float64(rn.Last-rn.First+1) * r.Rate / VideoHz
		}
		ms := off - on
		fps := nf / ms
		unc := fps * math.Sqrt2 * pk.MetUnc / ms
		r.Runs = append(r.Runs, Run{ID: rn.ID, First: rn.First, Last: rn.Last, EndDup: endDup, Dups: dups, Film: nf, MetS: ms,
			FPS: fps, FPSUnc: unc, On: rn.On, Off: rn.Off})
		film += nf
		metS += ms
		fmt.Fprintf(&r.Log, "  %s: video %d-%d, repeats up to %d (%d), %.0f film frames in %.0f s: %.2f ± %.2f frames/s\n",
			rn.ID, rn.First, rn.Last, endDup, dups, nf, ms, fps, unc)
	}
	r.FPS = film / metS
	r.FPSUnc = r.FPS * math.Sqrt(2*float64(len(pk.Runs))) * pk.MetUnc / metS
	r.Dt = r.Rate / VideoHz / DukeFPS
	fmt.Fprintf(&r.Log, "  both runs: %.2f ± %.2f frames/s (Duke set 24); a video frame is %.5f s\n", r.FPS, r.FPSUnc, r.Dt)
	return nil
}

// episode: the second run's rover in profile, frames picks.episode.
func (r *Result) episode(root, video string, pk *Pick) error {
	ep := pk.Episode
	n0, n1 := ep.First, ep.Last
	rgb := map[int][]byte{}
	luma := map[int]*Img{}
	mean := map[int]*Img{}
	err := decode(video, n0, n1, 640, 480, false, func(n int, f []byte) error {
		c := append([]byte(nil), f...)
		rgb[n] = c
		luma[n] = FromRGB(c, 640, 480, true)
		mean[n] = FromRGB(c, 640, 480, false)
		return nil
	})
	if err != nil {
		return err
	}
	// wheels, tracked from the reference frame both ways
	track := func(cx, cy float64) map[int][3]float64 {
		hf := ep.Half
		T := luma[ep.Ref].Crop(int(cx)-hf, int(cy)-hf, 2*hf, 2*hf)
		out := map[int][3]float64{ep.Ref: {cx, cy, 1}}
		for _, dir := range []int{1, -1} {
			px, py := float64(int(cx)-hf), float64(int(cy)-hf)
			for n := ep.Ref + dir; n >= n0 && n <= n1; n += dir {
				x, y, s := luma[n].Match(T, int(px)-30, int(py)-30, int(px)+30, int(py)+30)
				px, py = math.Round(x), math.Round(y)
				out[n] = [3]float64{x + float64(hf), y + float64(hf), s}
			}
		}
		return out
	}
	rear := track(ep.Rear[0], ep.Rear[1])
	front := track(ep.Front[0], ep.Front[1])
	blur := map[int]*Img{}
	for n := n0; n <= n1; n++ {
		fr := Frame{N: n, WX: rear[n][0], WY: rear[n][1], WR: rear[n][2], FX: front[n][0], FY: front[n][1]}
		if h, ok := FindHorizon(mean[n].Blur(3, 0)); ok {
			fr.HA, fr.HB, fr.HN, fr.HRms = h.A, h.B, h.N, h.Rms
		}
		r.Frames = append(r.Frames, fr)
		blur[n] = mean[n].Blur(5, 1.0)
	}
	frame := func(n int) *Frame { return &r.Frames[n-n0] }
	// the rear wheel's apparent size against the reference frame, every other frame
	hf := ep.Half
	T0 := luma[ep.Ref].Crop(int(ep.Rear[0])-hf, int(ep.Rear[1])-hf, 2*hf, 2*hf)
	for n := n0; n <= n1; n += 2 {
		fr := frame(n)
		if fr.WR < 0.6 {
			continue
		}
		bs, bv := 0.0, -2.0
		for s := 0.90; s <= 1.1001; s += 0.01 {
			T := T0.Resize(s)
			x0 := int(math.Round(fr.WX)) - T.W/2
			y0 := int(math.Round(fr.WY)) - T.H/2
			_, _, v := luma[n].Match(T, x0-4, y0-4, x0+4, y0+4)
			if v > bv {
				bs, bv = s, v
			}
		}
		fr.Size = bs
	}
	// scale
	ref := frame(ep.Ref)
	base := math.Hypot(ref.WX-ref.FX, ref.WY-ref.FY)
	r.KWheel = ep.WheelPx / WheelD
	r.KWheelUnc = ep.WheelPxUnc / WheelD
	r.KBase = base / Wheelbase
	r.K = (r.KWheel + r.KBase) / 2
	r.KUnc = math.Max(math.Abs(r.KWheel-r.KBase)/2, r.KWheelUnc/math.Sqrt2)
	fmt.Fprintf(&r.Log, "  scale: wheel %.1f px → %.1f px/m, wheelbase %.1f px → %.1f px/m; %.1f ± %.1f px/m\n",
		ep.WheelPx, r.KWheel, base, r.KBase, r.K, r.KUnc)

	// the rover's speed over the ground
	sp := pk.Speed
	var vs []float64
	prof := func(n, y0 int) []float64 {
		g := luma[n]
		p := make([]float64, 620)
		for x := 10; x < 630; x++ {
			s := 0.0
			for y := y0; y < y0+80; y++ {
				s += float64(g.At(x, y))
			}
			p[x-10] = s / 80
		}
		hp := make([]float64, len(p))
		for i := range p { // minus the 41-px running mean (zeros beyond the ends, as numpy's 'same')
			s := 0.0
			for j := i - 20; j <= i+20; j++ {
				if j >= 0 && j < len(p) {
					s += p[j]
				}
			}
			hp[i] = p[i] - s/41
		}
		return hp[30 : len(hp)-30]
	}
	for n := sp.First; n+sp.Step <= sp.Last+sp.Step && n+sp.Step <= n1; n++ {
		if n > sp.Last {
			break
		}
		y0 := int(frame(n).WY) + 40
		if y0+80 > 480 {
			continue
		}
		a, bb := prof(n, y0), prof(n+sp.Step, y0)
		bs, bc := 0.0, -2.0
		for s := -25.0; s <= 25.0001; s += 0.25 {
			var xa, xb []float64
			for i := range a {
				xs := float64(i) + s
				if xs < 0 || xs > float64(len(bb)-1) {
					continue
				}
				i0 := int(xs)
				fr := xs - float64(i0)
				v := bb[i0]
				if i0+1 < len(bb) {
					v = bb[i0]*(1-fr) + bb[i0+1]*fr
				}
				xa, xb = append(xa, a[i]), append(xb, v)
			}
			if c := pearson(xa, xb); c > bc {
				bs, bc = s, c
			}
		}
		if bc < sp.Rmin {
			continue
		}
		wdx := frame(n+sp.Step).WX - frame(n).WX
		vs = append(vs, -(wdx-bs)/float64(sp.Step))
	}
	r.SpeedPx, r.SpeedSD = meanSD(vs)
	r.SpeedN = len(vs)
	r.SpeedMS = r.SpeedPx / r.K / r.Dt
	r.SpeedKmh = r.SpeedMS * 3.6
	fmt.Fprintf(&r.Log, "  rover: %.2f ± %.2f px/frame over the ground (%d pairs): %.2f m/s, %.1f km/h at 24 frames/s\n",
		r.SpeedPx, r.SpeedSD, r.SpeedN, r.SpeedMS, r.SpeedKmh)

	// clouds
	for _, c := range pk.Clouds {
		cl := Cloud{ID: c.ID, First: c.First, Last: c.Last, Why: c.Why}
		for _, frac := range pk.Levels {
			lv := r.trackCloud(blur, frame, c.First, c.Last, c.X0, c.Win, frac)
			cl.Levels = append(cl.Levels, lv)
		}
		r.judge(&cl)
		r.Clouds = append(r.Clouds, cl)
		fmt.Fprintf(&r.Log, "  cloud %s %d-%d: ", c.ID, c.First, c.Last)
		for _, lv := range cl.Levels {
			fmt.Fprintf(&r.Log, "%.2f→%.2f±%.2f (rms %.2f) ", lv.Frac, lv.G, lv.GUnc, lv.RmsZ)
		}
		fmt.Fprintf(&r.Log, " χ² %.1f p %.3f: %v %s\n", cl.Chi2, cl.P, cl.Kept, cl.Reason)
	}
	// g from the kept clouds (weighted)
	sw, sa := 0.0, 0.0
	for _, cl := range r.Clouds {
		if cl.Kept {
			w := 1 / (cl.AUnc * cl.AUnc)
			sw += w
			sa += w * cl.A
		}
	}
	if sw == 0 {
		return fmt.Errorf("no cloud passed the rule:\n%s", r.Log.String())
	}
	a, au := sa/sw, 1/math.Sqrt(sw)
	toG := 1 / (r.K * r.Dt * r.Dt)
	r.GNear = a * toG
	r.GNearUnc = r.GNear * math.Hypot(au/a, r.KUnc/r.K)
	r.GFarLo = r.GNear * (1 + pk.Lens.Track/pk.Lens.DMax)
	r.GFarHi = r.GNear * (1 + pk.Lens.Track/pk.Lens.DMin)
	fmt.Fprintf(&r.Log, "  g = %.2f ± %.2f m/s² (near wheel), %.2f-%.2f (far wheel), at 24 frames/s\n", r.GNear, r.GNearUnc, r.GFarLo, r.GFarHi)

	// air: the dust's speed over the ground, on the kept clouds' middle level
	r.airBound(pk)

	// images
	return r.images(root, rgb, frame, pk)
}

func pearson(a, b []float64) float64 {
	ma, _ := meanSD(a)
	mb, _ := meanSD(b)
	sab, saa, sbb := 0.0, 0.0, 0.0
	for i := range a {
		sab += (a[i] - ma) * (b[i] - mb)
		saa += (a[i] - ma) * (a[i] - ma)
		sbb += (b[i] - mb) * (b[i] - mb)
	}
	if saa == 0 || sbb == 0 {
		return -2
	}
	return sab / math.Sqrt(saa*sbb)
}

// trackCloud follows the top of one cloud at one contour fraction (see the package comment).
func (r *Result) trackCloud(blur map[int]*Img, frame func(int) *Frame, first, last int, x0 float64, win int, frac float64) Level {
	lv := Level{Frac: frac}
	px := x0
	for n := first; n <= last; n++ {
		fr := frame(n)
		if fr.HN < 40 {
			lv.Lost++
			continue
		}
		g := blur[n]
		var sky []float64
		for y := 25; y < 45; y++ {
			for x := 0; x < g.W; x++ {
				sky = append(sky, float64(g.At(x, y)))
			}
		}
		bg := median(sky)
		e := func(x, y int) float64 { return float64(g.At(x, y)) - bg }
		hy := func(x float64) float64 { return fr.HA + fr.HB*x }
		ax := int(math.Round(fr.WX + px))
		ax = min(max(ax, 8), 628)
		hyA := hy(float64(ax))
		peak := math.Inf(-1)
		for y := max(20, int(hyA-170)); y < int(hyA-6); y++ {
			s := 0.0
			for x := ax - 3; x <= ax+3; x++ {
				s += e(x, y)
			}
			peak = math.Max(peak, s/7)
		}
		L := frac * peak
		var cols, ys []float64
		for X := int(math.Round(fr.WX + px - float64(win))); X <= int(math.Round(fr.WX+px+float64(win))); X++ {
			if X < 4 || X >= 630 {
				continue
			}
			y0, y1 := max(20, int(hy(float64(X))-170)), int(hy(float64(X))-6)
			k := -1
			for y := y0; y < y1; y++ {
				if e(X, y) >= L {
					k = y
					break
				}
			}
			if k <= y0 {
				continue
			}
			c0, c1 := e(X, k-1), e(X, k)
			cols = append(cols, float64(X))
			ys = append(ys, float64(k-1)+(L-c0)/math.Max(1e-3, c1-c0))
		}
		if len(cols) < 6 {
			lv.Lost++
			continue
		}
		k := 0
		for i := range ys {
			if ys[i] < ys[k] {
				k = i
			}
		}
		var qx, qy []float64
		for i := range cols {
			if math.Abs(cols[i]-cols[k]) <= 8 {
				qx, qy = append(qx, cols[i]), append(qy, ys[i])
			}
		}
		xa, ya := cols[k], ys[k]
		if len(qx) >= 5 {
			c, _, _ := Poly(qx, qy, 2)
			if c[2] > 0 {
				v := -c[1] / (2 * c[2])
				if math.Abs(v-cols[k]) < 8 {
					xa, ya = v, Eval(c, v)
				}
			}
		}
		lv.Pts = append(lv.Pts, [3]float64{float64(n), xa - fr.WX, hy(xa) - ya})
		px = xa - fr.WX
	}
	var t, X, Z []float64
	mid := float64(first+last) / 2
	for _, p := range lv.Pts {
		t, X, Z = append(t, p[0]-mid), append(X, p[1]), append(Z, p[2])
	}
	if len(t) < 6 {
		lv.A = math.NaN()
		return lv
	}
	cz, vz, rz := Poly(t, Z, 2)
	cx, vx, rx := Poly(t, X, 2)
	lv.A, lv.AUnc = -2*cz[2], 2*math.Sqrt(vz[2][2])
	lv.B, lv.BUnc = 2*cx[2], 2*math.Sqrt(vx[2][2])
	lv.U, lv.W = cx[1], cz[1]
	lv.RmsZ, lv.RmsX = rz, rx
	toG := 1 / (r.K * r.Dt * r.Dt)
	lv.G, lv.GUnc = lv.A*toG, lv.AUnc*toG
	return lv
}

// judge applies the rule: the three fractions agree (p ≥ 0.01) and every height fit leaves under 1.5 px rms (the top of
// a flat dome is ill-defined across, so X does not enter the rule; the air test uses the middle contour's X).
func (r *Result) judge(cl *Cloud) {
	sw, sa := 0.0, 0.0
	for _, lv := range cl.Levels {
		if math.IsNaN(lv.A) || lv.AUnc <= 0 {
			cl.Reason = "a contour lost"
			return
		}
		w := 1 / (lv.AUnc * lv.AUnc)
		sw += w
		sa += w * lv.A
	}
	a := sa / sw
	chi := 0.0
	rmsOK := true
	for _, lv := range cl.Levels {
		chi += (lv.A - a) * (lv.A - a) / (lv.AUnc * lv.AUnc)
		if lv.RmsZ > 1.5 {
			rmsOK = false
		}
	}
	dof := float64(len(cl.Levels) - 1)
	cl.Chi2 = chi
	cl.P = chi2Survival(chi, dof)
	infl := math.Max(1, math.Sqrt(chi/dof))
	cl.A, cl.AUnc = a, infl/math.Sqrt(sw)
	toG := 1 / (r.K * r.Dt * r.Dt)
	cl.G, cl.GUnc = cl.A*toG, cl.AUnc*toG
	switch {
	case cl.P < 0.01:
		cl.Reason = "the three contours disagree"
	case !rmsOK:
		cl.Reason = "a fit leaves over 1.5 px"
	default:
		cl.Kept = true
	}
}

// chi2Survival is P(χ² > x) for dof = 2 (exp(−x/2)) or, otherwise, by the regularised gamma series.
func chi2Survival(x, dof float64) float64 {
	if dof == 2 {
		return math.Exp(-x / 2)
	}
	a := dof / 2
	// lower regularised gamma by series
	s, term := 1/a, 1/a
	for k := 1; k < 500; k++ {
		term *= (x / 2) / (a + float64(k))
		s += term
	}
	lg, _ := math.Lgamma(a)
	return 1 - math.Exp(-x/2+a*math.Log(x/2)-lg)*s
}

// airBound scans κ on the X track of the kept clouds' middle contour.
func (r *Result) airBound(pk *Pick) {
	var lv *Level
	for i := range r.Clouds {
		if r.Clouds[i].Kept {
			lv = &r.Clouds[i].Levels[len(r.Clouds[i].Levels)/2]
			break
		}
	}
	t0 := lv.Pts[0][0]
	var t, X []float64
	for _, p := range lv.Pts {
		t, X = append(t, p[0]-t0), append(X, p[1])
	}
	V := r.SpeedPx
	rss := func(k float64) (float64, float64) {
		// X − V t = X₀ + u₀ φ(t), φ = (1 − e^(−κt))/κ (t when κ = 0)
		var phi, y []float64
		for i := range t {
			f := t[i]
			if k > 0 {
				f = (1 - math.Exp(-k*t[i])) / k
			}
			phi, y = append(phi, f), append(y, X[i]-V*t[i])
		}
		c, _, rms := Poly(phi, y, 1)
		return rms * rms * float64(len(t)), c[1]
	}
	best, bk := math.Inf(1), 0.0
	type pt struct{ k, s float64 }
	var scan []pt
	for k := 0.0; k <= 0.3; k += 0.0005 {
		s, _ := rss(k)
		scan = append(scan, pt{k, s})
		if s < best {
			best, bk = s, k
		}
	}
	s2 := best / float64(len(t)-3)
	k95 := bk
	for _, p := range scan {
		if p.k > bk && (p.s-best)/s2 <= 2.71 {
			k95 = p.k
		}
	}
	_, u0 := rss(0)
	r.KappaBest, r.Kappa95, r.U0 = bk, k95, u0
	// a film of the Earth slowed s times
	r.SlowS = math.Sqrt(GEarth / r.GNear)
	vReal := math.Abs(u0) / r.K / r.Dt * r.SlowS // m/s over the ground, at the speed the scene would really have had
	kReal := k95 / r.Dt * r.SlowS                // per real second
	r.VAirSlow = vReal
	r.DMinSlow = minGrain(kReal, vReal)
	r.DMinReal = minGrain(k95/r.Dt, math.Abs(u0)/r.K/r.Dt)
	r.FallFine = RhoReg * GEarth * 20e-6 * 20e-6 / (18 * MuAir)
	fmt.Fprintf(&r.Log, "  air: κ ≤ %.4f per frame (best %.4f), u₀ %.2f px/frame; slowed %.2f×: %.2f m/s, grains ≥ %.0f µm (%.0f µm unslowed); a 20 µm grain falls at %.3f m/s\n",
		k95, bk, u0, r.SlowS, vReal, r.DMinSlow*1e6, r.DMinReal*1e6, r.FallFine)
}

// kappaDrag is the rate (1/s) at which sea-level air slows a grain of diameter d moving at v.
func kappaDrag(d, v float64) float64 {
	re := RhoAir * v * d / MuAir
	cd := 0.44
	if re < 1000 {
		cd = 24 / re * (1 + 0.15*math.Pow(re, 0.687))
	}
	return 3 * RhoAir * cd * v / (4 * RhoReg * d)
}

// minGrain is the smallest diameter that air slows at no more than k (1/s) at speed v (bisection, κ falls with d).
func minGrain(k, v float64) float64 {
	if k <= 0 {
		return math.Inf(1)
	}
	lo, hi := 1e-7, 1.0
	for i := 0; i < 200; i++ {
		m := math.Sqrt(lo * hi)
		if kappaDrag(m, v) > k {
			lo = m
		} else {
			hi = m
		}
	}
	return hi
}

// images writes the reference frame and the sprite of the episode (crops in the rover's frame) for the page.
func (r *Result) images(root string, rgb map[int][]byte, frame func(int) *Frame, pk *Pick) error {
	toImg := func(b []byte, x0, y0, w, h int) *image.RGBA {
		im := image.NewRGBA(image.Rect(0, 0, w, h))
		for y := 0; y < h; y++ {
			for x := 0; x < w; x++ {
				sx, sy := x0+x, y0+y
				if sx < 0 || sy < 0 || sx >= 640 || sy >= 480 {
					im.Set(x, y, color.RGBA{0, 0, 0, 255})
					continue
				}
				i := 3 * (sy*640 + sx)
				im.Set(x, y, color.RGBA{b[i], b[i+1], b[i+2], 255})
			}
		}
		return im
	}
	write := func(name string, im image.Image, q int) error {
		var buf bytes.Buffer
		if err := jpeg.Encode(&buf, im, &jpeg.Options{Quality: q}); err != nil {
			return err
		}
		dest := filepath.Join(root, PubDir, name)
		if old, err := os.ReadFile(dest); err == nil && bytes.Equal(old, buf.Bytes()) {
			return nil
		}
		return os.WriteFile(dest, buf.Bytes(), 0o644)
	}
	ep := pk.Episode
	if err := write(RefJPG, toImg(rgb[ep.Ref], 0, 0, 640, 480), 88); err != nil {
		return err
	}
	s := pk.Sprite
	w, h := s.Xmax-s.Xmin, s.Zmax-s.Zmin
	cols := 6
	nfr := s.Last - s.First + 1
	rows := (nfr + cols - 1) / cols
	sheet := image.NewRGBA(image.Rect(0, 0, cols*w, rows*h))
	for i := 0; i < nfr; i++ {
		n := s.First + i
		fr := *frame(n)
		xc := fr.WX + float64(s.Xmin+s.Xmax)/2
		yc := fr.HA + fr.HB*xc
		x0 := int(math.Round(fr.WX)) + s.Xmin
		y0 := int(math.Round(yc)) - s.Zmax
		tile := toImg(rgb[n], x0, y0, w, h)
		ox, oy := (i%cols)*w, (i/cols)*h
		for y := 0; y < h; y++ {
			for x := 0; x < w; x++ {
				sheet.Set(ox+x, oy+y, tile.At(x, y))
			}
		}
		fr.Size = 0
		r.Sprite = append(r.Sprite, Frame{N: n, WX: fr.WX - float64(x0), WY: fr.WY - float64(y0), HA: fr.HA + fr.HB*float64(x0) - float64(y0), HB: fr.HB})
	}
	r.SpriteCols, r.SpriteW, r.SpriteH = cols, w, h
	return write(Sprite, sheet, 80)
}

// Summary is the build's one-line report.
func (r *Result) Summary() string {
	kept := 0
	for _, c := range r.Clouds {
		if c.Kept {
			kept++
		}
	}
	return fmt.Sprintf("%.2f film frames/s against Duke's marks; g = %.2f ± %.2f m/s² (near wheel; %.2f-%.2f far) from %d of %d clouds; rover %.1f km/h; grains ≥ %.0f µm if slowed",
		r.FPS, r.GNear, r.GNearUnc, r.GFarLo, r.GFarHi, kept, len(r.Clouds), r.SpeedKmh, r.DMinSlow*1e6)
}

// File is the page's preset.
func (r *Result) File() preset.File {
	rd := pyjson.Round
	runs := []any{}
	for _, x := range r.Runs {
		runs = append(runs, pyjson.Obj{{K: "id", V: x.ID}, {K: "first", V: x.First}, {K: "last", V: x.Last}, {K: "endDup", V: x.EndDup},
			{K: "dups", V: x.Dups}, {K: "film", V: rd(x.Film, 1)}, {K: "met", V: x.MetS}, {K: "on", V: x.On}, {K: "off", V: x.Off},
			{K: "fps", V: rd(x.FPS, 3)}, {K: "fpsUnc", V: rd(x.FPSUnc, 3)}})
	}
	clouds := []any{}
	for _, c := range r.Clouds {
		lvs := []any{}
		for _, lv := range c.Levels {
			pts := []any{}
			for _, p := range lv.Pts {
				pts = append(pts, []any{int(p[0]), rd(p[1], 2), rd(p[2], 2)})
			}
			lvs = append(lvs, pyjson.Obj{{K: "f", V: lv.Frac}, {K: "a", V: rd(lv.A, 5)}, {K: "aUnc", V: rd(lv.AUnc, 5)},
				{K: "b", V: rd(lv.B, 5)}, {K: "bUnc", V: rd(lv.BUnc, 5)}, {K: "u", V: rd(lv.U, 4)}, {K: "w", V: rd(lv.W, 4)},
				{K: "rmsZ", V: rd(lv.RmsZ, 3)}, {K: "rmsX", V: rd(lv.RmsX, 3)}, {K: "g", V: rd(lv.G, 3)}, {K: "gUnc", V: rd(lv.GUnc, 3)},
				{K: "lost", V: lv.Lost}, {K: "pts", V: pts}})
		}
		clouds = append(clouds, pyjson.Obj{{K: "id", V: c.ID}, {K: "first", V: c.First}, {K: "last", V: c.Last}, {K: "kept", V: c.Kept},
			{K: "reason", V: c.Reason}, {K: "chi2", V: rd(c.Chi2, 2)}, {K: "p", V: rd(c.P, 4)}, {K: "g", V: rd(c.G, 3)}, {K: "gUnc", V: rd(c.GUnc, 3)},
			{K: "a", V: rd(c.A, 5)}, {K: "aUnc", V: rd(c.AUnc, 5)}, {K: "levels", V: lvs}})
	}
	var size, wb []any
	for _, f := range r.Frames {
		if f.Size > 0 {
			size = append(size, []any{f.N, rd(f.Size, 2)})
		}
		if f.WR >= 0.6 {
			wb = append(wb, []any{f.N, rd(math.Hypot(f.WX-f.FX, f.WY-f.FY), 1)})
		}
	}
	var ref Frame
	sprite := []any{}
	for _, f := range r.Sprite {
		sprite = append(sprite, []any{f.N, rd(f.WX, 2), rd(f.WY, 2), rd(f.HA, 2), rd(f.HB, 5)})
	}
	for _, f := range r.Frames {
		if f.N == 3829 {
			ref = f
		}
	}
	obj := pyjson.Obj{
		{K: "video", V: pyjson.Obj{{K: "hz", V: rd(VideoHz, 5)}, {K: "beat", V: rd(r.Beat, 5)}, {K: "rate", V: rd(r.Rate, 3)}}},
		{K: "runs", V: runs},
		{K: "fps", V: rd(r.FPS, 3)}, {K: "fpsUnc", V: rd(r.FPSUnc, 3)}, {K: "duke", V: DukeFPS}, {K: "dt", V: rd(r.Dt, 6)},
		{K: "scale", V: pyjson.Obj{{K: "kWheel", V: rd(r.KWheel, 2)}, {K: "kWheelUnc", V: rd(r.KWheelUnc, 2)}, {K: "kBase", V: rd(r.KBase, 2)},
			{K: "k", V: rd(r.K, 2)}, {K: "kUnc", V: rd(r.KUnc, 2)}, {K: "wheel", V: WheelD}, {K: "base", V: Wheelbase}, {K: "track", V: Track},
			{K: "size", V: size}, {K: "wb", V: wb}}},
		{K: "speed", V: pyjson.Obj{{K: "px", V: rd(r.SpeedPx, 3)}, {K: "sd", V: rd(r.SpeedSD, 3)}, {K: "n", V: r.SpeedN},
			{K: "ms", V: rd(r.SpeedMS, 3)}, {K: "kmh", V: rd(r.SpeedKmh, 2)}, {K: "young", V: YoungKmh}}},
		{K: "clouds", V: clouds},
		{K: "g", V: pyjson.Obj{{K: "near", V: rd(r.GNear, 3)}, {K: "unc", V: rd(r.GNearUnc, 3)}, {K: "farLo", V: rd(r.GFarLo, 3)},
			{K: "farHi", V: rd(r.GFarHi, 3)}, {K: "earth", V: GEarth}, {K: "moon", V: GMoon}}},
		{K: "air", V: pyjson.Obj{{K: "kappa95", V: rd(r.Kappa95, 5)}, {K: "kappaBest", V: rd(r.KappaBest, 5)}, {K: "u0", V: rd(r.U0, 3)},
			{K: "s", V: rd(r.SlowS, 3)}, {K: "v", V: rd(r.VAirSlow, 3)}, {K: "dMinSlow", V: rd(r.DMinSlow*1e6, 1)},
			{K: "dMinReal", V: rd(r.DMinReal*1e6, 1)}, {K: "fall20", V: rd(r.FallFine, 4)}, {K: "rhoAir", V: RhoAir}, {K: "mu", V: MuAir}, {K: "rhoP", V: RhoReg}}},
		{K: "ref", V: pyjson.Obj{{K: "n", V: 3829}, {K: "src", V: "photos/" + RefJPG}, {K: "w", V: 640}, {K: "h", V: 480},
			{K: "wx", V: rd(ref.WX, 2)}, {K: "wy", V: rd(ref.WY, 2)}, {K: "fx", V: rd(ref.FX, 2)}, {K: "fy", V: rd(ref.FY, 2)},
			{K: "ha", V: rd(ref.HA, 2)}, {K: "hb", V: rd(ref.HB, 5)}}},
		{K: "sprite", V: pyjson.Obj{{K: "src", V: "photos/" + Sprite}, {K: "cols", V: r.SpriteCols}, {K: "w", V: r.SpriteW}, {K: "h", V: r.SpriteH},
			{K: "frames", V: sprite}}},
	}
	return preset.File{
		Out: Out, Command: "build moon-lrvdust", Inputs: r.Inputs,
		Notes: []string{"Dust thrown by the Apollo 16 rover's wheels, measured on the Grand Prix film (ALSJ transfer, video frames n).",
			"Pixels: X behind the rear wheel's centre, Z above the far skyline; a, b in px per video frame²; g in m/s² at 24 frames/s",
			"(dt s per video frame) and the near wheel's scale k px/m. sprite.frames: [n, wheel x, wheel y, skyline A, B] in the tile."},
		Body: "export const MOON_LRVDUST = " + pyjson.Dumps(obj, pyjson.Compact) + ";\n",
	}
}
