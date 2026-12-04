package lrvdust

import (
	"bufio"
	"fmt"
	"io"
	"os/exec"
)

// FFmpeg is the decoder: the film transfer is MPEG-2, which Go's standard
// library does not read. Frames are numbered from 0 in output order
// (select=n), the numbering of picks.json.
var FFmpeg = "ffmpeg"

// decode runs ffmpeg on path and calls fn for every frame of [first, last]
// (every frame when last < 0) as rgb24 (or gray when gray is set) of size w×h (the transfer's 640×480
// unless a scale is given).
func decode(path string, first, last, w, h int, gray bool, fn func(n int, b []byte) error) error {
	vf := "null"
	if last >= 0 {
		vf = fmt.Sprintf(`select=between(n\,%d\,%d)`, first, last)
	} else {
		first = 0
	}
	if w != 640 || h != 480 {
		vf += fmt.Sprintf(",scale=%d:%d:flags=area", w, h)
	}
	pix, bpp := "rgb24", 3
	if gray {
		vf += ",format=gray"
		pix, bpp = "gray", 1
	}
	cmd := exec.Command(FFmpeg, "-v", "error", "-nostdin", "-i", path, "-vf", vf, "-fps_mode", "passthrough",
		"-f", "rawvideo", "-pix_fmt", pix, "-")
	out, err := cmd.StdoutPipe()
	if err != nil {
		return err
	}
	if err := cmd.Start(); err != nil {
		return fmt.Errorf("%s: %w (the film is MPEG-2: fog needs ffmpeg to decode it)", FFmpeg, err)
	}
	r := bufio.NewReaderSize(out, 1<<20)
	buf := make([]byte, w*h*bpp)
	n := first
	for {
		if _, err := io.ReadFull(r, buf); err != nil {
			if err == io.EOF {
				break
			}
			cmd.Wait()
			return fmt.Errorf("frame %d: %w", n, err)
		}
		if err := fn(n, buf); err != nil {
			cmd.Process.Kill()
			cmd.Wait()
			return err
		}
		n++
	}
	if err := cmd.Wait(); err != nil {
		return fmt.Errorf("%s: %w", FFmpeg, err)
	}
	if last >= 0 && n != last+1 {
		return fmt.Errorf("ffmpeg gave frames %d..%d, wanted %d..%d", first, n-1, first, last)
	}
	return nil
}
