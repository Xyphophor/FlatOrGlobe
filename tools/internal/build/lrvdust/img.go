package lrvdust

import (
	"math"
	"sort"
)

// Img is one channel of a frame, row-major, float32.
type Img struct {
	W, H int
	P    []float32
}

// At returns the pixel (x, y); no bounds check.
func (m *Img) At(x, y int) float32 { return m.P[y*m.W+x] }

// FromRGB makes a single channel from rgb24 bytes: the mean of R, G and B
// (luma false, what the cloud and horizon measurements use) or the Rec. 601
// luma 0.299 R + 0.587 G + 0.114 B (what the wheel and ground matching use).
func FromRGB(rgb []byte, w, h int, luma bool) *Img {
	m := &Img{W: w, H: h, P: make([]float32, w*h)}
	for i := 0; i < w*h; i++ {
		r, g, b := float32(rgb[3*i]), float32(rgb[3*i+1]), float32(rgb[3*i+2])
		if luma {
			m.P[i] = 0.299*r + 0.587*g + 0.114*b
		} else {
			m.P[i] = (r + g + b) / 3
		}
	}
	return m
}

// gaussKernel is OpenCV's getGaussianKernel: sigma ≤ 0 means 0.3((k−1)/2 − 1) + 0.8.
func gaussKernel(k int, sigma float64) []float64 {
	if sigma <= 0 {
		sigma = 0.3*(float64(k-1)*0.5-1) + 0.8
	}
	w := make([]float64, k)
	s := 0.0
	for i := range w {
		x := float64(i) - float64(k-1)/2
		w[i] = math.Exp(-x * x / (2 * sigma * sigma))
		s += w[i]
	}
	for i := range w {
		w[i] /= s
	}
	return w
}

// reflect101 maps an index outside [0, n) as OpenCV's BORDER_REFLECT_101 (gfedcb|abcdefgh|gfedcba).
func reflect101(i, n int) int {
	for i < 0 || i >= n {
		if i < 0 {
			i = -i
		}
		if i >= n {
			i = 2*n - 2 - i
		}
	}
	return i
}

// Blur is a separable Gaussian blur of odd size k.
func (m *Img) Blur(k int, sigma float64) *Img {
	w := gaussKernel(k, sigma)
	r := k / 2
	tmp := make([]float64, m.W*m.H)
	for y := 0; y < m.H; y++ {
		for x := 0; x < m.W; x++ {
			s := 0.0
			for j := -r; j <= r; j++ {
				s += w[j+r] * float64(m.P[y*m.W+reflect101(x+j, m.W)])
			}
			tmp[y*m.W+x] = s
		}
	}
	out := &Img{W: m.W, H: m.H, P: make([]float32, m.W*m.H)}
	for y := 0; y < m.H; y++ {
		for x := 0; x < m.W; x++ {
			s := 0.0
			for j := -r; j <= r; j++ {
				s += w[j+r] * tmp[reflect101(y+j, m.H)*m.W+x]
			}
			out.P[y*m.W+x] = float32(s)
		}
	}
	return out
}

// Crop returns the w×h block whose top-left corner is (x0, y0) (inside the image).
func (m *Img) Crop(x0, y0, w, h int) *Img {
	c := &Img{W: w, H: h, P: make([]float32, w*h)}
	for y := 0; y < h; y++ {
		copy(c.P[y*w:(y+1)*w], m.P[(y0+y)*m.W+x0:(y0+y)*m.W+x0+w])
	}
	return c
}

// Resize scales by s with bilinear sampling (pixel centres aligned).
func (m *Img) Resize(s float64) *Img {
	w, h := int(math.Round(float64(m.W)*s)), int(math.Round(float64(m.H)*s))
	o := &Img{W: w, H: h, P: make([]float32, w*h)}
	for y := 0; y < h; y++ {
		for x := 0; x < w; x++ {
			o.P[y*w+x] = float32(m.bilinear((float64(x)+0.5)/s-0.5, (float64(y)+0.5)/s-0.5))
		}
	}
	return o
}

func (m *Img) bilinear(x, y float64) float64 {
	x = math.Max(0, math.Min(float64(m.W-1), x))
	y = math.Max(0, math.Min(float64(m.H-1), y))
	x0, y0 := int(x), int(y)
	x1, y1 := min(x0+1, m.W-1), min(y0+1, m.H-1)
	fx, fy := x-float64(x0), y-float64(y0)
	a := float64(m.At(x0, y0))*(1-fx) + float64(m.At(x1, y0))*fx
	b := float64(m.At(x0, y1))*(1-fx) + float64(m.At(x1, y1))*fx
	return a*(1-fy) + b*fy
}

