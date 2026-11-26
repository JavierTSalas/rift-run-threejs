const ROOTS = [33, 29, 31, 28];
const THIRDS = [3, 4, 4, 4];
const BASS_RHYTHM = [0, null, null, 0, null, null, 12, null, 0, null, null, 7, null, null, -5, null];
const PICKUP_SCALE = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19];
const hz = note => 440 * 2 ** ((note - 69) / 12);

export function createGameAudio() {
  const voices = new Set();
  let context;
  let master;
  let channels;
  let noiseBuffer;
  let muted = false;
  let running = false;
  let previousTime = -1;
  let nextBeat = 0;
  let nextShot = 0;
  let beat = 0;
  let combo = 0;
  let lastHit = -Infinity;
  let lastPickup = -Infinity;

  function unlock() {
    if (muted) return;
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Audio) return;

    try {
      if (!context) {
        context = new Audio();
        master = context.createGain();
        master.gain.value = 0.68;
        const compressor = context.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 14;
        compressor.ratio.value = 7;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.16;
        master.connect(compressor).connect(context.destination);
        channels = {
          music: context.createGain(),
          effects: context.createGain(),
          firing: context.createGain(),
        };
        channels.music.gain.value = 0.66;
        channels.effects.gain.value = 0.9;
        channels.firing.gain.value = 0.38;
        for (const channel of Object.values(channels)) channel.connect(master);

        noiseBuffer = context.createBuffer(1, Math.ceil(context.sampleRate), context.sampleRate);
        const samples = noiseBuffer.getChannelData(0);
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      }
      if (context.state !== 'running') context.resume().catch(() => {});
    } catch {
      context?.close().catch(() => {});
      context = undefined;
    }
  }

  function stopVoices(route) {
    const now = context.currentTime;
    for (const voice of voices) {
      if (route && voice.route !== route) continue;
      voice.gain.gain.cancelScheduledValues(now);
      voice.gain.gain.setTargetAtTime(0.0001, now, 0.008);
      voice.source.stop(now + 0.032);
    }
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (!context) return;
    const now = context.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(muted ? 0 : 0.68, now, 0.012);
    if (muted) stopVoices();
    nextBeat = 0;
    nextShot = 0;
  }

  function envelope(source, route, at, length, level, { filter, cutoff, attack = 0.009 } = {}) {
    const gain = context.createGain();
    const end = at + length;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(level, at + Math.min(attack, length / 2));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);

    let filterNode;
    if (filter) {
      filterNode = context.createBiquadFilter();
      filterNode.type = filter;
      filterNode.frequency.value = cutoff;
      source.connect(filterNode).connect(gain);
    } else {
      source.connect(gain);
    }
    gain.connect(channels[route]);
    const voice = { source, gain, route };
    voices.add(voice);
    source.onended = () => {
      voices.delete(voice);
      source.disconnect();
      filterNode?.disconnect();
      gain.disconnect();
    };
    return end;
  }

  function synth(route, at, frequency, { to = frequency, length = 0.19, level = 0.11, shape = 'triangle', cutoff, attack } = {}) {
    if (voices.size >= (route === 'effects' ? 56 : 40)) return;
    const source = context.createOscillator();
    source.type = shape;
    source.frequency.setValueAtTime(frequency, at);
    if (to !== frequency) source.frequency.exponentialRampToValueAtTime(to, at + length);
    const end = envelope(source, route, at, length, level, { filter: cutoff ? 'lowpass' : undefined, cutoff, attack });
    source.start(at);
    source.stop(end + 0.01);
  }

  function noise(route, at, { length = 0.08, level = 0.08, cutoff = 920, filter = 'bandpass' } = {}) {
    if (voices.size >= (route === 'effects' ? 56 : 40)) return;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer;
    const end = envelope(source, route, at, length, level, { filter, cutoff, attack: 0.003 });
    source.start(at, (at % 1) * 0.46);
    source.stop(end + 0.01);
  }

  function musicStep(at, frame) {
    const step = beat % 16;
    const bar = Math.floor(beat / 16) % ROOTS.length;
    const mission = Math.min(2, Math.max(0, frame.mission ?? 0));
    const root = ROOTS[bar] + mission * 2;
    const third = THIRDS[bar];
    const powered = frame.overdrive > 0;
    const intense = powered || frame.bossStage > 0;
    const kickoff = step === 0 || step === 8 || step === (intense ? 4 : 6) || step === (intense ? 12 : 14);

    if (kickoff) {
      synth('music', at, 144, { to: 43, length: 0.15, shape: 'sine', level: intense ? 0.39 : 0.31, attack: 0.003 });
      noise('music', at, { length: 0.027, level: 0.036, cutoff: 2200 });
    }
    if (step === 4 || step === 12 || (intense && bar % 2 && step === 15)) {
      noise('music', at, { length: 0.145, level: step === 15 ? 0.08 : 0.20, cutoff: 1480 });
      synth('music', at, 188, { to: 86, length: 0.085, shape: 'sine', level: 0.1, attack: 0.003 });
    }
    if (step % 2 === 0 || (intense && step % 4 === 3)) {
      noise('music', at, { length: step % 4 === 2 ? 0.064 : 0.025, level: step % 4 === 2 ? 0.093 : 0.048, cutoff: 6000, filter: 'highpass' });
    }

    const pulse = BASS_RHYTHM[step];
    if (pulse !== null) {
      const frequency = hz(root + pulse);
      synth('music', at + (kickoff ? 0.024 : 0), frequency, {
        to: frequency * 0.992, length: step === 0 ? 0.26 : 0.14,
        shape: 'sawtooth', cutoff: intense ? 580 : 335, level: 0.21,
      });
    }
    if (step === 0 || (intense && step === 8)) {
      for (const interval of [0, third, 7]) {
        synth('music', at, hz(root + 24 + interval), {
          shape: 'triangle', cutoff: 760, length: intense ? 0.56 : 0.95, level: intense ? 0.046 : 0.033, attack: 0.13,
        });
      }
    }
    if (step % 4 === 2 || (powered && step % 2 === 0) || (frame.combo >= 5 && step === 15)) {
      const interval = [0, 7, third + 12, 12][Math.floor(step / 4)];
      const frequency = hz(root + (powered ? 48 : 36) + interval);
      synth('music', at, frequency, { length: 0.19, level: powered ? 0.079 : 0.049, shape: powered ? 'triangle' : 'sine' });
      synth('music', at + 0.088, frequency, { length: 0.12, level: 0.024, shape: 'sine' });
    }
  }

  function update(frame) {
    if (!context) return;
    const active = frame.mode === 'running';
    if (!active || frame.time < previousTime) {
      if (running) {
        stopVoices('music');
        stopVoices('firing');
        if (frame.mode === 'paused') stopVoices('effects');
      }
      running = false;
    }
    const reset = !running;
    running = active;
    previousTime = frame.time;
    combo = frame.combo ?? 0;
    if (!active || muted || context.state !== 'running') return;

    const now = context.currentTime;
    if (reset) beat = 0;
    if (reset || nextBeat < now - 0.25) nextBeat = now + 0.025;
    const tempo = frame.overdrive > 0 ? 148 : frame.bossStage > 0 ? 140 : 125 + (frame.mission ?? 0) * 7;
    while (nextBeat < now + 0.12) {
      musicStep(Math.max(nextBeat, now), frame);
      nextBeat += 15 / tempo;
      beat++;
    }
    if (frame.shooting && now >= nextShot) {
      const powered = frame.overdrive > 0;
      nextShot = now + (powered ? 0.12 : 0.25);
      const frequency = powered ? 510 : 340;
      synth('firing', now, frequency, { to: 94, shape: 'sawtooth', cutoff: 980, length: 0.055, level: 0.075, attack: 0.004 });
      noise('firing', now, { length: 0.042, cutoff: 2050, level: powered ? 0.071 : 0.055 });
    }
  }

  function play(type, detail = {}) {
    if (muted || !context || context.state === 'closed') return;
    const at = context.currentTime;
    const tone = (frequency, options, delay = 0) => synth('effects', at + delay, frequency, options);
    const grit = options => noise('effects', at, options);
    const arpeggio = (notes, spacing, level = 0.16, length = 0.24) => {
      for (let i = 0; i < notes.length; i++) tone(hz(notes[i]), { length, level, shape: 'triangle' }, i * spacing);
    };
    const impact = (power = 1) => {
      tone(128 * power, { to: 42, length: 0.26, level: 0.3, shape: 'sine', attack: 0.003 });
      grit({ length: 0.19, cutoff: 760 / power, level: 0.21 });
    };

    switch (type) {
      case 'start':
        impact(1.3);
        arpeggio([45, 52, 57, 60, 64], 0.038, 0.14);
        break;
      case 'resume':
      case 'toggle':
        arpeggio([66, 73], 0.04, 0.08, 0.14);
        break;
      case 'boost': {
        if (at - lastPickup < 0.075) break;
        lastPickup = at;
        const chain = detail.combo ?? combo;
        const pitch = 70 + PICKUP_SCALE[Math.min(PICKUP_SCALE.length - 1, Math.max(0, chain - 1))];
        const burst = detail.value >= 10;
        arpeggio(burst ? [pitch - 12, pitch, pitch + 7] : [pitch, pitch + 7], burst ? 0.035 : 0.027, 0.126, burst ? 0.22 : 0.14);
        tone(hz(pitch + 12), { length: 0.13, level: 0.033, shape: 'sine' }, 0.035);
        break;
      }
      case 'vault':
        impact(0.76);
        grit({ length: 0.25, cutoff: 3400, level: 0.18 });
        arpeggio([60, 64, 67, 72, 76, 79, 84], 0.041, 0.16, 0.32);
        break;
      case 'hit':
        if (at - lastHit < 0.068) break;
        lastHit = at;
        tone(235, { to: 117, length: 0.047, level: 0.075, attack: 0.003 });
        grit({ length: 0.048, cutoff: 1600, level: 0.08 });
        break;
      case 'destroy':
        impact(detail.boss ? 0.73 : 1.2);
        tone(610, { to: 165, length: 0.145, shape: 'sawtooth', cutoff: 1120, level: 0.09 });
        if (detail.boss) arpeggio([48, 55, 60, 67], 0.084, 0.18, 0.48);
        break;
      case 'damage':
      case 'slam':
        impact(type === 'damage' ? 0.9 : 0.64);
        tone(155, { to: 57, length: 0.20, shape: 'square', cutoff: 470, level: 0.13 });
        break;
      case 'overdrive':
        impact(0.77);
        tone(96, { to: 460, length: 0.34, shape: 'sawtooth', cutoff: 820, level: 0.18, attack: 0.056 });
        arpeggio([57, 69, 76, 81, 84, 88], 0.046, 0.14, 0.42);
        grit({ length: 0.25, cutoff: 2250, level: 0.105 });
        break;
      case 'breach':
        impact(0.6);
        tone(75, { to: 213, length: 0.41, shape: 'sawtooth', cutoff: 580, level: 0.18, attack: 0.075 });
        arpeggio([56, 63, 68], 0.057, 0.13, 0.36);
        break;
      case 'won':
        arpeggio([60, 67, 72, 76, 79, 84], 0.082, 0.16, 0.45);
        for (const note of [48, 60, 64, 67, 72]) tone(hz(note), { length: 0.7, level: 0.10 }, 0.41);
        break;
      case 'unlock':
        arpeggio([72, 76, 79, 84, 88], 0.055, 0.13, 0.35);
        break;
      case 'lost':
        impact(0.66);
        arpeggio([60, 56, 53, 48], 0.126, 0.14, 0.42);
        break;
    }
  }

  return { unlock, setMuted, update, play };
}
