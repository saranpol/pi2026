// Canvas kit for "ปี 2026 ของฉัน ฉบับกู้หน้า". Design space 1080x1920; the panel is 960x780 at (60,190).
// Look = the คู่มือกู้หน้า manual: cream paper, ink outlines, pictogram people (YOU orange, others slate),
// red stamps, green ✓ rules. Everything is code-drawn; no images, no emoji in the video.
(function (root) {
  const C = {
    paper: '#F3EDE0', paper2: '#E9E1CF', ink: '#1E2430', inkSoft: '#5A5F6B', white: '#FFFDF7',
    you: '#E8692C', other: '#5E7184', mum: '#2D8C88', aunt: '#8C4A6B', partner: '#C2476A', kid: '#D79A22',
    red: '#D2382F', green: '#2E8B57', yellow: '#F2C14E', sky: '#DCEBEF', wall: '#F8F2E4', floor: '#E2D7C0',
    blue: '#3F7CC4', gold: '#E2B23C', pink: '#F2A7B6', wood: '#B98957', night: '#2A3350',
  };
  const PX = 60, PY = 190, PW = 960, PH = 780, GY = 640;
  const FONT = 'Kanit';
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ramp = (t, s, e) => clamp((t - s) / Math.max(1e-6, e - s));
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  const back = (x) => { const c1 = 1.70158, c3 = c1 + 1; return x <= 0 ? 0 : x >= 1 ? 1 : 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const pop = (t, at, d = 0.35) => back(ramp(t, at, at + d));
  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (c) => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
    return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1);
  };
  const hash = (s) => { let h = 2166136261; for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
  const fmt = (n) => (Math.abs(n) >= 1000 ? Math.round(n).toLocaleString('en-US') : String(Math.round(n)));

  // ───────────── text ─────────────
  const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  const gseg = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null;
  function tokens(text) {
    if (seg) return Array.from(seg.segment(text), (s) => s.segment);
    return text.split(/(\s+)/);
  }
  function wrap(ctx, text, maxW) {
    const lines = []; let cur = '';
    for (const tk of tokens(text)) {
      const test = cur + tk;
      if (ctx.measureText(test).width <= maxW || !cur.trim()) {
        if (ctx.measureText(test).width > maxW && !cur) { // a single token wider than the line: break by grapheme
          const gs = gseg ? Array.from(gseg.segment(tk), (g) => g.segment) : Array.from(tk);
          for (const g of gs) { if (ctx.measureText(cur + g).width > maxW && cur) { lines.push(cur); cur = g; } else cur += g; }
        } else cur = test;
      } else { lines.push(cur.trimEnd()); cur = tk.trimStart(); }
    }
    if (cur.trim()) lines.push(cur.trimEnd());
    return lines;
  }
  // Fit text into a box: shrink the font until it fits maxLines. Returns { lines, size }.
  function fit(ctx, text, maxW, size, maxLines, weight = 600, min = 26) {
    let s = size, lines;
    for (; s >= min; s -= 2) { ctx.font = `${weight} ${s}px ${FONT}`; lines = wrap(ctx, text, maxW); if (lines.length <= maxLines) break; }
    return { lines, size: s };
  }
  function textBox(ctx, text, x, y, maxW, size, opt = {}) {
    const { weight = 600, color = C.ink, align = 'center', maxLines = 2, lh = 1.28, min = 24 } = opt;
    const f = fit(ctx, text, maxW, size, maxLines, weight, min);
    ctx.font = `${weight} ${f.size}px ${FONT}`; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'middle';
    const n = f.lines.length, h = f.size * lh;
    f.lines.forEach((l, i) => ctx.fillText(l, x, y + (i - (n - 1) / 2) * h));
    return { h: n * h, size: f.size, n };
  }

  // ───────────── basic shapes ─────────────
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function box(ctx, x, y, w, h, fill, r = 12, lw = 5) { rr(ctx, x, y, w, h, r); ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = C.ink; ctx.stroke(); } }
  function circ(ctx, x, y, r, fill, lw = 5) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = C.ink; ctx.stroke(); } }
  function line(ctx, pts, w, col = C.ink, cap = 'round') { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.lineCap = cap; ctx.lineJoin = 'round'; ctx.stroke(); }
  function heartPath(ctx, x, y, s) { ctx.beginPath(); ctx.moveTo(x, y + s * 0.35); ctx.bezierCurveTo(x - s * 1.1, y - s * 0.35, x - s * 0.45, y - s * 1.0, x, y - s * 0.45); ctx.bezierCurveTo(x + s * 0.45, y - s * 1.0, x + s * 1.1, y - s * 0.35, x, y + s * 0.35); ctx.closePath(); }
  function star(ctx, x, y, r, n = 5, inner = 0.45, fill = C.yellow) { ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = (i * Math.PI) / n - Math.PI / 2, rr2 = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); } ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke(); }
  function label(ctx, text, x, y, w, size, col = C.ink, weight = 700) { textBox(ctx, text, x, y, w, size, { weight, color: col, maxLines: 2, min: 14, lh: 1.15 }); }

  // ───────────── pictogram person ─────────────
  // angles in degrees: 0 = limb straight down, + = toward facing direction, 180 = straight up.
  const POSES = {
    stand: { aB: [-8, 6], aF: [8, 6] },
    look: { aB: [-8, 6], aF: [8, 6], head: 8 },
    phone: { aB: [-6, 4], aF: [40, 100], head: 16, prop: 'phone' },
    call: { aB: [-6, 4], aF: [30, 150], prop: 'phoneEar' },
    call2: { aB: [-6, 4], aF: [70, 110], mouth: 'o' },
    cheer: { aB: [-160, 0], aF: [160, 0], bounce: 1, mouth: 'smile' },
    raise: { aB: [-8, 6], aF: [172, 0] },
    point: { aB: [-8, 6], aF: [95, 0], mouth: 'o' },
    thumb: { aB: [-8, 6], aF: [70, 90], prop: 'thumb', mouth: 'smile' },
    shrug: { aB: [-60, -90], aF: [60, 90], mouth: 'flat' },
    hold: { aB: [40, 70], aF: [46, 76] },
    give: { aB: [-8, 6], aF: [85, 10], prop: 'hand' },
    wai: { aB: [30, 130], aF: [34, 128], head: 12, mouth: 'smile' },
    shh: { aB: [-8, 6], aF: [40, 140] },
    wait: { aB: [-20, -40], aF: [20, 40], tap: 1 },
    wave: { aB: [-8, 6], aF: [160, 20], wave: 1, mouth: 'smile' },
    arms: { aB: [40, 110], aF: [40, 110], mouth: 'flat' },
    clap: { aB: [60, 60], aF: [60, 60], clap: 1, mouth: 'smile' },
    hug: { aB: [80, 40], aF: [80, 40], mouth: 'smile' },
    trophy: { aB: [-8, 6], aF: [165, 0], prop: 'trophy', mouth: 'smile', bounce: 1 },
    megaphone: { aB: [-8, 6], aF: [90, 30], prop: 'megaphone', mouth: 'o' },
    hammer: { aB: [-8, 6], aF: [150, 10], prop: 'hammer', swing: 1 },
    gun: { aB: [60, 40], aF: [85, 5], prop: 'gun', mouth: 'smile' },
    throw: { aB: [-8, 6], aF: [-150, 0], mouth: 'smile' },
    shock: { aB: [-140, 30], aF: [140, -30], mouth: 'o' },
    smug: { aB: [40, 110], aF: [40, 110], mouth: 'smile', head: -10 },
    peek: { aB: [-8, 6], aF: [100, 70], torso: 14, head: -6 },
    wipe: { aB: [-8, 6], aF: [100, 60], wipe: 1, prop: 'cloth' },
    bonk: { aB: [60, 20], aF: [70, 20], torso: -12, head: -18, mouth: 'o', stars: 1 },
    dance: { dance: 1, mouth: 'smile' },
    walk: { walk: 1 }, run: { walk: 1.6, torso: 12 },
    eat: { sit: 1, aB: [40, 80], aF: [40, 150], eat: 1 },
    sit: { sit: 1, aB: [30, 60], aF: [34, 64] },
    sitsleep: { sit: 1, aB: [40, 80], aF: [44, 84], head: 40, eyesShut: 1 },
    sitlean: { sit: 1, aB: [20, 40], aF: [24, 44], head: 34, tilt: 1, eyesShut: 1 },
    fall: { rot: -84, aB: [-150, 0], aF: [150, 20], lF: [30, -40], lB: [-10, 0], mouth: 'o' },
    lie: { rot: -90, aB: [10, 10], aF: [14, 10], eyesShut: 1 },
    old: { torso: 26, aB: [-8, 6], aF: [40, 0], prop: 'cane', grey: 1 },
  };
  const L = { th: 66, sh: 66, tor: 104, ua: 54, fa: 50, hr: 36, w: 26, tw: 60 };
  const vec = (a, l) => [Math.sin((a * Math.PI) / 180) * l, Math.cos((a * Math.PI) / 180) * l];

  function person(ctx, o, t) {
    const pose = POSES[o.pose] || POSES.stand;
    const col = o.you ? C.you : C[o.col] || o.col || C.other;
    const dk = shade(col, -0.25);
    const f = o.flip || 1, s = o.s || 1;
    ctx.save();
    ctx.translate(o.x, o.y != null ? o.y : GY);
    const bob = pose.bounce ? -Math.abs(Math.sin(t * 7)) * 22 : Math.sin(t * 3 + (o.x || 0)) * 3;
    ctx.translate(0, bob);
    ctx.scale(s * f, s);
    if (pose.rot) { ctx.translate(f > 0 ? 0 : 0, -30); ctx.rotate((pose.rot * Math.PI) / 180); ctx.translate(0, 30 - L.tw / 2 + 6); }
    if (o.blanket) { /* drawn after */ }
    const sit = pose.sit;
    let lB = pose.lB || [0, 0], lF = pose.lF || [0, 0];
    let aB = pose.aB || [-8, 6], aF = pose.aF || [8, 6];
    let torso = pose.torso || 0;
    if (pose.walk) { const ph = t * 9 * pose.walk, a = 26 * Math.min(1.4, pose.walk); lB = [Math.sin(ph) * a, -Math.max(0, Math.cos(ph)) * 40]; lF = [-Math.sin(ph) * a, -Math.max(0, -Math.cos(ph)) * 40]; aB = [-Math.sin(ph) * a, 20]; aF = [Math.sin(ph) * a, 20]; }
    if (pose.dance) { const ph = t * 8; aB = [-120 + 40 * Math.sin(ph), 30]; aF = [120 + 40 * Math.sin(ph + 2), -30]; lB = [-20 + 10 * Math.sin(ph), 0]; lF = [25 + 10 * Math.sin(ph + 1), -30]; torso = 8 * Math.sin(ph); }
    if (pose.wave) aF = [160 + 14 * Math.sin(t * 14), 30 * Math.sin(t * 14 + 1)];
    if (pose.clap) { const k = Math.abs(Math.sin(t * 10)); aB = [55, 60 + 30 * k]; aF = [55, 60 + 30 * k]; }
    if (pose.wipe) aF = [100 + 25 * Math.sin(t * 10), 60 + 30 * Math.cos(t * 10)];
    if (pose.swing) aF = [150 - 110 * Math.abs(Math.sin(t * 5)), 10];
    if (pose.eat) aF = [40 + 20 * Math.abs(Math.sin(t * 5)), 150];
    const hipY = sit ? L.th * 0.98 : L.th + L.sh;
    const hip = [0, -hipY];
    // legs
    const leg = (a, col2) => {
      if (sit) { const k = [hip[0] + L.th, hip[1]]; line(ctx, [hip, k, [k[0], k[1] + L.sh * 0.98]], L.w, col2); return; }
      const k = vec(a[0], L.th), kn = [hip[0] + k[0], hip[1] + k[1]]; const k2 = vec(a[0] + a[1], L.sh); line(ctx, [hip, kn, [kn[0] + k2[0], kn[1] + k2[1]]], L.w, col2);
    };
    leg(lB, dk);
    // arms helper
    const tv = vec(180 - torso, L.tor); const sh = [hip[0] + tv[0] * -1 * -1 * 0 + Math.sin((torso * Math.PI) / 180) * L.tor, hip[1] - Math.cos((torso * Math.PI) / 180) * L.tor];
    const arm = (a, col2) => { const u = vec(a[0], L.ua), e = [sh[0] + u[0], sh[1] + u[1]]; const w2 = vec(a[0] + a[1], L.fa), h = [e[0] + w2[0], e[1] + w2[1]]; line(ctx, [sh, e, h], L.w - 2, col2); return h; };
    arm(aB, dk);
    // torso
    line(ctx, [[hip[0], hip[1] - 6], [sh[0], sh[1] + 14]], L.tw, col);
    if (o.shirt) { ctx.save(); ctx.globalAlpha = 0.9; line(ctx, [[hip[0], hip[1] - 14], [sh[0], sh[1] + 20]], L.tw - 18, C.white); ctx.restore(); }
    if (o.wet) { ctx.fillStyle = C.blue; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(-10 + i * 9, hip[1] + 10 + ((t * 120 + i * 30) % 60), 5, 0, 7); ctx.fill(); } }
    leg(lF, col);
    // accessories on torso
    const acc = [].concat(o.acc || []);
    if (acc.includes('tie')) { ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(sh[0] - 8, sh[1] + 12); ctx.lineTo(sh[0] + 8, sh[1] + 12); ctx.lineTo(sh[0] + 4, sh[1] + 62); ctx.lineTo(sh[0], sh[1] + 70); ctx.lineTo(sh[0] - 4, sh[1] + 62); ctx.closePath(); ctx.fill(); }
    if (acc.includes('apron')) { ctx.fillStyle = C.white; rr(ctx, sh[0] - 22, sh[1] + 34, 44, 70, 8); ctx.fill(); }
    if (acc.includes('staff')) { ctx.fillStyle = C.yellow; rr(ctx, sh[0] - 16, sh[1] + 40, 32, 22, 4); ctx.fill(); }
    // head
    const hv = vec(180 - torso - (pose.head || 0), L.hr + 16);
    const hc = [sh[0] + Math.sin(((torso + (pose.head || 0)) * Math.PI) / 180) * (L.hr + 14), sh[1] - Math.cos(((torso + (pose.head || 0)) * Math.PI) / 180) * (L.hr + 14)];
    void hv;
    ctx.beginPath(); ctx.arc(hc[0], hc[1], L.hr, 0, Math.PI * 2); ctx.fillStyle = pose.grey ? shade(col, 0.2) : col; ctx.fill();
    // face (in the facing direction)
    const eyesShut = pose.eyesShut || o.eyes === 'shut';
    ctx.fillStyle = C.ink; ctx.strokeStyle = C.ink;
    const ex = hc[0] + 12, ey = hc[1] - 4;
    if (o.eyes === 'spin') { for (const dx of [-8, 14]) { ctx.beginPath(); for (let a = 0; a < 12; a += 0.4) ctx.lineTo(ex + dx + Math.cos(a + t * 8) * a * 0.6, ey + Math.sin(a + t * 8) * a * 0.6); ctx.lineWidth = 2.5; ctx.stroke(); } }
    else if (eyesShut || o.eyes === 'tired') { ctx.lineWidth = 4; line(ctx, [[ex - 14, ey], [ex - 4, ey]], 4); line(ctx, [[ex + 8, ey], [ex + 18, ey]], 4); }
    else if (o.eyes !== false) { ctx.beginPath(); ctx.arc(ex - 8, ey, 4.5, 0, 7); ctx.arc(ex + 13, ey, 4.5, 0, 7); ctx.fill(); }
    const mouth = o.mouth || pose.mouth;
    if (mouth === 'o') { ctx.beginPath(); ctx.ellipse(ex + 4, ey + 18, 6, 8, 0, 0, 7); ctx.fill(); }
    else if (mouth === 'smile') { ctx.beginPath(); ctx.arc(ex + 4, ey + 10, 10, 0.2 * Math.PI, 0.8 * Math.PI); ctx.lineWidth = 4; ctx.stroke(); }
    else if (mouth === 'flat') line(ctx, [[ex - 4, ey + 18], [ex + 12, ey + 18]], 4);
    // hats
    if (acc.includes('helmet')) { ctx.fillStyle = C.green; ctx.beginPath(); ctx.arc(hc[0], hc[1] - 4, L.hr + 5, Math.PI, 0); ctx.fill(); ctx.fillRect(hc[0] - L.hr - 5, hc[1] - 6, 2 * L.hr + 22, 8); }
    if (acc.includes('guard') || acc.includes('post')) { ctx.fillStyle = acc.includes('post') ? C.red : C.night; ctx.beginPath(); ctx.arc(hc[0], hc[1] - 14, L.hr - 2, Math.PI, 0); ctx.fill(); ctx.fillRect(hc[0] - 6, hc[1] - 18, L.hr + 22, 9); }
    if (acc.includes('cap')) { ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(hc[0] - 56, hc[1] - 30); ctx.lineTo(hc[0], hc[1] - 54); ctx.lineTo(hc[0] + 56, hc[1] - 30); ctx.lineTo(hc[0], hc[1] - 8); ctx.closePath(); ctx.fill(); line(ctx, [[hc[0] + 40, hc[1] - 30], [hc[0] + 44, hc[1] + 4]], 4, C.gold); }
    if (acc.includes('glasses')) { ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ex - 8, ey, 9, 0, 7); ctx.moveTo(ex + 22, ey); ctx.arc(ex + 13, ey, 9, 0, 7); ctx.stroke(); }
    if (acc.includes('headset')) { ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(hc[0], hc[1], L.hr + 4, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); circ(ctx, hc[0] + 8, hc[1] + 10, 8, C.ink, 0); }
    if (pose.grey) { ctx.fillStyle = C.white; ctx.beginPath(); ctx.arc(hc[0] - 6, hc[1] - 18, 26, Math.PI * 1.05, Math.PI * 1.95); ctx.fill(); }
    if (o.sweat) { const k = (t * 1.3) % 1; ctx.fillStyle = C.blue; ctx.beginPath(); ctx.ellipse(hc[0] - 30, hc[1] - 18 + k * 24, 7, 11, 0, 0, 7); ctx.fill(); }
    if (pose.stars) for (let i = 0; i < 3; i++) { const a = t * 5 + (i * Math.PI * 2) / 3; star(ctx, hc[0] + Math.cos(a) * 52, hc[1] - 46 + Math.sin(a) * 14, 13, 5, 0.45); }
    // front arm last
    const hand = arm(aF, col);
    // hand props
    const pr = pose.prop;
    if (pr === 'phone') { ctx.save(); ctx.translate(hand[0] + 6, hand[1] - 10); ctx.rotate(-0.3); box(ctx, -12, -22, 26, 44, C.ink, 5, 0); ctx.fillStyle = C.sky; ctx.fillRect(-8, -18, 18, 34); ctx.restore(); }
    if (pr === 'phoneEar') { ctx.save(); ctx.translate(hc[0] + 26, hc[1] + 6); ctx.rotate(0.3); box(ctx, -10, -22, 20, 44, C.ink, 5, 0); ctx.restore(); }
    if (pr === 'trophy') { ctx.save(); ctx.translate(hand[0], hand[1] - 34); ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(-26, -26); ctx.lineTo(26, -26); ctx.lineTo(16, 10); ctx.lineTo(-16, 10); ctx.closePath(); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.fillRect(-5, 10, 10, 16); box(ctx, -18, 24, 36, 10, C.gold, 3, 3); ctx.restore(); }
    if (pr === 'megaphone') { ctx.save(); ctx.translate(hand[0], hand[1]); ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(-6, -10); ctx.lineTo(50, -34); ctx.lineTo(50, 34); ctx.lineTo(-6, 10); ctx.closePath(); ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore(); }
    if (pr === 'hammer') { ctx.save(); ctx.translate(hand[0], hand[1]); line(ctx, [[0, 0], [0, -50]], 8, C.wood); box(ctx, -22, -68, 44, 22, C.inkSoft, 4, 3); ctx.restore(); }
    if (pr === 'gun') { ctx.save(); ctx.translate(hand[0], hand[1]); box(ctx, -10, -16, 64, 22, C.blue, 8, 4); box(ctx, -6, -40, 22, 26, C.yellow, 6, 4); ctx.restore(); }
    if (pr === 'cloth') box(ctx, hand[0] - 14, hand[1] - 14, 28, 28, C.yellow, 4, 3);
    if (pr === 'thumb') { circ(ctx, hand[0], hand[1], 13, col, 0); line(ctx, [[hand[0], hand[1] - 6], [hand[0], hand[1] - 28]], 11, col); }
    if (pr === 'cane') line(ctx, [hand, [hand[0] + 4, GY - (o.y != null ? o.y : GY) + hipY * 0 + 0 - hand[1] * 0 + 0]], 0);
    if (pr === 'cane') line(ctx, [hand, [hand[0] + 6, 0]], 7, C.wood);
    if (o.papers) { box(ctx, hand[0] - 30, hand[1] - 50, 60, 40, C.white, 4, 3); box(ctx, hand[0] - 26, hand[1] - 70, 60, 40, C.white, 4, 3); }
    if (o.blanket) { ctx.save(); ctx.fillStyle = C.blue; ctx.globalAlpha = 0.95; rr(ctx, -40, -150, 80, 140, 18); ctx.fill(); ctx.restore(); }
    ctx.restore();
    if (o.label) { ctx.save(); label(ctx, o.label, o.x, (o.y || GY) - 300 * s, 260, 30, C.you); ctx.restore(); }
  }

  // ───────────── icons (centered at x,y; ~120px at s=1) ─────────────
  const ICON = {
    phone(ctx, o, t) {
      box(ctx, -70, -120, 140, 240, C.ink, 22, 0);
      ctx.fillStyle = o.night ? C.night : C.white; rr(ctx, -60, -104, 120, 200, 10); ctx.fill();
      if (o.apps) { const cols = [C.red, C.you, C.blue, C.green, C.gold, C.partner, C.mum, C.aunt, C.other]; for (let i = 0; i < 9; i++) { const x = -42 + (i % 3) * 42, y = -82 + Math.floor(i / 3) * 46; const gone = o.del ? ramp(t, 0.8 + i * 0.08, 1.0 + i * 0.08) : 0; if (gone < 1) { ctx.globalAlpha = 1 - gone; box(ctx, x - 16, y - 16, 32, 32, cols[i], 8, 3); ctx.globalAlpha = 1; } } return; }
      if (o.sticker) { ctx.save(); ctx.translate(0, -10); circ(ctx, 0, 0, 40, '#C69A6B', 4); circ(ctx, -30, -30, 13, '#C69A6B', 4); circ(ctx, 30, -30, 13, '#C69A6B', 4); circ(ctx, 0, 0, 40, '#C69A6B', 0); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(-13, -6, 4, 0, 7); ctx.arc(13, -6, 4, 0, 7); ctx.fill(); heartPath(ctx, 0, 18, 14); ctx.fillStyle = C.red; ctx.fill(); ctx.restore(); return; }
      if (o.t) { const w = 104; ctx.save(); const bw = Math.min(w, 20 + o.t.length * 12); box(ctx, -52, -60, w, 92, o.t.length < 6 ? C.green : C.sky, 14, 3); label(ctx, o.t, 0, -14, w - 12, 24); ctx.restore(); }
    },
    chat(ctx) { box(ctx, -56, -40, 112, 70, C.white, 16, 4); ctx.beginPath(); ctx.moveTo(-30, 28); ctx.lineTo(-40, 50); ctx.lineTo(-10, 30); ctx.fillStyle = C.white; ctx.fill(); line(ctx, [[-36, -16], [36, -16]], 7, C.inkSoft); line(ctx, [[-36, 6], [16, 6]], 7, C.inkSoft); },
    kiss(ctx) { circ(ctx, 0, 0, 44, '#C69A6B', 4); circ(ctx, -32, -32, 14, '#C69A6B', 4); circ(ctx, 32, -32, 14, '#C69A6B', 4); circ(ctx, 0, 0, 42, '#C69A6B', 0); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(-14, -8, 4, 0, 7); ctx.arc(14, -8, 4, 0, 7); ctx.fill(); heartPath(ctx, 0, 18, 15); ctx.fillStyle = C.red; ctx.fill(); },
    laptop(ctx) { box(ctx, -150, -100, 300, 190, C.ink, 14, 0); ctx.fillStyle = C.sky; ctx.fillRect(-136, -88, 272, 166); const cs = [C.other, C.mum, C.aunt, C.partner, C.other, C.kid]; for (let i = 0; i < 6; i++) { const x = -136 + (i % 3) * 91, y = -88 + Math.floor(i / 3) * 83; ctx.strokeStyle = C.white; ctx.lineWidth = 3; ctx.strokeRect(x, y, 91, 83); circ(ctx, x + 45, y + 34, 16, cs[i], 0); ctx.fillStyle = cs[i]; ctx.fillRect(x + 25, y + 54, 40, 29); } box(ctx, -180, 90, 360, 22, C.inkSoft, 8, 4); },
    screen(ctx, o) { box(ctx, -200, -120, 400, 240, C.white, 10, 6); label(ctx, o.t || '', 0, -50, 360, 40); for (let i = 0; i < 3; i++) line(ctx, [[-150, 10 + i * 34], [150 - i * 60, 10 + i * 34]], 10, C.paper2); line(ctx, [[0, 120], [0, 200]], 8); },
    mic(ctx, o, t) { box(ctx, -30, -70, 60, 100, C.inkSoft, 30, 5); line(ctx, [[-44, 0], [-44, 20], [0, 50], [44, 20], [44, 0]], 6); line(ctx, [[0, 50], [0, 80]], 6); if (o.on) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 10); circ(ctx, 42, -62, 13, C.red, 0); ctx.globalAlpha = 1; } },
    cam(ctx, o, t) { box(ctx, -60, -36, 90, 72, C.inkSoft, 10, 5); ctx.beginPath(); ctx.moveTo(30, -10); ctx.lineTo(64, -30); ctx.lineTo(64, 30); ctx.lineTo(30, 10); ctx.fillStyle = C.inkSoft; ctx.fill(); ctx.stroke(); if (o.on) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 10); circ(ctx, -40, -50, 12, C.red, 0); ctx.globalAlpha = 1; } },
    noodle(ctx) { ctx.beginPath(); ctx.moveTo(-50, -40); ctx.lineTo(50, -40); ctx.lineTo(38, 56); ctx.lineTo(-38, 56); ctx.closePath(); ctx.fillStyle = C.yellow; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.fillStyle = C.red; ctx.fillRect(-44, -6, 88, 22); for (let i = 0; i < 4; i++) line(ctx, [[-30 + i * 20, -40], [-26 + i * 20, -66]], 5, '#E9C46A'); },
    cup(ctx, o) { ctx.beginPath(); ctx.moveTo(-34, -40); ctx.lineTo(34, -40); ctx.lineTo(26, 40); ctx.lineTo(-26, 40); ctx.closePath(); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = '#6B4A2E'; ctx.fillRect(-30, -20, 60, 18); if (o.spill) { ctx.fillStyle = '#6B4A2E'; ctx.beginPath(); ctx.ellipse(60, 48, 70, 12, 0, 0, 7); ctx.fill(); } },
    speaker(ctx, o, t) { box(ctx, -50, -80, 100, 160, C.ink, 12, 0); const k = 1 + 0.08 * Math.sin(t * 16); circ(ctx, 0, -34, 22 * k, C.inkSoft, 0); circ(ctx, 0, 30, 34 * k, C.inkSoft, 0); },
    stairs(ctx) { ctx.fillStyle = C.paper2; ctx.beginPath(); ctx.moveTo(-160, 120); for (let i = 0; i < 5; i++) { ctx.lineTo(-160 + i * 64, 120 - i * 48); ctx.lineTo(-160 + (i + 1) * 64, 120 - i * 48); } ctx.lineTo(160, 120); ctx.closePath(); ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke(); },
    train(ctx, o, t) { const dx = o.move ? ((t * 900) % 1400) - 700 : 0; ctx.save(); ctx.translate(dx, 0); box(ctx, -420, -90, 840, 180, '#D7DEE5', 30, 6); for (let i = 0; i < 6; i++) box(ctx, -380 + i * 130, -60, 100, 64, C.sky, 8, 4); ctx.fillStyle = C.green; ctx.fillRect(-420, 30, 840, 18); ctx.restore(); },
    house(ctx, o) { ctx.beginPath(); ctx.moveTo(-120, -20); ctx.lineTo(0, -120); ctx.lineTo(120, -20); ctx.closePath(); ctx.fillStyle = C.red; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = C.ink; ctx.stroke(); box(ctx, -100, -20, 200, 140, C.white, 4, 6); box(ctx, -24, 40, 48, 80, C.wood, 4, 4); box(ctx, -82, 0, 44, 40, C.sky, 4, 4); box(ctx, 38, 0, 44, 40, C.sky, 4, 4); if (o.locked) { box(ctx, -16, 70, 32, 26, C.gold, 4, 3); ctx.beginPath(); ctx.arc(0, 70, 10, Math.PI, 0); ctx.lineWidth = 5; ctx.stroke(); } },
    book(ctx, o) { box(ctx, -70, -90, 140, 180, C.blue, 8, 5); box(ctx, -54, -70, 108, 56, C.white, 4, 3); label(ctx, o.t || '', 0, -42, 100, 20); },
    heart(ctx, o, t) { const k = 1 + 0.08 * Math.sin(t * 9); ctx.save(); ctx.scale(k, k); heartPath(ctx, 0, 10, 60); ctx.fillStyle = C.red; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.restore(); },
    like(ctx) { box(ctx, -44, -44, 88, 88, C.blue, 14, 4); ctx.fillStyle = C.white; rr(ctx, -10, -18, 30, 40, 6); ctx.fill(); ctx.fillRect(-24, -2, 12, 24); ctx.beginPath(); ctx.moveTo(-6, -16); ctx.lineTo(4, -34); ctx.lineTo(12, -18); ctx.fill(); },
    chartup(ctx) { box(ctx, -110, -90, 220, 180, C.white, 10, 5); line(ctx, [[-80, 60], [-30, 20], [10, 36], [80, -60]], 10, C.green); ctx.fillStyle = C.green; ctx.beginPath(); ctx.moveTo(80, -60); ctx.lineTo(50, -56); ctx.lineTo(76, -30); ctx.fill(); },
    chartdown(ctx) { box(ctx, -110, -90, 220, 180, C.white, 10, 5); line(ctx, [[-80, -60], [-30, -20], [10, -36], [80, 64]], 10, C.red); ctx.fillStyle = C.red; ctx.beginPath(); ctx.moveTo(80, 64); ctx.lineTo(48, 58); ctx.lineTo(78, 34); ctx.fill(); },
    phonering(ctx, o, t) { ctx.save(); ctx.rotate(0.2 * Math.sin(t * 30)); box(ctx, -40, -26, 80, 52, C.red, 14, 4); circ(ctx, 0, 0, 12, C.white, 0); ctx.restore(); },
    door(ctx, o) { box(ctx, -150, -230, 300, 460, 'rgba(180,215,230,0.55)', 6, 8); line(ctx, [[-90, -150], [-40, -200]], 8, 'rgba(255,255,255,0.9)'); line(ctx, [[-90, -100], [0, -190]], 8, 'rgba(255,255,255,0.7)'); line(ctx, [[110, -30], [110, 30]], 10, C.inkSoft); },
    calendar(ctx, o) { box(ctx, -80, -80, 160, 160, C.white, 10, 5); ctx.fillStyle = C.red; rr(ctx, -80, -80, 160, 44, 10); ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); label(ctx, o.t || '', 0, 22, 140, 60, C.ink, 800); },
    wallet(ctx, o, t) { box(ctx, -90, -60, 180, 120, '#7A5232', 16, 5); box(ctx, 20, -20, 70, 40, '#5E3D24', 10, 4); if (o.empty) { ctx.save(); ctx.translate(0, -90 - ((t * 40) % 40)); ctx.fillStyle = C.inkSoft; ctx.beginPath(); ctx.ellipse(-14, 0, 16, 8, -0.5, 0, 7); ctx.ellipse(14, 0, 16, 8, 0.5, 0, 7); ctx.fill(); ctx.restore(); } },
    money(ctx, o) { box(ctx, -90, -48, 180, 96, '#9BC59D', 8, 5); circ(ctx, 0, 0, 28, '#7FB083', 4); if (o.t) label(ctx, o.t, 0, 0, 160, 40, C.ink, 800); },
    hotpot(ctx) { ctx.beginPath(); ctx.ellipse(0, 0, 110, 40, 0, 0, 7); ctx.fillStyle = '#C0C6CC'; ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, -6, 90, 26, 0, 0, 7); ctx.fillStyle = '#E08A4C'; ctx.fill(); },
    water(ctx) { ctx.beginPath(); ctx.moveTo(-24, -40); ctx.lineTo(24, -40); ctx.lineTo(18, 40); ctx.lineTo(-18, 40); ctx.closePath(); ctx.fillStyle = 'rgba(180,215,230,0.7)'; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke(); },
    moon(ctx) { circ(ctx, 0, 0, 50, C.yellow, 4); circ(ctx, 22, -14, 44, C.wall, 0); },
    gift(ctx) { box(ctx, -50, -40, 100, 84, C.red, 6, 5); ctx.fillStyle = C.yellow; ctx.fillRect(-10, -40, 20, 84); ctx.fillRect(-50, -8, 100, 18); ctx.beginPath(); ctx.ellipse(-18, -50, 18, 10, 0.4, 0, 7); ctx.ellipse(18, -50, 18, 10, -0.4, 0, 7); ctx.fill(); },
    box(ctx, o) { box(ctx, -60, -50, 120, 100, '#C89B65', 6, 5); line(ctx, [[-60, -14], [60, -14]], 4, '#9A6E3E'); if (o && o.t) label(ctx, o.t, 0, 18, 110, 24); },
    mountain(ctx) { ctx.beginPath(); ctx.moveTo(-220, 140); ctx.lineTo(0, -120); ctx.lineTo(220, 140); ctx.closePath(); ctx.fillStyle = C.green; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-50, -60); ctx.lineTo(0, -120); ctx.lineTo(50, -60); ctx.lineTo(20, -50); ctx.lineTo(0, -66); ctx.lineTo(-24, -48); ctx.closePath(); ctx.fillStyle = C.white; ctx.fill(); },
    cake(ctx, o) { box(ctx, -80, -20, 160, 80, C.pink, 10, 5); box(ctx, -80, -20, 160, 24, C.white, 10, 4); line(ctx, [[0, -20], [0, -54]], 8, C.blue); ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.ellipse(0, -64, 8, 12, 0, 0, 7); ctx.fill(); if (o.t) label(ctx, o.t, 0, 28, 140, 34, C.ink, 800); },
    frame(ctx, o) { box(ctx, -170, -110, 340, 220, C.gold, 8, 6); box(ctx, -146, -86, 292, 172, C.white, 4, 4); label(ctx, o.t || '', 0, 0, 260, 40, C.ink, 800); },
    pig(ctx, o, t) { ctx.save(); circ(ctx, 0, 0, 56, C.pink, 5); ctx.beginPath(); ctx.ellipse(48, 6, 16, 20, 0, 0, 7); ctx.fillStyle = C.pink; ctx.fill(); ctx.stroke(); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(44, 2, 3.5, 0, 7); ctx.arc(52, 10, 3.5, 0, 7); ctx.arc(24, -18, 5, 0, 7); ctx.fill(); ctx.fillRect(-16, -58, 30, 7); line(ctx, [[-30, 48], [-30, 70]], 12, shade(C.pink, -0.2)); line(ctx, [[24, 48], [24, 70]], 12, shade(C.pink, -0.2)); ctx.restore(); },
    card(ctx) { box(ctx, -120, -76, 240, 152, C.blue, 16, 5); ctx.fillStyle = C.ink; ctx.fillRect(-120, -40, 240, 26); box(ctx, -90, 10, 50, 36, C.gold, 6, 3); },
    letter(ctx, o) { ctx.save(); if (o.crumple) ctx.rotate(-0.25); box(ctx, -100, -66, 200, 132, C.white, 6, 5); line(ctx, [[-100, -66], [0, 10], [100, -66]], 4); if (o.t) label(ctx, o.t, 0, 34, 180, 28, C.red, 800); if (o.crumple) { line(ctx, [[-80, 40], [-20, 20], [30, 50], [80, 20]], 3, C.inkSoft); } ctx.restore(); },
    bank(ctx) { ctx.beginPath(); ctx.moveTo(-90, -30); ctx.lineTo(0, -90); ctx.lineTo(90, -30); ctx.closePath(); ctx.fillStyle = C.paper2; ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); for (let i = 0; i < 4; i++) box(ctx, -76 + i * 44, -24, 20, 90, C.white, 3, 4); box(ctx, -96, 66, 192, 20, C.paper2, 3, 4); },
    photo(ctx, o) { box(ctx, -44, -54, 88, 108, C.white, 6, 4); const c = [C.other, C.mum, C.aunt, C.partner][(Math.abs(o.n | 0)) % 4]; circ(ctx, 0, -12, 18, c, 0); ctx.fillStyle = c; ctx.fillRect(-24, 10, 48, 34); },
    basket(ctx) { ctx.beginPath(); ctx.moveTo(-90, -10); ctx.lineTo(90, -10); ctx.lineTo(70, 70); ctx.lineTo(-70, 70); ctx.closePath(); ctx.fillStyle = C.wood; ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); ctx.beginPath(); ctx.arc(0, -10, 80, Math.PI, 0); ctx.stroke(); circ(ctx, -40, -24, 24, C.red, 4); circ(ctx, 6, -30, 26, C.yellow, 4); circ(ctx, 46, -20, 22, C.green, 4); box(ctx, -30, 10, 60, 30, C.white, 4, 3); },
    popcorn(ctx) { ctx.beginPath(); ctx.moveTo(-50, -30); ctx.lineTo(50, -30); ctx.lineTo(36, 70); ctx.lineTo(-36, 70); ctx.closePath(); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); ctx.fillStyle = C.red; for (let i = 0; i < 3; i++) ctx.fillRect(-40 + i * 30, -30, 12, 100); for (let i = 0; i < 5; i++) circ(ctx, -40 + i * 20, -40, 16, '#FFF3C4', 3); },
    ticket(ctx) { box(ctx, -60, -32, 120, 64, C.gold, 8, 4); line(ctx, [[20, -32], [20, 32]], 3); },
    flower(ctx, o, t) { const fy = o.fly ? -Math.abs(Math.sin(t * 3)) * 60 : 0; ctx.save(); ctx.translate(0, fy); line(ctx, [[0, 0], [-10, 70]], 8, C.green); line(ctx, [[0, 0], [16, 66]], 8, C.green); for (let i = 0; i < 3; i++) { const x = -26 + i * 26; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + i; circ(ctx, x + Math.cos(a) * 12, -10 + Math.sin(a) * 12, 10, [C.pink, C.red, C.yellow][i], 0); } circ(ctx, x, -10, 7, C.gold, 0); } ctx.restore(); },
    dog(ctx, o, t) { const b = o.run ? Math.abs(Math.sin(t * 12)) * 12 : 0; ctx.save(); ctx.translate(0, -b); ctx.beginPath(); ctx.ellipse(0, 0, 70, 34, 0, 0, 7); ctx.fillStyle = '#D9A066'; ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); circ(ctx, -70, -30, 30, '#D9A066', 5); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(-80, -36, 4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(-60, -54, 10, 20, -0.4, 0, 7); ctx.fillStyle = '#B57D45'; ctx.fill(); for (const x of [-46, -20, 30, 54]) line(ctx, [[x, 24], [x + 6 * Math.sin(t * 12 + x), 60]], 12, '#B57D45'); line(ctx, [[66, -8], [96, -30 + 10 * Math.sin(t * 15)]], 10, '#B57D45'); ctx.restore(); },
    clock(ctx, o, t) { circ(ctx, 0, 0, 74, C.white, 6); const a = t * 3; line(ctx, [[0, 0], [Math.sin(a) * 50, -Math.cos(a) * 50]], 6); line(ctx, [[0, 0], [Math.sin(a / 12) * 34, -Math.cos(a / 12) * 34]], 8); if (o.t) { box(ctx, -66, 84, 132, 52, C.ink, 10, 0); label(ctx, o.t, 0, 110, 120, 34, C.white, 800); } if (o.real) { label(ctx, `(จริงๆ ${o.real})`, 0, 168, 220, 30, C.red, 800); } },
    story(ctx, o) { circ(ctx, 0, 0, 40, C.white, 0); ctx.lineWidth = 7; ctx.strokeStyle = C.partner; ctx.beginPath(); ctx.arc(0, 0, 40, 0, 7); ctx.stroke(); circ(ctx, 0, 0, 30, [C.other, C.mum, C.aunt, C.kid][(o.n | 0) % 4], 0); },
    ring(ctx) { ctx.lineWidth = 12; ctx.strokeStyle = C.gold; ctx.beginPath(); ctx.arc(0, 10, 40, 0, 7); ctx.stroke(); star(ctx, 0, -36, 20, 4, 0.5, C.sky); },
    rice(ctx) { ctx.beginPath(); ctx.ellipse(0, 20, 64, 22, 0, 0, 7); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.beginPath(); ctx.arc(-10, 10, 30, Math.PI, 0); ctx.fillStyle = '#FFF7E0'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#F1D7A8'; rr(ctx, 6, -12, 44, 22, 8); ctx.fill(); ctx.stroke(); },
    scale(ctx) { box(ctx, -110, -26, 220, 52, C.white, 14, 5); box(ctx, -40, -18, 80, 34, C.ink, 6, 0); label(ctx, '??', 0, 0, 70, 26, C.red, 800); },
    dumbbell(ctx) { line(ctx, [[-60, 0], [60, 0]], 12, C.inkSoft); box(ctx, -86, -34, 26, 68, C.ink, 6, 0); box(ctx, 60, -34, 26, 68, C.ink, 6, 0); },
    toilet(ctx) { box(ctx, -40, -140, 80, 70, C.white, 8, 5); ctx.beginPath(); ctx.ellipse(0, -40, 70, 26, 0, 0, 7); ctx.fillStyle = C.white; ctx.fill(); ctx.lineWidth = 5; ctx.stroke(); ctx.beginPath(); ctx.moveTo(-56, -36); ctx.lineTo(-36, 60); ctx.lineTo(36, 60); ctx.lineTo(56, -36); ctx.fill(); ctx.stroke(); },
    plug(ctx) { box(ctx, -50, -60, 100, 120, C.white, 10, 5); for (const dx of [-18, 18]) box(ctx, dx - 6, -20, 12, 30, C.ink, 3, 0); line(ctx, [[0, 60], [-30, 160], [-120, 190]], 6, C.ink); },
    gold(ctx) { ctx.beginPath(); ctx.moveTo(-50, 26); ctx.lineTo(-34, -24); ctx.lineTo(34, -24); ctx.lineTo(50, 26); ctx.closePath(); ctx.fillStyle = C.gold; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke(); line(ctx, [[-24, -12], [10, -12]], 4, '#FFF3C4'); },
    doc(ctx, o) { box(ctx, -60, -80, 120, 160, C.white, 6, 4); if (o.t) label(ctx, o.t, 0, -40, 106, 26, C.red, 800); for (let i = 0; i < 3; i++) line(ctx, [[-40, 6 + i * 22], [40 - i * 16, 6 + i * 22]], 6, C.paper2); },
    tv(ctx, o, t) { box(ctx, -200, -130, 400, 260, C.ink, 18, 0); ctx.fillStyle = C.sky; ctx.fillRect(-184, -114, 368, 228); ctx.fillStyle = C.red; ctx.fillRect(-184, 50, 368, 64); label(ctx, o.t || '', 0, 82, 350, 30, C.white, 800); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 8); circ(ctx, -150, -84, 12, C.red, 0); ctx.globalAlpha = 1; label(ctx, 'LIVE', -100, -84, 80, 26, C.red, 800); circ(ctx, 0, -20, 40, C.you, 0); ctx.fillStyle = C.you; ctx.fillRect(-40, 16, 80, 34); },
    cctv(ctx, o, t) { ctx.save(); ctx.rotate(0.25 + 0.1 * Math.sin(t * 2)); box(ctx, -70, -28, 120, 56, C.white, 10, 5); circ(ctx, 50, 0, 18, C.ink, 0); ctx.restore(); line(ctx, [[-60, 0], [-60, -70]], 8); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 8); circ(ctx, -40, -10, 8, C.red, 0); ctx.globalAlpha = 1; },
    podium(ctx) { ctx.beginPath(); ctx.moveTo(-90, -60); ctx.lineTo(90, -60); ctx.lineTo(70, 80); ctx.lineTo(-70, 80); ctx.closePath(); ctx.fillStyle = C.wood; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke(); },
    krathong(ctx, o, t) { const dx = o.back ? -Math.sin(t * 1.2) * 60 : 0; ctx.save(); ctx.translate(dx, Math.sin(t * 3) * 4); ctx.beginPath(); ctx.ellipse(0, 10, 60, 18, 0, 0, 7); ctx.fillStyle = C.green; ctx.fill(); ctx.lineWidth = 4; ctx.strokeStyle = C.ink; ctx.stroke(); for (let i = 0; i < 6; i++) { const a = Math.PI + (i / 5) * Math.PI; circ(ctx, Math.cos(a) * 40, 4 + Math.sin(a) * 20, 12, [C.pink, C.yellow, C.white][i % 3], 0); } line(ctx, [[0, 0], [0, -44]], 6, C.white); ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.ellipse(0, -52, 6, 10, 0, 0, 7); ctx.fill(); ctx.restore(); },
    fan(ctx, o, t) { line(ctx, [[0, 40], [0, 160]], 12, C.inkSoft); box(ctx, -60, 150, 120, 24, C.inkSoft, 8, 4); circ(ctx, 0, 0, 90, C.white, 6); ctx.save(); ctx.rotate(o.spin ? t * 25 : 0); for (let i = 0; i < 3; i++) { ctx.rotate((Math.PI * 2) / 3); ctx.beginPath(); ctx.ellipse(0, -40, 22, 40, 0, 0, 7); ctx.fillStyle = C.sky; ctx.fill(); ctx.stroke(); } ctx.restore(); box(ctx, 40, 20, 30, 50, C.ink, 5, 0); },
    temple(ctx) { ctx.beginPath(); ctx.moveTo(-160, 40); ctx.lineTo(-100, -40); ctx.lineTo(-40, -110); ctx.lineTo(0, -190); ctx.lineTo(40, -110); ctx.lineTo(100, -40); ctx.lineTo(160, 40); ctx.closePath(); ctx.fillStyle = C.red; ctx.fill(); ctx.lineWidth = 6; ctx.strokeStyle = C.ink; ctx.stroke(); box(ctx, -130, 40, 260, 120, C.white, 4, 6); box(ctx, -30, 70, 60, 90, C.gold, 4, 5); line(ctx, [[0, -190], [0, -240]], 6, C.gold); },
    bag(ctx) { box(ctx, -70, -50, 140, 110, C.you, 14, 5); line(ctx, [[-30, -50], [-20, -80], [20, -80], [30, -50]], 6); },
    camera(ctx, o, t) { box(ctx, -80, -50, 160, 100, C.ink, 14, 0); box(ctx, -40, -70, 50, 26, C.ink, 6, 0); circ(ctx, 0, 0, 34, C.inkSoft, 5); circ(ctx, 0, 0, 18, C.sky, 0); if (o.flash && Math.sin(t * 6) > 0.6) { star(ctx, -50, -90, 40, 8, 0.4, '#FFFFFF'); } },
    bike(ctx) { circ(ctx, -80, 30, 40, C.white, 8); circ(ctx, 90, 30, 40, C.white, 8); line(ctx, [[-80, 30], [-20, -30], [60, -30], [90, 30]], 10, C.red); line(ctx, [[60, -30], [70, -70]], 8); line(ctx, [[50, -74], [90, -66]], 8); box(ctx, -50, -50, 80, 22, C.ink, 8, 0); },
    fryer(ctx) { box(ctx, -70, -80, 140, 160, C.ink, 30, 0); box(ctx, -54, -10, 108, 70, C.inkSoft, 14, 4); circ(ctx, 0, -44, 14, C.you, 0); line(ctx, [[-30, 26], [30, 26]], 8, C.ink); },
    tvset(ctx, o) { box(ctx, -210, -130, 420, 250, C.ink, 14, 0); ctx.fillStyle = C.night; ctx.fillRect(-194, -114, 388, 218); circ(ctx, 0, -30, 36, C.partner, 0); box(ctx, -120, 30, 240, 56, C.white, 10, 3); label(ctx, o.t || '', 0, 58, 220, 28, C.ink, 800); line(ctx, [[-60, 120], [-80, 160]], 8); line(ctx, [[60, 120], [80, 160]], 8); },
    mirror(ctx) { ctx.beginPath(); ctx.ellipse(0, 0, 90, 130, 0, 0, 7); ctx.fillStyle = C.wood; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke(); ctx.beginPath(); ctx.ellipse(0, 0, 72, 112, 0, 0, 7); ctx.fillStyle = '#CFE6EE'; ctx.fill(); line(ctx, [[-30, -60], [10, -90]], 8, 'rgba(255,255,255,0.8)'); },
    bed(ctx) { box(ctx, -170, -30, 340, 60, C.white, 10, 5); box(ctx, -170, -90, 40, 150, C.wood, 8, 5); box(ctx, 130, -60, 40, 120, C.wood, 8, 5); box(ctx, -125, -62, 90, 34, '#E7EEF4', 14, 4); line(ctx, [[-150, 30], [-150, 70]], 10, C.wood); line(ctx, [[150, 30], [150, 70]], 10, C.wood); },
    umbrella(ctx, o) { ctx.beginPath(); ctx.moveTo(-110, 0); ctx.quadraticCurveTo(0, -150, 110, 0); ctx.closePath(); ctx.fillStyle = o.col || C.you; ctx.fill(); ctx.lineWidth = 5; ctx.strokeStyle = C.ink; ctx.stroke(); line(ctx, [[0, 0], [0, 110], [-22, 110]], 7); if (o.t) label(ctx, o.t, 0, -40, 160, 30, C.white, 800); },
    postit(ctx, o) { ctx.save(); ctx.rotate(-0.05); box(ctx, -60, -60, 120, 120, C.yellow, 4, 4); if (o.t) label(ctx, o.t, 0, 0, 100, 22, C.ink, 600); ctx.restore(); },
    sun(ctx, o, t) { ctx.save(); ctx.rotate(t * 0.5); for (let i = 0; i < 10; i++) { ctx.rotate(Math.PI / 5); line(ctx, [[0, 62], [0, 86]], 8, C.gold); } ctx.restore(); circ(ctx, 0, 0, 52, C.yellow, 5); },
  };
  function icon(ctx, o, t, appear) {
    const f = ICON[o.i]; if (!f) return;
    ctx.save(); ctx.translate(o.x, o.y); const s = (o.s || 1) * appear; ctx.scale(s, s); f(ctx, o, t); ctx.restore();
  }

  // ───────────── sets & effects ─────────────
  function sets(ctx, o, t) {
    switch (o.k) {
      case 'table': { const x = o.x != null ? o.x : 480, w = 420; const wob = o.wobble ? Math.sin(t * 6) * 0.03 : 0; ctx.save(); ctx.translate(x, GY - 120); ctx.rotate(wob); box(ctx, -w / 2, -16, w, 32, C.wood, 6, 5); line(ctx, [[-w / 2 + 30, 16], [-w / 2 + 30, 120]], 14, shade(C.wood, -0.2)); if (!o.wobble) line(ctx, [[w / 2 - 30, 16], [w / 2 - 30, 120]], 14, shade(C.wood, -0.2)); ctx.restore(); break; }
      case 'bus': { box(ctx, 40, 60, 880, 260, '#D7DEE5', 20, 6); for (let i = 0; i < 4; i++) box(ctx, 70 + i * 215, 90, 190, 140, C.sky, 10, 4); const k = (t * 300) % 215; ctx.save(); ctx.beginPath(); ctx.rect(70, 90, 835, 140); ctx.clip(); ctx.fillStyle = C.green; for (let i = -1; i < 6; i++) ctx.fillRect(70 + i * 215 - k + 60, 190, 50, 40); ctx.restore(); box(ctx, 300, GY - 140, 340, 40, C.blue, 10, 5); break; }
      case 'cinema': { ctx.fillStyle = C.night; ctx.fillRect(0, 0, PW, GY); box(ctx, 120, 40, 720, 260, '#E8EEF5', 8, 6); ctx.fillStyle = '#7B2D3A'; for (let i = 0; i < 6; i++) rr(ctx, 60 + i * 150, GY - 150, 120, 130, 20), ctx.fill(); break; }
      case 'counter': { box(ctx, 360, GY - 220, 560, 220, C.white, 6, 6); if (o.t) label(ctx, o.t, 640, GY - 280, 300, 60, C.ink, 800); break; }
      case 'water': { ctx.fillStyle = '#7FB3C8'; ctx.fillRect(0, GY - 120, PW, 260); for (let i = 0; i < 8; i++) line(ctx, [[i * 130 + ((t * 30) % 130), GY - 80 + (i % 2) * 40], [i * 130 + 60 + ((t * 30) % 130), GY - 80 + (i % 2) * 40]], 5, '#B9DCE8'); break; }
      case 'board': { box(ctx, 120, 40, 720, 300, '#2F4F3E', 10, 8); label(ctx, o.t || '', 480, 190, 660, 64, '#E9F2EA', 800); break; }
      case 'crowd': { const n = o.n || 16; for (let i = 0; i < n; i++) { const x = 30 + ((i * 83) % 900), row = Math.floor((i * 83) / 900); const c = [C.other, C.mum, C.aunt, C.kid, C.partner][i % 5]; ctx.save(); ctx.translate(x, GY + 100 - row * 30 + Math.sin(t * 6 + i) * 4); circ(ctx, 0, -110, 26, c, 0); line(ctx, [[0, -80], [0, 0]], 44, c); if (o.cams) { box(ctx, 14, -104, 40, 28, C.ink, 4, 0); if (Math.sin(t * 7 + i * 1.7) > 0.92) { ctx.fillStyle = 'rgba(255,255,255,0.95)'; star(ctx, 34, -90, 26, 8, 0.4, '#FFFFFF'); } } ctx.restore(); } break; }
      case 'stack': { const n = o.n || 10; for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(o.x + Math.sin(i * 2.3) * 6, o.y - 18 - i * 28); ctx.scale(0.62, 0.38); (ICON[o.i] || ICON.letter)(ctx, {}, t); ctx.restore(); } break; }
    }
  }
  function fx(ctx, o, t) {
    ctx.save(); ctx.translate(o.x, o.y);
    switch (o.i) {
      case 'shock': for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * 0.35; line(ctx, [[Math.cos(a) * 70, Math.sin(a) * 70], [Math.cos(a) * (100 + 10 * Math.sin(t * 20)), Math.sin(a) * (100 + 10 * Math.sin(t * 20))]], 7); } break;
      case 'zz': ctx.fillStyle = C.blue; for (let i = 0; i < 3; i++) { const k = (t * 0.8 + i / 3) % 1; ctx.globalAlpha = 1 - k; ctx.font = `800 ${40 + i * 10}px ${FONT}`; ctx.fillText('Z', 20 + k * 60, -k * 90); } break;
      case 'notes': for (let i = 0; i < 3; i++) { const k = (t * 0.7 + i / 3) % 1; ctx.globalAlpha = 1 - k; ctx.save(); ctx.translate(i * 60 + Math.sin(k * 6) * 20, -k * 120); circ(ctx, 0, 0, 13, C.ink, 0); line(ctx, [[12, 0], [12, -46], [32, -38]], 6); ctx.restore(); } break;
      case 'bonk': star(ctx, 0, 0, 60 + 10 * Math.sin(t * 20), 8, 0.5, C.yellow); break;
      case 'q': ctx.fillStyle = C.red; ctx.font = `800 90px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('?', Math.sin(t * 4) * 6, 0); break;
      case 'trail': for (let i = 0; i < 10; i++) { ctx.fillStyle = 'rgba(30,36,48,0.25)'; ctx.beginPath(); ctx.ellipse(i * 60, (i % 2) * 24, 14, 8, 0, 0, 7); ctx.fill(); } break;
      case 'fireworks': for (let j = 0; j < 2; j++) { const k = (t * 0.9 + j * 0.5) % 1; for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; ctx.globalAlpha = 1 - k; line(ctx, [[j * 160 + Math.cos(a) * 20 * k, j * 40 + Math.sin(a) * 20 * k], [j * 160 + Math.cos(a) * 90 * k, j * 40 + Math.sin(a) * 90 * k]], 6, [C.red, C.gold, C.blue][i % 3]); } } break;
      case 'splash': for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, k = (t * 1.5 + i * 0.07) % 1; ctx.fillStyle = C.blue; ctx.globalAlpha = 1 - k * 0.6; ctx.beginPath(); ctx.arc(Math.cos(a) * 140 * k, Math.sin(a) * 100 * k, 12, 0, 7); ctx.fill(); } break;
    }
    ctx.restore();
  }
  function bubble(ctx, o, appear) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(appear, appear);
    ctx.font = `800 44px ${FONT}`; const w = Math.min(560, ctx.measureText(o.t).width + 70);
    box(ctx, -w / 2, -50, w, 100, C.white, 40, 5); ctx.beginPath(); ctx.moveTo(-40, 46); ctx.lineTo(-70, 96); ctx.lineTo(-6, 48); ctx.fillStyle = C.white; ctx.fill(); ctx.stroke();
    label(ctx, o.t, 0, 0, w - 50, 44, C.ink, 800); ctx.restore();
  }
  function sign(ctx, o, appear) {
    ctx.save(); ctx.translate(o.x, o.y); ctx.scale(appear, appear); const size = o.small ? 30 : 46;
    ctx.font = `800 ${size}px ${FONT}`; const w = Math.min(840, ctx.measureText(o.t).width + 70);
    line(ctx, [[-w / 2 + 40, -60], [-w / 2 + 40, -36]], 5); line(ctx, [[w / 2 - 40, -60], [w / 2 - 40, -36]], 5);
    box(ctx, -w / 2, -36, w, size * 1.6, C.yellow, 10, 5); label(ctx, o.t, 0, -36 + size * 0.8, w - 40, size, C.ink, 800); ctx.restore();
  }
  function grid(ctx, o, t, prog) {
    const n = o.n, show = Math.max(1, Math.round(n * prog));
    const cols = Math.ceil(Math.sqrt((n * o.w) / o.h)), rows = Math.ceil(n / cols);
    const cw = o.w / cols, ch = o.h / rows, s = Math.min(cw / 140, ch / 130, 0.9);
    for (let i = 0; i < show; i++) {
      const cx = o.x + cw * (i % cols) + cw / 2, cy = o.y + ch * Math.floor(i / cols) + ch / 2;
      const a = i === show - 1 ? back(clamp((prog * n - i) * 1.2)) : 1;
      icon(ctx, { i: o.i, x: cx, y: cy, s, n: i, t: '' }, t + i * 0.37, a);
    }
  }

  function drawEls(ctx, els, t, opts) {
    const { appearT = 0, prog = 1 } = opts;
    const order = ['table', 'bus', 'cinema', 'counter', 'water', 'board', 'crowd', 'stack', 'grid', 'icon', 'you', 'ppl', 'sign', 'bub', 'fx'];
    const sorted = els.map((e, i) => [e, i]).sort((a, b) => order.indexOf(a[0].k) - order.indexOf(b[0].k));
    for (const [e, i] of sorted) {
      const ap = pop(appearT, i * 0.07, 0.4);
      if (ap <= 0) continue;
      switch (e.k) {
        case 'you': ctx.save(); ctx.translate(e.x, e.y != null ? e.y : GY); ctx.scale(ap, ap); ctx.translate(-e.x, -(e.y != null ? e.y : GY)); person(ctx, { ...e, you: true }, t); ctx.restore(); break;
        case 'ppl': { const n = e.n || 1; for (let j = 0; j < n; j++) { ctx.save(); const x = e.x + j * (e.gap || 0); ctx.translate(x, e.y != null ? e.y : GY); ctx.scale(ap, ap); ctx.translate(-x, -(e.y != null ? e.y : GY)); person(ctx, { ...e, x }, t + j * 0.4); ctx.restore(); } break; }
        case 'icon': icon(ctx, e, t, ap); break;
        case 'grid': grid(ctx, e, t, prog); break;
        case 'sign': sign(ctx, e, ap); break;
        case 'bub': bubble(ctx, e, ap); break;
        case 'fx': fx(ctx, e, t); break;
        default: sets(ctx, e, t);
      }
    }
  }

  // ───────────── frame composition ─────────────
  let paperTex = null;
  function paper(ctx) {
    if (!paperTex && typeof document !== 'undefined') {
      paperTex = document.createElement('canvas'); paperTex.width = 1080; paperTex.height = 1920;
      const p = paperTex.getContext('2d'); p.fillStyle = C.paper; p.fillRect(0, 0, 1080, 1920);
      let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 2600; i++) { p.fillStyle = r() > 0.5 ? 'rgba(120,100,70,0.05)' : 'rgba(255,255,255,0.10)'; p.fillRect(r() * 1080, r() * 1920, 2 + r() * 3, 2 + r() * 3); }
    }
    if (paperTex) ctx.drawImage(paperTex, 0, 0); else { ctx.fillStyle = C.paper; ctx.fillRect(0, 0, 1080, 1920); }
  }

  function header(ctx, clip, sc, t) {
    box(ctx, 60, 44, 250, 56, C.ink, 28, 0);
    label(ctx, 'คู่มือกู้หน้า', 185, 72, 220, 32, C.white, 800);
    textBox(ctx, `ปี 2026 ของ${clip.name}`, 60, 140, 700, 54, { weight: 800, align: 'left', maxLines: 1, color: C.ink, min: 30 });
    if (sc) {
      const k = pop(t - sc.t0, 0.05, 0.4);
      ctx.save(); ctx.translate(950, 110); ctx.scale(k, k); ctx.rotate(-0.06);
      circ(ctx, 0, 0, 74, C.you, 6); label(ctx, sc.m, 0, -8, 120, 40, C.white, 800); label(ctx, `${sc.idx}/${clip.scenes.length}`, 0, 34, 100, 24, C.white, 600);
      ctx.restore();
    }
  }
  function watermark(ctx, clip) {
    if (clip.paid) return;
    ctx.save(); ctx.globalAlpha = 0.85;
    box(ctx, 600, 916, 404, 44, 'rgba(255,253,247,0.92)', 22, 3);
    label(ctx, 'saranpol.github.io/pi2026', 802, 938, 380, 24, C.inkSoft, 600);
    ctx.restore();
  }
  function panelFrame(ctx, fill = C.wall) {
    box(ctx, PX, PY, PW, PH, fill, 18, 0);
    ctx.save(); ctx.beginPath(); rr(ctx, PX, PY, PW, PH, 18); ctx.clip();
    ctx.fillStyle = C.floor; ctx.fillRect(PX, PY + GY, PW, PH - GY);
    line(ctx, [[PX, PY + GY], [PX + PW, PY + GY]], 4, 'rgba(30,36,48,0.35)');
    ctx.restore();
  }
  function panelBorder(ctx) { rr(ctx, PX, PY, PW, PH, 18); ctx.lineWidth = 8; ctx.strokeStyle = C.ink; ctx.stroke(); }

  function meterBox(ctx, m, prog, appear) {
    if (appear <= 0) return;
    const v = m.to * ease(prog), txt = `${m.label}: ${fmt(v)}${m.unit || ''}`;
    ctx.save(); ctx.translate(PX + PW / 2, PY + GY + 70); ctx.scale(appear, appear);
    ctx.font = `800 40px ${FONT}`; const w = Math.min(860, ctx.measureText(txt).width + 70);
    box(ctx, -w / 2, -36, w, 72, C.ink, 36, 0);
    label(ctx, txt, 0, 0, w - 40, 40, C.yellow, 800);
    ctx.restore();
  }
  function stampAt(ctx, text, x, y, k, col = C.red, rot = -0.12) {
    if (k <= 0) return;
    const sc = 1 + (1 - Math.min(1, k)) * 1.6;
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = Math.min(1, k * 1.5);
    ctx.font = `800 64px ${FONT}`; const w = ctx.measureText(text).width + 70;
    const fitK = Math.min(1, 820 / w); ctx.scale(fitK, fitK);
    rr(ctx, -w / 2, -52, w, 104, 14); ctx.lineWidth = 9; ctx.strokeStyle = col; ctx.stroke();
    ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, 4);
    ctx.restore();
  }

  // Scene-local timing (seconds)
  const ST = { stamp: 1.75, fix: 2.0, gridA: 2.25, gridB: 4.0, res: 3.0 };

  function drawPanel(ctx, sc, u, still) {
    const phaseB = still || u >= ST.fix;
    const local = phaseB ? (still ? 3 : u - ST.fix) : u;
    const prog = still ? 1 : ramp(u, ST.gridA, ST.gridB);
    panelFrame(ctx, phaseB && sc.b.some((e) => e.k === 'cinema') ? C.night : (sc.a.some((e) => e.k === 'cinema') && !phaseB ? C.night : C.wall));
    ctx.save(); ctx.beginPath(); rr(ctx, PX, PY, PW, PH, 18); ctx.clip(); ctx.translate(PX, PY);
    // flip wipe a -> b
    if (!still && u >= ST.fix && u < ST.fix + 0.22) { const k = (u - ST.fix) / 0.22; ctx.translate(0, 0); ctx.globalAlpha = 0.3 + 0.7 * k; }
    drawEls(ctx, phaseB ? sc.b : sc.a, u, { appearT: still ? 9 : local, prog });
    ctx.restore();
    panelBorder(ctx);
    // step badge
    circ(ctx, PX + 46, PY + 46, 34, C.ink, 0); label(ctx, String(sc.idx), PX + 46, PY + 48, 50, 38, C.white, 800);
    // stamp across the moment
    if (!still) { const k = ramp(u, ST.stamp, ST.stamp + 0.14); if (u < ST.fix + 0.6) stampAt(ctx, sc.stamp, PX + PW / 2, PY + 300, k, C.red); }
    meterBox(ctx, sc.meter, prog, still ? 1 : pop(u, ST.gridA - 0.1, 0.3));
  }

  function captions(ctx, sc, u, still) {
    let y = 1010;
    const a1 = still ? 1 : ease(ramp(u, 0.12, 0.4));
    if (a1 > 0) { ctx.save(); ctx.globalAlpha = a1; ctx.translate(0, (1 - a1) * 30); const r = textBox(ctx, sc.l1, 540, y + 52, 940, 50, { weight: 600, maxLines: 2, color: C.ink }); ctx.restore(); y += Math.max(110, r.h + 16); } else y += 110;
    const a2 = still ? 1 : ease(ramp(u, ST.fix, ST.fix + 0.25));
    if (a2 > 0) {
      ctx.save(); ctx.globalAlpha = a2; ctx.translate((1 - a2) * -40, 0);
      circ(ctx, 92, y + 40, 30, C.green, 0); line(ctx, [[78, y + 40], [89, y + 52], [108, y + 28]], 8, C.white);
      const r = textBox(ctx, sc.fix, 132, y + 40, 890, 42, { weight: 600, maxLines: 2, color: shade(C.green, -0.35), align: 'left', min: 28 });
      ctx.restore(); y += Math.max(100, r.h + 22);
    } else y += 100;
    const a3 = still ? 1 : pop(u, ST.res, 0.4);
    if (a3 > 0) {
      ctx.save(); ctx.translate(540, y + 70); ctx.scale(Math.max(0.01, a3), Math.max(0.01, a3));
      ctx.font = `800 48px ${FONT}`; const f = fit(ctx, sc.res, 900, 48, 3, 800, 30);
      const h = f.lines.length * f.size * 1.25 + 40;
      box(ctx, -490, -h / 2, 980, h, '#FFE3D2', 20, 5);
      textBox(ctx, sc.res, 0, 0, 920, 48, { weight: 800, maxLines: 3, color: C.ink, min: 30 });
      ctx.restore();
    }
  }

  function drawScene(ctx, clip, sc, t) {
    const u = t - sc.t0;
    paper(ctx); header(ctx, clip, sc, t);
    // paper flip in
    const k = ramp(u, 0, 0.22);
    ctx.save();
    if (k < 1) { ctx.translate((1 - ease(k)) * 700, 0); ctx.rotate((1 - ease(k)) * 0.08); }
    drawPanel(ctx, sc, u, false);
    ctx.restore();
    captions(ctx, sc, u, false);
    watermark(ctx, clip);
  }

  function drawHook(ctx, clip, t) {
    const sc = clip.hook.scene;
    paper(ctx);
    ctx.save(); const z = 1.04 - 0.04 * ramp(t, 0, 2); ctx.translate(540, 580); ctx.scale(z, z); ctx.translate(-540, -580);
    ctx.save(); ctx.translate(0, 0);
    // the end picture, still (meter final), slightly shaking for urgency
    ctx.translate(Math.sin(t * 40) * (t < 0.3 ? 4 : 0), 0);
    drawPanel(ctx, { ...sc, idx: '!' }, 9, true);
    ctx.restore(); ctx.restore();
    box(ctx, 60, 40, 250, 56, C.ink, 28, 0); label(ctx, 'คู่มือกู้หน้า', 185, 68, 220, 32, C.white, 800);
    const k = pop(t, 0.05, 0.45);
    ctx.save(); ctx.translate(540, 1110); ctx.scale(k, k); ctx.rotate(-0.03);
    box(ctx, -500, -90, 1000, 180, C.you, 26, 7);
    textBox(ctx, clip.hook.title, 0, 0, 940, 96, { weight: 800, maxLines: 1, color: C.white, min: 50 });
    ctx.restore();
    const k2 = ease(ramp(t, 0.35, 0.7));
    ctx.save(); ctx.globalAlpha = k2; textBox(ctx, 'จบแบบนี้', 540, 1290, 900, 64, { weight: 800, maxLines: 1, color: C.ink }); ctx.restore();
    const k3 = ramp(t, 1.35, 1.6);
    if (k3 > 0) {
      ctx.save(); ctx.globalAlpha = k3; ctx.fillStyle = 'rgba(30,36,48,0.86)'; ctx.fillRect(0, 1380, 1080, 160);
      textBox(ctx, '⏪  ย้อนไปต้นปี 2026…', 540, 1460, 960, 60, { weight: 800, maxLines: 1, color: C.yellow });
      // rewind scanlines
      ctx.globalAlpha = 0.25 * k3; ctx.fillStyle = C.white; for (let i = 0; i < 12; i++) ctx.fillRect(0, ((t * 1400 + i * 160) % 1920), 1080, 6);
      ctx.restore();
    }
    if (!clip.paid) watermark(ctx, clip);
  }

  function drawEnd(ctx, clip, t) {
    const e = clip.end, u = t - e.t0;
    paper(ctx);
    const k = ease(ramp(u, 0, 0.3));
    ctx.save(); ctx.translate(0, (1 - k) * 300); ctx.globalAlpha = k;
    // receipt
    const top = 170, h = 1060;
    box(ctx, 110, top, 860, h, C.white, 10, 6);
    for (let i = 0; i < 22; i++) { ctx.beginPath(); ctx.moveTo(110 + i * 39, top + h); ctx.lineTo(110 + i * 39 + 19.5, top + h + 22); ctx.lineTo(110 + i * 39 + 39, top + h); ctx.fillStyle = C.white; ctx.fill(); }
    textBox(ctx, 'ใบสรุปผลปี 2026', 540, top + 70, 780, 52, { weight: 800, maxLines: 1 });
    textBox(ctx, clip.name, 540, top + 145, 780, 72, { weight: 800, maxLines: 1, color: C.you });
    line(ctx, [[160, top + 200], [920, top + 200]], 4, C.inkSoft);
    const an = pop(u, 0.25, 0.4);
    if (an > 0) {
      ctx.save(); ctx.translate(540, top + 320); ctx.scale(an, an);
      textBox(ctx, 'ฉายาประจำปี', 0, -64, 700, 34, { weight: 600, maxLines: 1, color: C.inkSoft });
      box(ctx, -390, -30, 780, 130, '#FFE3D2', 18, 5);
      textBox(ctx, e.nick, 0, 35, 740, 54, { weight: 800, maxLines: 2, min: 30, lh: 1.15 });
      ctx.restore();
    }
    e.rows.forEach((r, i) => {
      const a = ramp(u, 0.6 + i * 0.18, 0.75 + i * 0.18); if (a <= 0) return;
      const y = top + 520 + i * 112;
      ctx.save(); ctx.globalAlpha = a;
      textBox(ctx, r.label, 170, y, 520, 38, { weight: 600, align: 'left', maxLines: 1, min: 22 });
      textBox(ctx, r.value, 910, y, 260, 46, { weight: 800, align: 'right', maxLines: 1, color: i === 2 ? C.red : C.ink, min: 24 });
      line(ctx, [[170, y + 50], [910, y + 50]], 2, 'rgba(30,36,48,0.2)');
      ctx.restore();
    });
    textBox(ctx, e.foot, 540, top + h - 70, 760, 42, { weight: 600, maxLines: 1, color: C.inkSoft });
    ctx.restore();
    stampAt(ctx, e.stamp || 'กู้ไม่ขึ้น', 720, 1000, ramp(u, 1.3, 1.45), C.red, -0.18);
    if (!clip.paid) {
      const a = pop(u, 1.6, 0.4);
      ctx.save(); ctx.translate(540, 1390); ctx.scale(a, a);
      box(ctx, -470, -95, 940, 190, C.ink, 26, 0);
      textBox(ctx, 'ทำปีของคุณบ้าง (ฟรี)', 0, -38, 880, 46, { weight: 800, maxLines: 1, color: C.yellow });
      textBox(ctx, 'saranpol.github.io/pi2026', 0, 34, 880, 52, { weight: 800, maxLines: 1, color: C.white });
      ctx.restore();
    } else {
      const a = pop(u, 1.6, 0.4);
      ctx.save(); ctx.translate(540, 1390); ctx.scale(a, a);
      textBox(ctx, 'สวัสดีปีใหม่ 2027', 0, 0, 900, 80, { weight: 800, maxLines: 1, color: C.you });
      ctx.restore();
    }
  }

  function drawLyric(ctx, clip, t) {
    const song = clip.end.song; if (!song) return;
    const n = song.lyric.length, per = (clip.dur - 1) / n, i = Math.min(n - 1, Math.floor(t / per)), u = (t - i * per) / per;
    ctx.save(); ctx.globalAlpha = 0.95;
    box(ctx, 70, 1556, 940, 92, 'rgba(30,36,48,0.85)', 46, 0);
    const txt = '♪ ' + song.lyric[i];
    ctx.font = `800 40px ${FONT}`;
    const f = fit(ctx, txt, 880, 40, 1, 800, 24); ctx.font = `800 ${f.size}px ${FONT}`;
    const w = ctx.measureText(txt).width, x0 = 540 - w / 2;
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.white; ctx.fillText(txt, x0, 1603);
    ctx.save(); ctx.beginPath(); ctx.rect(x0, 1560, w * clamp(u * 1.3), 90); ctx.clip(); ctx.fillStyle = C.yellow; ctx.fillText(txt, x0, 1603); ctx.restore();
    ctx.restore();
  }

  // Draw the whole clip at time t onto a 1080x1920 design-space context.
  function drawFrame(ctx, clip, t) {
    ctx.save();
    if (t < clip.hook.t1) drawHook(ctx, clip, t);
    else if (t >= clip.end.t0) drawEnd(ctx, clip, t);
    else { const sc = clip.scenes.find((s) => t >= s.t0 && t < s.t1) || clip.scenes[clip.scenes.length - 1]; drawScene(ctx, clip, sc, t); }
    drawLyric(ctx, clip, t);
    ctx.restore();
  }

  // Events for the audio track (seconds, absolute).
  function events(clip) {
    const ev = [{ t: 0, k: 'hit' }, { t: 1.4, k: 'rewind' }];
    for (const s of clip.scenes) {
      ev.push({ t: s.t0, k: 'flip' }, { t: s.t0 + ST.stamp, k: 'stamp' }, { t: s.t0 + ST.fix, k: 'flip' });
      const n = Math.min(12, Math.max(4, Math.round(s.meter.to > 12 ? 12 : s.meter.to)));
      for (let i = 0; i < n; i++) ev.push({ t: s.t0 + ST.gridA + ((ST.gridB - ST.gridA) * i) / n, k: 'tick', p: i / n });
      ev.push({ t: s.t0 + ST.res, k: s.finale ? 'big' : 'ding' });
    }
    ev.push({ t: clip.end.t0, k: 'flip' }, { t: clip.end.t0 + 1.3, k: 'stamp' }, { t: clip.end.t0 + 1.6, k: 'ding' });
    return ev;
  }

  const API = { drawFrame, events, C, fonts: FONT, ST };
  root.KIT = API;
})(typeof window !== 'undefined' ? window : globalThis);
