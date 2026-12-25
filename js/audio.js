// Musique originale jouée en direct (Web Audio) + bruitages rigolos. Tous les airs sont originaux.
let ctx, master, music, sfx, rev, noiseBuf, timer, song = null, next = null, step = 0, tNext = 0, muted = false;
const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, Bb: 10, 'A#': 10, B: 11 };
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
const midi = s => { const m = s.match(/^([A-G][#b]?)(\d)$/); return NOTE[m[1]] + (+m[2] + 1) * 12; };
const chord = s => { const m = s.match(/^([A-G][#b]?)(m?)(7?)$/), r = NOTE[m[1]]; return { r, n: [0, m[2] ? 3 : 4, 7].concat(m[3] ? [10] : []) }; };

const SONGS = {
  hub: { bpm: 138, bar: 8, lead: 'clar', dbl: 'box', ch: 'G G C G Em C D7 G Em Bm C G C A7 D D7', mel: `
    D5 . B4 . G4 B4 D5 . | E5 . D5 B4 D5 - - . | E5 . C5 . G4 C5 E5 . | D5 . B4 G4 B4 - - . |
    G5 . E5 . B4 E5 G5 . | F#5 E5 C5 . E5 - - . | D5 C5 A4 . F#4 A4 C5 . | B4 . G4 . G4 - - . |
    B4 . B4 E5 . B4 G4 . | F#4 . B4 D5 . B4 - . | C5 . C5 E5 . G5 E5 . | D5 . B4 . D5 - - . |
    E5 F#5 G5 . E5 . C5 . | C#5 D5 E5 . C#5 . A4 . | D5 . F#5 . A5 F#5 D5 C5 | A4 . D5 . D5 - . .` },
  kitchen: { bpm: 172, bar: 6, lead: 'box', dbl: 'flute', ch: 'F F Bb C Dm Bb C7 F Gm C Am Dm Gm C7 F F', mel: `
    C5 - A4 C5 F5 - | E5 - C5 A4 C5 - | D5 - Bb4 D5 G5 - | F5 - E5 C5 - . | A5 - F5 D5 F5 - | G5 - F5 D5 Bb4 - | C5 D5 E5 G5 Bb5 G5 | A5 - F5 - . . |
    Bb4 - D5 G5 F5 D5 | E5 - G5 C5 - . | C5 - E5 A5 G5 E5 | F5 - D5 A4 - . | Bb4 C5 D5 G5 - D5 | C5 D5 E5 Bb5 - G5 | A5 - G5 F5 C5 A4 | F4 - - - . .` },
  toys: { bpm: 150, bar: 8, lead: 'xylo', dbl: 'clar', march: 1, ch: 'D D G A D Bm G A7 Bm Bm G G Em Em A A7', mel: `
    A4 A4 D5 . F#5 . D5 . | A5 . F#5 D5 A4 . . . | B4 B4 D5 . G5 . D5 . | E5 . C#5 E5 A4 . . . | A4 A4 D5 . F#5 . A5 . | B5 . A5 F#5 D5 . . . | G5 F#5 E5 . B4 . E5 . | C#5 . E5 . D5 . . . |
    F#5 . B4 . F#5 E5 D5 . | C#5 D5 B4 . B4 . . . | G5 . D5 . G5 F#5 E5 . | D5 E5 B4 . D5 . . . | E5 E5 G5 . B5 . G5 . | F#5 . E5 G5 E5 . . . | A5 . E5 . C#5 . A4 . | A4 B4 C#5 D5 E5 F#5 G5 .` },
  stable: { bpm: 126, bar: 6, lead: 'flute', dbl: 'box', soft: 1, ch: 'G D Em C G D C G Em Bm C G Am D7 G G', mel: `
    D5 - - B4 - G4 | A4 - - D5 - - | G5 - - E5 - B4 | E5 - - - D5 C5 | B4 - - D5 - G5 | F#5 - E5 D5 - A4 | C5 - E5 D5 - A4 | G4 - - - . . |
    E5 - - G5 - E5 | D5 - - B4 - - | C5 - D5 E5 - G5 | D5 - - B4 - . | C5 - B4 C5 - E5 | D5 - C5 A4 - F#4 | G4 - B4 D5 - B4 | G4 - - - . .` },
  camp: { bpm: 112, bar: 8, lead: 'flute', dbl: 'box', soft: 1, ch: 'C Am F G C Am Dm G F C F C Am Dm G C', mel: `
    E5 - G5 - E5 - C5 D5 | E5 - - C5 A4 - - . | F5 - A5 - G5 - F5 E5 | D5 - - - - - . . | E5 - G5 - C6 - B5 A5 | A5 - G5 E5 C5 - - . | D5 - F5 - E5 - D5 C5 | D5 - - - G4 - - . |
    A5 - - G5 F5 - A5 - | G5 - - E5 C5 - - . | F5 - - E5 D5 - F5 - | E5 - - - G4 - - . | A4 - C5 - E5 - A5 - | F5 - E5 - D5 - - . | G4 - B4 - D5 - F5 E5 | C5 - - - - - . .` },
  forest: { bpm: 176, bar: 8, lead: 'clar', dbl: 'xylo', march: 1, ch: 'D D G D Bm Em A7 A7 D D G G Em A7 D D', mel: `
    F#5 . F#5 . F#5 E5 D5 . | A4 . D5 . F#5 - - . | G5 . G5 . B5 A5 G5 . | F#5 . D5 . A4 - - . | B4 . D5 . F#5 . B5 . | A5 G5 F#5 G5 E5 - - . | C#5 . E5 . G5 . F#5 E5 | A5 - - . A4 B4 C#5 D5 |
    F#5 . A5 . D6 . A5 . | F#5 . D5 . A4 - - . | B4 D5 G5 . B5 . G5 . | A5 G5 F#5 G5 D5 - - . | E5 . G5 . B5 . A5 G5 | A5 . E5 . C#5 . E5 . | D5 . F#5 A5 F#5 . E5 . | D5 - - . D5 . . .` },
  cave: { bpm: 104, bar: 6, lead: 'box', dbl: 'flute', soft: 1, ch: 'Am Am F E7 Am Dm E7 Am F C Dm Am F Dm E7 Am', mel: `
    E5 - - A5 - - | C5 - B4 A4 - . | F5 - E5 C5 - A4 | B4 - - - . . | E5 - - C6 - B5 | A5 - F5 D5 - . | G#5 - E5 B4 - D5 | C5 - - - . . |
    A5 - - C6 - A5 | G5 - E5 C5 - . | F5 - E5 D5 - A4 | C5 - - E5 - . | A4 - C5 F5 - E5 | D5 - F5 A5 - . | G#5 - B5 E5 - D5 | A4 - - - . .` },
  clouds: { bpm: 152, bar: 6, lead: 'flute', dbl: 'box', ch: 'F C Dm Bb F Gm C7 F Bb F Gm Dm Bb C7 F F', mel: `
    A5 - C6 A5 - F5 | G5 - E5 C5 - . | F5 - A5 D6 - C6 | Bb5 - - A5 G5 F5 | A5 - F5 C5 - F5 | G5 - Bb5 D6 - Bb5 | C6 - Bb5 G5 - E5 | F5 - - - . . |
    D6 - C6 Bb5 - D5 | C6 - A5 F5 - . | Bb5 - A5 G5 - D5 | A5 - - F5 - . | D5 - F5 Bb5 - A5 | G5 - E5 C5 - E5 | F5 - A5 C6 - A5 | F5 - - - . .` },
  moon: { bpm: 126, bar: 8, lead: 'xylo', dbl: 'box', ch: 'Em Em C D Em G Am B7 C D G Em Am B7 Em Em', mel: `
    B4 . . E5 . . G5 . | F#5 . E5 . B4 - - . | C5 . . E5 . . G5 . | A5 . F#5 . D5 - - . | B5 . . G5 . . E5 . | D5 . B4 . D5 - - . | C5 . E5 . A5 . G5 . | F#5 . D#5 . B4 - - . |
    G5 . . E5 . . C5 . | F#5 . . D5 . . A4 . | B4 . D5 . G5 . B5 . | G5 . E5 . B4 - - . | A4 . C5 . E5 . A5 . | F#5 . B5 . A5 . F#5 . | E5 . . B4 . . G4 . | E4 - - . E5 . . .` },
  town: { bpm: 132, bar: 8, lead: 'clar', dbl: 'box', ch: 'Bb Bb Gm Gm Cm F7 Bb F7 Eb Bb Cm Gm Eb F7 Bb Bb', mel: `
    F5 . D5 . Bb4 . D5 . | F5 . G5 F5 D5 - - . | G5 . D5 . Bb4 . D5 . | G5 . A5 G5 D5 - - . | Eb5 . G5 . C5 . Eb5 . | A4 . C5 . F5 - Eb5 . | D5 . F5 . Bb5 . F5 . | Eb5 D5 C5 . F4 - - . |
    G5 . . Eb5 . . Bb4 . | F5 . . D5 . . Bb4 . | Eb5 D5 Eb5 . G5 . Eb5 . | D5 . Bb4 . G4 - - . | G4 . Bb4 . Eb5 . G5 . | F5 . Eb5 . C5 . A4 . | Bb4 . D5 . F5 . D5 . | Bb4 - - . Bb4 . . .` },
  jungle: { bpm: 148, bar: 8, lead: 'xylo', dbl: 'flute', march: 1, nj: 1, ch: 'C C F C Am F G G C C F Fm C G C G', mel: `
    E5 . G5 E5 . C5 . G4 | E5 . G5 E5 G5 - - . | F5 . A5 F5 . C5 . A4 | G5 . E5 . C5 - - . | A5 . . G5 E5 . C5 . | F5 E5 D5 . C5 . A4 . | G4 . B4 D5 . F5 E5 D5 | D5 - - . G5 . . . |
    C6 . G5 E5 . G5 . C6 | B5 . G5 E5 G5 - - . | A5 . F5 C5 . F5 . A5 | G#5 . F5 . C5 - - . | E5 . G5 . C6 . B5 A5 | G5 . F5 D5 . B4 . D5 | C5 . E5 . G5 . E5 . | C5 - - . G4 A4 B4 .` },
  volcano: { bpm: 156, bar: 8, lead: 'clar', dbl: 'xylo', march: 1, nj: 1, ch: 'Dm Dm Bb A7 Dm Dm Gm A7 Bb C Dm Dm Gm Gm A7 A7', mel: `
    D5 . D5 F5 . D5 . A4 | D5 . D5 F5 A5 - - . | Bb5 . A5 . F5 . D5 . | C#5 . E5 . A4 - - . | D5 . D5 F5 . D5 . A4 | D5 E5 F5 . A5 - - . | G5 . Bb5 . A5 . G5 . | E5 . C#5 . A4 - - . |
    F5 . . F5 G5 . F5 . | E5 . . E5 F5 . E5 . | D5 . A5 . F5 . D5 . | A4 - - . D5 - - . | G5 . D5 . Bb4 . D5 . | G5 . A5 . Bb5 - - . | A5 . G5 . E5 . C#5 . | A4 . C#5 . E5 . A5 .` },
  ocean: { bpm: 118, bar: 6, lead: 'flute', dbl: 'box', soft: 1, nj: 1, ch: 'D Bm G A7 D F#m G A7 Bm F#m G D Em A7 D D', mel: `
    F#5 - A5 D6 - A5 | F#5 - D5 B4 - . | G5 - B5 A5 - G5 | E5 - - - . . | F#5 - A5 D6 - C#6 | A5 - F#5 C#5 - . | B4 - D5 G5 - F#5 | E5 - - - C#5 A4 |
    D5 - F#5 B5 - A5 | F#5 - C#5 A4 - . | B4 - D5 G5 - B5 | A5 - - F#5 - . | G5 - E5 B4 - E5 | G5 - E5 C#5 - E5 | D5 - F#5 A5 - F#5 | D5 - - - . .` },
  desert: { bpm: 122, bar: 8, lead: 'clar', dbl: 'flute', march: 1, nj: 1, ch: 'E E F E E Am F E Am G F E F G E E', mel: `
    E5 . F5 G#5 . F5 E5 . | B4 - - . E5 - - . | F5 . A5 . G#5 F5 E5 F5 | G#5 - - - E5 - . . | E5 . F5 G#5 B5 . A5 G#5 | A5 - - . E5 - - . | F5 . E5 D5 C5 . D5 . | E5 - - - - - . . |
    A5 . C6 . B5 A5 G5 A5 | B5 . G5 . D5 - - . | A5 . F5 . C5 . F5 . | G#5 F5 E5 . B4 - - . | C5 . F5 . A5 . F5 . | B4 . D5 . G5 . D5 . | E5 F5 G#5 F5 E5 D5 C5 D5 | E5 - - - . . . .` },
  manor: { bpm: 132, bar: 6, lead: 'box', dbl: 'clar', nj: 1, ch: 'Cm Cm Fm G7 Cm G# Fm G7 Fm Cm G7 Cm G# Fm G7 Cm', mel: `
    G5 - Eb5 C5 - Eb5 | G5 - G#5 G5 - . | F5 - G#5 C6 - G#5 | G5 - F5 D5 - B4 | C5 - Eb5 G5 - C6 | C6 - G#5 Eb5 - . | F5 - Eb5 D5 - C5 | B4 - - D5 - . |
    G#5 - F5 C5 - F5 | G5 - Eb5 C5 - . | D5 - F5 B5 - G5 | Eb5 - - C5 - . | C6 - Bb5 G#5 - Eb5 | F5 - G#5 C6 - G#5 | G5 - D5 B4 - F5 | C5 - - - . .` },
  robots: { bpm: 144, bar: 8, lead: 'xylo', dbl: 'clar', march: 1, nj: 1, ch: 'Am Am F G Am Am Dm E7 F G Am Am Dm F E7 E7', mel: `
    A4 A4 C5 A4 E5 . C5 . | A4 A4 C5 E5 A5 . . . | A5 . F5 . C5 F5 A5 . | B5 . G5 . D5 . G5 . | A4 A4 C5 A4 E5 . C5 . | A5 G5 E5 C5 A4 . . . | D5 . F5 . A5 . F5 . | G#5 . E5 . B4 . E5 . |
    C6 . A5 . F5 . A5 . | B5 . G5 . D5 . B5 . | C6 B5 A5 . E5 . A5 . | E5 . C5 . A4 . . . | F5 . D5 . F5 . A5 . | C6 . A5 . F5 . C5 . | B4 . D5 . E5 . G#5 . | B5 . G#5 . E5 . B4 .` },
  sky: { bpm: 160, bar: 6, lead: 'flute', dbl: 'xylo', nj: 1, ch: 'G D Em C G D C D7 Em Bm C G Am D7 G G', mel: `
    G5 - B5 D6 - B5 | A5 - F#5 D5 - F#5 | G5 - E5 B4 - E5 | G5 - - E5 - C5 | B4 - D5 G5 - B5 | D6 - A5 F#5 - . | E5 - G5 C6 - B5 | A5 - - F#5 - D5 |
    B5 - G5 E5 - G5 | F#5 - D5 B4 - . | C5 - E5 G5 - C6 | B5 - - G5 - . | A5 - C6 E5 - A5 | F#5 - A5 D6 - C6 | B5 - G5 D5 - B4 | G4 - - - . .` },
  usine1: { bpm: 118, bar: 8, lead: 'clar', dbl: 'box', nj: 1, ch: 'Am Am F E7 Am Dm E7 Am C G F E7 Am Dm E7 Am', mel: `
    A4 . . A4 . C5 E5 . | A5 . G#5 A5 E5 - . . | F5 . . F5 . E5 D5 C5 | B4 - . . E5 - . . | A4 . . A4 . C5 E5 . | F5 . A5 F5 D5 - . . | E5 . D5 B4 . G#4 B4 . | A4 - - . . . . . |
    G5 . . E5 . C5 E5 G5 | D5 . B4 D5 G5 - . . | F5 . A5 C6 . A5 F5 . | G#5 . E5 . B4 - . . | C6 . B5 A5 . E5 C5 . | D5 . F5 A5 . F5 D5 . | E5 . G#5 B5 . G#5 E5 D5 | A4 - . . A5 . . .` },
  usine2: { bpm: 158, bar: 8, lead: 'xylo', dbl: 'clar', march: 1, nj: 1, ch: 'F F Bb F Dm Gm C7 C7 F A7 Dm Bb F C7 F F', mel: `
    C5 F5 A5 . F5 . C5 . | A5 . A5 Bb5 A5 . F5 . | D5 . F5 Bb5 . F5 D5 . | C5 . F5 . A5 - . . | D5 . F5 A5 . F5 D5 . | G5 . Bb5 . A5 G5 . . | E5 . G5 . Bb5 . G5 . | E5 - - . C5 D5 E5 . |
    F5 . C5 . F5 . A5 . | G5 . E5 . C#5 . E5 . | F5 . D5 . A4 . D5 . | F5 . D5 Bb4 D5 - . . | C5 F5 A5 C6 . A5 F5 . | G5 . E5 . C5 . E5 G5 | F5 . A5 . F5 . C5 . | F5 - - . . . . .` },
  usine3: { bpm: 126, bar: 8, lead: 'box', dbl: 'flute', nj: 1, ch: 'Em Em C C Am Am B7 B7 Em G C B7 Am C B7 Em', mel: `
    E5 . B4 . G5 . F#5 . | E5 - . . B4 - . . | C5 . G4 . E5 . D5 . | C5 - . . G4 - . . | A4 . C5 . E5 . A5 . | G5 . E5 . C5 - . . | B4 . D#5 . F#5 . A5 . | G5 . F#5 . D#5 - . . |
    B5 . G5 . E5 . G5 . | D6 . B5 . G5 - . . | E5 . G5 . C6 . B5 . | A5 . F#5 . B4 - . . | C6 . A5 . E5 . A5 . | G5 . E5 . C5 . E5 . | F#5 . A5 . D#5 . B4 . | E5 - - - . . . .` },
  usine4: { bpm: 150, bar: 8, lead: 'clar', dbl: 'xylo', march: 1, nj: 1, drive: 1, ch: 'Dm Dm Dm A7 Bb C Dm A7 Gm Dm Bb A7 Gm Bb A7 Dm', mel: `
    D5 D5 . D5 F5 . E5 D5 | A5 . F5 . D5 - . . | D5 D5 . D5 F5 . A5 F5 | E5 . C#5 . A4 - . . | Bb4 . D5 F5 . D5 Bb4 . | C5 . E5 G5 . E5 C5 . | D5 . F5 A5 . D6 . . | C#5 . E5 . A5 - . . |
    G5 G5 . Bb5 . G5 D5 . | F5 F5 . A5 . F5 D5 . | Bb5 . A5 G5 . F5 D5 . | E5 . C#5 . A4 . C#5 E5 | G5 . Bb5 . D6 . Bb5 . | A5 . F5 . D5 . F5 . | E5 . G5 . C#5 . E5 . | D5 - - . D5 . . .` },
  usine5: { bpm: 138, bar: 6, lead: 'flute', dbl: 'box', nj: 1, ch: 'C G Am F C Em F G Am Em F C Dm G C C', mel: `
    E5 - G5 C6 - G5 | D5 - G5 B5 - G5 | C5 - E5 A5 - E5 | F5 - A5 G5 F5 E5 | E5 - G5 C6 - E6 | D6 - B5 G5 - . | A5 - C6 B5 A5 F5 | G5 - - D5 - . |
    C6 - B5 A5 - E5 | G5 - B5 E5 - . | F5 - A5 C6 - A5 | G5 - E5 C5 - . | D5 - F5 A5 - D6 | B5 - G5 D5 - F5 | E5 - G5 C6 - G5 | C5 - - - . .` },
  usine6: { bpm: 104, bar: 8, lead: 'flute', dbl: 'clar', nj: 1, ch: 'Gm Gm Eb D7 Gm Cm D7 Gm Bb F Eb D7 Cm Gm D7 Gm', mel: `
    G4 - . D5 - . Bb4 . | A4 . Bb4 . G4 - - . | G5 - . Eb5 - . Bb4 . | A4 - F#4 . D4 - . . | G4 - . D5 - . G5 . | Eb5 . D5 . C5 - . . | F#5 - . D5 . A4 C5 . | Bb4 - - - G4 - . . |
    F5 - . D5 . Bb4 D5 . | C5 - . A4 . F4 A4 . | G5 - . Eb5 . G5 Bb5 . | A5 - F#5 . D5 - . . | C6 - . G5 . Eb5 G5 . | Bb5 - . G5 . D5 G5 . | A5 . F#5 . D5 . C5 . | G4 - - - . . . .` },
  bof: { bpm: 96, bar: 8, lead: 'clar', dbl: 'clar', nj: 1, ch: 'Cm Cm Cm Cm Fm Fm G7 G7 Cm Cm G# G# Fm G7 Cm G7', mel: `
    C5 - . C5 . . C5 . | Bb4 - . . . . . . | C5 - . C5 . . Eb5 . | D5 - . . . . . . | F5 - . F5 . . F5 . | Eb5 - . . . . . . | D5 - . D5 . . B4 . | G4 - - - . . . . |
    G5 - . G5 . . Eb5 . | C5 - . . . . . . | G#5 - . G5 . . Eb5 . | C5 - . . . . . . | F5 . Eb5 . D5 . C5 . | B4 - - . D5 - - . | C5 - - - - - . . | . . . . G4 . B4 .` },
  boss: { bpm: 172, bar: 8, lead: 'clar', dbl: 'xylo', march: 1, nj: 1, drive: 1, ch: 'Em Em C D Em Em Am B7 C D Em Em Am C B7 B7', mel: `
    E5 . E5 G5 . E5 B4 . | E5 . E5 G5 B5 - - . | C6 . B5 . G5 . E5 . | F#5 . A5 . D5 - - . | E5 . E5 G5 . E5 B4 . | G5 F#5 E5 . B5 - - . | A5 . C6 . B5 . A5 . | B5 . F#5 . D#5 - - . |
    G5 . . G5 A5 . G5 . | F#5 . . F#5 G5 . F#5 . | E5 . B5 . G5 . E5 . | B4 - - . E5 - - . | C6 . A5 . E5 . A5 . | G5 . E5 . C5 . E5 . | D#5 . F#5 . A5 . B5 . | B5 - - . B4 C#5 D#5 .` },
  boss2: { bpm: 184, bar: 8, lead: 'clar', dbl: 'clar', march: 1, nj: 1, drive: 1, ch: 'Cm Cm G# Bb Cm Fm G7 G7 G# Bb Cm Fm G# G7 Cm G7', mel: `
    C5 . Eb5 . G5 . C6 . | B5 . C6 . G5 - - . | G#5 . C6 . G#5 . Eb5 . | F5 . Bb5 . D5 - - . | C5 . Eb5 . G5 . Eb5 . | F5 . G#5 . C6 - - . | B5 . G5 . D5 . F5 . | G5 - - . D5 Eb5 F5 . |
    Eb5 . . Eb5 G#5 . G5 . | F5 . . F5 Bb5 . G#5 . | G5 . Eb5 . C5 . G5 . | G#5 . F5 . C5 - - . | C6 . Bb5 . G#5 . G5 . | F5 . D5 . B4 . D5 . | C5 . G4 . C5 . Eb5 . | G5 . B5 . D6 . B5 .` },
  win: { bpm: 168, bar: 8, lead: 'clar', dbl: 'xylo', march: 1, nj: 1, ch: 'C F G C Am F G G C F G Am F G C C', mel: `
    G4 . C5 . E5 . G5 . | A5 . . F5 A5 - - . | B5 . G5 . D5 . G5 . | C6 - - . G5 - - . | A5 . C6 . A5 . E5 . | F5 . A5 . F5 . C5 . | D5 E5 F5 . G5 . A5 . | B5 - - - . . G5 . |
    C6 . . G5 E5 . G5 . | A5 . C6 . A5 - - . | B5 . D6 . B5 . G5 . | C6 . B5 . A5 - - . | F5 . A5 . C6 . A5 . | G5 . B5 . D6 . B5 . | C6 . G5 . E5 . G5 . | C6 - - - - - . .` },
};
for (const k in SONGS) { const s = SONGS[k]; s.ch = s.ch.split(' ').map(chord); s.m = s.mel.replace(/\|/g, ' ').trim().split(/\s+/); s.len = s.m.length; }

const env = (t, a, d, v, dest) => { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); g.connect(dest); return g; };
const osc = (type, f, t, d, dest, det = 0) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = Math.min(f, 15000); o.detune.value = det; o.connect(dest); o.start(t); o.stop(t + d + .05); return o; };
const filt = (type, f, q, dest) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(dest); return b; };
const noise = (t, d, dest) => { const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.connect(dest); n.start(t, Math.random() * .5); n.stop(t + d + .02); return n; };

const INST = {
  box(f, t, d, v, out) { const g = env(t, .003, 1.1, v * .5, out); osc('sine', f * 2, t, 1.1, g); const h = env(t, .002, .25, v * .16, out); osc('sine', f * 6.02, t, .3, h); },
  xylo(f, t, d, v, out) { const g = env(t, .002, .3, v * .8, out); osc('sine', f * 2, t, .3, g); const h = env(t, .001, .07, v * .4, out); osc('triangle', f * 8, t, .1, h); },
  clar(f, t, d, v, out) { const l = filt('lowpass', 1500, .8, out), g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .32, t + .025); g.gain.setValueAtTime(v * .27, t + Math.max(.03, d - .05)); g.gain.linearRampToValueAtTime(.0001, t + d + .03); g.connect(l); osc('square', f, t, d + .05, g); osc('square', f, t, d + .05, g, 7); },
  flute(f, t, d, v, out) { const g = ctx.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v * .5, t + .06); g.gain.setValueAtTime(v * .42, t + Math.max(.07, d - .06)); g.gain.linearRampToValueAtTime(.0001, t + d + .08); g.connect(out); const o = osc('sine', f, t, d + .1, g), l = ctx.createOscillator(), a = ctx.createGain(); l.frequency.value = 5.2; a.gain.value = f * .006; l.connect(a); a.connect(o.frequency); l.start(t); l.stop(t + d + .1); const h = env(t, .05, d + .05, v * .1, out); osc('triangle', f * 2, t, d + .1, h); },
};
const pizz = (f, t, v) => { const g = env(t, .004, .19, v, filt('lowpass', 1300, 1, music)); osc('sawtooth', f, t, .22, g); };
const tuba = (f, t, d, v) => { const g = env(t, .012, d, v, filt('lowpass', 520, 1.2, music)); osc('triangle', f, t, d, g); osc('sawtooth', f, t, d, g).detune.value = -5; };
const jingle = (t, v) => { if (song?.nj) v *= .35; noise(t, .06, filt('highpass', 7800, 2, env(t, .002, .065, v, music))); };
const drum = (t, v) => { const g = env(t, .002, .12, v, music), o = osc('sine', 150, t, .14, g); o.frequency.exponentialRampToValueAtTime(48, t + .1); };
const snare = (t, v) => noise(t, .09, filt('bandpass', 2300, .7, env(t, .002, .09, v, music)));

function tick() {
  if (!ctx || ctx.state !== 'running') return;
  if (tNext < ctx.currentTime) tNext = ctx.currentTime + .06;
  while (tNext < ctx.currentTime + .22) {
    if (next && (!song || step % song.bar === 0)) { song = next; next = null; step = 0; }
    if (!song) return;
    const s = song, e = 60 / s.bpm / 2, i = step % s.len, bar = i / s.bar | 0, b = i % s.bar, c = s.ch[bar % s.ch.length], loop = step / s.len | 0, t = tNext, soft = s.soft ? .75 : 1;
    const tok = s.m[i];
    if (tok !== '.' && tok !== '-') { let n = 1; while (i + n < s.len && s.m[i + n] === '-') n++; const f = hz(midi(tok)), d = e * n * .92; INST[s.lead](f, t, d, .34 * soft, music); if (loop % 2 || s === SONGS.win) INST[s.dbl](f * (s.dbl === 'clar' ? .5 : 1), t, d, .17, music); }
    const root = 36 + c.r + (c.r > 7 ? -12 : 0);
    if (s.bar === 8) {
      if (b === 0) tuba(hz(root + 12), t, .24, .5); if (b === 4) tuba(hz(root + 7 + (root + 19 > 50 ? -0 : 0)), t, .22, .42);
      if (b % 4 === 2) c.n.forEach(n => pizz(hz(60 + (c.r + n) % 12), t, .085)); if (b % 2 === 0) jingle(t, b % 4 === 2 ? .15 : .08); else jingle(t, .045);
      if (s.drive && b % 2 === 0) { tuba(hz(root + 12), t, .1, .3); if (b === 6) drum(t, .3); }
      if (s.march) { if (b % 4 === 0) drum(t, .42); if (b % 4 === 2 || b === 7) snare(t, .13); } else if (b === 0) drum(t, .25);
    } else {
      if (b === 0) tuba(hz(root + 12), t, .3, .42 * soft); if (b === 2 || b === 4) c.n.forEach(n => pizz(hz(60 + (c.r + n) % 12), t, .07 * soft)); if (b % 2 === 0) jingle(t, b ? .07 : .12);
      if (s.soft) INST.box(hz(60 + (c.r + c.n[[0, 1, 2, 1, 2, 1][b]]) % 12), t, .3, .1, music);
    }
    step++; tNext += e;
  }
}

function boot() {
  const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
  ctx = new A();
  const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = muted ? 0 : .85; master.connect(comp);
  music = ctx.createGain(); music.gain.value = .55; music.connect(master); sfx = ctx.createGain(); sfx.gain.value = .8; sfx.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const L = ctx.sampleRate * 1.3 | 0, ir = ctx.createBuffer(2, L, ctx.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < L; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); }
  rev = ctx.createConvolver(); rev.buffer = ir; const w = ctx.createGain(); w.gain.value = .22; music.connect(rev); sfx.connect(rev); rev.connect(w); w.connect(master);
  timer = setInterval(tick, 50);
}
const go = fn => (...a) => { if (ctx && ctx.state === 'running' && !muted) fn(ctx.currentTime + .005, ...a); };
const seq = (inst, notes, gap, v) => t => notes.forEach((n, i) => INST[inst](hz(midi(n)), t + i * gap, gap * 1.4, v, sfx));

export const actx = () => { if (!ctx) boot(); return ctx; };
export const audio = {
  out: () => master,
  start() { if (!ctx) boot(); if (ctx && ctx.state !== 'running') ctx.resume().catch(() => { }); },
  suspend() { ctx?.suspend().catch(() => { }); }, resume() { ctx?.resume().catch(() => { }); },
  play(name) { if (SONGS[name] && SONGS[name] !== song) { next = SONGS[name]; if (!song) step = 0; } else next = null; },
  duck(v) { if (ctx) music.gain.setTargetAtTime(.55 * v, ctx.currentTime, .15); },
  get muted() { return muted; }, set muted(v) { muted = v; if (ctx) master.gain.setTargetAtTime(v ? 0 : .85, ctx.currentTime, .03); },
  jump: go(t => { const g = env(t, .005, .16, .3, sfx), o = osc('triangle', 330, t, .18, g); o.frequency.exponentialRampToValueAtTime(760, t + .13); }),
  prout: go(t => { // le fameux double saut
    const d = .24 + Math.random() * .22, f = 78 + Math.random() * 60, l = filt('lowpass', 900, 5, env(t, .008, d, .75, sfx)), o = osc('sawtooth', f, t, d, l); l.frequency.setValueAtTime(1100, t); l.frequency.exponentialRampToValueAtTime(280, t + d);
    for (let i = 0; i < 12; i++) o.frequency.setValueAtTime(f * (1 + (Math.random() - .45) * .5) * (1 + i * .025), t + i * d / 12); noise(t, d, filt('bandpass', 420, 2, env(t, .01, d * .9, .3, sfx)));
  }),
  land: go((t, v = 1) => { noise(t, .06, filt('lowpass', 500, 1, env(t, .002, .07, .28 * v, sfx))); }),
  step: go(t => { noise(t, .025, filt('bandpass', 1500 + Math.random() * 700, 2, env(t, .001, .03, .09, sfx))); }),
  candy: go((t, i = 0) => { const n = [76, 79, 81, 84, 86, 88][i % 6]; INST.box(hz(n), t, .2, .45, sfx); }),
  poop: go(t => { seq('box', ['G4', 'B4', 'D5', 'G5', 'B5', 'D6'], .07, .6)(t + .12); seq('clar', ['G4', 'D5', 'G5'], .14, .45)(t + .12); }),
  key: go(t => seq('box', ['E5', 'A5', 'C#6', 'E6'], .09, .7)(t)),
  good: go(t => seq('xylo', ['C5', 'E5', 'G5', 'C6'], .08, .6)(t)),
  bad: go(t => { [0, .16].forEach((q, i) => { const g = env(t + q, .01, .2, .3, sfx), o = osc('square', i ? 150 : 200, t + q, .22, filt('lowpass', 700, 2, g)); o.frequency.linearRampToValueAtTime(i ? 105 : 160, t + q + .2); }); }),
  boing: go(t => { const g = env(t, .005, .4, .4, sfx), o = osc('sine', 170, t, .42, g); for (let i = 0; i < 9; i++) o.frequency.linearRampToValueAtTime(170 + (i % 2 ? 330 : 60) * (1 - i / 11) + i * 22, t + i * .045); }),
  pop: go(t => { const g = env(t, .002, .1, .5, sfx), o = osc('sine', 620, t, .12, g); o.frequency.exponentialRampToValueAtTime(130, t + .09); noise(t, .16, filt('highpass', 2500, 1, env(t, .002, .18, .22, sfx))); }),
  door: go(t => { for (let i = 0; i < 7; i++) { const g = env(t + i * .07, .005, .06, .12, filt('bandpass', 700 + i * 90, 6, sfx)); osc('sawtooth', 90 + i * 9, t + i * .07, .07, g); } seq('box', ['G4', 'C5', 'E5', 'G5'], .1, .5)(t + .25); }),
  chest: go(t => { drumS(t); seq('box', ['D5', 'G5', 'B5'], .1, .5)(t + .2); }),
  blip: go((t, p = 1) => { const g = env(t, .004, .055, .13, sfx); osc('square', (300 + Math.random() * 150) * p, t, .06, filt('lowpass', 1600, 1, g)); }),
  bell: go((t, i) => { const n = [67, 71, 74, 79][i]; INST.box(hz(n), t, .5, .95, sfx); INST.xylo(hz(n), t, .3, .4, sfx); }),
  tap: go(t => { const g = env(t, .002, .05, .25, sfx); osc('triangle', 880, t, .05, g); }),
  tchou: go(t => { [0, .22].forEach((q, i) => [466, 587, 698].forEach(f => { const g = env(t + q, .02, i ? .35 : .14, .07, sfx); osc('square', f, t + q, i ? .36 : .15, filt('lowpass', 1500, 1, g)); })); }),
  squeak: go(t => { const g = env(t, .004, .14, .25, sfx), o = osc('sine', 1500, t, .16, g); o.frequency.exponentialRampToValueAtTime(2500, t + .06); o.frequency.exponentialRampToValueAtTime(1200, t + .14); }),
  magic: go(t => { for (let i = 0; i < 30; i++) INST.box(hz(60 + [0, 4, 7, 11, 14][i % 5] + (i / 5 | 0) * 4), t + i * .09, .3, .25 + i * .01, sfx); }),
  note: go((t, n, v = .8) => { INST.box(hz(n), t, .6, v, sfx); INST.xylo(hz(n - 12), t, .3, v * .3, sfx); }),
  toss: go(t => noise(t, .16, filt('bandpass', 1100, 1.5, env(t, .02, .15, .35, sfx)))),
  splat: go(t => { noise(t, .14, filt('lowpass', 1500, 1, env(t, .002, .15, .6, sfx))); }),
  plouf: go(t => { const g = env(t, .005, .25, .45, sfx), o = osc('sine', 700, t, .28, g); o.frequency.exponentialRampToValueAtTime(140, t + .1); o.frequency.exponentialRampToValueAtTime(420, t + .22); noise(t + .05, .3, filt('bandpass', 1400, .8, env(t + .05, .01, .3, .3, sfx))); }),
  whoosh: go(t => { const f = filt('bandpass', 500, 1.2, env(t, .1, .5, .4, sfx)); f.frequency.linearRampToValueAtTime(2200, t + .35); noise(t, .6, f); }),
  zap: go(t => { const g = env(t, .002, .25, .25, sfx), o = osc('sawtooth', 900, t, .26, g); for (let i = 0; i < 8; i++) o.frequency.setValueAtTime(300 + Math.random() * 1400, t + i * .03); }),
  smash: go(t => { noise(t, .7, filt('highpass', 1800, 1, env(t, .002, .75, .8, sfx))); for (let i = 0; i < 18; i++) INST.box(hz(84 + Math.random() * 26), t + Math.random() * .5, .2, .4, sfx); drumS(t); }),
};
function drumS(t) { const g = env(t, .002, .25, .7, sfx), o = osc('sine', 170, t, .28, g); o.frequency.exponentialRampToValueAtTime(45, t + .2); }

// Lecture à voix haute des énigmes (voix française du téléphone, si elle existe).
let voice; const synth = window.speechSynthesis;
const pick = () => { voice = synth?.getVoices().find(v => /^fr/i.test(v.lang)); }; if (synth) { pick(); synth.addEventListener?.('voiceschanged', pick); }
export const canRead = !!synth;
export function read(txt) { txt = String(txt); if (!synth || muted) return; synth.cancel(); const u = new SpeechSynthesisUtterance(txt.replace(/\*/g, '')); u.lang = 'fr-FR'; if (voice) u.voice = voice; u.rate = .95; u.pitch = 1.15; u.onend = u.onerror = () => audio.duck(1); audio.duck(.35); synth.speak(u); }
export function hush() { synth?.cancel(); audio.duck(1); }