// Match finds the template t in m (OpenCV's TM_CCOEFF_NORMED: the correlation
// of the zero-mean template with the zero-mean patch) for top-left corners in
// [x0, x1] × [y0, y1], and returns the best corner refined by a parabola
// through the neighbouring scores, and the score.
func (m *Img) Match(t *Img, x0, y0, x1, y1 int) (bx, by, score float64) {
	x0, y0 = max(x0, 0), max(y0, 0)
	x1, y1 = min(x1, m.W-t.W), min(y1, m.H-t.H)
	n := float64(t.W * t.H)
	tm := 0.0
	for _, v := range t.P {
		tm += float64(v)
	}
	tm /= n
	tz := make([]float64, len(t.P))
	tss := 0.0
	for i, v := range t.P {
		tz[i] = float64(v) - tm
		tss += tz[i] * tz[i]
	}
	gw := x1 - x0 + 1
	gh := y1 - y0 + 1
	if gw <= 0 || gh <= 0 {
		return math.NaN(), math.NaN(), math.NaN()
	}
	R := make([]float64, gw*gh)
	bi := -1
	for y := y0; y <= y1; y++ {
		for x := x0; x <= x1; x++ {
			s, ss, st := 0.0, 0.0, 0.0
			for j := 0; j < t.H; j++ {
				row := m.P[(y+j)*m.W+x : (y+j)*m.W+x+t.W]
				tr := tz[j*t.W : (j+1)*t.W]
				for i, v := range row {
					f := float64(v)
					s += f
					ss += f * f
					st += f * tr[i]
				}
			}
			den := math.Sqrt(tss * (ss - s*s/n))
			r := 0.0
			if den > 0 {
				r = st / den
			}
			k := (y-y0)*gw + (x - x0)
			R[k] = r
			if bi < 0 || r > R[bi] {
				bi = k
			}
		}
	}
	ix, iy := bi%gw, bi/gw
	sub := func(a, b, c float64) float64 {
		d := a - 2*b + c
		if d == 0 {
			return 0
		}
		return 0.5 * (a - c) / d
	}
	dx, dy := 0.0, 0.0
	if ix > 0 && ix < gw-1 {
		dx = sub(R[bi-1], R[bi], R[bi+1])
	}
	if iy > 0 && iy < gh-1 {
		dy = sub(R[bi-gw], R[bi], R[bi+gw])
	}
	return float64(x0+ix) + dx, float64(y0+iy) + dy, R[bi]
}

// Horizon is the far skyline fitted as a straight line y = A + B x.
type Horizon struct {
	A, B float64
	N    int     // columns kept
	Rms  float64 // px
}

// Y is the horizon's row at column x.
func (h Horizon) Y(x float64) float64 { return h.A + h.B*x }

// FindHorizon fits the skyline of a frame (mean of R, G, B, blurred 3×3): in
// every other column, the first row below row 20 brighter than 90 is the
// ground; the column is kept when the 17 rows of sky above it are dark
// (mean ≤ 45, standard deviation ≤ 5: no dust, no rover) and the ground below
// is even (standard deviation ≤ 15); the edge is where the brightness crosses
// halfway between sky and ground, interpolated. The line is the one through
// two kept columns at least 40 px apart and of slope under 0.3 that leaves the
// most columns within 3 px (every pair is tried: deterministic), refitted by
// least squares on them, then once more.
func FindHorizon(g *Img) (Horizon, bool) {
	var xs, ys []float64
	col := make([]float64, g.H)
	for x := 6; x < g.W-6; x += 2 {
		for y := 0; y < g.H; y++ {
			col[y] = float64(g.At(x, y))
		}
		j := -1
		for y := 20; y < g.H; y++ {
			if col[y] > 90 {
				j = y
				break
			}
		}
		if j <= 30 || j >= g.H-15 {
			continue
		}
		sm, ss := meanSD(col[j-25 : j-8])
		if sm > 45 || ss > 5 {
			continue
		}
		gm, gs := meanSD(col[j+4 : j+14])
		if gs > 15 {
			continue
		}
		mid := (gm + sm) / 2
		k := -1
		for i := j - 6; i < j+6; i++ {
			if col[i] > mid {
				k = i
				break
			}
		}
		if k <= 0 {
			continue
		}
		xs = append(xs, float64(x))
		ys = append(ys, float64(k-1)+(mid-col[k-1])/math.Max(1e-3, col[k]-col[k-1]))
	}
	if len(xs) < 10 {
		return Horizon{}, false
	}
	best, bestN := []bool(nil), -1
	for i := range xs {
		for j := i + 1; j < len(xs); j++ {
			if math.Abs(xs[j]-xs[i]) < 40 {
				continue
			}
			sl := (ys[j] - ys[i]) / (xs[j] - xs[i])
			if math.Abs(sl) > 0.3 {
				continue
			}
			in := make([]bool, len(xs))
			c := 0
			for k := range xs {
				if math.Abs(ys[k]-(ys[i]+sl*(xs[k]-xs[i]))) < 3 {
					in[k] = true
					c++
				}
			}
			if c > bestN {
				best, bestN = in, c
			}
		}
	}
	if bestN < 2 {
		return Horizon{}, false
	}
	fitIn := func(in []bool) (float64, float64) {
		var px, py []float64
		for k := range xs {
			if in[k] {
				px, py = append(px, xs[k]), append(py, ys[k])
			}
		}
		c, _, _ := Poly(px, py, 1)
		return c[0], c[1]
	}
	a, b := fitIn(best)
	in := make([]bool, len(xs))
	for k := range xs {
		in[k] = math.Abs(ys[k]-(a+b*xs[k])) < 3
	}
	a, b = fitIn(in)
	var r []float64
	for k := range xs {
		if in[k] {
			r = append(r, ys[k]-(a+b*xs[k]))
		}
	}
	_, sd := meanSD(r)
	return Horizon{A: a, B: b, N: len(r), Rms: sd}, true
}

func meanSD(v []float64) (float64, float64) {
	if len(v) == 0 {
		return math.NaN(), math.NaN()
	}
	m := 0.0
	for _, x := range v {
		m += x
	}
	m /= float64(len(v))
	s := 0.0
	for _, x := range v {
		s += (x - m) * (x - m)
	}
	return m, math.Sqrt(s / float64(len(v)))
}

func median(v []float64) float64 {
	c := append([]float64(nil), v...)
	sort.Float64s(c)
	n := len(c)
	if n == 0 {
		return math.NaN()
	}
	if n%2 == 1 {
		return c[n/2]
	}
	return (c[n/2-1] + c[n/2]) / 2
}
