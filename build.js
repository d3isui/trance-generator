// Joins src/ into the single page index.html. Run with: node build.js
const fs = require('fs'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, 'src', f), 'utf8');

// Order matters: each file uses what the ones before it define.
const code = [
  src('compose.js'),   // moods, melodies, chords and the arrangement
  // PACK holds [file, level, peak time in seconds] for the core sounds in samples/
  'const MASTER=1,PACK=' + JSON.stringify(JSON.parse(src('samples.json'))) + ';',
  src('dsp.js'),       // audio analysis: spectrum, tempo, pitch, key
  src('net.js'),       // weights of the two small sound classifiers
  src('listen.js'),    // works out what each sample is and how to clean it up
  src('warp.js'),      // time stretching and pitch shifting
  src('audio.js'),     // synths, effects, mixer and playback
  src('library.js'),   // built-in and personal libraries, sample choice, shaping
  src('ui.js'),        // the page itself
].join('\n');

const page = src('page.html').replace('<!-- SCRIPT -->', () => '<script>\n{\n' + code + '}\n</script>');
fs.writeFileSync(path.join(__dirname, 'index.html'), page);
console.log('index.html written, ' + Math.round(page.length / 1000) + ' KB');
