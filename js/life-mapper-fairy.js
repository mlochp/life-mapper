/*!
 * Life Mapper fairy helper
 * A small pixel fairy that flutters around the page pointing out what to do next.
 *
 * Drop-in: <script src="life-mapper-fairy.js" defer></script>   (before </body>, on any page)
 *
 * - Click her: she says "Hey pay attention!", pops away, and reappears next to
 *   something useful with a tip.
 * - She flies to a form field when you focus it, and to a field that fails validation.
 * - She stays quiet while you type, and only nudges you a few times if you go idle.
 * - Tip any element yourself with:  <button data-fairy-tip="Press me when ready">
 * - Optional settings, set BEFORE this script loads:
 *     window.LifeMapperFairy = { scale: 1, smallScale: 0.75, idleNudge: 14000, maxAutoTips: 3 };
 *
 * Self-contained: no network requests, no cookies, no tracking. The only thing stored
 * is a yes/no "hide the fairy" preference in localStorage.
 */
(() => {
  'use strict';
  if (window.__lmFairy) return;
  window.__lmFairy = true;

  const CFG = Object.assign({
    scale: 1,                      // sprite size multiplier on larger screens
    smallScale: 0.75,              // ...and on screens under 520px wide
    catchphrase: 'Hey pay attention!',
    startDelay: 1200,              // ms before she flutters in
    idleNudge: 14000,              // ms of inactivity before an unprompted tip
    maxAutoTips: 3                 // unprompted tips per page view
  }, window.LifeMapperFairy || {});

  const SPRITE = 'data:image/png;base64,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';
  const FW = 69, FH = 104;         // one frame of the 3-frame wing-flap sheet
  const INK = '#3a1a3f', PINK = '#d13d94', TEAL = '#75b5c4';
  const DUST = ['#ffffff', '#f7c6ea', '#d13d94', '#a6d3d3', '#fff3a8'];
  const reduce = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const readMs = t => Math.min(7000, 1800 + t.length * 55);

  const st = {
    x: -200, y: 0, face: 1,        // face: 1 = looking right (art's default), -1 = flipped
    spot: null, side: 0, flight: null,
    off: false, seq: 0, auto: 0, running: false,
    recent: [], told: new WeakSet(), bw: 0, bh: 0
  };
  let BW = FW, BH = FH;
  let root, fxc, fxg, fxDirty = false, ring, wrap, btn, faceEl, sprite, bub, bubText, hideBtn, tipBtn;
  let parts = [], idleT, focusT, invT;

  /* ---------- styles + DOM ---------- */
  const CSS = `
#lmf-root{position:fixed;inset:0;z-index:9990;pointer-events:none;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,"Courier New",monospace}
#lmf-fx{position:absolute;left:0;top:0;width:100%;height:100%}
.lmf-ring{position:fixed;left:0;top:0;box-sizing:border-box;border:3px solid ${PINK};border-radius:4px;box-shadow:0 0 0 3px #fff,0 0 14px 4px ${TEAL};opacity:0;transition:opacity .2s}
.lmf-ring.lmf-on{opacity:1;animation:lmf-pulse 1.4s ease-in-out infinite}
@keyframes lmf-pulse{50%{box-shadow:0 0 0 3px #fff,0 0 22px 8px ${PINK}66}}
.lmf-fairy{position:fixed;left:0;top:0;width:var(--lmf-w);height:var(--lmf-h);will-change:transform}
.lmf-btn{all:unset;box-sizing:border-box;display:block;width:100%;height:100%;cursor:pointer;pointer-events:auto;-webkit-tap-highlight-color:transparent}
.lmf-btn:focus-visible{outline:3px dashed ${PINK};outline-offset:4px}
.lmf-face,.lmf-bob{display:block;width:100%;height:100%}
.lmf-bob{animation:lmf-bob 1.8s steps(1,end) infinite}
@keyframes lmf-bob{0%{transform:translateY(0)}17%{transform:translateY(-2px)}33%{transform:translateY(-4px)}50%{transform:translateY(-6px)}67%{transform:translateY(-4px)}83%{transform:translateY(-2px)}}
.lmf-sprite{display:block;width:${FW}px;height:${FH}px;background-repeat:no-repeat;background-size:${FW * 3}px ${FH}px;background-position:0 0;image-rendering:-webkit-optimize-contrast;image-rendering:crisp-edges;image-rendering:pixelated;transform:scale(var(--lmf-s));transform-origin:0 0;animation:lmf-flap .5s steps(1,end) infinite}
.lmf-flying .lmf-sprite{animation-duration:.28s}
@keyframes lmf-flap{0%{background-position:-${FW}px 0}25%{background-position:-${FW * 2}px 0}50%{background-position:0 0}75%{background-position:-${FW * 2}px 0}100%{background-position:-${FW}px 0}}
.lmf-hop{animation:lmf-hop .32s ease-in-out 5}
@keyframes lmf-hop{0%,100%{transform:translate(0,0) rotate(0)}25%{transform:translate(-4px,-8px) rotate(-7deg)}75%{transform:translate(4px,-8px) rotate(7deg)}}
.lmf-vanish{opacity:0;transform:scale(.3);transition:opacity .16s,transform .16s}
.lmf-appear{animation:lmf-appear .26s steps(5,end) 1}
@keyframes lmf-appear{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}
.lmf-bubble{position:fixed;left:0;top:0;box-sizing:border-box;max-width:min(240px,calc(100vw - 32px));padding:9px 12px;background:#fff;color:${INK};font-size:13px;font-weight:600;line-height:1.35;box-shadow:0 -3px 0 ${INK},0 3px 0 ${INK},-3px 0 0 ${INK},3px 0 0 ${INK};opacity:0;visibility:hidden;transition:opacity .15s,visibility .15s}
.lmf-bubble.lmf-show{opacity:1;visibility:visible}
.lmf-tail{position:absolute;left:var(--tx,20px);top:100%;width:24px;height:12px}
.lmf-bubble.lmf-below .lmf-tail{top:auto;bottom:100%;transform:scaleY(-1)}
.lmf-ui{position:fixed;left:12px;bottom:12px;display:flex;gap:4px;pointer-events:auto}
.lmf-ui button{font:600 11px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,"Courier New",monospace;background:rgba(255,255,255,.92);color:${INK};border:2px solid ${INK};padding:5px 8px;cursor:pointer}
.lmf-ui button:hover:not(:disabled){background:${INK};color:#fff}
.lmf-ui button:disabled{opacity:.5;cursor:default}
.lmf-ui button:focus-visible{outline:3px dashed ${PINK};outline-offset:2px}
@media (prefers-reduced-motion:reduce){.lmf-sprite,.lmf-bob,.lmf-ring.lmf-on,.lmf-hop,.lmf-appear{animation:none}.lmf-sprite{background-position:-${FW * 2}px 0}.lmf-vanish{transition:none}}`;

  function build() {
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    root = document.createElement('div');
    root.id = 'lmf-root';
    root.innerHTML =
      '<canvas id="lmf-fx" aria-hidden="true"></canvas>' +
      '<div class="lmf-ring" aria-hidden="true"></div>' +
      '<div class="lmf-fairy"><button type="button" class="lmf-btn" aria-label="Life Mapper helper fairy. Press for a tip.">' +
        '<span class="lmf-face"><span class="lmf-bob"><span class="lmf-sprite"></span></span></span></button></div>' +
      '<div class="lmf-bubble" role="status" aria-live="polite" aria-atomic="true"><span class="lmf-text"></span>' +
        '<svg class="lmf-tail" viewBox="0 0 8 4" shape-rendering="crispEdges" aria-hidden="true">' +
          '<path fill="' + INK + '" d="M1 1h6v1H1zM2 2h4v1H2zM3 3h2v1H3z"/>' +
          '<path fill="#fff" d="M1 0h6v1H1zM2 1h4v1H2zM3 2h2v1H3z"/></svg></div>' +
      '<div class="lmf-ui"><button type="button" class="lmf-hide">Hide fairy</button>' +
        '<button type="button" class="lmf-tip">New tip</button></div>';
    document.body.appendChild(root);

    fxc = root.querySelector('#lmf-fx');
    fxg = fxc.getContext('2d');
    ring = root.querySelector('.lmf-ring');
    wrap = root.querySelector('.lmf-fairy');
    btn = root.querySelector('.lmf-btn');
    faceEl = root.querySelector('.lmf-face');
    sprite = root.querySelector('.lmf-sprite');
    bub = root.querySelector('.lmf-bubble');
    bubText = root.querySelector('.lmf-text');
    hideBtn = root.querySelector('.lmf-hide');
    tipBtn = root.querySelector('.lmf-tip');
    sprite.style.backgroundImage = 'url(' + SPRITE + ')';
    applySize();
  }

  function applySize() {
    const s = innerWidth < 520 ? CFG.smallScale : CFG.scale;
    BW = Math.round(FW * s);
    BH = Math.round(FH * s);
    wrap.style.setProperty('--lmf-w', BW + 'px');
    wrap.style.setProperty('--lmf-h', BH + 'px');
    wrap.style.setProperty('--lmf-s', s);
  }

  /* ---------- finding things worth pointing at ---------- */
  const FIELD = 'input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=submit]):not([type=button]):not([type=reset]),textarea,select';
  const isField = el => !!(el && el.matches && el.matches(FIELD));
  const clean = (t, n) => (t || '').replace(/\s+/g, ' ').replace(/[*:]+$/, '').trim().slice(0, n || 30);

  function visible(el) {
    if (root && root.contains(el)) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 8 || r.height < 8 || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) return false;
    const cs = getComputedStyle(el);
    return cs.visibility !== 'hidden' && cs.display !== 'none';
  }

  function fieldLabel(el) {
    const l = (el.labels && el.labels[0] && el.labels[0].textContent) || el.getAttribute('aria-label') || el.placeholder || el.name || '';
    return clean(l, 28);
  }

  function fieldTip(el) {
    const type = (el.type || '').toLowerCase(), label = fieldLabel(el);
    const hay = [el.name, el.id, el.placeholder, label].join(' ').toLowerCase();
    if (type === 'password') return 'Your password goes here. I won’t peek!';
    if (type === 'email' || /e-?mail/.test(hay)) return 'Pop your email in here.';
    if (/user|login/.test(hay)) return 'Your username goes here.';
    return label ? 'Fill in “' + label + '” here.' : 'Type your answer here.';
  }

  function collect() {
    const out = [], seen = new Set();
    const add = (el, kind, tip) => { if (!seen.has(el) && visible(el)) { seen.add(el); out.push({ el, kind, tip }); } };
    document.querySelectorAll('[data-fairy-tip]').forEach(el => add(el, 'custom', el.getAttribute('data-fairy-tip')));
    document.querySelectorAll(FIELD).forEach(el => add(el, 'field', fieldTip(el)));
    document.querySelectorAll('button,[type=submit],[role=button]').forEach(el => {
      const t = clean(el.textContent || el.value, 24);
      if (/(^|\s)(submit|log ?in|sign ?in|sign ?up|create|continue|next|send|save)/i.test(t) || el.type === 'submit') {
        add(el, 'submit', t ? 'All set? Tap “' + t + '” to go on.' : 'All set? Tap this to go on.');
      }
    });
    document.querySelectorAll('a[href]').forEach(a => {
      const t = clean(a.textContent, 24), low = t.toLowerCase();
      if (!t) return;
      if (/create (an )?account|sign ?up|register|join/.test(low)) add(a, 'signup', 'New here? Create an account with this.');
      else if (/^(log ?in|sign ?in)$/.test(low)) add(a, 'login', 'Already have an account? Log in here.');
      else if (/forgot|reset/.test(low)) add(a, 'forgot', 'Forgot your password? Start here.');
      else if (/^(terms|privacy)/.test(low)) add(a, 'legal', 'The ' + t + ' page is here if you’re curious.');
      else if (/^(about|contact)$/.test(low)) add(a, 'nav', 'Want to know more? Try “' + t + '” up here.');
    });
    document.querySelectorAll('h1').forEach(h => {
      const t = clean(h.textContent, 30);
      if (t) add(h, 'title', 'Welcome to ' + t + '! I’ll help you find your way.');
    });
    return out;
  }

  const WEIGHT = { custom: 3, field: 3, submit: 3, signup: 2, forgot: 2, login: 1, nav: 1, title: 1, legal: 1 };
  const CORNERS = [[0.8, 0.3], [0.12, 0.55], [0.72, 0.72], [0.3, 0.2]];
  function fallbackSpot() {
    const c = CORNERS[Math.floor(Math.random() * CORNERS.length)];
    return { el: null, kind: 'corner', tip: 'I’m right here if you need a hand!', fx: c[0], fy: c[1] };
  }

  function rectOf(sp) {
    if (sp.el) return sp.el.getBoundingClientRect();
    const x = innerWidth * sp.fx, y = innerHeight * sp.fy;
    return { left: x, top: y, right: x + 1, bottom: y + 1, width: 1, height: 1 };
  }

  // Somewhere new, preferably far from where she is now and not one she just visited.
  function pickSpot() {
    const all = collect();
    if (!all.length) return fallbackSpot();
    const cur = st.spot && st.spot.el;
    let pool = all.filter(s => s.el !== cur && st.recent.indexOf(s.el) < 0);
    if (!pool.length) pool = all.filter(s => s.el !== cur);
    if (!pool.length) pool = all;
    const cx = st.x + BW / 2, cy = st.y + BH / 2;
    const far = pool.filter(s => { const r = rectOf(s); return Math.hypot(r.left + r.width / 2 - cx, r.top + r.height / 2 - cy) > 140; });
    if (far.length) pool = far;
    let n = Math.random() * pool.reduce((a, s) => a + (WEIGHT[s.kind] || 1), 0);
    let pick = pool[0];
    for (const s of pool) { n -= (WEIGHT[s.kind] || 1); if (n <= 0) { pick = s; break; } }
    st.recent.push(pick.el);
    if (st.recent.length > 3) st.recent.shift();
    return pick;
  }

  /* ---------- where she perches ---------- */
  function cands(r) {
    const g = 12, cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    return [
      { x: r.right + g, y: cy - BH / 2, face: -1 },       // right of it, looking at it
      { x: r.left - BW - g, y: cy - BH / 2, face: 1 },    // left of it
      { x: cx - BW / 2, y: r.top - BH - g, face: st.face },   // above
      { x: cx - BW / 2, y: r.bottom + g, face: st.face }      // below
    ];
  }
  const clampPos = p => ({ x: clamp(p.x, 8, innerWidth - BW - 8), y: clamp(p.y, 8, innerHeight - BH - 8), face: p.face });
  function overlap(a, b) {
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left), h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    return w > 0 && h > 0 ? w * h : 0;
  }
  // Pick the side of the target where she covers the least other stuff.
  function choosePerch(sp, others) {
    const r = rectOf(sp);
    let best = null;
    cands(r).forEach((c, i) => {
      const p = clampPos(c), box = { left: p.x, top: p.y, right: p.x + BW, bottom: p.y + BH };
      let score = overlap(box, r) * 4 + Math.hypot(p.x - c.x, p.y - c.y) * 60;
      for (const o of others) if (o.el !== sp.el) score += overlap(box, rectOf(o));
      if (!best || score < best.score) best = { x: p.x, y: p.y, face: p.face, side: i, score };
    });
    return best;
  }

  /* ---------- sparkles ---------- */
  function sparkle(x, y) {
    if (reduce) return;
    parts.push({ x, y, vx: rnd(-.5, .5), vy: rnd(-.6, .2), l: 0, m: rnd(26, 52), c: DUST[Math.floor(Math.random() * DUST.length)], s: Math.random() < .4 ? 4 : 3 });
  }
  function burst(cx, cy, n) {
    if (reduce) return;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = rnd(.8, 3);
      parts.push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .3, l: 0, m: rnd(34, 60), c: DUST[Math.floor(Math.random() * DUST.length)], s: Math.random() < .4 ? 4 : 3 });
    }
    wake();
  }
  function drawFx(k) {
    if (!parts.length) { if (fxDirty) { fxg.clearRect(0, 0, fxc.width, fxc.height); fxDirty = false; } return; }
    if (fxc.width !== innerWidth || fxc.height !== innerHeight) { fxc.width = innerWidth; fxc.height = innerHeight; }
    fxg.clearRect(0, 0, fxc.width, fxc.height);
    fxDirty = true;
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.l += k;
      if (p.l >= p.m) { parts.splice(i, 1); continue; }
      p.x += p.vx * k; p.y += p.vy * k; p.vy += .02 * k; p.vx *= .985;
      const s = p.s, x = Math.round(p.x), y = Math.round(p.y);
      fxg.globalAlpha = 1 - p.l / p.m;
      fxg.fillStyle = p.c;
      if (p.l < p.m * .6) { fxg.fillRect(x - s, y, s * 3, s); fxg.fillRect(x, y - s, s, s * 3); }
      else fxg.fillRect(x, y, s, s);
    }
    fxg.globalAlpha = 1;
  }

  /* ---------- speech bubble + highlight ring ---------- */
  function say(t) {
    bubText.textContent = t;
    bub.classList.add('lmf-show');
    st.bw = bub.offsetWidth;
    st.bh = bub.offsetHeight;
  }
  const hideBubble = () => bub.classList.remove('lmf-show');
  const ringOn = sp => { if (sp && sp.el) ring.classList.add('lmf-on'); };
  const ringOff = () => ring.classList.remove('lmf-on');

  /* ---------- per-frame work ---------- */
  function tick(now) {
    const f = st.flight;
    if (f) {
      const p = Math.min(1, (now - f.t0) / f.dur);
      const e = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2, u = 1 - e;
      st.x = u * u * f.x0 + 2 * u * e * f.cx + e * e * f.x1;
      st.y = u * u * f.y0 + 2 * u * e * f.cy + e * e * f.y1;
      if (++f.n % 2 === 0) sparkle(st.x + BW / 2 - st.face * BW * .28 + rnd(-6, 6), st.y + BH * .6 + rnd(-6, 6));
      if (p >= 1) { st.flight = null; wrap.classList.remove('lmf-flying'); st.face = f.face; f.res(); }
    } else if (st.spot) {
      if (st.spot.el && !st.spot.el.isConnected) { st.spot = null; return; }
      const c = clampPos(cands(rectOf(st.spot))[st.side]), k = reduce ? 1 : .2;
      st.x += (c.x - st.x) * k;
      st.y += (c.y - st.y) * k;
    }
  }

  function render() {
    wrap.style.transform = 'translate3d(' + Math.round(st.x) + 'px,' + Math.round(st.y) + 'px,0)';
    faceEl.style.transform = st.face < 0 ? 'scaleX(-1)' : '';
    if (bub.classList.contains('lmf-show')) {
      const headX = st.x + BW * (st.face > 0 ? .72 : .28);
      const bx = clamp(headX - st.bw / 2, 8, Math.max(8, innerWidth - st.bw - 8));
      let by = st.y - st.bh - 14, below = false;
      if (by < 8) { by = st.y + BH + 14; below = true; }
      bub.classList.toggle('lmf-below', below);
      bub.style.transform = 'translate3d(' + Math.round(bx) + 'px,' + Math.round(by) + 'px,0)';
      bub.style.setProperty('--tx', clamp(headX - bx - 12, 6, Math.max(6, st.bw - 30)) + 'px');
    }
    if (st.spot && st.spot.el && ring.classList.contains('lmf-on')) {
      const r = st.spot.el.getBoundingClientRect();
      ring.style.width = (r.width + 12) + 'px';
      ring.style.height = (r.height + 12) + 'px';
      ring.style.transform = 'translate3d(' + Math.round(r.left - 6) + 'px,' + Math.round(r.top - 6) + 'px,0)';
    }
  }

  let last = 0;
  function loop(now) {
    if (st.off && !parts.length) { st.running = false; return; }
    const dt = Math.min(50, now - (last || now)), k = dt / 16.67;
    last = now;
    if (!st.off) tick(now);
    render();
    drawFx(k);
    requestAnimationFrame(loop);
  }
  function wake() { if (!st.running) { st.running = true; last = 0; requestAnimationFrame(loop); } }

  /* ---------- movement ---------- */
  function flyTo(p) {
    return new Promise(res => {
      const x0 = st.x, y0 = st.y, dx = p.x - x0, dy = p.y - y0, d = Math.hypot(dx, dy);
      if (Math.abs(dx) > 20) st.face = dx >= 0 ? 1 : -1;
      wrap.classList.add('lmf-flying');
      st.flight = {
        x0, y0, x1: p.x, y1: p.y,
        cx: (x0 + p.x) / 2, cy: (y0 + p.y) / 2 - Math.min(100, d * .25),   // arc upward
        t0: performance.now(), dur: Math.min(1700, 500 + d * .9),
        face: p.face, n: 0, res
      };
    });
  }

  const resetBtn = () => btn.classList.remove('lmf-hop', 'lmf-vanish', 'lmf-appear');

  // mode 'fly' glides there; mode 'pop' vanishes in a puff and reappears.
  async function visit(spot, opts) {
    const o = opts || {}, mode = o.mode || 'fly', tok = ++st.seq;
    resetBtn(); hideBubble(); ringOff();
    st.spot = null; st.flight = null; wrap.classList.remove('lmf-flying');
    wake();
    const p = choosePerch(spot, collect());

    if (reduce) {
      st.x = p.x; st.y = p.y; st.face = p.face;
    } else if (mode === 'pop') {
      btn.classList.add('lmf-vanish');
      burst(st.x + BW / 2, st.y + BH / 2, 28);
      await sleep(170);
      if (tok !== st.seq) return;
      st.x = p.x; st.y = p.y; st.face = p.face;
      btn.classList.remove('lmf-vanish');
      btn.classList.add('lmf-appear');
      burst(p.x + BW / 2, p.y + BH / 2, 28);
      await sleep(280);
      if (tok !== st.seq) return;
      btn.classList.remove('lmf-appear');
    } else {
      await flyTo(p);
      if (tok !== st.seq) return;
    }

    st.spot = spot; st.side = p.side;
    const tips = o.tips || [spot.tip];
    if (tips.length) ringOn(spot);
    for (const t of tips) {
      say(t);
      await sleep(readMs(t));
      if (tok !== st.seq) return;
    }
    hideBubble(); ringOff(); bumpIdle();
  }

  // The click: shout, hop about, then pop away to something worth looking at.
  async function onFairyClick() {
    const tok = ++st.seq;
    resetBtn(); ringOff();
    st.flight = null; wrap.classList.remove('lmf-flying');
    say(CFG.catchphrase);
    btn.classList.add('lmf-hop');
    await sleep(1500);
    if (tok !== st.seq) return;
    btn.classList.remove('lmf-hop');
    visit(pickSpot(), { mode: 'pop' });
  }

  function start() {
    wake(); resetBtn();
    const all = collect();
    const first = all.find(s => s.kind === 'field') || all.find(s => s.kind === 'title') || all[0] || fallbackSpot();
    st.x = innerWidth + 30; st.y = Math.max(16, innerHeight * .12); st.face = -1;
    visit(first, { tips: ['Hi there! Need a hand? Tap me anytime.', first.tip] });
  }

  function bumpIdle() {
    clearTimeout(idleT);
    if (st.off || st.auto >= CFG.maxAutoTips) return;
    idleT = setTimeout(() => {
      if (document.hidden || st.off) return bumpIdle();
      st.auto++;
      visit(pickSpot());
    }, CFG.idleNudge);
  }

  function setOff(off) {
    st.off = off; st.seq++; st.flight = null; clearTimeout(idleT);
    try { localStorage.setItem('lmf-off', off ? '1' : '0'); } catch (e) { /* storage blocked: fine */ }
    hideBtn.textContent = off ? 'Call fairy' : 'Hide fairy';
    tipBtn.disabled = off;
    hideBubble(); ringOff(); resetBtn();
    if (off) { burst(st.x + BW / 2, st.y + BH / 2, 28); wrap.style.display = 'none'; wake(); }
    else { wrap.style.display = ''; start(); }
  }

  /* ---------- reacting to the person ---------- */
  function wire() {
    btn.addEventListener('click', onFairyClick);
    hideBtn.addEventListener('click', () => setOff(!st.off));
    tipBtn.addEventListener('click', () => { if (!st.off) visit(pickSpot()); });

    // Fly to a field when it gets focus; tell its tip only the first time.
    document.addEventListener('focusin', e => {
      const el = e.target;
      if (st.off || !isField(el) || root.contains(el)) return;
      clearTimeout(focusT);
      focusT = setTimeout(() => {
        const told = st.told.has(el);
        st.told.add(el);
        visit({ el, kind: 'field', tip: fieldTip(el) }, { tips: told ? [] : [fieldTip(el)] });
      }, 250);
    });

    // Quiet while someone is typing.
    document.addEventListener('input', e => { if (isField(e.target)) { hideBubble(); ringOff(); } });

    // A field failed validation: point at the first one.
    document.addEventListener('invalid', e => {
      if (st.off || !isField(e.target) || invT) return;
      invT = setTimeout(() => { invT = null; }, 400);
      visit({ el: e.target, kind: 'field', tip: 'This one needs a look. Mind checking it?' });
    }, true);

    document.addEventListener('keydown', e => { if (e.key === 'Escape') { hideBubble(); ringOff(); } });
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(ev => addEventListener(ev, bumpIdle, { passive: true }));
    addEventListener('resize', applySize);
  }

  function init() {
    build();
    wire();
    try { st.off = localStorage.getItem('lmf-off') === '1'; } catch (e) { /* storage blocked: fine */ }
    if (st.off) {
      hideBtn.textContent = 'Call fairy';
      tipBtn.disabled = true;
      wrap.style.display = 'none';
    } else {
      setTimeout(start, CFG.startDelay);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
