package lrvdust

import "math"

// Poly fits y = c₀ + c₁x + … + c_d x^d by least squares and returns the
// coefficients, their covariance (scaled by the residual variance
// RSS/(N − d − 1), the usual unweighted estimate) and the rms residual.
func Poly(x, y []float64, d int) (c []float64, cov [][]float64, rms float64) {
	p := d + 1
	A := make([][]float64, p)
	for i := range A {
		A[i] = make([]float64, p+1)
	}
	for k := range x {
		pw := make([]float64, 2*p)
		pw[0] = 1
		for i := 1; i < 2*p; i++ {
			pw[i] = pw[i-1] * x[k]
		}
		for i := 0; i < p; i++ {
			for j := 0; j < p; j++ {
				A[i][j] += pw[i+j]
			}
			A[i][p] += pw[i] * y[k]
		}
	}
	inv := invert(A, p)
	c = make([]float64, p)
	for i := 0; i < p; i++ {
		for j := 0; j < p; j++ {
			c[i] += inv[i][j] * A[j][p]
		}
	}
	rss := 0.0
	for k := range x {
		r := y[k] - Eval(c, x[k])
		rss += r * r
	}
	n := float64(len(x))
	rms = math.Sqrt(rss / n)
	s2 := math.NaN()
	if len(x) > p {
		s2 = rss / (n - float64(p))
	}
	cov = make([][]float64, p)
	for i := range cov {
		cov[i] = make([]float64, p)
		for j := range cov[i] {
			cov[i][j] = inv[i][j] * s2
		}
	}
	return c, cov, rms
}

// Eval evaluates the polynomial with ascending coefficients c at x.
func Eval(c []float64, x float64) float64 {
	s := 0.0
	for i := len(c) - 1; i >= 0; i-- {
		s = s*x + c[i]
	}
	return s
}

// invert inverts the p×p left block of A (Gauss-Jordan with partial pivoting).
func invert(A [][]float64, p int) [][]float64 {
	M := make([][]float64, p)
	for i := range M {
		M[i] = make([]float64, 2*p)
		copy(M[i], A[i][:p])
		M[i][p+i] = 1
	}
	for c := 0; c < p; c++ {
		piv := c
		for r := c + 1; r < p; r++ {
			if math.Abs(M[r][c]) > math.Abs(M[piv][c]) {
				piv = r
			}
		}
		M[c], M[piv] = M[piv], M[c]
		d := M[c][c]
		for j := range M[c] {
			M[c][j] /= d
		}
		for r := 0; r < p; r++ {
			if r != c {
				f := M[r][c]
				for j := range M[r] {
					M[r][j] -= f * M[c][j]
				}
			}
		}
	}
	out := make([][]float64, p)
	for i := range out {
		out[i] = M[i][p:]
	}
	return out
}
