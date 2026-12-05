// Package elevfin builds src/data/presets/elev-finestrelles.js and public/photos/elev-finestrelles.jpg (elev tab, the
// Pic de Finestrelles landscape, 2026-12-05): Marc Bret's photograph of the Alps from the Pyrenees, 16 July 2016.
//
// # Data
//
// The file of his post (Beyond Horizons, 3 August 2016, bp1410102-mbret1.jpg), downloaded by `fog fetch elev-finestrelles`
// into data/elev/finestrelles/raw/ and kept out of git: it is his photograph, quoted for scientific analysis, not
// republished in the repository.
//
// # Method
//
// Nothing is computed from the pixels here: the build reads the EXIF (JEITA CP-3451C, Exif 2.32: DateTimeOriginal,
// Model, FocalLengthIn35mmFormat) and the JPEG frame size, refuses a file that is not the one the fit was made on, copies
// it unchanged to public/photos/, and writes the camera's focal length in pixels, f = f35 / 36 mm × width (the 35 mm
// equivalent is defined on the 36 mm width of a 3:2 frame), which the page uses as the scale of the photograph, the same
// for every model. The fit itself (azimuth, tilt, roll per model) is research/finestrelles/fit.py.
package elevfin

import (
	"bytes"
	"fmt"
	"image/jpeg"
	"os"
	"path/filepath"

	"flatorglobe/tools/internal/exif"
	"flatorglobe/tools/internal/preset"
	"flatorglobe/tools/internal/pyjson"
)

const (
	Dir   = "data/elev/finestrelles"
	Raw   = Dir + "/raw/bp1410102-mbret1.jpg"
	Photo = "public/photos/elev-finestrelles.jpg"
	Out   = "src/data/presets/elev-finestrelles.js"
	Src   = "/photos/elev-finestrelles.jpg"
)

// Result is what the build reads.
type Result struct {
	W, H, F35 int
	F         float64 // focal length, px
	Taken     string  // "2016-07-16 06:15:56" (local time, as recorded)
	Camera    string
	Copied    bool
}

// Compute reads the photograph, checks it and copies it to public/photos/.
func Compute(root string) (*Result, error) {
	b, err := os.ReadFile(filepath.Join(root, Raw))
	if err != nil {
		return nil, err
	}
	in, err := exif.Read(b)
	if err != nil {
		return nil, fmt.Errorf("%s: %w", Raw, err)
	}
	cfg, err := jpeg.DecodeConfig(bytes.NewReader(b))
	if err != nil {
		return nil, fmt.Errorf("%s: %w", Raw, err)
	}
	r := &Result{W: cfg.Width, H: cfg.Height, F35: in.Focal35, Camera: in.Model}
	if len(in.DateTimeOriginal) == 19 {
		d := []byte(in.DateTimeOriginal)
		d[4], d[7] = '-', '-'
		r.Taken = string(d)
	}
	// the fit (research/finestrelles/fit.py, ELEV_FIN in src/data/presets/elev.js) was made on this very file
	if r.W != 1521 || r.H != 1014 || r.F35 != 1260 || r.Camera != "DMC-FZ72" || r.Taken != "2016-07-16 06:15:56" {
		return nil, fmt.Errorf("%s is not the photograph the fit was made on: %dx%d, %d mm, %q, %q", Raw, r.W, r.H, r.F35, r.Camera, r.Taken)
	}
	r.F = float64(r.F35) / 36 * float64(r.W)
	dest := filepath.Join(root, Photo)
	if old, err := os.ReadFile(dest); err != nil || !bytes.Equal(old, b) {
		if err := os.WriteFile(dest, b, 0o644); err != nil {
			return nil, err
		}
		r.Copied = true
	}
	return r, nil
}

// File is the module the page imports.
func (r *Result) File() preset.File {
	body := "export const FIN_PHOTO = " + pyjson.Dumps(pyjson.Obj{
		{K: "src", V: Src}, {K: "w", V: r.W}, {K: "h", V: r.H}, {K: "f", V: r.F},
		{K: "f35", V: r.F35}, {K: "taken", V: r.Taken}, {K: "camera", V: r.Camera},
	}, pyjson.Compact) + ";\n"
	return preset.File{
		Out: Out, Command: "build elev-finestrelles", Inputs: []string{Raw},
		Notes: []string{
			"Marc Bret's photograph from the Pic de Finestrelles, 16 July 2016 (EXIF), copied unchanged to " + Photo + ".",
			"f: focal length in pixels, f35 / 36 mm x width; taken: local time as recorded by the camera.",
		},
		Body: body,
	}
}

// Summary is the one-line report.
func (r *Result) Summary() string {
	c := "unchanged"
	if r.Copied {
		c = "copied"
	}
	return fmt.Sprintf("%dx%d, %s, %d mm eq., f = %.0f px; %s %s", r.W, r.H, r.Taken, r.F35, r.F, Photo, c)
}
