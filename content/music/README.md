# Music of the Dreamlands

## Celephais · The fruit on the quay

D Mixolydian (D E F♯ G A B C), 6/8, dotted quarter = 96. In the first
32 bars flute and plucked strings exchange an eight-bar call and answer
twice. For the next 16 the ship rises and the harp plays three pairs
against the two beats. In bar 48 (58.84 s) the drums stop and D hangs
over B♭maj7(♯11). The dance returns for 24 bars and the last A leads
back into the first D.

## Sentinels · The hands above the cloud

Thirty bars of 3/4, quarter = 60, with no audible pulse. The pitch centre
is G1, with no melodic scale. Three swells of two organ pedals beat
against each other at offsets of +6, −4 and +9 cents. The bed carries
the pedals, rhythm carries the three distant strikes, and melody carries
only wind. Quiet overtones between 140 and 420 Hz keep it audible on laptop speakers; the narrator’s range above that stays thin.

## The nine later themes

Each grew from one sentence of Lovecraft and has one structural idea that carries it. `chart` in every score
is its harmony bar by bar. `modes` is the scale of each section. `intended` names the only seconds and sevenths
that may stand. `python -m tools.music.check <theme>` compares all three with the notes. No theme before the
last one closes with a dominant cadence. That one belongs to the sunset city.

| Score | Sentence | Key and pulse | Motif | Length |
| --- | --- | --- | --- | --- |
| `enchanted_wood` | “heard behind him the frightened fluttering of some of the more timid zoogs” | E Aeolian, 7/8 | B–A–F♯–**G**, E–F♯–**B** | 120.0 s |
| `ulthar_skai` | “sweet bells pealed in the temple tower above, and the first star winked softly” | F major without a dominant, 3/4 | C–A, B♭–A–F, **G** | 115.4 s |
| `black_ports` | “Those three banks of oars moved too briskly and accurately and vigorously to be comfortable” | E Phrygian, 5/4 | E–F–E–B–D, C–B–A | 116.7 s |
| `thran_oukranos` | “whether that music be the song of the god or the chant of the cryptical priests” | E♭ major, Lydian on the terraces, 12/8 | E♭–F–G–B♭, **C**–B♭–G | 120.0 s |
| `lost_cities` | “the shadows that descended from the gibbous moon into the lake” | A Aeolian, sarabande in 3/4 | A–**C**–B, **E**–D | 139.4 s |
| `north` | “the clang of a strange bell shivered over the onyx city, answered each time by a peal of mystic music” | C Aeolian, D♭ in Leng, 4/4 | G–C, E♭–D–C, **F**–E♭, **D** | 120.0 s |
| `underworld` | “nothing anywhere but blackness and horror and silence and bones” | F minor falling by whole tones, 6/4 | A♭–G–F–C | 113.7 s |
| `kadath_void` | “Three times pealed that frightful brazen scream”, and “the thin, monotonous whine of accursed flutes” | D without a third, 4/4 | D–A–**A**, D–A–**E**, D–A–**G** | 123.6 s |
| `sunset_city` | “only the sum of what you have seen and loved in youth” | D major, 4/4 | all of the above | 140.0 s |

### Enchanted Wood · The fluttering behind

The clarinet walks and stands still; a shiver of tremolo strings or pan flute begins when it stops, always from the
other side. There is no woodblock, hand drum or struck flutter: in play they sounded like building work. The council in the tree has the same walk upside down in G (bars 21–36). At the ringed slab the walk
comes at half pace two octaves lower over F, then one bar in which nobody breathes (44). On the way back the
fluttering is in front. The walker leaves out his last note and a follower plays it.
Remembered: the stumble A–F♯–G, and the hands that stop a moment too late.
Weakness: the first tune is heard twice in full before anything changes.
Intended: B over C where the walk meets new harmony (7, 15, 47).

### Ulthar and the Skai · Lights floating up one by one

Two bells, then a recorder that walks down the hill between them. The oboe brings the caravan and the boy’s
prayer in D minor; the prayer breaks off on E and the cats answer with silence, a purr in the basses and four
bars of pizzicato, two abreast. The horn takes the evening hymn home with the caravan as its descant.
Remembered: the falling third of the two bells, which opens and closes everything.
Weakness: it is the most conventional of the nine; its charm depends on the bells and the paws.
Intended: A passing over B♭ (4, 40).

### Black ports · Three banks of oars

