package seisorbit

import "time"

const (
	Dir    = "data/seis/orbit"
	RawDir = Dir + "/raw"
	Out    = "src/data/presets/seis-orbit.js"
)

// Quake is one earthquake: its ISC epicentre (data/seis/events.json), used only as two angles for the comparison,
// and the start of the data window, ten minutes before the ISC origin time. The origin time sets the window only:
// no origin time, travel time, speed or distance enters the picks or the angle they give.
type Quake struct {
	Key, Name string
	Epi       [2]float64
	Start     time.Time
}

// Hours is the length of every window: the third pass (R3) reaches the stations near the antipode about 4.5 h after
// the earthquake, and the window keeps room for the fourth (R4).
const Hours = 8

// End is the end of the quake's window.
func (q Quake) End() time.Time { return q.Start.Add(Hours * time.Hour) }

func ot(y int, mo time.Month, d, h, mi, s int) time.Time {
	return time.Date(y, mo, d, h, mi, s, 0, time.UTC).Add(-10 * time.Minute)
}

// Quakes are the five greatest shallow earthquakes of data/seis/events.json since GSN's long-period channels were
// common (Mw 8.3 and more): the largest surface waves, which still stand out after a lap of the Earth.
var Quakes = []Quake{
	{"sumatra2004", "Sumatra 2004", [2]float64{3.3148, 95.9829}, ot(2004, 12, 26, 0, 58, 53)},
	{"nias2005", "Nias 2005", [2]float64{2.0998, 97.0957}, ot(2005, 3, 28, 16, 9, 36)},
	{"maule2010", "Maule 2010", [2]float64{-36.2714, -72.9113}, ot(2010, 2, 27, 6, 34, 12)},
	{"tohoku2011", "Tōhoku 2011", [2]float64{38.2963, 142.4980}, ot(2011, 3, 11, 5, 46, 23)},
	{"illapel2015", "Illapel 2015", [2]float64{-31.6407, -71.6892}, ot(2015, 9, 16, 22, 54, 30)},
}
