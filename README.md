# Trance generator

A late-90s trance generator that runs in your browser. Press play and it writes a new track, with its own key, chords, melody and arrangement, then performs it live. Tracks run 4 to 10 minutes and take their time: long intros, a breakdown, a slow build and a proper anthem.

![The player partway through the anthem of a six-minute euphoric track](docs/player.png)

**[Play it now](https://d3isui.github.io/trance-generator/)**, or **[read the guide](GUIDE.md)** for everything it can do.

## What it does

- **Writes whole tracks.** Eight moods, from Balearic sunset at 126 BPM to hard trance at 150, each with its own scales, basslines, leads and kits.
- **Plays forever.** Leave Continuous mix on and each track runs straight into a new one.
- **Remembers everything in a short code.** `E139-14-I2GMTO` is a complete track. The same code gives the same tune in anyone's browser.
- **Has over 750 sounds built in.** They take turns, so tracks keep changing. A track uses about 16 of them and downloads only those.
- **Uses your samples too.** Drop in one-shots, loops, vocals or whole folders, named or not. It works out what each one is, cleans it up, then retimes and retunes it to fit the track.
- **Lets you shape any sound.** Pitch, length, tone, drive, lo-fi, reverb, echo and more, while the track plays.

Your samples stay in your browser and are never uploaded.

## Run it yourself

The easiest way is the [live version](https://d3isui.github.io/trance-generator/). To run your own copy, you need a small local web server, because the page loads its sounds as separate files. Python has one built in:

```sh
git clone https://github.com/d3isui/trance-generator.git
cd trance-generator
python3 -m http.server 8000
```

Then open <http://localhost:8000>. There is nothing to install or build. The download is about 65 MB, nearly all of it sounds.

If you open `index.html` straight from disk it still plays, but only with its synths, because browsers block the sound files.

## A closer look

Shape any sound in the track that's playing, or browse the built-in library:

![The shaping sliders open on a choir pad, beside the built-in library](docs/shaping.png)

Add a mixed bag of your own files and see where each one ended up. Here `untitled 7` was recognised as a kick, and a 126 BPM break was retimed to 140:

![Eight added samples, sorted by type and at work in a track](docs/your-samples.png)

It works at phone size too:

<img src="docs/phone.png" width="300" alt="The player at phone size, during a build">

## How it's made

One page of plain JavaScript on the Web Audio API, with no libraries. The composer picks a mood, key, chords and motif from the track code, then lays out the sections. Synths and samples are played and mixed live, so every track is performed as you listen.

| Path | What's there |
| --- | --- |
| `index.html` | The finished page |
| `src/` | The source, one file per job |
| `build.js` | Joins `src/` into `index.html`: `node build.js` |
| `samples/` | The core drum kit, piano and effects |
| `lib/` | The rest of the built-in library, and where every sound came from |

## Credits and licence

The code is under the [MIT License](LICENSE).

The sounds are not covered by it. They come from public-domain and openly licensed collections by many generous people, and each keeps its own licence. [CREDITS.md](CREDITS.md) names them all, and [lib/SOURCES.csv](lib/SOURCES.csv) traces every recording to its author and original file.
