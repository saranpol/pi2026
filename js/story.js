// Answers + seed -> a clip timeline. Pure; runs in the browser and in node (for the cold-reader gate).
(function (root) {
  const MONTHS = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const T = { hook: 2.2, scene: 5.0, end: 2.8 };

  function rng(seed) { // mulberry32
    let a = seed >>> 0;
    return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const fmt = (n) => (Math.abs(n) >= 1000 ? Math.round(n).toLocaleString('en-US') : String(Math.round(n)));

  function cleanName(s) {
    s = String(s || '').replace(/[\u0000-\u001f<>{}\\]/g, '').replace(/\s+/g, ' ').trim();
    return Array.from(s).slice(0, 12).join('') || 'คุณ';
  }

  function fill(str, ctx) {
    return String(str).replace(/\{(\w+)\}/g, (_, k) => (ctx[k] != null ? ctx[k] : ''));
  }
  function deepFill(o, ctx) {
    if (typeof o === 'string') return fill(o, ctx);
    if (Array.isArray(o)) return o.map((x) => deepFill(x, ctx));
    if (o && typeof o === 'object') { const r = {}; for (const k in o) r[k] = deepFill(o[k], ctx); return r; }
    return o;
  }

  // answers: { name, shame, money, heart, goal }  opts: { paid: 0|39|99, song: id }
  function compose(BANK, answers, seed, opts = {}) {
    const r = rng(seed || 1);
    const name = cleanName(answers.name);
    const pick = (arr) => arr[Math.floor(r() * arr.length)];
    const shame = pick(BANK.scenes[answers.shame]);
    const ctx = { name, prop: shame.prop, redo: shame.redo };
    const picked = [
      { q: 'shame', s: shame },
      { q: 'money', s: pick(BANK.scenes[answers.money]) },
      { q: 'heart', s: pick(BANK.scenes[answers.heart]) },
      { q: 'goal', s: pick(BANK.scenes[answers.goal]) },
    ];
    if (opts.paid >= 39) {
      const pool = BANK.bonus.slice();
      for (let i = 0; i < 2; i++) picked.push({ q: 'bonus', s: pool.splice(Math.floor(r() * pool.length), 1)[0] });
    }
    const finale = picked[3];
    const body = picked.filter((p) => p !== finale).sort((a, b) => MONTHS.indexOf(a.s.m) - MONTHS.indexOf(b.s.m));
    body.push(finale);

    let t = T.hook;
    const scenes = body.map((p, i) => {
      const s = deepFill(p.s, ctx);
      const sc = { ...s, q: p.q, idx: i + 1, t0: t, t1: t + T.scene, finale: p === finale };
      t += T.scene;
      return sc;
    });
    const fin = scenes[scenes.length - 1];
    const sh = scenes.find((x) => x.q === 'shame');
    const he = scenes.find((x) => x.q === 'heart');
    const mo = scenes.find((x) => x.q === 'money');
    const pct = 3 + Math.floor(r() * 27);
    const hooks = BANK.hooks || ['ทำไมจบแบบนี้? ย้อนไปต้นปี…'];
    const foots = BANK.foots || ['ปีหน้าเอาใหม่ หน้ายังพอมี'];
    const stamps = BANK.endStamps || ['กู้ไม่ขึ้น'];
    const song = opts.paid >= 99 ? (BANK.songs.find((x) => x.id === opts.song) || BANK.songs[0]) : null;
    return {
      name, seed, paid: opts.paid || 0,
      hook: { t0: 0, t1: T.hook, title: `ปี 2026 ของ${name}`, line: hooks[Math.floor(r() * hooks.length)], scene: fin },
      scenes,
      end: {
        t0: t, t1: t + T.end, title: `ใบสรุปผลปี 2026 ของ${name}`,
        nick: sh.title,
        rows: [
          { label: sh.meter.label, value: fmt(sh.meter.to) + (sh.meter.unit || '') },
          { label: (he || mo).meter.label, value: fmt((he || mo).meter.to) + ((he || mo).meter.unit || '') },
          { label: 'เหลือหน้า', value: `${pct}%` },
        ],
        foot: foots[Math.floor(r() * foots.length)],
        stamp: stamps[Math.floor(r() * stamps.length)],
        song: song ? { ...song, lyric: song.lyric.map((l) => fill(l, ctx)) } : null,
      },
      dur: t + T.end,
    };
  }

  // Plain-text script of a clip, for cold readers.
  function scriptText(clip) {
    const L = [];
    L.push(`[0.0 วิ] เปิดด้วยภาพตอนจบ (ภาพของฉากสุดท้าย) + หัวเรื่อง "${clip.hook.title}" + "จบแบบนี้" + "${clip.hook.line}"`);
    for (const s of clip.scenes) {
      L.push(`[${s.t0.toFixed(1)} วิ] ${s.finale ? 'ตัวอย่างปี 2027 (ฉากสุดท้าย)' : s.m + ' 2026'}`);
      L.push(`   ${s.l1}`);
      L.push(`   [ตราประทับแดงทับภาพ: ${s.stamp}]`);
      L.push(`   ✓ ${s.finale ? 'กฎ' : 'วิธีกู้หน้า'}: ${s.fix}`);
      L.push(`   → ${s.res}   (ตัวเลขวิ่งบนจอ: ${s.meter.label} ${fmt(s.meter.to)}${s.meter.unit || ''})`);
    }
    L.push(`[${clip.end.t0.toFixed(1)} วิ] ${clip.end.title} | ฉายาประจำปี: ${clip.end.nick} | ` + clip.end.rows.map((r) => `${r.label} ${r.value}`).join(' · ') + ` | ตราประทับ "${clip.end.stamp}" | ${clip.end.foot}`);
    return L.join('\n');
  }

  const API = { compose, scriptText, cleanName, rng, fmt, T, MONTHS };
  if (typeof module !== 'undefined' && module.exports) module.exports = API; else root.STORY = API;
})(typeof window !== 'undefined' ? window : globalThis);
