// All music and sound is composed in code here (no samples, no third-party tracks): we own every note.
// renderAudio(clip, events) -> AudioBuffer, rendered offline so picture and sound share one clock.
(function (root) {
  const SR = 44100;
  const N = (m) => 440 * Math.pow(2, (m - 69) / 12); // midi -> Hz

  function noiseBuf(ctx) {
    const b = ctx.createBuffer(1, SR, SR), d = b.getChannelData(0);
    let s = 12345; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 2147483647) * 2 - 1; }
    return b;
  }

  function env(g, t, a, peak, dec, sus = 0, rel = 0.05, len = 0) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + a);
    if (len) { g.gain.exponentialRampToValueAtTime(Math.max(0.0002, sus || 0.0002), t + a + dec); g.gain.setValueAtTime(Math.max(0.0002, sus || 0.0002), t + len); g.gain.exponentialRampToValueAtTime(0.0001, t + len + rel); }
    else g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec);
  }
  function tone(ctx, out, t, f, { type = 'sine', a = 0.005, peak = 0.2, dec = 0.4, len = 0, sus = 0, rel = 0.08, lp = 0, detune = 0, glide = 0 } = {}) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(Math.max(20, glide), t + a + dec); o.detune.value = detune;
    const g = ctx.createGain(); env(g, t, a, peak, dec, sus, rel, len);
    let n = o; if (lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = lp; o.connect(fl); n = fl; }
    n.connect(g); g.connect(out); o.start(t); o.stop(t + a + Math.max(dec, len) + rel + 0.05);
  }
  function noise(ctx, out, nb, t, { peak = 0.2, dec = 0.1, type = 'bandpass', f = 3000, q = 1, a = 0.002, sweep = 0 } = {}) {
    const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q; if (sweep) fl.frequency.exponentialRampToValueAtTime(sweep, t + a + dec);
    const g = ctx.createGain(); env(g, t, a, peak, dec);
    s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + a + dec + 0.05);
  }
  const marimba = (ctx, out, t, m, v = 1) => { tone(ctx, out, t, N(m), { peak: 0.16 * v, dec: 0.35 }); tone(ctx, out, t, N(m) * 4, { peak: 0.03 * v, dec: 0.08 }); };
  const kick = (ctx, out, t, v = 1) => tone(ctx, out, t, 140, { peak: 0.6 * v, dec: 0.22, glide: 45 });

  // ───────────── beds ─────────────
  const BEDS = {
    // the คู่มือกู้หน้า "manual muzak": polite marimba over a walking bass
    manual(ctx, out, nb, dur) {
      const bpm = 112, b = 60 / bpm, prog = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], bass = [36, 33, 29, 31];
      for (let i = 0, t = 0; t < dur; i++, t = i * b / 2) {
        const bar = Math.floor(i / 8) % 4, ch = prog[bar], k = i % 8;
        marimba(ctx, out, t, ch[[0, 1, 2, 1, 0, 2, 1, 2][k]] + 12, k % 2 ? 0.6 : 1);
        if (k === 0 || k === 4) tone(ctx, out, t, N(bass[bar] + (k ? 7 : 0)), { type: 'triangle', peak: 0.22, dec: 0.45 });
        noise(ctx, out, nb, t, { peak: k % 2 ? 0.02 : 0.035, dec: 0.04, type: 'highpass', f: 8000 });
      }
    },
    // ลูกทุ่ง: ching-chap, a reedy pentatonic hook, bouncing bass
    luk(ctx, out, nb, dur) {
      const bpm = 132, b = 60 / bpm, mel = [72, 74, 76, 79, 76, 74, 72, 69, 72, 74, 76, 74, 72, 69, 67, 69], bass = [48, 55, 45, 52];
      for (let i = 0, t = 0; t < dur; i++, t = i * b / 2) {
        const k = i % 8, bar = Math.floor(i / 8) % 4;
        if (k % 2 === 0) noise(ctx, out, nb, t, { peak: 0.09, dec: 0.12, f: 7000, q: 6 }); else noise(ctx, out, nb, t, { peak: 0.05, dec: 0.03, f: 2500, q: 3 });
        if (k === 0 || k === 4) kick(ctx, out, t, 0.7);
        if (k % 2 === 0) tone(ctx, out, t, N(bass[bar] + (k === 4 ? 7 : 0)), { type: 'triangle', peak: 0.22, dec: 0.25 });
        if (i % 2 === 0) tone(ctx, out, t, N(mel[(i / 2) % 16]), { type: 'sawtooth', a: 0.02, peak: 0.07, dec: 0.1, len: b * 0.85, sus: 0.05, lp: 2200, detune: 6 });
      }
    },
    // pop: four-on-the-floor, pad, bell hook
    pop(ctx, out, nb, dur) {
      const bpm = 118, b = 60 / bpm, prog = [[67, 71, 74], [62, 66, 69], [64, 67, 71], [60, 64, 67]], bell = [79, 78, 76, 74, 76, 78, 79, 83];
      for (let i = 0, t = 0; t < dur; i++, t = i * b) {
        const bar = Math.floor(i / 4) % 4, k = i % 4;
        kick(ctx, out, t, 0.8);
        if (k === 1 || k === 3) noise(ctx, out, nb, t, { peak: 0.14, dec: 0.12, f: 1500, q: 0.8 });
        noise(ctx, out, nb, t + b / 2, { peak: 0.04, dec: 0.04, type: 'highpass', f: 9000 });
        if (k === 0) for (const m of prog[bar]) tone(ctx, out, t, N(m), { type: 'sawtooth', a: 0.08, peak: 0.035, dec: 0.3, len: b * 3.6, sus: 0.025, lp: 1600, detune: (m % 3) * 7 - 7 });
        if (k === 0) tone(ctx, out, t, N(prog[bar][0] - 24), { type: 'triangle', peak: 0.25, dec: 0.2, len: b * 3.5, sus: 0.15 });
        tone(ctx, out, t, N(bell[(i % 8)]), { peak: 0.06, dec: 0.5 }); tone(ctx, out, t, N(bell[i % 8]) * 3, { peak: 0.015, dec: 0.2 });
      }
    },
    // epic: slow strings, timpani, brass stabs
    epic(ctx, out, nb, dur) {
      const bpm = 80, b = 60 / bpm, prog = [[50, 57, 62, 65], [46, 53, 58, 62], [41, 53, 57, 60], [48, 55, 60, 64]];
      for (let i = 0, t = 0; t < dur; i++, t = i * b) {
        const bar = Math.floor(i / 4) % 4, k = i % 4;
        if (k === 0) { for (const m of prog[bar]) tone(ctx, out, t, N(m), { type: 'sawtooth', a: 0.6, peak: 0.04, dec: 0.5, len: b * 3.9, sus: 0.035, lp: 1200, detune: (m % 2 ? 8 : -8) }); tone(ctx, out, t, N(prog[bar][0] - 12), { peak: 0.5, dec: 0.9, glide: N(prog[bar][0] - 14) }); }
        if (k === 2) tone(ctx, out, t, N(prog[bar][0] - 12), { peak: 0.3, dec: 0.6 });
        if (k === 3) for (const m of prog[bar].slice(1)) tone(ctx, out, t + b / 2, N(m + 12), { type: 'square', peak: 0.03, dec: 0.25, lp: 1800 });
      }
    },
    // lullaby: music box in 3/4
    lullaby(ctx, out, nb, dur) {
      const bpm = 96, b = 60 / bpm, mel = [76, 79, 84, 83, 79, 76, 74, 77, 81, 79, 77, 74, 72, 76, 79, 77, 74, 71], bass = [48, 43, 45, 41, 43, 48];
      for (let i = 0, t = 0; t < dur; i++, t = i * b) {
        tone(ctx, out, t, N(mel[i % mel.length]), { peak: 0.09, dec: 0.9 }); tone(ctx, out, t, N(mel[i % mel.length]) * 4.2, { peak: 0.012, dec: 0.3 });
        if (i % 3 === 0) tone(ctx, out, t, N(bass[Math.floor(i / 3) % 6]), { type: 'triangle', peak: 0.12, dec: 1.2 });
      }
    },
  };

  // ───────────── sound effects ─────────────
  function sfx(ctx, out, nb, e) {
    const t = e.t;
    switch (e.k) {
      case 'flip': noise(ctx, out, nb, t, { peak: 0.25, dec: 0.12, f: 2500, q: 0.7, sweep: 6000 }); break;
      case 'stamp': tone(ctx, out, t, 110, { peak: 0.7, dec: 0.25, glide: 50 }); noise(ctx, out, nb, t, { peak: 0.35, dec: 0.06, type: 'lowpass', f: 900 }); break;
      case 'tick': tone(ctx, out, t, 1400 + e.p * 900, { type: 'square', peak: 0.04, dec: 0.04, lp: 4000 }); break;
      case 'ding': tone(ctx, out, t, 1318, { peak: 0.16, dec: 0.7 }); tone(ctx, out, t + 0.09, 1976, { peak: 0.12, dec: 0.8 }); break;
      case 'big': kick(ctx, out, t, 1); noise(ctx, out, nb, t, { peak: 0.2, dec: 0.5, type: 'highpass', f: 5000 }); tone(ctx, out, t, 1046, { peak: 0.14, dec: 0.9 }); tone(ctx, out, t + 0.12, 1568, { peak: 0.14, dec: 1.0 }); tone(ctx, out, t + 0.24, 2093, { peak: 0.12, dec: 1.2 }); break;
      case 'hit': kick(ctx, out, t, 1); tone(ctx, out, t, 220, { type: 'sawtooth', peak: 0.12, dec: 0.5, lp: 1200 }); break;
      case 'rewind': tone(ctx, out, t, 1600, { type: 'sawtooth', a: 0.01, peak: 0.08, dec: 0.75, glide: 120, lp: 3000 }); noise(ctx, out, nb, t, { peak: 0.08, dec: 0.7, f: 4000, q: 2, sweep: 400 }); break;
    }
  }

  async function renderAudio(clip, events) {
    const dur = clip.dur + 0.3;
    const OAC = root.OfflineAudioContext || root.webkitOfflineAudioContext;
    const ctx = new OAC(2, Math.ceil(dur * SR), SR);
    const nb = noiseBuf(ctx);
    const master = ctx.createDynamicsCompressor(); master.threshold.value = -10; master.ratio.value = 4; master.connect(ctx.destination);
    const bedG = ctx.createGain(); bedG.gain.value = 0.55; bedG.connect(master);
    const fxG = ctx.createGain(); fxG.gain.value = 0.9; fxG.connect(master);
    const bed = clip.end.song ? clip.end.song.id : 'manual';
    (BEDS[bed] || BEDS.manual)(ctx, bedG, nb, dur);
    // comedy silences: the bed ducks under each stamp and each big finish
    for (const e of events) {
      if (e.k === 'stamp' || e.k === 'big') { bedG.gain.setValueAtTime(0.55, e.t - 0.02); bedG.gain.linearRampToValueAtTime(0.12, e.t + 0.03); bedG.gain.setValueAtTime(0.12, e.t + 0.45); bedG.gain.linearRampToValueAtTime(0.55, e.t + 0.8); }
      sfx(ctx, fxG, nb, e);
    }
    bedG.gain.setValueAtTime(0.55, dur - 0.9); bedG.gain.linearRampToValueAtTime(0.0001, dur - 0.05);
    return ctx.startRendering ? await new Promise((res, rej) => { const p = ctx.startRendering(); if (p && p.then) p.then(res, rej); else ctx.oncomplete = (ev) => res(ev.renderedBuffer); }) : null;
  }

  root.AUDIO = { renderAudio, BEDS: Object.keys(BEDS) };
})(typeof window !== 'undefined' ? window : globalThis);
