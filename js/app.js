// UI + in-browser recording for ปี 2026 ของฉัน ฉบับกู้หน้า. No server: answers stay in this browser.
(function () {
  const $ = (s) => document.querySelector(s);
  const W = 720, H = 1280, K = W / 1080;
  const CFG = window.PI_CFG || {};
  const LS = { get: (k, d) => { try { const v = localStorage.getItem('pi26_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('pi26_' + k, JSON.stringify(v)); } catch (e) {} } };

  const state = { answers: LS.get('answers', {}), step: 0, seed: LS.get('seed', (Math.random() * 1e9) | 0), paid: LS.get('paid', 0), song: LS.get('song', 'luk'), clip: null, busy: false };

  // ───────── fonts first: never draw Thai before Kanit is ready ─────────
  const fontsReady = Promise.all([
    document.fonts.load('800 40px Kanit', 'กขคปีของฉัน'), document.fonts.load('600 40px Kanit', 'กขค'), document.fonts.load('400 40px Kanit', 'กขค'),
  ]).catch(() => null).then(() => document.fonts.ready);

  // ───────── counter (one anonymous number, no personal data) ─────────
  function hit(key) { if (!CFG.counter) return; try { fetch(`${CFG.counter}/hit/${CFG.ns}/${key}`, { mode: 'cors', keepalive: true }).catch(() => {}); } catch (e) {} }

  // ───────── questions ─────────
  const Q = BANK.questions;
  function renderStep() {
    const q = Q[state.step];
    $('#qnum').textContent = `ข้อ ${state.step + 1}/${Q.length}`;
    $('#qtext').textContent = q.q;
    $('#bar i').style.width = `${(state.step / Q.length) * 100}%`;
    const box = $('#qbody'); box.innerHTML = '';
    if (q.type === 'text') {
      const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = q.max; inp.placeholder = q.ph; inp.value = state.answers.name || ''; inp.autocomplete = 'off'; inp.id = 'nameInp';
      const go = document.createElement('button'); go.className = 'btn main'; go.textContent = 'ต่อไป →';
      const next = () => { const v = STORY.cleanName(inp.value); if (!inp.value.trim()) { inp.focus(); inp.classList.add('shake'); setTimeout(() => inp.classList.remove('shake'), 400); return; } state.answers.name = v; advance(); };
      go.onclick = next; inp.onkeydown = (e) => { if (e.key === 'Enter') next(); };
      box.append(inp, go); setTimeout(() => inp.focus(), 50);
    } else {
      for (const [id, label] of q.opts) {
        const b = document.createElement('button'); b.className = 'opt' + (state.answers[q.id] === id ? ' on' : ''); b.textContent = label;
        b.onclick = () => { state.answers[q.id] = id; advance(); };
        box.append(b);
      }
    }
    $('#back').style.visibility = state.step ? 'visible' : 'hidden';
  }
  function advance() {
    LS.set('answers', state.answers);
    if (state.step < Q.length - 1) { state.step++; renderStep(); } else { state.seed = (Math.random() * 1e9) | 0; LS.set('seed', state.seed); show('result'); build(); }
  }

  function show(id) { for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id; window.scrollTo(0, 0); }

  // ───────── player ─────────
  const cv = $('#cv'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d');
  function frame(clip, t) { ctx.setTransform(K, 0, 0, K, 0, 0); KIT.drawFrame(ctx, clip, t); }

  let ac = null;
  function audioCtx() { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; ac = new A(); } return ac; }

  function pickMime() {
    if (!window.MediaRecorder) return null;
    const c = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4;codecs=avc1,mp4a', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    for (const m of c) { try { if (MediaRecorder.isTypeSupported(m)) return m; } catch (e) {} }
    return '';
  }

  let playing = null;
  function stopPlay() { if (playing) { playing.stop(); playing = null; } }

  // Play the clip once in real time (audio is the clock); optionally record canvas + audio.
  async function play(clip, record) {
    stopPlay();
    const a = audioCtx(); if (a.state === 'suspended') await a.resume();
    const buf = await AUDIO.renderAudio(clip, KIT.events(clip));
    const src = a.createBufferSource(); src.buffer = buf;
    src.connect(a.destination);
    let rec = null, chunks = [], mime = null, dest = null;
    if (record) {
      mime = pickMime();
      if (mime !== null && cv.captureStream && a.createMediaStreamDestination) {
        dest = a.createMediaStreamDestination(); src.connect(dest);
        const vs = cv.captureStream(30);
        const stream = new MediaStream([...vs.getVideoTracks(), ...dest.stream.getAudioTracks()]);
        try { rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6e6, audioBitsPerSecond: 128e3 } : undefined); } catch (e) { try { rec = new MediaRecorder(stream); } catch (e2) { rec = null; } }
        if (rec) { rec.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); }; }
      }
    }
    frame(clip, 0);
    return new Promise((resolve) => {
      let raf = 0, done = false;
      const t0 = a.currentTime + 0.12;
      if (rec) rec.start(250);
      src.start(t0);
      const finish = () => {
        if (done) return; done = true; cancelAnimationFrame(raf);
        if (rec && rec.state !== 'inactive') { rec.onstop = () => resolve({ blob: new Blob(chunks, { type: (rec.mimeType || mime || 'video/webm').split(';')[0] }) }); rec.stop(); }
        else resolve({ blob: null });
      };
      const loop = () => {
        const t = Math.max(0, a.currentTime - t0);
        frame(clip, Math.min(t, clip.dur - 0.001));
        $('#prog i').style.width = `${Math.min(100, (t / clip.dur) * 100)}%`;
        if (t >= clip.dur + 0.15) return finish();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
      playing = { stop: () => { try { src.stop(); } catch (e) {} finish(); } };
    });
  }

  // ───────── result ─────────
  let lastBlob = null;
  function compose() {
    state.clip = STORY.compose(BANK, state.answers, state.seed, { paid: state.paid, song: state.song });
    return state.clip;
  }
  async function build() {
    if (state.busy) return; state.busy = true;
    await fontsReady;
    lastBlob = null; $('#save').hidden = true; $('#share').hidden = true; $('#fallback').hidden = true;
    const clip = compose();
    frame(clip, 1.0);
    $('#status').textContent = 'แตะ ▶ เพื่อสร้างคลิป (มีเสียง)';
    $('#playbtn').hidden = false;
    state.busy = false;
    updatePaidUI();
  }
  async function makeClip() {
    if (state.busy) return; state.busy = true;
    $('#playbtn').hidden = true;
    $('#status').textContent = 'กำลังอัดคลิปของคุณ… อยู่หน้านี้จนจบนะ (' + Math.round(state.clip.dur) + ' วิ)';
    const { blob } = await play(state.clip, true);
    state.busy = false;
    if (blob && blob.size > 50000) {
      lastBlob = blob;
      const ext = blob.type.includes('mp4') ? 'mp4' : 'webm';
      const fname = `pi2026-${state.clip.name}.${ext}`;
      const file = new File([blob], fname, { type: blob.type });
      $('#status').textContent = 'เสร็จแล้ว! บันทึกแล้วโพสต์ได้เลย';
      const url = URL.createObjectURL(blob);
      const a = $('#save'); a.href = url; a.download = fname; a.hidden = false;
      if (navigator.canShare && navigator.canShare({ files: [file] })) { const s = $('#share'); s.hidden = false; s.onclick = () => navigator.share({ files: [file], title: `ปี 2026 ของ${state.clip.name}`, text: 'ทำของคุณบ้าง: https://saranpol.github.io/pi2026/' }).catch(() => {}); }
      if (ext === 'webm') $('#webmNote').hidden = false;
      hit('made'); if (state.paid) hit('made' + state.paid);
    } else {
      $('#status').textContent = 'เครื่องนี้อัดวิดีโอในเว็บไม่ได้';
      $('#fallback').hidden = false;
    }
    $('#playbtn').hidden = false; $('#playbtn').textContent = '▶ ดูอีกรอบ / อัดใหม่';
  }

  // ───────── paid tiers (honour-system unlock code) ─────────
  const CODES = { 39: CFG.code39, 99: CFG.code99 };
  function updatePaidUI() {
    $('#tierNow').textContent = state.paid ? `ปลดล็อกแล้ว: ฿${state.paid}` : 'ฉบับฟรี (มีลายน้ำ)';
    $('#songPick').hidden = state.paid < 99;
    $('#upsell').hidden = state.paid >= 99;
    $('#up39').hidden = state.paid >= 39;
  }
  function unlock(code) {
    const c = String(code || '').trim().toUpperCase().replace(/\s+/g, '');
    for (const tier of [99, 39]) if (CODES[tier] && c === CODES[tier]) { state.paid = Math.max(state.paid, tier); LS.set('paid', state.paid); return tier; }
    return 0;
  }

  // ───────── demo on the landing page (muted, loops, no recording) ─────────
  let demoRaf = 0;
  async function demo() {
    await fontsReady;
    const dc = $('#demo'); dc.width = 540; dc.height = 960; const dctx = dc.getContext('2d');
    const opts = BANK.questions.slice(1).map((q) => q.opts.map((o) => o[0]));
    let clip = null, t0 = 0, n = 0;
    const names = ['ต้น', 'มิ้นท์', 'พี่บอย', 'แพรว', 'โอ๊ต', 'ฝน'];
    const next = () => { const r = STORY.rng(Date.now() & 0xffff); const a = { name: names[n++ % names.length] }; ['shame', 'money', 'heart', 'goal'].forEach((k, i) => (a[k] = opts[i][Math.floor(r() * opts[i].length)])); clip = STORY.compose(BANK, a, (r() * 1e9) | 0, {}); t0 = performance.now(); };
    next();
    const loop = (now) => {
      if (!$('#home').hidden) { const t = (now - t0) / 1000; if (t > clip.dur) next(); dctx.setTransform(0.5, 0, 0, 0.5, 0, 0); KIT.drawFrame(dctx, clip, Math.min(t, clip.dur - 0.01)); }
      demoRaf = requestAnimationFrame(loop);
    };
    demoRaf = requestAnimationFrame(loop);
  }

  // ───────── wire up ─────────
  function init() {
    $('#start').onclick = () => { state.step = 0; show('quiz'); renderStep(); hit('start'); };
    $('#back').onclick = () => { if (state.step) { state.step--; renderStep(); } };
    $('#playbtn').onclick = () => makeClip();
    $('#playOnly').onclick = async () => { if (state.busy) return; state.busy = true; await play(state.clip, false); state.busy = false; };
    $('#reroll').onclick = () => { stopPlay(); state.seed = (Math.random() * 1e9) | 0; LS.set('seed', state.seed); build(); };
    $('#redo').onclick = () => { stopPlay(); state.step = 0; show('quiz'); renderStep(); };
    $('#unlockBtn').onclick = () => { const tier = unlock($('#code').value); $('#unlockMsg').textContent = tier ? `ปลดล็อก ฿${tier} แล้ว! กด ▶ เพื่ออัดคลิปใหม่` : 'รหัสไม่ถูก ลองอีกครั้ง (ดูจากหน้าหลังจ่ายเงิน)'; if (tier) { stopPlay(); build(); } };
    $('#songSel').innerHTML = BANK.songs.map((s) => `<option value="${s.id}">${s.label}</option>`).join('');
    $('#songSel').value = state.song;
    $('#songSel').onchange = (e) => { state.song = e.target.value; LS.set('song', state.song); stopPlay(); build(); };
    $('#buy39').href = CFG.link39 || '#'; $('#buy99').href = CFG.link99 || '#';
    for (const b of document.querySelectorAll('.buy')) b.addEventListener('click', () => { LS.set('answers', state.answers); hit('buyclick' + b.dataset.tier); });
    const qp = new URLSearchParams(location.search);
    if (qp.get('code')) { const tier = unlock(qp.get('code')); if (tier) history.replaceState(null, '', location.pathname); }
    if (state.answers.goal && (qp.get('r') === '1' || state.paid)) { $('#homeResume').hidden = false; $('#resume').onclick = () => { show('result'); build(); }; }
    hit('view');
    demo();
  }
  init();
})();
