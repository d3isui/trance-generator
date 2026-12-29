# Guide

Everything the trance generator does and how to use it. For a quick overview, see the [README](README.md).

**Contents**

- [Getting it running](#getting-it-running)
- [Your first track](#your-first-track)
- [The player](#the-player)
- [Choosing what comes next](#choosing-what-comes-next)
- [The mixer](#the-mixer)
- [Track codes and the crate](#track-codes-and-the-crate)
- [The sounds in a track](#the-sounds-in-a-track)
- [Shaping a sound](#shaping-a-sound)
- [The built-in library](#the-built-in-library)
- [Adding your own samples](#adding-your-own-samples)
- [Keyboard shortcuts](#keyboard-shortcuts)
- [What gets saved, and where](#what-gets-saved-and-where)
- [If something isn't working](#if-something-isnt-working)
- [Changing the code](#changing-the-code)

## Getting it running

Open the [live version](https://d3isui.github.io/trance-generator/). There's nothing to install.

To run your own copy instead, you need a web server, because the page loads its sounds as separate files and browsers block those from disk. Any server will do. With Python:

```sh
git clone https://github.com/d3isui/trance-generator.git
cd trance-generator
python3 -m http.server 8000
```

Open <http://localhost:8000>. On Windows, use `py -m http.server 8000`. With Node, use `npx serve` and open the address it prints.

To put it on the web, upload `index.html`, `lib/` and `samples/` to any static host. There is no server code.

You need a current browser with sound. It has been tested in Chrome, at desktop and phone sizes.

## Your first track

1. Press the round **Play** button. The first track takes a moment while its sounds load.
2. Let it run. The opening is meant to be sparse, and the anthem is worth the wait.
3. Press **New track** when you want another.

That's all you need. Everything below is for steering it.

## The player

![The player, with the timeline and arrangement notes below it](docs/player.png)

The top panel shows the artist, title and mix name, then the key, tempo, length, mood and lead style. On the right are the current section, the bar number and the time.

| Control | What it does |
| --- | --- |
| **Play / Pause** | Starts the track, or pauses it where it is |
| **New track** | Writes another track using your current settings. If music is playing, the new one starts playing too |
| **Continuous mix** | On: when a track ends, a new one follows straight on. Off: playback stops at the end |
| **Volume** | Overall loudness |

### The timeline

Each block is eight bars, and taller blocks have more energy. Click anywhere to jump there. The line below lists the chords, and the one after says how this arrangement unfolds, such as "riff teased before the breakdown".

| Section | What to expect |
| --- | --- |
| **Intro** | Drums or atmosphere, with parts arriving one at a time |
| **Groove** | Beat and bassline locked in, often with hints of the riff |
| **Lift** | More layers and more push |
| **Breakdown** | The drums drop away, leaving pads and melody |
| **Build** | Tension rises towards the drop |
| **Anthem** | Everything at once, with the lead on top |
| **Afterburn** | The groove carries on after the anthem |
| **Outro** | Parts leave until only the rhythm is left |

Not every track has every section, and many have two breakdowns and two anthems.

## Choosing what comes next

![The settings, mixer and track code panels](docs/panels.png)

The **Next track** panel sets up the next track. It doesn't change the one playing. Pick your settings, then press **Generate with these settings** to hear the result right away. New track and Continuous mix use the same settings.

### Mood

| Mood | Tempo | Character |
| --- | --- | --- |
| **Surprise me** | Varies | Any mood below |
| **Euphoric** | 136–140 | Minor key, supersaw riffs, big anthems |
| **Uplifting** | 138–141 | Major key, bright supersaws and piano breakdowns |
| **Dreamy** | 132–137 | Piano and plucks, softer drums, lots of space |
| **Balearic sunset** | 126–130 | Warm major chords, bongos, a gentle swing |
| **Progressive** | 128–132 | Deep, patient and hypnotic, led by plucks |
| **Dark and acid** | 138–142 | Minor key, squelching acid lines, harder kicks |
| **Goa** | 142–146 | Exotic scale, rolling bass, tabla and acid |
| **Hard trance** | 145–150 | Hard kicks, stabs and driving ride cymbals |

### Length

**Any**, or a target from 4 to 10 minutes. Tracks end on a full musical phrase, so the real length lands close to the number rather than exactly on it.

### Tempo

Each mood picks its own tempo. To choose one yourself, move the slider (124 to 152 BPM). That also ticks **Lock tempo**, which keeps your tempo for every new track. Untick it to hand the choice back to the mood.

## The mixer

Seven faders change the balance live, and **M** mutes a part:

- **Drums**
- **Bass**
- **Pads**
- **Arp and acid**
- **Lead**
- **Sparkle and FX**: bells, sweeps, risers and impacts
- **Loops and vocals**

Muting is a good way to hear how a track is put together. Your settings stay in place for later tracks, so if something seems to be missing, look for a muted part.

## Track codes and the crate

Every track has a code, such as `E139-14-I2GMTO`. **Copy** it to share the track, or paste one in and press **Load**.

| Part | Meaning |
| --- | --- |
| `E` | Mood: **E**uphoric, **U**plifting, **D**reamy, **B**alearic, **P**rogressive, dar**K**, **G**oa, **H**ard |
| `139` | Tempo in BPM |
| `14` | Target length in half minutes, so 14 is 7 minutes |
| `I2GMTO` | The seed that every musical choice grows from |

The code holds the tune, the arrangement and the choice of built-in sounds. It doesn't hold your own samples, shaped sounds, swaps or mixer settings, because those live in your browser. Someone who loads your code hears the track as it was first written.

The **Crate** lists your last 12 tracks. Click one to bring it back, with the same samples it used before.

## The sounds in a track

**In this track** lists every sample in the current track, where it plays and what was done to it.

- Press the small **play** button to hear a sound alone.
- Press the **sliders** button to [shape it](#shaping-a-sound).
- Press **Swap samples** for a different set of sounds under the same tune. Press again for another.
- Your own samples are marked **yours**.

### Automatic variation

A sound can appear in many tracks, so each track reshapes the built-in ones slightly. A line such as "This track: darker, driven" tells you what changed. **Let each track reshape the built-in sounds** sets how much:

- **Off**: every sound plays as recorded.
- **A little**: subtle changes. This is the starting setting.
- **A lot**: bolder changes, and now and then a sound played backwards.

These changes follow from the track code, so a code sounds the same each time while this setting is the same. Your own samples are never changed this way.

## Shaping a sound

![The shaping sliders open on a choir pad](docs/shaping.png)

Press the sliders button beside any sound, here or in the library. For your own samples in the library, use the arrow at the end of the row.

Changes are heard in the running track within moments. If nothing is playing, you hear the sound when you let go of a slider.

| Slider | What it does |
| --- | --- |
| **Pitch** | Moves drums and effects in semitones, up to an octave either way. Notes, basses, melodic loops and sung vocals move in whole octaves so they stay in key |
| **Length** | Shortens the sound, down to a quick blip |
| **Soft start** | Fades the beginning in, turning a sharp hit into a swell |
| **Tone** | Left is darker, right is brighter |
| **Drive** | Adds warmth, then grit, then distortion |
| **Lo-fi** | Reduces quality on purpose, like an early sampler |
| **Reverb** | Puts the sound in a bigger space |
| **Echo** | Adds repeats in time with the track |
| **Level** | Makes it quieter or louder |

Some sounds also have **Play it backwards**. A slider only appears where it makes sense, so a riser has no Length and a kick has no Soft start. Volume is evened out as you go, so more Drive changes the character rather than just making it louder.

**Quick starts.** Dark, Bright, Crunchy, Lo-fi, Distant, Echoing and Short each set a ready-made shape to adjust. **Surprise me** rolls a random one.

**Comparing and undoing**

- **Play** previews your version, and **As recorded** previews the original.
- **Back to automatic** drops your shape, and tracks go back to varying the sound themselves. For your own samples, or with variation off, the button is called **Clear my shape**.
- **Clear my shaped sounds**, below the list, resets all of them.

Your shape is kept, and is used in every track that plays that sound. An instrument recorded as several notes is shaped as one.

## The built-in library

Choose **Built-in** in the Library panel to browse all 764 sounds.

- **Filter** by Drums, Loops, Notes, Vocals or Effects, or **search** by name.
- **Preview** any sound with its play button. The line below its name shows the maker.
- **Switch off** sounds you don't like, and tracks stop choosing them.
- **Turn all off** leaves the core drum kit and the synths. **Turn all on** brings everything back.
- **Show 40 more** extends a long list.

Sounds are only downloaded when a track or preview needs them, usually 1 to 2 MB per track.

## Adding your own samples

![Eight added samples, sorted by type and at work in a track](docs/your-samples.png)

Press **Add files** or **Add a folder**, or drop files, folders or a zip anywhere on the page. Messy names are fine. The files stay in your browser and are never uploaded.

**Formats:** WAV, AIFF, MP3, FLAC, OGG, Opus, M4A, AAC, WebM and zip files of these. A few formats depend on your browser.
**Limits:** 150 MB and 15 minutes per file. Duplicates, silent files and files too short to use are skipped, and the page tells you when that happens.

### What happens to each file

1. **It listens.** It works out whether the file is a kick, a vocal, a melodic loop and so on, and finds the tempo, key or note.
2. **It cleans up.** It trims silence, restores clipped peaks, lifts very quiet recordings, reduces background noise and fixes channel faults. Each fix is listed beside the sound.
3. **It splits or picks.** A file with several separate hits can become several sounds. From a long recording it takes the best part.
4. **It fits.** Loops are retimed to the track's tempo, melodic material is moved into key, single notes become playable instruments, and drum loops lose the lows that would fight the kick.

### Where each type is used

| Type | Where it plays |
| --- | --- |
| Kick, clap or snare, hats, ride, percussion | The drum pattern |
| Crash | Section openings |
| Drum loop | Layered with the drums |
| Melodic loop | The run-up to the main melody, the start of a breakdown, the afterburn and into the outro |
| Instrument note | Lead melody, breakdown melody, arpeggio or pads, depending on the sound |
| Bass note | The bassline |
| Chord stab | Chord stabs |
| Vocal | The breakdown and anthem |
| Background | Under the intro and breakdown |
| Riser or fill | Before a drop |
| Impact or fall | On the drop |

### How often yours are used

Once you've added something, three buttons appear beside Add files:

- **Mine first**: your sounds go wherever they fit, and built-in ones fill the gaps. If you've added only a few melodic sounds, they still take turns with the built-in ones, so tracks don't all share a lead.
- **Blend**: about half and half.
- **Built-in only**: rests your library without removing it.

The sounds you've heard least recently get priority, so a big library works its way round. A track features about two of your melodic ideas at most, to keep it from getting crowded. Sounds that would clash with the key or tempo wait for a track that suits them.

### Correcting and controlling a sound

Choose **Yours** in the Library panel, then press the arrow at the end of a row:

- **Type**: change it if the guess is wrong. "Best guess, check the type" marks the ones it wasn't sure about.
- **Tempo** for loops, **Key** for melodic loops and **Note** for instrument and bass notes: correct what it heard.
- **Use in every track**: puts the sound in every track where it can fit.
- **Remove**: deletes it from this browser. Your original file isn't touched.

The switch on each row rests a sound without removing it. **Remove all** empties your library after a second press to confirm. The [shaping sliders](#shaping-a-sound) are here too.

### Getting better results

- **Name files if you can.** Words like `kick` or `vocal`, tempos like `128bpm`, and keys or notes like `Am` or `C3` are all read as hints.
- **Name multisampled instruments by note**, such as `Strings C3.wav` and `Strings C4.wav`. They are joined into one instrument that sounds natural over a wider range.
- **Record notes clean and on their own.** One clear note is enough to play a whole melody.
- **Trim loops to whole bars** where possible.

## Keyboard shortcuts

| Key | What it does |
| --- | --- |
| **Space** | Play or pause |
| **N** | New track |
| **← →** | Jump eight bars, once the timeline is selected |
| **Home** | Back to the start, once the timeline is selected |

Space and N work when no button or text box is selected. If they don't respond, click an empty part of the page first.

## What gets saved, and where

Your settings, mixer, crate, shaped sounds and samples are all saved in this browser, at this address. That means:

- They're still there when you come back, but not in another browser or on another device.
- The live version and a copy on your computer count as different addresses, so they don't share anything. So do `localhost:8000` and `localhost:9000`: keep to the same port.
- Clearing the site's data removes them. Private windows forget them when closed.

Keep your original sample files, because the page has no way to export them.

## If something isn't working

| What you notice | What to do |
| --- | --- |
| It plays, but only synths, and the built-in library shows 0 | The page was opened straight from disk. Use a [local server](#getting-it-running) |
| No sound at all | Check the volume slider, the mixer and your device's sound output, then press Play again |
| A part is missing | Look for a pressed **M** in the mixer |
| Your samples aren't being used | Check that **Built-in only** isn't selected and that the sound is switched on. It may also be waiting for a track that suits its key or tempo |
| A sample plays the wrong role | Change its **Type** in your library |
| "This browser is out of storage" | Those sounds work until you close the page. Remove some others to make room |
| "couldn't be loaded. Check your connection." | A sound file didn't arrive. Check your connection or, for your own copy, that the server is still running |
| A track sounds different from when a friend sent it | One of you has added, shaped, swapped or switched off sounds, or has a different variation setting |

There is no button to save a track as an audio file. To keep a recording, capture your computer's sound with a program such as Audacity while it plays.

## Changing the code

The source is in `src/`, and `index.html` is built from it. After an edit, run this and reload the page:

```sh
node build.js
```

| File | What it covers |
| --- | --- |
| `page.html` | Layout and styles |
| `compose.js` | Moods, melodies, chords and arrangements |
| `audio.js` | Synths, effects, mixing and playback |
| `library.js` | Both libraries, sample choice, placement and shaping |
| `listen.js`, `dsp.js`, `net.js` | Recognising and cleaning samples |
| `warp.js` | Changing tempo and pitch independently |
| `ui.js` | Buttons, lists and the visualiser |
| `samples.json` | Levels for the core sounds |

The moods are at the top of `compose.js`, and they're the easiest place to start: each lists its tempo range, scale, lead styles, basslines and drum kits. Changing them also changes what existing track codes produce.

If you add sounds to `lib/`, add their source to `lib/SOURCES.csv` and `CREDITS.md`.