Three rowing layers without one random number: no stroke is early, late or louder. Everything human above
them is played by hand. The bassoon’s tune hitches on F and comes back to its berth on E. In the taverns the
accordion sings a little too loudly with its back to the harbour while the oars go on below. The ruby is F over
an E that never moves. At the end the tune reaches its hitch, and all oars stop together. Nobody comes ashore.
Remembered: the machine under the song, and its sudden end.
Weakness: forty bars of one ostinato are meant to be uneasy and may simply tire in a long stay.
Intended: F against E throughout; B across C on the third step of the tune.

### Oukranos, Kiran, Thran · God or priests

The harp is the river. The god’s song climbs out of it in one long step (horn, 3–10). The priests know two notes
and how long to hold them (choir, 11–14). The terraces rise E♭, F, G, A♭, each begun where the last ended, until
the glockenspiel finds the spires. Then the song and the chant sound at once and fit, which is the text’s answer.
Remembered: the rise E♭–F–G–B♭ to the high C, a tune one can sing on a boat.
Weakness: the broadest and the least strange.

### Lost cities · The feast and its reflection

Every step of the sarabande has its opposite across the note C. The first half is the feast: oboe and lute, then
drum and flute, then everybody in the thousandth year. B♭ comes over it like mist, two revellers try the step
in the wrong key, the feet go on for two bars, and the lake closes. Then the clarinet plays the dance upside down
with the accompaniment above it and no bass at all, and at last the oboe dances with its own image.
Remembered: the long second beat, and the moment when the floor is gone.
Weakness: that the second half is an exact mirror will be felt by few and known by fewer.

### The North · The bell and its three answers

A sour bell (a second one 31 cents flat inside it) and after each stroke one answer: horns, viols, voices. At the
fourth the city stands still until it dies. From over the grey peaks comes a phrase of five beats against crotala
in seven, five times the same. Then all three answers together, which fit because they are one harmony. The bell
again. This once, nothing answers.
Remembered: waiting for the answer.
Weakness: the choir of FluidR3 is a soft pad and cannot chant words.
Intended: C against D♭ in the pipes of Leng (16–22).

### Underworld and moon · Nothing anywhere

A lament over a ground of four falling steps. Each fall begins a whole tone below the last; after six the ground
has come down an octave and stands where it began, with its upper octave faded in on the way. The loop therefore
never stops descending. Cello, ivory flute (11 cents flat, with a second flute 17 cents sharp), bassoon among bones,
a fall in which the tune is lost, cello and flute together, and the way out.
Remembered: A♭–G–F–C, and that one never lands.
Weakness: seven modulations in two minutes blur the tune for a first listener.

### Kadath and the void · Three blasts and an empty throne

No voice anywhere sounds the third above D: the seat between E and G stays empty. Three blasts leap a fifth, a
ninth and an eleventh, with nothing after each. The horn climbs the stair, the choir sings the song of the stars, lovelier
and farther out with each leap. Then two flutes 38 cents apart whine in fives, a drum in sevens underneath, the
trumpet tries its call twice and breaks off, and it is all cut off in the middle of a bar.
Remembered: three calls, three silences; the whine.
Weakness: the drums are felt more than heard on small speakers.
Intended: B against C in the flutes (25–32).

### The sunset city · The sum of what was seen and loved

A child at the piano begins the tune of Celephaïs and cannot finish it. Then every theme passes in D major:
Oukranos (5), the horns of Inganok (9), the walk in the wood, arriving (13), the bells of Ulthar (15), the feast with its
image in the cello (17), the oars without their hitch (21), the endless fall played backward so that it rises (23), and the
three blasts with the third in the empty seat (27). Celephaïs is played whole (29) and goes on to the first true
cadence of the world, C♯ to D (35–36). The two organ heads of the Sentinels slide into tune, and the music box stays.
Remembered: the tune one already knew, and that it ends.
Weakness: without having walked the other regions one hears a pleasant medley.

## Render and playback

From the project root with Python 3.12, NumPy, ffmpeg and the local Dreamlands FluidSynth installation:

```sh
python -m tools.music.check north sunset_city
tools/heavy.sh python -m tools.music.render north
```

Each folder in `build/music/` receives three stereo stems at 48 kHz and a mix for listening. The stems are
copied by hand to `content/masters/music/<theme>`, which the bake copies back. All three start on one sample
and loop over their whole decoded length. During speech melody and rhythm are pulled down first and the bed ducks too.
In a score, `D4:2 E4 r:1 |` is D for two beats, E for two, a rest of one; a bar line in the wrong place is an error.

All scores are original. FluidSynth renders Frank Wen’s
`FluidR3_GM.sf2` under the [MIT licence](FluidR3-LICENSE.txt).
