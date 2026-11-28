// Sound, all synthesised with the Web Audio API (no files): a gobble, alarm stings, pickups,
// clangs and whooshes, and a little looping harvest tune that speeds up when the farmer chases.

export function createAudio() {
  const audio = {
    context: null,
    master: null,
    muted: false,
    tuneIndex: 0,
    nextNoteAt: 0,
    beat: 0,
    chasing: false,
    musicOn: false,
  };
  return audio;
}

/** Browsers start audio only after a key or a click: call this from one. */
export function unlockAudio(audio) {
  if (audio.context !== null) {
    if (audio.context.state === 'suspended') audio.context.resume();
    return;
  }
  const AudioContextClass = window.AudioContext ?? window.webkitAudioContext;
  if (AudioContextClass === undefined) return;
  audio.context = new AudioContextClass();
  audio.master = audio.context.createGain();
  audio.master.gain.value = audio.muted ? 0 : 0.5;
  audio.master.connect(audio.context.destination);
  audio.nextNoteAt = audio.context.currentTime + 0.1;
}

export function toggleMute(audio) {
  audio.muted = !audio.muted;
  if (audio.master !== null) audio.master.gain.value = audio.muted ? 0 : 0.5;
  return audio.muted;
}

/** One enveloped oscillator note, optionally sliding to another pitch. */
function playTone(audio, { type = 'square', from, to = from, seconds, volume = 0.2, delay = 0 }) {
  if (audio.context === null) return;
  const start = audio.context.currentTime + delay;
  const oscillator = audio.context.createOscillator();
  const gain = audio.context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + seconds);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(audio.master);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}

/** A burst of filtered noise: whooshes, clatters and the oven's roar. */
function playNoise(audio, { seconds, volume = 0.2, frequency = 1200, delay = 0 }) {
  if (audio.context === null) return;
  const context = audio.context;
  const start = context.currentTime + delay;
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index += 1) samples[index] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = frequency;
  const gain = context.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(gain).connect(audio.master);
  source.start(start);
}

function playGobble(audio) {
  for (let index = 0; index < 5; index += 1) {
    playTone(audio, { type: 'sawtooth', from: 520 - index * 30, to: 300, seconds: 0.07, volume: 0.16, delay: index * 0.065 });
  }
}

