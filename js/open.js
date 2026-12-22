// The opening. One long scroll moves the pictures from the hero, into a stack, and out into the work panels.
// Only positions, scale and opacity change while you scroll, so the browser never has to lay the page out again.
{
  const W = window.LOREBORN.work, $ = s => document.querySelector(s), still = matchMedia('(prefers-reduced-motion:reduce)').matches, root = document.documentElement;
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h) e.textContent = h; return e; };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const io = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * x * (x * (x * 6 - 15) + 10); };
  const run = $('#open'), stage = $('.stage'), host = $('.panels'), rails = $('.rails');

  // each piece is a picture that moves, and a caption that only shows once the panels are open
  const pics = [], caps = [];
  W.forEach((w, i) => {
    const p = el('div', 'pic'), im = el('img'); im.src = w.image; im.alt = w.alt; im.decoding = 'async'; im.draggable = false; p.append(im); p.style.zIndex = 40 - i;
    const c = el('article', 'cap'), top = el('div', 'p-head'), tail = el('div', 'p-tail'), row = el('div', 'p-row');
    top.append(el('h3', '', w.product), el('p', 'genre', w.genre)); tail.append(el('p', '', w.why)); if (w.note) row.append(el('span', '', w.note)); tail.append(row);
    if (w.vimeo) { const a = el('a', '', w.linkText || 'Watch the film'); a.href = 'https://vimeo.com/' + w.vimeo; a.dataset.vimeo = w.vimeo; a.dataset.title = w.product; row.prepend(a); c.classList.add('has-film'); c.addEventListener('click', e => { if (!e.target.closest('a')) a.click(); }); }
    c.append(top, tail); c.style.zIndex = 60; c.addEventListener('pointerenter', () => p.classList.add('zoom')); c.addEventListener('pointerleave', () => p.classList.remove('zoom'));
    host.append(p, c); pics.push(p); caps.push(c);
  });
  const lines = [...Array(6)].map(() => { const l = el('i'); rails.append(l); return l; });
  const bits = { words: [...document.querySelectorAll('.say h1 span')], sub: $('.sub'), head: $('.workhead'), wire: $('.wire') };

  /* ---------- where everything sits in each of the three moments ---------- */
  let V, H, C, X, phone, A, S, F, RA, RS, RF, over = 0, below = 0, bw, bh, headEnd = 160, end = 3;
  const slot = W.length === 3 ? [0, 1, 3] : W.length === 2 ? [0, 3] : [0, 1, 2, 3], n = W.length;
  function layout() {
    run.style.marginTop = -($('.site-header')?.offsetHeight || 0) + 'px';
    V = stage.clientWidth; H = stage.clientHeight; phone = V < 760 || V / H < .9;
    // the same centred column as every other section
    C = Math.min(parseFloat(getComputedStyle(root).getPropertyValue('--col')) || 1120, V - 2 * (phone ? 16 : Math.max(24, V * .05))); X = (V - C) / 2;
    if (phone) {
      const m = Math.min(4, n), g = 10, w = (C - g * (m - 1)) / m, h = Math.min(w * 1.62, H * .17), y = H - h - 22;
      A = slot.map((_, i) => [X + i * (w + g), y - (i % 2 ? 18 : 0), w, h, 0]);
      RA = [0, 1, 2, 3, 4, 5].map(i => i === 0 ? X : i >= m ? X + C : X + i * w + (i - .5) * g);
    } else {
      const o = C * .168, k = C * .104, top = 86, hO = Math.min(o * 1.42, H * .38), hK = Math.min(k * 1.6, H * .27), R = X + C;
      A = [[X, H - hO - H * .12, o, hO, 0], [X + o, top + H * .045, k, hK, 0], [R - o - k, top + H * .12, k, hK, 0], [R - o, H - hO - H * .21, o, hO, 0]];
      A = slot.map(i => A[i]); RA = [X, X + o, X + o + k, R - o - k, R - o, R];
    }
    // the stack: the same portraits, larger, one on top of the other
    const sh = Math.min(H * (phone ? .6 : .72), 640), sw = Math.min(sh * .75, C * .86), sx = (V - sw) / 2, sy = (H - sh) / 2 + (phone ? 10 : 20), tilt = [-1.6, 3.4, -5, 6.6];
    S = W.map((_, i) => [sx + (i % 2 ? 1 : -1) * Math.min(i, 3) * C * .006, sy + Math.min(i, 3) * 4, sw, sh, i < 4 ? tilt[i] : (i % 2 ? 3 : -3)]); RS = [sx, sx, sx, sx + sw, sx + sw, sx + sw];
    bw = sw; bh = sh; $('.say').style.width = phone ? '' : Math.min(560, C - 2 * C * (.168 + .104) - 26) + 'px';
    // open: four across on a wide screen, two across on a phone, and the rest wait past the edge
    const g = phone ? 12 : 24, cols = phone ? 2 : Math.min(4, Math.max(3, n)), w = (C - g * (cols - 1)) / cols;
    headEnd = bits.head.offsetTop + bits.head.offsetHeight; const y0 = headEnd + (phone ? 24 : Math.max(30, H * .045)), h = phone ? w * 1.82 : Math.max(w * 1.4, Math.min(H - y0 - 64, w * (cols === 3 ? 1.5 : 1.86))), up = [.05, 0, .032, .07], odd = phone && n % 2;
    F = W.map((_, i) => { if (odd && i === n - 1) return [X, y0 + (i / 2) * (h + g) + 24, C, h * 1.12, 0]; const c = phone ? i % 2 : i, r = phone ? i / 2 | 0 : 0; return [X + c * (w + g), y0 + r * (h + g) + (phone ? (c ? 24 : 0) : up[i % 4] * h), w, h * (phone ? 1 : [.95, 1, .96, .92][i % 4]), 0]; });
    const last = F[n - 1]; over = phone ? 0 : Math.max(0, last[0] + last[2] - X - C); below = Math.max(0, Math.max(...F.map(f => f[1] + f[3])) + (phone ? 48 : 72) - H);
    RF = [0, 1, 2, 3, 4, 5].map(i => i === 0 ? X : i >= cols ? X + C : X + i * w + (i - .5) * g);
    run.style.marginBottom = below + 'px'; rails.style.height = H + below + 'px';
    run.style.height = `${H * (still ? 2.1 : 3.7) + over * 1.6}px`; end = still ? 3.05 : run.offsetHeight / H - 1;
    pics.forEach(p => { p.style.width = bw + 'px'; p.style.height = bh + 'px'; });
    caps.forEach((c, i) => { c.style.width = F[i][2] + 'px'; c.style.height = F[i][3] + 'px'; });
  }

  /* ---------- one picture of the page for any scroll position ---------- */
  let mx = 0, my = 0, gx = 0, gy = 0; const depth = [1, .5, .62, 1.15];
  if (!still) addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { gx = e.clientX / innerWidth - .5; gy = e.clientY / innerHeight - .5; } }, { passive: true });
  function pose(y) {
    // people who ask for less motion get the hero, then the open panels, with nothing in between
    const u = still ? (y / H < .7 ? 0 : 2.7) : y / H, inn = i => io(.12 + i * .05, 1 + i * .05, u), out = i => io(1.36 + Math.min(i, 7) * .05, 2.4 + Math.min(i, 7) * .05, u);
    const pan = over * clamp((u - 2.7) / Math.max(.001, end - 2.75)), openAll = out(0), go = io(0, .8, u), stack = io(.12, 1, u);
    pics.forEach((p, i) => {
      const a = A[i] || S[i], k = A[i] ? inn(i) : 1, o = out(i), q = [0, 1, 2, 3, 4].map(j => mix(mix(a[j], S[i][j], k), F[i][j], o)), near = A[i] ? (1 - k) * depth[i] : 0;
      const cx = q[0] + q[2] / 2 - mx * 26 * near - pan, cy = q[1] + q[3] / 2 - my * 20 * near + Math.sin(o * Math.PI) * (i % 2 ? -1 : 1) * H * .02;
      const s = Math.max(q[2] / bw, q[3] / bh), ix = (bw - q[2] / s) / 2, iy = (bh - q[3] / s) / 2;
      p.style.transform = `translate3d(${(cx - bw / 2).toFixed(2)}px,${(cy - bh / 2).toFixed(2)}px,0) rotate(${q[4].toFixed(3)}deg) scale(${s.toFixed(5)})`;
      p.style.clipPath = `inset(${iy.toFixed(2)}px ${ix.toFixed(2)}px round ${(4 / s).toFixed(2)}px)`;
      p.style.opacity = A[i] ? 1 : clamp((o - .02) * 8);
      const c = caps[i], show = clamp((o - .8) / .2); c.style.opacity = show; c.style.visibility = show ? 'visible' : 'hidden'; c.inert = show < .9; c.style.transform = `translate3d(${(F[i][0] - pan).toFixed(2)}px,${F[i][1].toFixed(2)}px,0)`;
    });
    const drop = mix(66, headEnd + 6, clamp(openAll * 1.6));
    lines.forEach((l, i) => { l.style.transform = `translate3d(${mix(mix(RA[i], RS[i], stack), RF[i], openAll).toFixed(2)}px,${drop.toFixed(1)}px,0)`; l.style.opacity = phone && i > 0 && i < 4 ? mix(.25, 1, stack) : 1; });
    // the headline drifts apart and fades on the way, gone well before the edge of the screen
    bits.words.forEach((b, i) => { const d = i % 2 ? 1 : -1, f = clamp((go - i * .07) / .72); b.style.transform = `translate3d(${(d * go * C * (phone ? .22 : .2)).toFixed(2)}px,0,0)`; b.style.opacity = Math.pow(1 - f, 1.5).toFixed(3); });
    const sf = clamp(1 - u * 3); bits.sub.style.opacity = sf; bits.sub.style.transform = `translate3d(0,${(u * 36).toFixed(1)}px,0)`; bits.sub.style.visibility = sf ? 'visible' : 'hidden';
    const hs = clamp((openAll - .5) / .45); bits.head.style.opacity = hs; bits.head.style.visibility = hs ? 'visible' : 'hidden'; bits.head.style.transform = `translate3d(0,${((1 - hs) * 28).toFixed(1)}px,0)`;
    const wf = clamp(1.35 - u * 1.7); bits.wire.style.visibility = wf ? 'visible' : 'hidden'; bits.wire.style.transform = `translate3d(-50%,0,0) scale(${(1 + io(0, .9, u) * .2).toFixed(4)})`; if (wire) wire.fade(wf); drawing = wf > 0;
    hero = u < .3; stage.classList.toggle('still-hero', hero); root.classList.toggle('pinned', u < end - .02);
  }

  /* ---------- the bare product in the middle, and whose turn it is ---------- */
  let wire, drawing = true, hero = true, now = '', next = 0, held = -1;
  const turn = window.LOREBORN.outlines || [];
  const pick = x => { now = x; if (wire) wire.show(x); pics.forEach((p, j) => p.classList.toggle('mine', W[j].wire === x)); };
  pics.slice(0, 4).forEach((p, i) => { p.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && hero && W[i].wire) { held = i; pick(W[i].wire); } }); p.addEventListener('pointerleave', () => { held = -1; next = performance.now() + 4200; }); });
  try { wire = window.startOutline($('.wire'), still); pick(turn[0]); wire.prepare?.(turn); window.__wire = wire; next = performance.now() + 4200; } catch (e) { root.classList.add('nowire'); }

  let y = 0, was = 0, first = true, vis = true;
  const target = () => clamp(-run.getBoundingClientRect().top, 0, Math.max(0, run.offsetHeight - H));
  function loop(ms) {
    if (vis) {
      const dt = Math.min(.05, (ms - was) / 1000 || .016), t = target();
      // the page itself already glides under a mouse, so this only has to take the edge off
      y = first || still ? t : Math.abs(t - y) < .2 ? t : y + (t - y) * (1 - Math.exp(-dt * (window.__lenis ? 22 : 13))); first = false;
      const e = 1 - Math.exp(-dt * 5); mx += (gx - mx) * e; my += (gy - my) * e; pose(y);
      if (hero && held < 0 && !still && wire && ms > next && turn.length > 1) { pick(turn[(turn.indexOf(now) + 1) % turn.length]); next = ms + 4200; }
      if (wire && drawing) wire.draw(ms);
    }
    was = ms; requestAnimationFrame(loop);
  }
  window.__pose = v => { vis = false; y = v * H; pose(y); if (wire) wire.draw(performance.now()); };
  const set = () => { layout(); pose(y); }; let lastW = 0;
  set(); addEventListener('resize', () => { if (phone && innerWidth === lastW) return; lastW = innerWidth; set(); }); document.fonts?.ready.then(set);
  // once the opening is off screen the menu gets its background back, even after a quick jump
  new IntersectionObserver(e => { vis = e[0].isIntersecting; if (!vis) root.classList.toggle('pinned', e[0].boundingClientRect.top > 0); }).observe(run);
  new IntersectionObserver(e => root.classList.toggle('opening', e[0].isIntersecting), { rootMargin: '-50% 0px -50% 0px' }).observe(run);
  document.querySelectorAll('a[href="#work"]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); const top = run.offsetTop + H * (still ? .9 : 2.55); window.__lenis ? window.__lenis.scrollTo(top, { duration: 2.2 }) : scrollTo({ top, behavior: still ? 'auto' : 'smooth' }); }));
  requestAnimationFrame(() => root.classList.add('in')); requestAnimationFrame(loop);
}
