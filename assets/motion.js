// Motion engine for product clips. The whole picture is a pure function of time: draw(t) sets every
// style from t alone, so frames can be rendered in any order, by several browsers, with real motion blur.
(() => {
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k;
// Step response of a critically damped third-order spring: soft start, fast middle, long settle, no overshoot.
const S = (t, w) => { const x = t * w; return x <= 0 ? 0 : 1 - (1 + x + x * x / 2) * Math.exp(-x) };
// Moves add up instead of replacing each other, so a new target never breaks the current speed.
const track = (v0, steps, t, w) => { let v = v0, p = v0; for (const [a, b] of steps) { v += (b - p) * S(t - a, w); p = b } return v };
const bezier = (a, b, c, d) => u => { if (u <= 0) return 0; if (u >= 1) return 1; let lo = 0, hi = 1, m; for (let i = 0; i < 30; i++) { m = (lo + hi) / 2; 3 * (1 - m) ** 2 * m * a + 3 * (1 - m) * m * m * c + m ** 3 < u ? lo = m : hi = m } return 3 * (1 - m) ** 2 * m * b + 3 * (1 - m) * m * m * d + m ** 3 };
const ease = { out: bezier(.23, 1, .32, 1), inOut: bezier(.77, 0, .175, 1), reveal: bezier(.22, 1, .36, 1), fade: bezier(.25, .1, .25, 1), fill: bezier(.45, .05, .35, 1), linear: u => clamp(u) };
const all = e => typeof e === 'string' ? [...document.querySelectorAll(e)] : e instanceof Element ? [e] : [...e];
const one = e => { const x = typeof e === 'string' ? document.querySelector(e) : e; if (!x) throw new Error('No element matches ' + e); return x };
// Digit pop-in curves, sampled every 5% of 600 ms: y swing, lift, scale, opacity, blur.
const IY = [1, .941, .755, .475, .206, .041, 0, 0], IL = [0, .216, .648, .972, .792, .392, .033, -.194, -.272, -.238, -.146, -.05, .019, .05, .051, .035, .016, .002, -.004, -.003, 0],
  IS = [.7, .7, .7, .7, .7624, .8824, .9901, 1.0213, 1.0299, 1.0261, 1.0161, 1.0055, .9979, .9945, .9944, .9962, .9983, .9998, 1.0004, 1.0003, 1], IO = [0, .059, .245, .525, .794, .959, 1], IB = [1, 1, 1, 1, .9, .75, .6, .45, .3, .15, 0];
const at = (a, u) => { const p = clamp(u) * 20, i = Math.floor(p), v = k => a[Math.min(k, a.length - 1)]; return v(i) + (v(i + 1) - v(i)) * (p - i) };
// Desktop pointers, all with the hotspot at (3, 2.5): arrow, hand, pressed hand, text beam, open and closed grab.
const HAND = (tip, up) => `<path d="M9.8 ${tip}a2.2 2.2 0 0 1 4.4 0V${up}a2 2 0 0 1 4 0V${up + .8}a1.95 1.95 0 0 1 3.9 0V${up + 2}a1.9 1.9 0 0 1 3.8 0V20.5c0 5.2-3.4 8.5-8.3 8.5h-1.6c-3.4 0-5.6-1.4-7.3-4L4.6 18.6c-.9-1.4-.5-2.9.7-3.6 1.1-.7 2.5-.4 3.4.6L9.8 17Z" fill="#fff" stroke="#0E0E10" stroke-width="1.5" stroke-linejoin="round"/><path d="M14.2 ${up}V17.2M18.2 ${up + .8}V17.6M22.1 ${up + 2}V18" fill="none" stroke="#0E0E10" stroke-width="1.3" stroke-linecap="round"/>`;
const BEAM = 'M-3.4-9.5C-1.6-9.5 0-8.8 0-7.2 0-8.8 1.6-9.5 3.4-9.5M0-7.2V7.2M-3.4 9.5C-1.6 9.5 0 8.8 0 7.2 0 8.8 1.6 9.5 3.4 9.5';
const POINTERS = `<g data-p="default"><path d="M3 2.5L3 22.5L8.1 17.9L11.4 25.4L15 23.8L11.8 16.5L18.6 16.1Z" fill="#0E0E10" stroke="#fff" stroke-width="1.8" stroke-linejoin="round"/></g>
<g data-p="pointer" transform="translate(-9 -.5)">${HAND(5.2, 12.6)}</g><g data-p="pointer-down" transform="translate(-9 -.5)">${HAND(8, 13)}</g>
<g data-p="text" transform="translate(3 2.5)" fill="none" stroke-linecap="round"><path d="${BEAM}" stroke="#fff" stroke-width="4"/><path d="${BEAM}" stroke="#0E0E10" stroke-width="1.6"/></g>
<g data-p="grab" transform="translate(-13 -13)">${HAND(9.4, 9)}</g><g data-p="grab-down" transform="translate(-13 -13)">${HAND(13.4, 13)}</g>`;
const TAU = .325;                                   // scroll momentum time constant after the finger lifts

function clip(o) {
  const [W, H] = o.size, D = o.duration, fps = o.fps || 60, out = o.out || [W, H], SHUTTER = .02, W0 = o.speed || {};
  const wCam = W0.camera || 6.4, wx = W0.pointerX || 10.5, wy = W0.pointerY || 9;
  const world = one(o.world || '#world'), stage = one(o.stage || '#stage'), cache = new Map();
  const rendering = location.hash === '#render';
  Object.assign(stage.style, { position: 'relative', width: W + 'px', height: H + 'px', overflow: 'hidden' });
  Object.assign(world.style, { position: 'absolute', left: 0, top: 0, width: W + 'px', height: H + 'px', transformOrigin: '0 0' });
  document.head.appendChild(document.createElement('style')).textContent = '*,*::before,*::after{animation:none!important;transition:none!important}body{margin:0}';
  let T = 0, shots = [], moves = [], home = [0, 0], cam = [[], [], []];
  const clicks = (o.cursor?.clicks || []).map(c => ({ lead: 1.05, ...c })), taps = (o.taps || []).map(c => ({ dur: .1, ...c }));
  const swipes = Object.entries(o.scrolls || {}).flatMap(([name, l]) => l.map(s => ({ dur: .28, name, ...s })));
  const pressScale = (a, d) => 1 - (1 - d) * (ease.out((T - a) / .12) - ease.out((T - a - .13) / .2));

  const m = {
    S, ease, clamp, mix, get t() { return T },
    track: (v0, steps, w = 7) => track(v0, steps, T, w),
    prog: (a, d, e = ease.out) => e((T - a) / d),
    // on from a, off from b
    span: (a, b, din = .28, dout = .2, e = ease.out) => e((T - a) / din) - e((T - b) / dout),
    set(e, { o: op = 1, x = 0, y = 0, s = 1, blur = 0, clip } = {}) { for (const n of all(e)) { const st = n.style; st.opacity = op; st.visibility = op <= .001 ? 'hidden' : 'visible'; st.transform = x || y || s !== 1 ? `translate(${x}px,${y}px) scale(${s})` : 'none'; st.filter = blur > .05 ? `blur(${blur}px)` : 'none'; if (clip !== undefined) st.clipPath = clip } },
    // scale of a control while it is pressed; reads the clicks and taps that target the same selector
    press(sel, d = .97) { const l = [...clicks, ...taps].filter(c => c.on === sel).map(c => c.t), s = Math.min(1, ...l.map(a => pressScale(a, d))); one(sel).style.scale = s; return s },
    // lines rise into place one after another; the exit is a plain, quicker fade
    reveal(e, { in: a, out: b, stagger = .04, dur = .5, y = 12, blur = 3, exit = .2 } = {}) {
      all(e).forEach((n, i) => { const back = b !== undefined && (a === undefined || b < a), p = a === undefined ? 1 : ease.reveal((T - a - i * stagger) / dur), q = b === undefined ? 0 : ease.fade((T - b) / exit);
        // b < a: visible at the start, leaves at b, comes back at a (loops). Otherwise comes at a, leaves at b.
        if (back && T < a) m.set(n, { o: 1 - q }); else m.set(n, { o: p * (back ? 1 : 1 - q), y: y * (1 - p), blur: blur * (1 - p) }) }) },
    // a value that changes: steps [[time, text], ...]; the first is the starting value
    digits(e, steps, { align = 'left', stagger = .04 } = {}) {
      e = one(e); let L = cache.get(e);
      if (!L) { e.textContent = ''; e.style.position = 'relative'; e.style.display = 'inline-block'; e.style.whiteSpace = 'pre'; e.style.fontVariantNumeric = 'tabular-nums';
        const strut = e.appendChild(document.createElement('span')); strut.style.visibility = 'hidden'; strut.textContent = steps.map(s => s[1]).sort((a, b) => b.length - a.length)[0];
        L = steps.map(([, tx]) => { const g = e.appendChild(document.createElement('span')); g.style.cssText = `position:absolute;top:0;${align}:0;display:flex`; return [...tx].map(c => { const s = g.appendChild(document.createElement('span')); s.textContent = c; s.style.whiteSpace = 'pre'; return s }) }); cache.set(e, L) }
      const em = parseFloat(getComputedStyle(e).fontSize), bl = Math.max(.067 * em, .171 * em - 2.1); let n = 0; steps.forEach((s, i) => { if (i && T >= s[0]) n = i });
      L.forEach((g, i) => g.forEach((c, k) => {
        if (i === n) { const u = i || steps[0][0] > 0 ? (T - steps[i][0] - k * stagger - (i ? .05 : 0)) / .6 : 1; m.set(c, u >= 1 ? {} : { o: u < 0 ? 0 : at(IO, u), y: em * (.52 * at(IY, u) + .125 * at(IL, u)), s: at(IS, u), blur: u < 0 ? 0 : bl * at(IB, u) }) }
        else if (i === n - 1) { const u = clamp((T - steps[n][0] - k * stagger) / .155), q = ease.inOut(u); m.set(c, { o: 1 - q, y: -em * .52 * q, s: 1 - .3 * q, blur: bl * q }) }
        else m.set(c, { o: 0 }) })) },
    // text typed into a field; the caret glides after the last visible letter
    type(e, text, { at: a, step = .065, until = Infinity, focus = a - .3, blinkUntil = until, caret = 'currentColor' }) {
      e = one(e); let L = cache.get(e);
      if (!L) { e.textContent = ''; e.style.position = 'relative'; e.style.whiteSpace = 'pre'; const sp = [...text].map(c => { const s = e.appendChild(document.createElement('span')); s.textContent = c; return s }), c = e.appendChild(document.createElement('i')); c.style.cssText = `position:absolute;left:0;top:.08em;width:.09em;max-width:2px;height:1.15em;background:${caret}`; L = { sp, c, x: sp.map(s => s.offsetLeft + s.offsetWidth) }; cache.set(e, L) }
      // even typing looks mechanical: vary the gap a little, the same way every time
      const tk = L.sp.map((_, i) => a + step * (i + .45 * Math.sin(i * 2.4))), end = tk[tk.length - 1], live = T < until;
      L.sp.forEach((s, i) => s.style.visibility = live && T >= tk[i] ? 'visible' : 'hidden');
      L.c.style.transform = `translateX(${track(0, tk.map((k, i) => [k, L.x[i] + 1]), T, 90)}px)`; L.c.style.visibility = T >= focus && T < Math.min(until, blinkUntil) && (T < end + .3 || (T - end - .3) % 1 > .5) ? 'visible' : 'hidden' },
    // offset in px of a list driven by swipes; the finger is drawn by the engine and stays glued to the content
    scroll: name => swipes.filter(s => s.name === name).reduce((v, s) => v + swipeAt(s).content, 0),
  };
  function swipeAt(s) { const u = (T - s.t) / s.dur, d = s.by / (1 + 2 * TAU / s.dur), f = u <= 0 ? 0 : u < 1 ? d * u * u : d; return { finger: f, content: u <= 1 ? f : d + 2 * d / s.dur * TAU * (1 - Math.exp(-(T - s.t - s.dur) / TAU)) } }

  // pointer
  let cur, dots = [], segs = [], live = [];
  if (o.cursor) { cur = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); cur.setAttribute('viewBox', '0 0 26 30'); cur.style.cssText = `position:absolute;left:0;top:0;width:${o.cursor.size || 26}px;overflow:visible;transform-origin:11.5% 8.3%;pointer-events:none;filter:drop-shadow(0 2px 4px rgba(14,14,16,.28));z-index:99`; cur.innerHTML = POINTERS; world.appendChild(cur) }
  else dots = [...taps, ...swipes].map(x => { const e = world.appendChild(document.createElement('div')), r = o.touchSize || 46; e.style.cssText = `position:absolute;left:${-r / 2}px;top:${-r / 2}px;width:${r}px;height:${r}px;border-radius:50%;pointer-events:none;background:rgba(24,26,30,.26);box-shadow:0 0 0 1.5px rgba(255,255,255,.75),0 4px 14px rgba(14,14,16,.2);z-index:99`; return { x, e } });

  const camAt = t => [0, 1, 2].map(k => track(k ? 0 : 1, cam[k], t, wCam));
  const curAt = t => [track(home[0], moves.map(p => [p.t, p.p[0]]), t, wx), track(home[1], moves.map(p => [p.t + .03, p.p[1]]), t, wy)];   // y a touch later: the path bends like a hand
  const draw = t => { T = t; o.draw(t, m) };
  // What the pointer is over, scanned once along its path. The kind comes from the CSS cursor property of the page itself.
  const KIND = { pointer: 'pointer', text: 'text', grab: 'grab', grabbing: 'grab' };
  const kindOf = e => e ? KIND[getComputedStyle(e).cursor] || 'default' : 'default';
  const rootOf = e => { const k = kindOf(e); if (k === 'default') return null; while (e.parentElement && kindOf(e.parentElement) === k) e = e.parentElement; return e };   // cursor is inherited: climb to the control itself
  function scan() { segs = []; stage.style.zoom = Math.min(1, innerWidth / W, innerHeight / H); const step = 1 / 60;
    for (let t = 0; t < D; t += step) { draw(t); const b = stage.getBoundingClientRect(), [x, y] = curAt(t), hit = document.elementFromPoint(b.left + x * b.width / W, b.top + y * b.height / H), el = hit && world.contains(hit) ? rootOf(hit) : null, l = segs[segs.length - 1]; if (l && l.el === el) l.b = t + step; else segs.push({ a: t, b: t + step, el, kind: kindOf(el) }) }
    // a control that is only crossed on the way to another one does not react: a flash of the hand reads as noise
    segs = segs.filter(s => s.el && (s.b - s.a > .14 || clicks.some(c => c.t >= s.a && c.t <= s.b)));
    for (const c of clicks) c.seg = segs.find(s => c.t >= s.a && c.t <= s.b);
    live = [...new Set(segs.map(s => s.el))]; stage.style.zoom = '' }
  const hoverOf = el => Math.max(0, ...segs.filter(s => s.el === el).map(s => (s.a <= 0 ? 1 : ease.out((T - s.a) / .15)) - ease.out((T - s.b) / .2)));
  const downOf = el => Math.max(0, ...clicks.filter(c => c.seg?.el === el).map(c => ease.out((T - c.t) / .09) - ease.out((T - c.t - .13) / .22)));
  function pointer(t) { const g = segs.find(s => t >= s.a && t < s.b), k = g?.kind || 'default', held = clicks.some(c => t >= c.t && t < c.t + .16), name = held && (k === 'pointer' || k === 'grab') ? k + '-down' : k;
    for (const n of cur.children) n.style.display = n.dataset.p === name ? '' : 'none';
    for (const e of live) { e.style.setProperty('--hover', hoverOf(e).toFixed(4)); e.style.setProperty('--down', downOf(e).toFixed(4)) }
    return { default: .86, text: .92 }[k] || .93 }
  function render(t) { t = ((t % D) + D) % D; draw(t);
    const [z, x, y] = camAt(t); world.style.transform = `translate(${x}px,${y}px) scale(${z})`;
    if (cur) { const [a, b] = curAt(t), k = (o.cursor.size || 26) / 26, dip = pointer(t), s = Math.min(1, ...clicks.map(c => pressScale(c.t, dip))); cur.style.transform = `translate(${a - 3 * k}px,${b - 2.5 * k}px) scale(${s})` }
    for (const { x: g, e } of dots) { const end = g.t + g.dur, i = ease.out((t - g.t + .16) / .16), q = ease.out((t - end) / .22), dn = ease.out((t - g.t) / .1), f = g.by ? swipeAt(g).finger * g.k : 0; m.set(e, { o: i * (1 - q), x: g.p[0], y: g.p[1] + f, s: mix(1.35, 1, i) - .12 * dn + .2 * q }) } }

  // Targets are measured where they really are at the moment they matter, so sheets and scrolled rows work.
  const where = (on, t, off = [0, 0]) => { if (Array.isArray(on)) return [on[0] + off[0], on[1] + off[1]]; draw(t); const r = one(on).getBoundingClientRect(), b = stage.getBoundingClientRect(); if (!r.width || !r.height) throw new Error(`${on} has no size at ${t}s`); return [r.left - b.left + r.width / 2 + off[0], r.top - b.top + r.height / 2 + off[1]] };
  function measure() { world.style.transform = 'none';
    for (const c of clicks) c.p = where(c.on, c.t, c.offset); for (const c of taps) c.p = where(c.on, c.t, c.offset);
    for (const s of swipes) { s.p = where(s.on, s.t, s.offset); s.k = typeof s.on === 'string' ? one(s.on).getBoundingClientRect().width / one(s.on).offsetWidth : 1 }
    if (o.cursor) { home = where(o.cursor.home, 0); moves = [...clicks.map(c => ({ t: c.t - c.lead, p: c.p })), ...(o.cursor.moves || []).map(c => ({ t: c.t, p: where(c.to, c.t + 1, c.offset) }))].sort((a, b) => a.t - b.t) }
    shots = (o.shots || []).map((s, i, l) => { const z = s.zoom || 1, seen = Math.min(s.t + 1.3, l[i + 1]?.t ?? D); let x = 0, y = 0; if (s.on && z > 1) { const p = where(s.on, s.when ?? seen, s.offset); x = clamp(W / 2 - p[0] * z, W * (1 - z), 0); y = clamp(H / 2 - p[1] * z, H * (1 - z), 0) } return { ...s, zoom: z, x, y, seen } });
    cam = ['zoom', 'x', 'y'].map(k => shots.map(s => [s.t, s[k]])) }

  const boxes = () => [world, ...(cur ? [cur] : []), ...dots.map(d => d.e), ...document.querySelectorAll('[data-moves]')].map(e => { const r = e.getBoundingClientRect(); return e.style.visibility === 'hidden' ? null : [r.left, r.top, r.right, r.bottom] });
  function samples(i) { const t = i / fps; render(t - SHUTTER / 2); const A = boxes(); render(t + SHUTTER / 2); const B = boxes(); let v = 0; A.forEach((a, k) => { const b = B[k]; if (a && b) v = Math.max(v, Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(a[2] - b[2], a[3] - b[3])) }); return clamp(Math.ceil(v * out[0] / W / 3), 1, 16) }
  const media = (o.frames || []).map(f => ({ ...f, el: one(f.el) }));
  const load = i => Promise.all(media.map(f => { const s = f.src(Math.floor(i / (f.hold || 2)) % f.count); if (f.el.dataset.s === s) return; f.el.dataset.s = s; f.el.src = s; return f.el.decode() }));

  function check() { const w = [], near = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
    if (near(camAt(D), camAt(0)) > .5) w.push(`Loop: the camera is not back at the start by ${D}s. End with { zoom: 1 } at least 2.2s before the end.`);
    if (cur && near(curAt(D), curAt(0)) > .5) w.push('Loop: the cursor is not back home at the end. Add a last move to the home point.');
    shots.forEach((s, i) => { if (i && s.t - shots[i - 1].t < .9) w.push(`Shot at ${s.t}s starts ${(s.t - shots[i - 1].t).toFixed(2)}s after the previous one: the eye needs a still hold.`) });
    for (const c of [...clicks, ...taps]) { const [z, x, y] = camAt(c.t), p = [x + z * c.p[0], y + z * c.p[1]]; if (cur && near(curAt(c.t), c.p) > 6) w.push(`Click at ${c.t}s: the cursor is still ${near(curAt(c.t), c.p).toFixed(0)}px away. Give it more lead or space clicks out.`); if (p[0] < 20 || p[1] < 20 || p[0] > W - 20 || p[1] > H - 20) w.push(`${cur ? 'Click' : 'Tap'} at ${c.t}s on ${c.on} happens outside the frame.`); if (cur && !c.seg) w.push(`Click at ${c.t}s on ${c.on} keeps the arrow. Give the control cursor: pointer (or text for a field) in CSS.`) }
    const maxZ = Math.max(1, ...shots.map(s => s.zoom)); for (const i of world.querySelectorAll('img')) { if (i.dataset.soft !== undefined || !i.naturalWidth || /\.svg|^data:image\/svg/.test(i.src)) continue; const need = i.offsetWidth * maxZ * out[0] / W; if (i.naturalWidth < need * .75) w.push(`Image ${i.id || i.src.split('/').pop()} is ${i.naturalWidth}px wide, the closest shot shows it at ${Math.round(need)}px: it can look soft. Use a bigger one, or mark it data-soft if it is meant to be blurred.`) }
    for (const s of [{ t: 0, seen: 0, zoom: 1 }, ...shots]) { render(s.seen); const b = stage.getBoundingClientRect(), cut = new Set(); const tw = document.createTreeWalker(world, NodeFilter.SHOW_TEXT); while (tw.nextNode()) { const n = tw.currentNode, e = n.parentElement; if (!n.data.trim() || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue; const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); let c = { left: -1e9, top: -1e9, right: 1e9, bottom: 1e9 }; for (let q = e; q && q !== world; q = q.parentElement) if (getComputedStyle(q).overflow !== 'visible') { const z = q.getBoundingClientRect(); c = { left: Math.max(c.left, z.left), top: Math.max(c.top, z.top), right: Math.min(c.right, z.right), bottom: Math.min(c.bottom, z.bottom) } }
        if (r.bottom <= c.top + 1 || r.top >= c.bottom - 1 || r.right <= c.left + 1 || r.left >= c.right - 1) continue; const hid = r.bottom <= b.top + 1 || r.top >= b.bottom - 1 || r.right <= b.left + 1 || r.left >= b.right - 1, over = r.top < b.top - 1 || r.bottom > b.bottom + 1 || r.left < b.left - 1 || r.right > b.right + 1; if (hid || !over) continue; const top = document.elementFromPoint(clamp((r.left + r.right) / 2, b.left + 2, b.right - 2), clamp((r.top + r.bottom) / 2, b.top + 2, b.bottom - 2)); /* covered by a sheet or a dim layer */ if (top && !top.contains(e) && !e.contains(top)) continue; cut.add(n.data.trim().slice(0, 28)) }
      if (cut.size) w.push(`Shot settled at ${s.seen.toFixed(1)}s cuts text at the edge: ${[...cut].map(x => `"${x}"`).join(', ')}. Move it with offset or change zoom.`) }
    return w }

  const ready = (async () => { await Promise.all([document.fonts.ready, ...[...document.images].filter(i => i.src).map(i => i.decode().catch(() => { throw new Error('Image did not load: ' + i.src) }))]); await load(0); measure(); if (cur) scan(); render(0) })();
  const raf = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  window.__clip = { ready: ready.then(() => ({ size: [W, H], out, fps, duration: D, frames: Math.round(D * fps) })), check, render,
    frame: async i => { await load(i); return samples(i) }, sub: async (i, k, n) => { render(i / fps + (n > 1 ? ((k + .5) / n - .5) * SHUTTER : 0)); await raf(); return 1 } };
  if (!rendering) ready.then(() => { // live preview: space pauses, arrows step one frame
    document.body.style.cssText = 'margin:0;background:#1b1c1f;height:100vh;display:grid;place-items:center;overflow:hidden'; const fit = () => stage.style.zoom = Math.min(innerWidth / W, innerHeight / H) * .96; fit(); addEventListener('resize', fit);
    let t = 0, last = performance.now(), play = true; addEventListener('keydown', e => { if (e.key === ' ') play = !play; else if (e.key === 'ArrowRight') { play = false; t += 1 / fps } else if (e.key === 'ArrowLeft') { play = false; t -= 1 / fps } else return; e.preventDefault() });
    const loop = n => { if (play) t += Math.min(.05, (n - last) / 1000); last = n; t = ((t % D) + D) % D; load(Math.floor(t * fps)); render(t); document.title = t.toFixed(2) + ' s'; requestAnimationFrame(loop) }; requestAnimationFrame(loop) });
}
window.Motion = { clip, S, track, ease, bezier };
})();