const SOUNDS = {
  dash: (audio) => playNoise(audio, { seconds: 0.18, volume: 0.25, frequency: 2400 }),
  hide: (audio) => playNoise(audio, { seconds: 0.22, volume: 0.2, frequency: 700 }),
  'hide-seen': (audio) => playTone(audio, { from: 300, to: 180, seconds: 0.2, volume: 0.15 }),
  throw: (audio) => playTone(audio, { type: 'triangle', from: 500, to: 900, seconds: 0.14, volume: 0.15 }),
  'no-acorns': (audio) => playTone(audio, { from: 160, to: 120, seconds: 0.1, volume: 0.12 }),
  'acorn-land': (audio) => {
    playTone(audio, { type: 'triangle', from: 900, to: 500, seconds: 0.06, volume: 0.2 });
    playTone(audio, { type: 'triangle', from: 700, to: 400, seconds: 0.06, volume: 0.14, delay: 0.09 });
  },
  corn: (audio) => {
    playTone(audio, { type: 'triangle', from: 880, seconds: 0.07, volume: 0.18 });
    playTone(audio, { type: 'triangle', from: 1320, seconds: 0.1, volume: 0.18, delay: 0.07 });
  },
  'acorn-pickup': (audio) => playTone(audio, { type: 'triangle', from: 600, to: 800, seconds: 0.12, volume: 0.18 }),
  feather: (audio) => [660, 880, 1100, 1320].forEach((pitch, index) => playTone(audio, { type: 'triangle', from: pitch, seconds: 0.12, volume: 0.18, delay: index * 0.08 })),
  key: (audio) => [784, 988, 1175, 1568].forEach((pitch, index) => playTone(audio, { from: pitch, seconds: 0.14, volume: 0.13, delay: index * 0.09 })),
  suspicious: (audio) => playTone(audio, { type: 'triangle', from: 330, to: 440, seconds: 0.22, volume: 0.16 }),
  spotted: (audio) => {
    playTone(audio, { from: 880, seconds: 0.09, volume: 0.2 });
    playTone(audio, { from: 1175, seconds: 0.22, volume: 0.2, delay: 0.1 });
  },
  lost: (audio) => playTone(audio, { type: 'triangle', from: 440, to: 262, seconds: 0.35, volume: 0.14 }),
  winded: (audio) => [0, 0.45, 0.9].forEach((delay) => playNoise(audio, { seconds: 0.3, volume: 0.14, frequency: 900, delay })),
  poke: (audio) => playNoise(audio, { seconds: 0.15, volume: 0.18, frequency: 500 }),
  flushed: (audio) => playGobble(audio),
  rake: (audio) => {
    playTone(audio, { type: 'square', from: 1400, to: 900, seconds: 0.3, volume: 0.2 });
    playNoise(audio, { seconds: 0.25, volume: 0.25, frequency: 3000 });
  },
  hurt: (audio) => {
    playTone(audio, { type: 'sawtooth', from: 400, to: 110, seconds: 0.3, volume: 0.22 });
    playGobble(audio);
  },
  'oven-blast': (audio) => playNoise(audio, { seconds: 0.9, volume: 0.16, frequency: 320 }),
  'knife-drop': (audio) => playTone(audio, { type: 'square', from: 1800, to: 700, seconds: 0.09, volume: 0.1 }),
  'knife-windup': (audio) => playTone(audio, { type: 'triangle', from: 500, to: 1100, seconds: 0.4, volume: 0.12 }),
  'knife-thrown': (audio) => playNoise(audio, { seconds: 0.2, volume: 0.2, frequency: 3400 }),
  'knife-stuck': (audio) => playTone(audio, { type: 'square', from: 1500, to: 600, seconds: 0.08, volume: 0.12 }),
  caught: (audio) => {
    playGobble(audio);
    playTone(audio, { type: 'sawtooth', from: 300, to: 80, seconds: 0.6, volume: 0.2, delay: 0.2 });
  },
  dinner: (audio) => [392, 370, 349, 262].forEach((pitch, index) => playTone(audio, { type: 'sawtooth', from: pitch, seconds: 0.3, volume: 0.16, delay: 0.3 + index * 0.28 })),
  'stage-clear': (audio) => [523, 659, 784, 1047].forEach((pitch, index) => playTone(audio, { from: pitch, seconds: 0.16, volume: 0.14, delay: index * 0.11 })),
  escaped: (audio) => [523, 659, 784, 1047, 784, 1047, 1319].forEach((pitch, index) => playTone(audio, { from: pitch, seconds: 0.2, volume: 0.14, delay: index * 0.13 })),
  start: (audio) => playGobble(audio),
};

/** Play the sound for a world event (or a menu action) by its type; unknown types are silent. */
export function playSound(audio, type) {
  const sound = SOUNDS[type];
  if (sound !== undefined) sound(audio);
}

/** Keep the harvest tune scheduled a little ahead; a chase plays it faster with a driving bass. */
export function stepMusic(audio, playing, chasing) {
  if (audio.context === null || !playing) return;
  const now = audio.context.currentTime;
  if (audio.nextNoteAt < now) audio.nextNoteAt = now + 0.05;
  const beatSeconds = chasing ? 0.15 : 0.22;
  while (audio.nextNoteAt < now + 0.3) {
    const [pitch, beats] = TUNE[audio.tuneIndex % TUNE.length];
    const delay = audio.nextNoteAt - now;
    playTone(audio, { type: 'triangle', from: pitch, seconds: beatSeconds * beats * 0.9, volume: 0.07, delay });
    const bass = BASS[Math.floor(audio.beat / 4) % BASS.length];
    playTone(audio, { type: 'square', from: bass / 2, seconds: beatSeconds * 0.8, volume: chasing ? 0.07 : 0.035, delay });
    audio.nextNoteAt += beatSeconds * beats;
    audio.beat += beats;
    audio.tuneIndex += 1;
  }
}

const TUNE = [
  [392, 1], [440, 1], [494, 1], [392, 1], [587, 2], [494, 2],
  [440, 1], [494, 1], [523, 1], [440, 1], [659, 2], [523, 2],
  [587, 1], [523, 1], [494, 1], [440, 1], [392, 2], [330, 2],
  [370, 1], [392, 1], [440, 1], [370, 1], [392, 4],
];

const BASS = [196, 196, 220, 220, 147, 147, 196, 196];
