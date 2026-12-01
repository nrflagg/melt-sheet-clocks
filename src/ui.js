(() => {
  const $ = id => document.getElementById(id);
  const TEND = 3000, TMIN = 0.1, AGE0 = SPA.AGE0;
  const S = { xlog: true, zmax: 120, force: {}, r: null, c: null, tPlay: 300, preset: 'pub' };
  const SL = { H: ['H', v => v + ' km'], ks: ['ks', v => v.toFixed(2) + ' W/m/K'], Llid: ['Llid', v => v.toFixed(1) + ' km'], klid: ['klid', v => v.toFixed(2) + ' W/m/K'],
    Th: ['Th', v => v.toFixed(2) + ' ppm'], fres: ['fres', v => Math.round(v * 100) + '%'], xres: ['xres', v => v <= 0.3 ? 'near the top' : v >= 0.75 ? 'near the bottom' : 'in the middle'],
    Tp: ['Tp2', v => v + ' °C'], dT160: ['dT160', v => v + ' °C hotter'], lam: ['lam', v => v + ' km'],
    eta: ['eta', v => (v < 19.7 ? 'soft' : v > 20.3 ? 'stiff' : 'middling') + ''], dg: ['dg', v => v.toFixed(1) + ' mm'], ThM: ['ThM', v => v.toFixed(3) + ' ppm'], zExt: ['zExt', v => v + ' km'], sweep: ['sweep', v => v <= 0 ? 'not at all' : 'over about ' + v + ' million years'],
    phid: ['phid', v => Math.round(v * 100) + '% melt'], Trec: ['Trec', v => v + ' °C'], zreef: ['zreef', v => v.toFixed(1) + ' km'] };
  const D = SPA.DEFAULTS;
  const BASE = { H: 50, ks: 2.3, Llid: 1, klid: 0.2, Th: 1, fres: 0.5, xres: 0.15, Tp: 1300, dT160: 275, lam: 190, eta: 20, dg: 1.6, ThM: 0.04, zExt: 500, sweep: 0 };
  const STORY = { tPoor: [0.04, 0, 'The mantle under the basin had little thorium from the start.'], tSwept: [0.12, 300, 'A thorium-rich layer under the basin, carried off to the near side by flow the impact set going (Jones et al. 2022).'], tStay: [0.12, 0, 'A thorium-rich layer under the basin that never leaves.'] };
  const PROC = ['xUp', 'xMig', 'xGate', 'xHpe', 'xTail', 'xConv', 'xKT', 'xHot'];
  const PRESETS = {
    pub: { v: BASE, on: [0, 0, 1, 1, 1, 1, 1, 1], extra: {}, note: 'A pool 50 km deep (Potter et al. 2012) with the last, thorium-rich melt near the top, as published models have it. It cools on its own.' },
    base: { v: Object.assign({}, BASE, { xres: 0.9 }), on: [0, 0, 1, 1, 1, 1, 1, 1], extra: {}, note: 'The same pool, but the last, thorium-rich melt sits at the bottom, where its heat is trapped.' },
    alone: { v: BASE, on: [1, 1, 1, 1, 1, 1, 1, 1], extra: {}, note: 'The same pool, but melt from the mantle rises into it and keeps it slushy for longer. The model handles this crudely, so read it as an upper limit.' },
    thick: { v: Object.assign({}, BASE, { H: 20 }), on: [0, 0, 1, 1, 1, 1, 1, 1], extra: {}, note: 'The same melt spread evenly over the whole basin floor: a layer about 20 km thick (Citron et al. 2024). It freezes through quickly, so the reef cooling sets the date.' },
    bare: { v: Object.assign({}, BASE, { H: 40, ks: 3.8, Llid: 0, klid: 1, Th: 0, fres: 0, Tp: 1150, dT160: 0, eta: 21 }), on: [0, 0, 0, 0, 0, 0, 0, 0],
      extra: { Tp: -20, F0max: 0, km: 3.8, fast: 0, T0: 1250, TS: 1050, TL: 1250 },
      note: 'A hot slab in cold rock, nothing else. This is the published conductive estimate: about 5–9 million years for 40 km.' } };
  const val = id => parseFloat($(id).value);
  function showOutputs() { for (const [id, [o, f]] of Object.entries(SL)) $('o' + o).textContent = f(val(id)); }
  function applyPreset(name) {
    const P = PRESETS[name]; S.preset = name; S.force = Object.assign({}, P.extra);
    for (const [k, v] of Object.entries(P.v)) $(k).value = v;
    PROC.forEach((id, i) => $(id).setAttribute('aria-pressed', P.on[i] ? 'true' : 'false')); syncMantle();
    $('pNote').textContent = P.note; syncStory(); showOutputs();
  }
  const on = id => $(id).getAttribute('aria-pressed') === 'true';
  function syncMantle() { const m = on('xUp') || on('xMig'); $('xMantle').setAttribute('aria-pressed', m ? 'true' : 'false'); $('ThM').disabled = !on('xMig'); $('ThMnote').textContent = on('xMig') ? '' : 'Has no effect while melt from the mantle is switched off. '; for (const k of ['tPoor', 'tSwept', 'tStay']) $(k).disabled = !on('xMig'); for (let el = $('tNote'); el; el = el.previousElementSibling) { el.style.display = on('xMig') ? '' : 'none'; if (el.tagName === 'H2') break; } }
  function syncStory() { const m = val('ThM'), s = val('sweep'), id = s > 0 ? 'tSwept' : m >= 0.08 ? 'tStay' : 'tPoor'; for (const k of Object.keys(STORY)) $(k).setAttribute('aria-pressed', k === id ? 'true' : 'false'); $('tNote').textContent = STORY[id][2]; }
  function params(over) {
    const V = id => over && id in over ? over[id] : val(id);
    const p = Object.assign({}, D, { H: V('H'), ks: V('ks'), Llid: V('Llid'), klid: V('klid'), Th: Math.max(V('Th'), 1e-6), f_res: V('fres'), x_res: V('xres'), Tp: V('Tp'),
      dT160: V('dT160'), lam: V('lam'), eta: Math.pow(10, V('eta')), d_grain: V('dg') * 1e-3, ThM: V('ThM'), zExt: V('zExt'), phi_gate: V('phid'), ThSweep: V('sweep'), ThFloor: 0.03 });
    if (!on('xConv')) p.Nu = 1;
    if (!on('xKT')) { p.ns = 0; p.nm = 0; }
    p.fast = on('xHot') ? 0 : 1;
    return Object.assign(p, S.force);
  }
  const runOpts = fast => ({ hpe: on('xHpe') ? 1 : 0, tail: on('xTail') ? 1 : 0, migr: on('xMig') ? 1 : 0, upwell: on('xUp') ? 1 : 0, gate: on('xGate') ? 1 : 0, nm: 0.4, dzKm: fast ? 1 : 0.5, nSamp: fast ? 180 : 360 });
  function compute(fast) {
    const t0 = performance.now();
    const p = params();
    S.r = SPA.run(p, runOpts(fast));
    S.ms = Math.round(performance.now() - t0); S.p = p;
    update(); if (!fast) torSchedule();
  }
  function openTimeWith(p, o, cl) { const r = SPA.run(p, o), c = SPA.clocks(r, cl), rig = o.gate ? r.tRigidFirst : Math.max(r.tRigidLast, 0); return Math.max(rig, c.tCold); }
  function openTime(r, cl) { const c = SPA.clocks(r, cl), rig = on('xGate') ? r.tRigidFirst : Math.max(r.tRigidLast, 0); c.tRigid = rig; c.tOpen = Math.max(rig, c.tCold); c.why = c.tCold > rig ? 'reef' : 'frozen'; c.censored = c.tOpen >= TEND * 0.999;
    c.tCurie = SPA.clocks(r, Object.assign({}, cl, { T_rec: 770 })).tCold; return c; }
  let timer = 0;
  function schedule(fast) { clearTimeout(timer); $('status').textContent = 'Working it out…'; timer = setTimeout(() => compute(fast), fast ? 30 : 10); }

  // ---------- drawing helpers ----------
  const probe = document.createElement('span'); probe.style.display = 'none'; document.body.appendChild(probe);
  function rgb(name) { probe.style.color = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); const m = getComputedStyle(probe).color.match(/[\d.]+/g); return m.slice(0, 3).map(Number); }
  const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
  const lmin = Math.log10(TMIN), lmax = Math.log10(TEND);
  const xOfT = t => S.xlog ? (Math.log10(Math.max(t, TMIN)) - lmin) / (lmax - lmin) : t / TEND;
  const tOfX = x => S.xlog ? Math.pow(10, lmin + x * (lmax - lmin)) : x * TEND;
  function sampleAt(t) { const r = S.r; let lo = 0, hi = r.nSamp - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (r.ts[m] <= t) lo = m; else hi = m - 1; } return lo; }
  function fit(cv) { const b = cv.parentElement.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2); cv.width = Math.round(b.width * d); cv.height = Math.round(b.height * d); const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return [g, b.width, b.height]; }
  const fmtAge = t => (AGE0 - t / 1000).toFixed(2) + ' Ga';
  const fmtT = t => t >= 100 ? Math.round(t) + ' Myr' : t >= 10 ? t.toFixed(0) + ' Myr' : t.toFixed(1) + ' Myr';
  const M = { l: 50, r: 12, t: 60, b: 34 };

  function isoDepth(s, thr) {             // shallowest depth hotter than thr, km (NaN if none)
    const r = S.r, o = s * r.nStore;
    for (let i = 0; i < r.nStore; i++) if (r.T[o + i] > thr) {
      if (i === 0) return 0; const a = r.T[o + i - 1], b = r.T[o + i]; return r.zk[i - 1] + (r.zk[i] - r.zk[i - 1]) * (thr - a) / (b - a);
    }
    return NaN;
  }
  function drawSection() {
    const [g, W, Hh] = fit($('sec')), r = S.r, c = S.c; if (!r) return;
    const pw = Math.max(40, Math.floor(W - M.l - M.r)), ph = Math.max(40, Math.floor(Hh - M.t - M.b));
    const paper = rgb('--paper'), heat = rgb('--heat'), melt = rgb('--melt'), lid = rgb('--lid'), ink = css('--ink'), mute = css('--mute'), cold = css('--cold'), reef = css('--reef'), rule = css('--rule');
    const off = document.createElement('canvas'); off.width = pw; off.height = ph; const og = off.getContext('2d'), im = og.createImageData(pw, ph);
    const rowCell = new Int32Array(ph); { let i = 0; for (let y = 0; y < ph; y++) { const z = (y + 0.5) / ph * S.zmax; while (i < r.nStore - 1 && r.zk[i] + r.dzKm[i] / 2 < z) i++; rowCell[y] = i; } }
    for (let x = 0; x < pw; x++) {
      const s = sampleAt(tOfX((x + 0.5) / pw)), o = s * r.nStore;
      for (let y = 0; y < ph; y++) {
        const i = rowCell[y], T = r.T[o + i], f = r.phi[o + i]; let col;
        if (r.zk[i] < r.lidKm) col = mix(paper, lid, 0.55);
        else { col = mix(paper, heat, Math.min(1, Math.max(0, T / 1500)) * 0.75); if (f > 0.004) col = mix(col, melt, Math.min(1, 0.25 + f / 0.35)); }
        const q = (y * pw + x) * 4; im.data[q] = col[0]; im.data[q + 1] = col[1]; im.data[q + 2] = col[2]; im.data[q + 3] = 255;
      }
    }
    og.putImageData(im, 0, 0); g.clearRect(0, 0, W, Hh); g.imageSmoothingEnabled = false; g.drawImage(off, M.l, M.t, pw, ph);
    const X = t => M.l + xOfT(t) * pw, Y = z => M.t + z / S.zmax * ph;
    g.save(); g.beginPath(); g.rect(M.l, M.t, pw, ph); g.clip();
    // sheet base
    g.strokeStyle = mute; g.lineWidth = 1; g.setLineDash([3, 3]); g.beginPath(); g.moveTo(M.l, Y(r.lidKm + r.sheetKm)); g.lineTo(M.l + pw, Y(r.lidKm + r.sheetKm)); g.stroke();
    // reef depth
    g.strokeStyle = reef; g.lineWidth = 2; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(M.l, Y(r.lidKm + val('zreef'))); g.lineTo(M.l + pw, Y(r.lidKm + val('zreef'))); g.stroke();
    // isotherms
    const iso = (thr, dash) => { g.strokeStyle = cold; g.lineWidth = 2; g.setLineDash(dash); g.beginPath(); let pen = false;
      for (let x = 0; x <= pw; x += 2) { const d = isoDepth(sampleAt(tOfX(x / pw)), thr); if (isNaN(d) || d > S.zmax * 1.5) { pen = false; continue; } pen ? g.lineTo(M.l + x, Y(d)) : g.moveTo(M.l + x, Y(d)); pen = true; } g.stroke(); };
    iso(770, []); iso(val('Trec'), [6, 4]);
    // mush above the dike threshold: top and bottom edges
    const pd = val('phid'); g.strokeStyle = ink; g.lineWidth = 1.8; g.setLineDash([]);
    for (const edge of [0, 1]) { g.beginPath(); let pen = false;
      for (let x = 0; x <= pw; x += 2) { const s = sampleAt(tOfX(x / pw)), o = s * r.nStore; let top = -1, bot = -1;
        for (let i = 0; i < r.nStore; i++) { if (r.zk[i] < r.lidKm || r.zk[i] > r.lidKm + r.sheetKm) continue; if (r.phi[o + i] > pd) { if (top < 0) top = i; bot = i; } }
        if (top < 0) { pen = false; continue; } const z = edge ? r.zk[bot] + r.dzKm[bot] / 2 : r.zk[top] - r.dzKm[top] / 2; pen ? g.lineTo(M.l + x, Y(z)) : g.moveTo(M.l + x, Y(z)); pen = true; }
      g.stroke(); }
    // markers
    const vline = (t, col, dash, w) => { if (t <= 0) return; g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash); g.beginPath(); g.moveTo(X(t), M.t); g.lineTo(X(t), M.t + ph); g.stroke(); };
    vline(c.tOpen, ink, [], 3);
    vline(S.tPlay, mute, [], 1);
    g.restore(); g.setLineDash([]);
    // direct labels
    g.save(); g.font = '600 12px Archivo, system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = ink; g.lineWidth = 3; g.strokeStyle = css('--paper');
    const lab = (txt, z) => { if (z < S.zmax - 3) { g.strokeText(txt, M.l + pw - 8, Y(z)); g.fillText(txt, M.l + pw - 8, Y(z)); } };
    lab('melt pool', r.lidKm + r.sheetKm * 0.75); lab('mantle', r.lidKm + r.sheetKm + Math.min(14, (S.zmax - r.lidKm - r.sheetKm) / 2));
    { const ti = M.l + pw * 0.5, zi = isoDepth(sampleAt(tOfX(0.5)), 770); if (!isNaN(zi) && zi < S.zmax - 6) { g.fillStyle = cold; g.textAlign = 'left'; g.strokeText('770 °C', ti + 6, Y(zi) + 11); g.fillText('770 °C', ti + 6, Y(zi) + 11); }
      const z2 = isoDepth(sampleAt(tOfX(0.72)), val('Trec')), t2 = M.l + pw * 0.72; if (!isNaN(z2) && z2 < S.zmax - 6) { g.fillStyle = cold; g.textAlign = 'left'; g.strokeText(val('Trec') + ' °C', t2 + 6, Y(z2) + 11); g.fillText(val('Trec') + ' °C', t2 + 6, Y(z2) + 11); } }
    g.restore();
    // frame and axes
    g.strokeStyle = ink; g.lineWidth = 1.2; g.strokeRect(M.l, M.t, pw, ph);
    g.fillStyle = mute; g.font = '12px Archivo, system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle';
    const zs = S.zmax <= 70 ? 10 : S.zmax <= 120 ? 20 : 100; for (let z = 0; z <= S.zmax; z += zs) g.fillText(z, M.l - 6, Y(z));
    g.save(); g.translate(13, M.t + ph / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('depth (km)', 0, 0); g.restore();
    g.textAlign = 'center'; g.textBaseline = 'top';
    if (S.xlog) { for (const t of [0.1, 1, 10, 100, 1000]) { g.fillText(t < 1 ? '0.1' : t, X(t), M.t + ph + 5); g.strokeStyle = rule; g.beginPath(); g.moveTo(X(t), M.t + ph); g.lineTo(X(t), M.t + ph + 4); g.stroke(); }
      g.fillText('millions of years after the impact', M.l + pw / 2, M.t + ph + 19); }
    else { for (let a = 4.0; a >= 1.5; a -= 0.5) { const t = (AGE0 - a) * 1000; g.fillText(a.toFixed(1), X(t), M.t + ph + 5); } g.fillText('billions of years ago', M.l + pw / 2, M.t + ph + 19); }
    // top band: reference ages and ensemble
    g.textBaseline = 'alphabetic'; g.font = '11px Archivo, system-ui, sans-serif';
    const refs = [[650, 1050, 'lava plains form'], [1450, 1450, "Chang'e-6 lava"]];
    if (window.ENS) { const e = window.ENS, mx = Math.max(...e.post); g.fillStyle = mute; g.globalAlpha = 0.45;
      for (let i = 0; i < e.post.length; i++) { const x0 = X(Math.max(e.edges[i], TMIN)), x1 = X(e.edges[i + 1]), h = e.post[i] / mx * 20; g.fillRect(x0, M.t - 1 - h, Math.max(1, x1 - x0 - 0.5), h); }
      g.globalAlpha = 1; }
    g.fillStyle = mute; g.strokeStyle = mute; g.lineWidth = 3;
    refs.forEach(([a, b, lab], j) => { const xa = X(a), xb = Math.max(X(b), xa + 3), y = 10 + 14 * j; g.beginPath(); g.moveTo(xa, y); g.lineTo(xb, y); g.stroke(); const right = xb > M.l + pw - 110; g.textAlign = right ? 'right' : 'left'; g.fillText(lab, right ? xa - 5 : xb + 5, y + 4); });
    if (c.tOpen > 0) { g.fillStyle = ink; g.font = '700 12px Archivo, system-ui, sans-serif'; const xo = X(c.tOpen); g.textAlign = xo > M.l + pw - 130 ? 'right' : 'left'; g.lineWidth = 4; g.strokeStyle = css('--paper'); g.strokeText(c.censored ? 'still slushy at the end' : 'all three clocks done', xo + (g.textAlign === 'right' ? -5 : 5), M.t + 14); g.fillText(c.censored ? 'still slushy at the end' : 'all three clocks done', xo + (g.textAlign === 'right' ? -5 : 5), M.t + 14); }
  }
  function drawProfile() {
    const [g, W, Hh] = fit($('prof')), r = S.r; if (!r) return;
    const m = { l: 12, r: 12, t: M.t, b: M.b }, pw = W - m.l - m.r, ph = Hh - m.t - m.b, Tmax = 1800;
    const ink = css('--ink'), mute = css('--mute'), cold = css('--cold'), melt = css('--melt'), rule = css('--rule'), reef = css('--reef');
    const X = T => m.l + Math.max(0, Math.min(1, (T + 20) / (Tmax + 20))) * pw, Y = z => m.t + z / S.zmax * ph, s = sampleAt(S.tPlay), o = s * r.nStore;
    g.clearRect(0, 0, W, Hh); g.save(); g.beginPath(); g.rect(m.l, m.t, pw, ph); g.clip();
    g.fillStyle = melt; for (let i = 0; i < r.nStore && r.zk[i] < S.zmax + 5; i++) { const f = r.phi[o + i]; if (f > 0.004) { g.globalAlpha = 0.85; g.fillRect(m.l, Y(r.zk[i] - r.dzKm[i] / 2), Math.min(1, f) * pw * 0.5, Math.max(1, Y(r.dzKm[i]) - Y(0) + 0.6)); } } g.globalAlpha = 1;
    g.strokeStyle = cold; g.lineWidth = 2; g.beginPath(); g.moveTo(X(770), m.t); g.lineTo(X(770), m.t + ph); g.stroke();
    // solidus: sheet then mantle
    g.strokeStyle = melt; g.lineWidth = 1.5; g.setLineDash([4, 3]); g.beginPath(); const zb = r.lidKm + r.sheetKm;
    g.moveTo(X(S.p.TS), Y(r.lidKm)); g.lineTo(X(S.p.TS), Y(zb)); for (let z = zb; z <= S.zmax; z += 2) g.lineTo(X(SPA.katz(z)[0] + S.p.dTsol), Y(z)); g.stroke(); g.setLineDash([]);
    g.strokeStyle = reef; g.lineWidth = 2; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(m.l, Y(r.lidKm + val('zreef'))); g.lineTo(m.l + pw, Y(r.lidKm + val('zreef'))); g.stroke(); g.setLineDash([]);
    g.strokeStyle = ink; g.lineWidth = 2.4; g.beginPath(); for (let i = 0; i < r.nStore && r.zk[i] < S.zmax + 5; i++) { const x = X(r.T[o + i]), y = Y(r.zk[i]); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
    g.restore(); g.strokeStyle = ink; g.lineWidth = 1.2; g.strokeRect(m.l, m.t, pw, ph);
    g.fillStyle = mute; g.font = '12px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
    for (const T of [0, 500, 1000, 1500]) g.fillText(T, X(T), m.t + ph + 5); g.fillText('temperature (°C)', m.l + pw / 2, m.t + ph + 19);
    g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillStyle = ink; g.font = '700 13px Archivo, system-ui, sans-serif';
    g.fillText('Temperature ' + words(r.ts[s]) + ' in', m.l, 18); g.fillStyle = mute; g.font = '12px Archivo, system-ui, sans-serif'; g.fillText('red bars: how much melt · dashed red: melting point', m.l, 34);
    g.font = '11px Archivo, system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillStyle = mute; const zs2 = S.zmax <= 70 ? 10 : S.zmax <= 120 ? 20 : 100; for (let z = zs2; z < S.zmax; z += zs2) g.fillText(z + ' km', m.l + pw - 4, Y(z));
    g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillStyle = cold; g.fillText('770 °C', X(770) + 3, m.t + ph - 3); g.textAlign = 'right'; g.fillText(val('Trec') + ' °C', X(val('Trec')) - 3, m.t + ph - 3); g.textAlign = 'left';
    g.strokeStyle = cold; g.lineWidth = 1.5; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(X(val('Trec')), m.t); g.lineTo(X(val('Trec')), m.t + ph); g.stroke(); g.setLineDash([]); g.fillStyle = reef; g.fillText('reef', m.l + 4, Y(r.lidKm + val('zreef')) - 2);
  }
  function drawStrip() {
    const [g, W, Hh] = fit($('strip')), r = S.r; if (!r) return;
    const m = { l: M.l, r: 0, t: 36, b: 10 }, secW = $('sec').parentElement.getBoundingClientRect().width, pw = Math.max(40, Math.floor(secW - M.l - M.r)), ph = Hh - m.t - m.b;
    const ink = css('--ink'), mute = css('--mute'), melt = css('--melt'), rule = css('--rule');
    const X = t => m.l + xOfT(t) * pw; g.clearRect(0, 0, W, Hh);
    let vmax = 30; for (let s = 0; s < r.nSamp; s++) vmax = Math.max(vmax, r.Vdike[s] + r.Verupt[s]); vmax = Math.ceil(vmax / 10) * 10; const qmax = 150;
    const Yq = q => m.t + (1 - Math.min(1, q / qmax)) * ph, Yv = v => m.t + (1 - v / vmax) * ph;
    g.strokeStyle = rule; g.lineWidth = 1; g.strokeRect(m.l, m.t, pw, ph);
    const line = (f, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); let pen = false; for (let s = 0; s < r.nSamp; s++) { if (r.ts[s] < (S.xlog ? TMIN : 0)) continue; const x = X(r.ts[s]), y = f(s); pen ? g.lineTo(x, y) : g.moveTo(x, y); pen = true; } g.stroke(); };
    line(s => Yq(r.q[s] * 1e3), ink, 1.8); line(s => Yv(r.Vdike[s] + r.Verupt[s]), melt, 2.2);
    if (S.c.tOpen > 0) { g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(X(S.c.tOpen), m.t); g.lineTo(X(S.c.tOpen), m.t + ph); g.stroke(); }
    g.font = '12px Archivo, system-ui, sans-serif'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = ink; g.fillText('surface heat flow, 0–' + qmax + ' mW/m²', m.l, 13);
    g.fillStyle = melt; g.fillText('magma through the sheet, 0–' + vmax + ' km', m.l, 29);
    g.fillStyle = mute; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(qmax, m.l - 6, m.t + 4); g.fillText('0', m.l - 6, m.t + ph - 2);
  }
  // ---------- buoyancy: can magma reach the reef through the sheet below it? ----------
  const RHO_MANTLE = 3200;
  function buoyTime(r, zreef) {
    if (!on('bOn')) return 0;
    const zTop = r.lidKm + zreef, zBot = r.lidKm + r.sheetKm, rm = val('rhoM'), rs = val('rhoS'); let Hb = 0, last = -1;
    for (let i = 0; i < r.nStore; i++) if (r.zk[i] >= zTop && r.zk[i] < zBot) Hb += r.dzKm[i];
    const Dc = ((rs - rm) * Hb + (RHO_MANTLE - rm) * val('head')) / rs;
    for (let s = 0; s < r.nSamp; s++) { let Dd = 0, o = s * r.nStore; for (let i = 0; i < r.nStore; i++) if (r.zk[i] >= zTop && r.zk[i] < zBot) Dd += r.dzKm[i] * (1 - (1 - 3e-5 * r.T[o + i]) * (1 - 0.07 * r.phi[o + i])); if (Dd > Dc) last = s; }
    return last < 0 ? 0 : last >= r.nSamp - 1 ? TEND : r.ts[last + 1];
  }
  function topFrozen(r, zkm, thr) { let last = -1; for (let s = 0; s < r.nSamp; s++) { const o = s * r.nStore; for (let i = 0; i < r.nStore; i++) if (r.zk[i] >= r.lidKm && r.zk[i] < r.lidKm + zkm && r.phi[o + i] > thr) { last = s; break; } } return last < 0 ? 0 : r.ts[Math.min(last + 1, r.nSamp - 1)]; }
  const words = t => t <= 0 ? 'at once' : (t >= 1000 ? (t / 1000).toFixed(1) + ' billion years' : t < 1 ? t.toFixed(1) + ' million years' : Math.round(t) + ' million years');
  function update() {
    const r = S.r; if (!r) return;
    const c = S.c = openTime(r, { phi_d: val('phid'), T_rec: val('Trec'), z_reef: val('zreef') });
    const both = t => t <= 0 ? 'at once' : fmtT(t), t10 = topFrozen(r, 10, val('phid')), through = r.Vdike[r.nSamp - 1] + r.Verupt[r.nSamp - 1];
    const never = t => t >= TEND * 0.999, ago = t => (AGE0 - t / 1000).toFixed(2) + ' billion years ago', NV = 'not in 3 billion years';
    $('cDike').textContent = never(c.tRigid) ? NV : words(c.tRigid); $('cCurie').textContent = never(c.tCurie) ? NV : words(c.tCurie); $('cQuiet').textContent = never(c.tCold) ? NV : words(c.tCold);
    $('cQuietL').textContent = 'The reef is below ' + val('Trec') + ' °C. It is now so cool that only a dike\'s heat can make new iron.';
    const cl3 = [c.tRigid, c.tCurie, c.tCold], slow = cl3.indexOf(Math.max(...cl3)); ['tile1', 'tile2', 'tile3'].forEach((id, k) => $(id).classList.toggle('first', k === slow));
    $('cWhich').textContent = c.censored ? 'All three have to finish, and clock ' + (slow + 1) + ' never does with these settings.' : 'All three have to finish. Clock ' + (slow + 1) + ' is the slowest here, so it sets the date.';
    const A = $('answer'); A.textContent = '';
    const add = (t, bold) => { const n = bold ? document.createElement('b') : document.createTextNode(t); if (bold) n.textContent = t; A.appendChild(n); };
    if (c.censored) { add('So with these settings '); add('no dike can leave a mark', true); add(' within 3 billion years of the impact, which is where the model stops.'); }
    else { add('So the first dike that can leave a mark comes '); add(words(c.tOpen) + ' after the impact', true); add(', ' + ago(c.tOpen) + '.'); }
    $('rOpen').textContent = c.censored ? NV : words(c.tOpen); $('rOpenS').textContent = c.censored ? 'no dike can leave a mark' : 'first dike that can leave a mark (' + ago(c.tOpen) + ')';
    $('rTop').textContent = never(t10) ? NV : words(t10); $('rVol').textContent = through < 0.05 ? 'none' : through.toFixed(0) + ' km';
    $('status').textContent = c.censored ? '' : t10 < c.tOpen * 0.5 ? 'The top freezes long before the bottom.' : 'With these settings even the top is slow to freeze.';
    $('oTp').textContent = words(S.r.ts[sampleAt(S.tPlay)]) + ' after the impact';
    agePdf(); drawSection(); drawProfile(); sweepDraw(); ageDraw(); torDraw(); if (EN) { if (!EW) ensWeigh(); fieldDraw(); depDraw(); cornerDraw(); spatialDraw(); }
  }
  // ---------- which settings matter ----------
  const KN = [['H', 'How deep the melt pool is', 20, 65, v => v + ' km'], ['ks', 'How well the rock carries heat', 1.6, 3.0, v => v.toFixed(1) + ' W/m/K'], ['xres', 'Where the last melt collects', 0.15, 0.9, v => v < 0.5 ? 'near top' : 'at bottom'],
    ['Th', 'Thorium in the pool', 0.5, 2, v => v + ' ppm'], ['Llid', 'How thick the rubble on top is', 0.3, 3, v => v + ' km'], ['xMantle', 'Melt from the mantle', 0, 1, v => v ? 'on' : 'off'],
    ['ThM', 'Thorium in the mantle (a rough guide)', 0.02, 0.12, v => v + ' ppm'], ['fres', 'Share of thorium in the last melt', 0.2, 0.8, v => Math.round(v * 100) + '%'], ['phid', 'Clock 1: melt needed to stop a dike', 0.05, 0.40, v => Math.round(v * 100) + '%'],
    ['zreef', 'Clocks 2 and 3: how deep the reef is', 3, 13, v => v + ' km'], ['Trec', 'Clock 3: how cool the reef must be', 600, 400, v => v + ' °C'], ['Tp', 'Mantle temperature', 1200, 1400, v => v + ' °C'],
    ['dT160', 'Extra heat left by the impact', 150, 400, v => v + ' °C'], ['eta', 'How stiff the mantle is', 19.5, 20.5, v => v < 20 ? 'soft' : 'stiff']];
  const TOR = { rows: [], base: null, token: 0, busy: false }; let torTimer = 0;
  function torSchedule() { clearTimeout(torTimer); TOR.token++; TOR.stale = true; $('torStatus').textContent = 'Settings changed. Working it out again…'; torDraw(); torTimer = setTimeout(torRun, 500); }
  function torRun() {
    const tok = TOR.token, opts = runOpts(true), cl = { phi_d: val('phid'), T_rec: val('Trec'), z_reef: val('zreef') }, jobs = [[null, null, 0]];
    const rng = k => k[0] === 'xMantle' ? [0, 1] : k[2] > k[3] ? [Math.max(k[2], val(k[0])), Math.min(k[3], val(k[0]))] : [Math.min(k[2], val(k[0])), Math.max(k[3], val(k[0]))];
    for (const k of KN) { const [lo, hi] = rng(k); jobs.push([k, lo, 0]); jobs.push([k, hi, 1]); }
    const rows = KN.map(k => ({ k, t: [NaN, NaN], v: rng(k) })); let j = 0, base = NaN; TOR.busy = true; $('torStatus').textContent = 'Testing each setting…';
    const one = (k, v) => { const o = Object.assign({}, opts), ov = {}, c2 = Object.assign({}, cl); if (k) { if (k[0] === 'xMantle') { o.migr = v; o.upwell = v; } else if (k[0] === 'Trec') c2.T_rec = v; else if (k[0] === 'zreef') c2.z_reef = v; else { ov[k[0]] = v; if (k[0] === 'phid') c2.phi_d = v; } }
      return openTimeWith(params(ov), o, c2); };
    const step = () => { if (tok !== TOR.token) return; const [k, v, side] = jobs[j]; const t = one(k, v); if (!k) base = t; else rows[KN.indexOf(k)].t[side] = t; j++;
      if (j < jobs.length) { if (j % 4 === 0) { TOR.rows = rows.filter(q => !isNaN(q.t[0]) && !isNaN(q.t[1])); TOR.base = base; TOR.stale = false; torDraw(); } setTimeout(step, 0); }
      else { TOR.rows = rows.slice().sort((a, b) => Math.abs(b.t[1] - b.t[0]) - Math.abs(a.t[1] - a.t[0])).filter(q => Math.abs(Math.min(TEND, q.t[1]) - Math.min(TEND, q.t[0])) >= 1); TOR.base = base; TOR.busy = false; TOR.stale = false; const top = TOR.rows.find(q => q.k[0] !== 'ThM');
        $('torStatus').textContent = 'What matters most here: ' + top.k[1].toLowerCase().replace(' (a rough guide)', '') + '. The low and high values are our best guess at the likely range. They are written at the ends of each bar. The pale bar is thorium in the mantle, which the model handles crudely.'; torDraw(); } };
    setTimeout(step, 0);
  }
  function torDraw() {
    const cv = $('tor'), n = Math.max(TOR.rows.length, 1), RH = 46, m = { l: 14, r: 14, t: 30, b: 8 }, Hpx = m.t + n * RH + m.b, wCss = cv.parentElement.getBoundingClientRect().width, d = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.height = Hpx + 'px'; cv.width = Math.round(wCss * d); cv.height = Math.round(Hpx * d); const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0);
    const ink = css('--ink'), mute = css('--mute'), melt = css('--melt'), rule = css('--rule'), pw = wCss - m.l - m.r; g.clearRect(0, 0, wCss, Hpx); TOR.hit = []; g.globalAlpha = TOR.stale ? 0.35 : 1; const GA = TOR.stale ? 0.35 : 1;
    if (!TOR.rows.length || TOR.base === null) { g.fillStyle = mute; g.font = '13px Archivo, system-ui, sans-serif'; g.fillText('Testing each setting…', m.l, 22); return; }
    let tmax = 400; for (const q of TOR.rows) tmax = Math.max(tmax, Math.min(TEND, q.t[0]), Math.min(TEND, q.t[1])); tmax = Math.min(TEND, Math.ceil(tmax * 1.08 / 250) * 250);
    const X = t => m.l + Math.min(1, Math.max(0, t / tmax)) * pw; g.font = '12px Archivo, system-ui, sans-serif'; g.textBaseline = 'alphabetic';
    g.fillStyle = mute; g.strokeStyle = rule; g.lineWidth = 1; const stepA = tmax <= 500 ? 0.1 : tmax <= 1500 ? 0.25 : 0.5; let lastX = -1e9;
    for (let a = Math.floor(AGE0 / stepA) * stepA; a >= AGE0 - tmax / 1000 - 1e-9; a -= stepA) { const x = X((AGE0 - a) * 1000); g.beginPath(); g.moveTo(x, m.t - 4); g.lineTo(x, Hpx - m.b); g.stroke(); const lb = Math.round((AGE0 - a) * 1000); if (x < m.l + 30) { g.textAlign = 'left'; g.fillText('impact', x, 14); lastX = x + 40; } else if (x - 60 > lastX && x < m.l + pw - 20) { g.textAlign = 'center'; g.fillText(lb + ' million years', x, 14); lastX = x + 60; } }
    TOR.rows.forEach((q, i) => { const y = m.t + i * RH, a = Math.min(q.t[0], q.t[1]), b = Math.max(q.t[0], q.t[1]), loLeft = q.t[0] <= q.t[1], xa = X(a), xb = Math.max(X(b), xa + 3);
      g.fillStyle = ink; g.font = '600 14px Archivo, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText(q.k[1], m.l, y + 16);
      g.fillStyle = mute; g.font = '12px Archivo, system-ui, sans-serif'; g.textAlign = 'right'; const span = Math.round(b - a); g.fillText(a >= TEND * 0.999 ? 'never, either way' : b >= TEND * 0.999 ? 'up to never' : span < 1 ? 'no change' : (pw < 520 ? '' : 'moves it ') + (span >= 100 ? Math.round(span / 10) * 10 : span) + (pw < 520 ? ' million' : ' million years'), m.l + pw, y + 16);
      g.fillStyle = ink; g.globalAlpha = (q.k[0] === 'ThM' ? 0.3 : 0.85) * GA; g.fillRect(xa, y + 22, xb - xa, 14); g.globalAlpha = GA;
      g.font = '12px Archivo, system-ui, sans-serif'; const la = q.k[4](loLeft ? q.v[0] : q.v[1]), lb = q.k[4](loLeft ? q.v[1] : q.v[0]), wa = g.measureText(la).width, wb = g.measureText(lb).width;
      g.fillStyle = mute; if (xa - wa - 6 > m.l) { g.textAlign = 'right'; g.fillText(la, xa - 5, y + 33); } else { g.fillStyle = css('--bg'); g.textAlign = 'left'; if (xb - xa > wa + wb + 16) g.fillText(la, xa + 4, y + 33); }
      g.fillStyle = mute; if (xb + wb + 6 < m.l + pw) { g.textAlign = 'left'; g.fillText(lb, xb + 5, y + 33); } else { g.fillStyle = css('--bg'); g.textAlign = 'right'; g.fillText(lb, xb - 4, y + 33); }
      TOR.hit.push([y, y + RH, q.k[0]]); });
    g.globalAlpha = 1; const xb0 = X(TOR.base); g.strokeStyle = melt; g.lineWidth = 2.5; g.beginPath(); g.moveTo(xb0, m.t - 2); g.lineTo(xb0, Hpx - m.b); g.stroke();
  }
  $('tor').addEventListener('click', ev => { if (!TOR.hit) return; const b = $('tor').getBoundingClientRect(), y = ev.clientY - b.top; const h = TOR.hit.find(q => y >= q[0] && y < q[1]); if (!h) return;
    const el = $(h[2]); const dt = el.closest('details'); if (dt) dt.open = true; const box = el.closest('.ctl') || el; box.scrollIntoView({ behavior: 'smooth', block: 'center' }); box.classList.remove('flash'); void box.offsetWidth; box.classList.add('flash'); el.focus({ preventScroll: true }); });
  // ---------- against thickness ----------
  const SW = { curves: [], busy: false }, SWCOL = ['--ink', '--melt', '--cold', '--reef', '--mute'], SWH = []; for (let h = 10; h <= 80; h += 5) SWH.push(h);
  function sweepLabel() {
    const mant = on('xMig') || on('xUp');
    const xr = val('xres'); return 'last melt ' + (xr <= 0.3 ? 'near the top' : xr >= 0.75 ? 'near the bottom' : 'in the middle') + '; thorium ' + val('Th').toFixed(1) + ' ppm; ' + (mant ? 'mantle thorium: ' + (val('sweep') > 0 ? 'plenty, then swept away' : val('ThM') >= 0.08 ? 'plenty, and it stays' : 'little') : 'nothing rising from below')
      + (val('ks') !== 2.3 ? '; rock carries heat ' + val('ks').toFixed(1) : '') + (val('Llid') !== 1 ? '; rubble ' + val('Llid').toFixed(1) + ' km' : '') + (val('phid') !== 0.15 ? '; dike stopped above ' + Math.round(val('phid') * 100) + '% melt' : '');
  }
  function sweepKey() {
    const k = $('swKey'); k.textContent = '';
    SW.curves.forEach(cv => { const sp = document.createElement('span'), i = document.createElement('i'); i.className = 'sw'; i.style.background = 'var(' + cv.col + ')'; sp.appendChild(i); sp.appendChild(document.createTextNode(cv.label)); k.appendChild(sp); });
  }
  function sweepAdd() {
    SW.started = true; if (SW.busy) return; if (SW.curves.length >= SWCOL.length) { $('swStatus').textContent = 'Five curves is the limit. Clear to start again.'; return; }
    const used = SW.curves.map(c => c.col), col = SWCOL.find(c => !used.includes(c)), cv = { col, label: sweepLabel(), H: [], t: [] }, opts = runOpts(true), cl = { phi_d: val('phid'), T_rec: val('Trec'), z_reef: val('zreef') };
    const ps = SWH.map(h => params({ H: h })); SW.curves.push(cv); SW.busy = true; sweepKey(); let j = 0;
    const step = () => { cv.H.push(SWH[j]); cv.t.push(openTimeWith(ps[j], opts, cl)); j++; $('swStatus').textContent = 'Running ' + j + ' of ' + SWH.length + '…'; sweepDraw();
      if (j < SWH.length) setTimeout(step, 0); else { SW.busy = false; $('swStatus').textContent = 'Each curve keeps the settings it was made with. The red ring shows your settings now.'; } };
    setTimeout(step, 20);
  }
  function sweepDraw() {
    const [g, W, Hh] = fit($('sw')), m = { l: 50, r: 14, t: 16, b: 38 }, pw = W - m.l - m.r, ph = Hh - m.t - m.b, A0 = 4.3, A1 = 1.25;
    const ink = css('--ink'), mute = css('--mute'), melt = css('--melt'), rule = css('--rule');
    const X = h => m.l + (h - 10) / 70 * pw, Y = t => m.t + Math.min(1, Math.max(0, (A0 - (AGE0 - Math.min(t, TEND) / 1000)) / (A0 - A1))) * ph;
    g.clearRect(0, 0, W, Hh); g.font = '12px Archivo, system-ui, sans-serif';
    g.fillStyle = mute; g.globalAlpha = 0.16; g.fillRect(m.l, Y(650), pw, Y(1050) - Y(650)); g.globalAlpha = 1;
    g.strokeStyle = mute; g.lineWidth = 1.2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(m.l, Y(690)); g.lineTo(m.l + pw, Y(690)); g.moveTo(X(50), m.t); g.lineTo(X(50), m.t + ph); g.moveTo(X(20), m.t); g.lineTo(X(20), m.t + ph); g.stroke(); g.setLineDash([]);
    g.fillStyle = mute; g.textAlign = 'right'; g.textBaseline = 'bottom'; g.textAlign = 'left'; g.fillText('Moon\u2019s field fades after this', m.l + 6, Y(690) - 3); g.textBaseline = 'top'; g.fillText('lava plains form', m.l + 6, Y(690) + 5);
    g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText('central pool: 50 km', X(50) + 5, m.t + ph - 5); g.fillText('spread evenly: 20 km', X(20) + 5, m.t + ph - 5);
    g.textAlign = 'right'; g.textBaseline = 'middle'; for (let a = 4.0; a >= 1.5; a -= 0.5) { g.fillText(a.toFixed(1), m.l - 6, Y((AGE0 - a) * 1000)); g.strokeStyle = rule; g.beginPath(); g.moveTo(m.l, Y((AGE0 - a) * 1000)); g.lineTo(m.l + 4, Y((AGE0 - a) * 1000)); g.stroke(); }
    g.save(); g.translate(13, m.t + ph / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('first dike that can leave a mark (billions of years ago)', 0, 0); g.restore();
    g.textAlign = 'center'; g.textBaseline = 'top'; for (let h = 10; h <= 80; h += 10) g.fillText(h, X(h), m.t + ph + 5); g.fillText('how deep the melt pool was (km)', m.l + pw / 2, m.t + ph + 20);
    for (const cv of SW.curves) { const col = css(cv.col); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2.4; g.beginPath(); cv.H.forEach((h, k) => { k ? g.lineTo(X(h), Y(cv.t[k])) : g.moveTo(X(h), Y(cv.t[k])); }); g.stroke();
      cv.H.forEach((h, k) => { g.beginPath(); g.arc(X(h), Y(cv.t[k]), 3, 0, 6.3); cv.t[k] >= TEND * 0.999 ? g.stroke() : g.fill(); }); }
    if (S.c) { const cx = Math.max(m.l, Math.min(m.l + pw, X(val('H')))), cy = Y(S.c.tOpen); g.strokeStyle = melt; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 8, 0, 6.3); g.stroke(); }
    g.strokeStyle = ink; g.lineWidth = 1.2; g.strokeRect(m.l, m.t, pw, ph);
    if (!SW.curves.length && !SW.started) { g.fillStyle = mute; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Working out the first curve…', m.l + pw / 2, m.t + ph * 0.3); }
  }
  // ---------- when are the anomalies from (this column) ----------
  const SUP = ['sCol', 's3d', 'sMare', 'sSteady', 'sMod'], TV = []; for (let j = 0; j <= 96; j++) TV.push(j * 31.25);
  const mareCurve = sh => [[4.25, sh], [3.75, sh], [3.6, 1], [3.2, 1], [3.0, 0.25], [2.6, 0.15], [2.5, 0.35], [2.2, 0.35], [2.1, 0]];
  const CURVES = { sMare: mareCurve(0.3), s3d: [[3.9, 0], [3.6, 1], [2.6, 0.25], [2.4, 0.35], [1.9, 0]], sSteady: [[4.25, 1], [2.2, 1], [2.19, 0]], sMod: [[4.25, 1], [4.2, 1], [4.15, 0]] };
  const curve = (pts, age) => { if (age >= pts[0][0] || age <= pts[pts.length - 1][0]) return age === pts[0][0] ? pts[0][1] : 0; for (let j = 0; j < pts.length - 1; j++) if (age <= pts[j][0] && age >= pts[j + 1][0]) return pts[j][1] + (pts[j + 1][1] - pts[j][1]) * (pts[j][0] - age) / (pts[j][0] - pts[j + 1][0]); return 0; };
  const erf = x => { const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a); return s * (1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-a * a)); };
  // The field through time used for "strong enough": a middle value read off the measurements, with a spread of about a factor of two either way.
  const FMED = [[4.25, 50], [3.56, 60], [3.19, 6], [2.0, 4], [1.47, 3], [0.91, 0.08], [0, 0.03]], FSIG = 0.7;
  const fieldMed = age => { if (age >= FMED[0][0]) return FMED[0][1]; for (let j = 0; j < FMED.length - 1; j++) if (age <= FMED[j][0] && age >= FMED[j + 1][0]) { const f = (FMED[j][0] - age) / (FMED[j][0] - FMED[j + 1][0]); return Math.exp(Math.log(FMED[j][1]) + f * (Math.log(FMED[j + 1][1]) - Math.log(FMED[j][1]))); } return FMED[FMED.length - 1][1]; };
  const pAbove = (age, need) => 0.5 * (1 - erf(Math.log(need / fieldMed(age)) / FSIG / Math.SQRT2));
  // Field needed to magnetize rock holding fe wt% iron metal to the strength the anomalies call for. Hemingway & Tikoo (2018): about 1.6 A/m per wt% iron in a 100 µT field.
  const FE_BASALT = 0.08, needField = fe => 100 * val('mreq') / (1.6 * fe);
  // The reef, worked out: where it forms, how thick and rich it is, and how much iron metal it can make (reef.js).
  const RMECH = ['rSet', 'rIn', 'rHy'], RNAME = { rSet: 'settling', rIn: 'insitu', rHy: 'hydromagmatic' };
  function reefAt(H) { const mech = RNAME[RMECH.find(k => on(k)) || 'rSet'], r = REEF.run({ H, mechanism: mech, xIlmOverride: mech === 'insitu' ? null : val('ilm') / 100, fRed: val('fred'), B: 100 }), f = r.reef;
    return f && f.feMetal_wt > 0 ? { fe: f.feMetal_wt, t: f.thickness_m, top: f.top_km, bot: f.bottom_km, ilm: f.ilm_wt, red: f.fracReduced, eff: r.differentiation.efficiency } : { fe: 0, t: 0, top: 0, bot: 0, ilm: 0, red: 0, eff: 0 }; }
  const fmtNeed = n => !isFinite(n) ? 'no field is enough' : 'needs about ' + (n < 10 ? n.toFixed(1) : Math.round(n)) + ' µT';
  const detect = age => pAbove(age, needField(reefAt(val('H')).fe));
  let SUPC = null, SUPK = '';
  function supplyBins(sup) { const nb = TV.length - 1, Sc = new Float64Array(nb); CURVES.sMare = mareCurve(val('shelf'));
    if (sup === 'sCol') { const Rb = val('Llid') * 1e3 / val('klid'), key = [val('qTh'), val('qTp'), val('qImp'), Rb].join(); if (key !== SUPK) { SUPC = SUPPLY.run({ ThM: val('qTh'), Tp0: val('qTp'), dTimp: val('qImp'), Rb }); SUPK = key; }
      for (let k = 0; k < nb; k++) { let s = 0, c = 0; for (let i = Math.round(TV[k]); i < Math.round(TV[k + 1]) && i < SUPC.S.length; i++) { s += SUPC.S[i]; c++; } Sc[k] = c ? s / c : 0; } }
    else for (let k = 0; k < nb; k++) Sc[k] = curve(CURVES[sup], AGE0 - 0.5 * (TV[k] + TV[k + 1]) / 1000);
    return Sc; }
  const which = ids => ids.find(id => on(id));
  let AG = null;
  function agePdf() {
    const r = S.r, nb = TV.length - 1, sup = which(SUP), p = new Float64Array(nb), Sc = supplyBins(sup), tb = buoyTime(r, val('zreef')), to = Math.max(S.c.tOpen, tb);
    let tot = 0; for (let k = 0; k < nb; k++) { const a = TV[k], b = TV[k + 1], mid = AGE0 - 0.5 * (a + b) / 1000, f = b <= to ? 0 : (b - Math.max(a, to)) / (b - a);
      p[k] = f * Sc[k] * (on('fW') ? detect(mid) : 1); tot += p[k]; }
    const any = tot > 1e-9; if (any) for (let k = 0; k < nb; k++) p[k] /= tot;
    const q = qs => { let c = 0; for (let k = 0; k < nb; k++) { if (c + p[k] >= qs) return TV[k] + (TV[k + 1] - TV[k]) * (qs - c) / Math.max(p[k], 1e-12); c += p[k]; } return TV[nb]; };
    const cum = tt => { let c = 0; for (let k = 0; k < nb; k++) { if (TV[k + 1] <= tt) c += p[k]; else { c += p[k] * Math.max(0, (tt - TV[k]) / (TV[k + 1] - TV[k])); break; } } return c; };
    AG = { p, S: Sc, sup, any, to, dense: tb >= TEND * 0.999, q16: Math.max(q(0.16), to), q50: Math.max(q(0.5), to), q84: Math.max(q(0.84), to) };
    $('aMed').textContent = any ? (AGE0 - AG.q50 / 1000).toFixed(2) : 'none'; $('supCtl').hidden = sup !== 'sCol'; $('oqTh').textContent = val('qTh').toFixed(2) + ' ppm'; $('oqTp').textContent = val('qTp') + ' °C'; $('oqImp').textContent = val('qImp') + ' °C'; $('aNote').textContent = AG.dense ? 'With these densities the magma is too heavy to rise through the frozen pool, so no dike gets through.' : !any ? (sup === 'sCol' && !Sc.some(x => x > 0) ? 'With these settings the mantle under the basin never melts, so no magma arrives.' : 'No magma arrives after the clocks have finished, so there are no dikes to date.') : sup === 'sCol' && SUPC ? 'In this mantle column, magma comes ' + (SUPC.tPeak < 20 ? 'in a burst right after the impact' + (isNaN(SUPC.tHump) ? '' : ', then again in a broad hump that peaks about ' + (AGE0 - SUPC.tHump / 1000).toFixed(1) + ' billion years ago') : 'in a broad hump that peaks about ' + (AGE0 - SUPC.tPeak / 1000).toFixed(1) + ' billion years ago') + '. It ends about ' + (AGE0 - SUPC.tLast / 1000).toFixed(1) + ' billion years ago.' : ''; $('aRange').textContent = any ? (AGE0 - AG.q16 / 1000).toFixed(2) + ' to ' + (AGE0 - AG.q84 / 1000).toFixed(2) : '–';
    $('aStrong').textContent = any ? Math.round(100 * cum((AGE0 - 3.56) * 1000)) + '%' : '–'; $('aWeak').textContent = any ? Math.round(100 * (1 - cum((AGE0 - 3.19) * 1000))) + '%' : '–';
    $('orhoM').textContent = val('rhoM') + ' kg/m³'; $('orhoS').textContent = val('rhoS') + ' kg/m³'; $('ohead').textContent = val('head') + ' km'; $('oshelf').textContent = Math.round(100 * val('shelf')) + '% of peak';
  }
  function ageDraw() {
    if (!AG) return; const [g, W, Hh] = fit($('ag')), m = { l: 14, r: 14, t: 26, b: 36 }, pw = W - m.l - m.r, ph = Hh - m.t - m.b, nb = TV.length - 1, A0 = 4.3, A1 = 1.2;
    const ink = css('--ink'), mute = css('--mute'), melt = css('--melt'), cold = css('--cold'), X = age => m.l + (A0 - age) / (A0 - A1) * pw;
    g.clearRect(0, 0, W, Hh); let mx = 1e-9, sx = 1e-9; for (let k = 0; k < nb; k++) { mx = Math.max(mx, AG.p[k]); sx = Math.max(sx, AG.S[k]); }
    g.font = '12px Archivo, system-ui, sans-serif'; g.textBaseline = 'top';
    for (const [age, lab, al] of [[3.56, 'strong field', 'right'], [3.19, 'weak field', 'left']]) { g.strokeStyle = mute; g.setLineDash([5, 4]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(age), m.t); g.lineTo(X(age), m.t + ph); g.stroke(); g.setLineDash([]); g.fillStyle = mute; g.textAlign = al; g.fillText(lab, X(age) + (al === 'right' ? -5 : 5), 6); }
    if (AG.any) for (let k = 0; k < nb; k++) { const a = AGE0 - TV[k] / 1000, b = AGE0 - TV[k + 1] / 1000; if (b < A1) continue; const inr = TV[k + 1] > AG.q16 && TV[k] < AG.q84, hh = AG.p[k] / mx * ph;
      g.fillStyle = ink; g.globalAlpha = inr ? 0.85 : 0.3; g.fillRect(X(a) + 0.5, m.t + ph - hh, Math.max(1, X(b) - X(a) - 1), hh); } g.globalAlpha = 1;
    { g.strokeStyle = cold; g.lineWidth = 2; g.beginPath(); for (let k = 0; k < nb; k++) { const age = AGE0 - 0.5 * (TV[k] + TV[k + 1]) / 1000, y = m.t + ph - AG.S[k] / sx * ph * 0.6; k ? g.lineTo(X(age), y) : g.moveTo(X(age), y); } g.stroke();
      g.fillStyle = cold; g.textAlign = 'right'; g.fillText(AG.sup === 'sCol' ? 'blue: when magma arrives (worked out)' : 'blue: when magma arrives (assumed)', m.l + pw - 4, m.t + 4); }
    const xo = X(AGE0 - Math.min(AG.to, TEND) / 1000); g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(xo, m.t); g.lineTo(xo, m.t + ph); g.stroke(); g.fillStyle = ink; g.font = '700 12px Archivo, system-ui, sans-serif'; g.textAlign = xo > m.l + pw - 150 ? 'right' : 'left'; g.lineWidth = 4; g.strokeStyle = css('--paper'); { const tx = AG.to >= TEND * 0.999 ? 'never' : 'dikes can pass from here', px = xo + (g.textAlign === 'right' ? -6 : 6); g.strokeText(tx, px, m.t + 22); g.fillText(tx, px, m.t + 22); }
    if (AG.any) { const xm = X(AGE0 - AG.q50 / 1000); g.strokeStyle = melt; g.lineWidth = 3; g.beginPath(); g.moveTo(xm, m.t + 40); g.lineTo(xm, m.t + ph); g.stroke(); g.fillStyle = melt; g.textAlign = 'left'; g.lineWidth = 4; g.strokeStyle = css('--paper'); g.strokeText('typical', xm + 6, m.t + 42); g.fillText('typical', xm + 6, m.t + 42); }
    else { g.fillStyle = mute; g.font = '12px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('No dikes get through with these settings.', m.l + pw / 2, m.t + ph * 0.45); }
    g.font = '12px Archivo, system-ui, sans-serif'; g.strokeStyle = ink; g.lineWidth = 1.2; g.beginPath(); g.moveTo(m.l, m.t + ph); g.lineTo(m.l + pw, m.t + ph); g.stroke();
    g.fillStyle = mute; g.textAlign = 'center'; for (const a of [4, 3.5, 3, 2.5, 2, 1.5]) { g.fillText(a.toFixed(1), X(a), m.t + ph + 5); g.beginPath(); g.moveTo(X(a), m.t + ph); g.lineTo(X(a), m.t + ph + 4); g.stroke(); }
    g.fillText('billions of years ago · dark bars: middle two-thirds', m.l + pw / 2, m.t + ph + 20);
  }
  // ---------- many pools at once ----------
  // Field strength measured in returned samples. Columns: sample, age (billion years), age error, field (µT), low, high, kind.
  // kind: 'm' measured, 'ul' upper limit only (nothing found; the field was below this), 'ce' Chang'e sample.
  // Apollo values as compiled in Table S1 of Cai et al. (2025), the Chang'e-5 paper, from the original studies; 15498, 15015 and 15465 from Mighani et al. (2020);
  // Chang'e-6 from Cai et al. (2024). 10017 and 10049 are placed at 3.56 billion years (Weiss & Tikoo 2014); Cai's table prints 3.336 for 10049, which looks like a slip.
  const FIELD = [['76535', 4.249, 0.012, 40, 30, 50, 'm'], ['75035', 3.753, 0.009, 50.7, 37.2, 64.2, 'm'], ['75055', 3.752, 0.009, 57, 39.7, 74.3, 'm'], ['71567', 3.75, 0.01, 111, 55.5, 222, 'm'], ['10020', 3.72, 0.04, 66, 29, 103, 'm'],
    ['71505', 3.70, 0.02, 95, 47.5, 190, 'm'], ['70017', 3.7, 0.1, 42, 21, 84, 'm'], ['10017', 3.56, 0.03, 71, 50, 92, 'm'], ['10049', 3.56, 0.03, 77, 59, 95, 'm'],
    ['61195', 3.41, 0.43, 4.9, 2.4, 7.4, 'm'], ['60019', 3.35, 0.43, 1.1, 0, 3.4, 'm'], ['12017', 3.345, 0.005, 37, 0, 37, 'ul'], ['15597', 3.3, 0.2, 7, 0, 7, 'ul'], ['15016', 3.281, 0.008, 37, 0, 37, 'ul'], ['15556', 3.233, 0.007, 75, 0, 75, 'ul'],
    ['12022', 3.194, 0.003, 4, 0, 4, 'ul'], ['12015', 3.169, 0.004, 4, 0, 4, 'ul'], ['12009', 3.163, 0.005, 7, 0, 7, 'ul'], ['12008', 3.065, 0.009, 7, 0, 7, 'ul'],
    ['CE6', 2.8, 0.05, 13, 5, 21, 'ce'], ['CE5', 2.03, 0.004, 3, 2, 4, 'ce'], ['60255', 1.70, 0.43, 0.3, 0, 0.8, 'm'], ['10018', 1.542, 0.019, 1.24, 1.04, 1.44, 'm'], ['15498', 1.47, 0.45, 5, 3, 7, 'm'],
    ['15015', 0.91, 0.11, 0.08, 0, 0.08, 'ul'], ['15465', 0.44, 0.01, 0.06, 0, 0.06, 'ul']];
  const EN = window.POOLS || null, LEQ = r => 0.2 * r[5] / r[6], BEL = [['bH', 0, false, v => v + ' km'], ['bL', LEQ, false, v => (+v).toFixed(1) + ' km'], ['bks', 1, false, v => (+v).toFixed(2) + ' W/m/K'], ['bx', 2, false, v => v <= 0.3 ? 'near the top' : v >= 0.75 ? 'near the bottom' : 'in the middle'], ['bTh', 3, true, v => (+v).toFixed(2) + ' ppm']];
  const SIG = [0, 0.25, 0.10]; let EW = null, EDATE = null, ESTAT = null;
  function ensWeigh() {
    if (!EN) return; const n = EN.length; EW = new Float64Array(n); EDATE = new Float64Array(n); let sw = 0, sw2 = 0;
    const bel = BEL.map(([id, col, lg]) => { const s = SIG[+$(id + 's').value], lo = +$(id).min, hi = +$(id).max, f = x => lg ? Math.log(x) : x; return { col, f, mu: f(val(id)), sd: s * (f(hi) - f(lo)) }; });
    const ok = [1, 1, 1];
    for (let i = 0; i < n; i++) { const r = EN[i]; let w = ok[r[7]] ? 1 : 0; for (const b of bel) if (b.sd > 0) { const z = (b.f(typeof b.col === 'function' ? b.col(r) : r[b.col]) - b.mu) / b.sd; w *= Math.exp(-0.5 * z * z); } EW[i] = w; sw += w; sw2 += w * w; EDATE[i] = Math.max(r[15], r[16], r[17]); }
    dikeCalc();
    const idx = Array.from({ length: n }, (_, i) => i).sort((a, b) => EDATE[a] - EDATE[b]); const q = p => { let c = 0; for (const i of idx) { c += EW[i]; if (c >= p * sw) return EDATE[i]; } return TEND; };
    let strong = 0, never = 0; for (let i = 0; i < n; i++) { if (EDATE[i] <= (AGE0 - 3.56) * 1000) strong += EW[i]; if (EDATE[i] >= TEND * 0.999) never += EW[i]; }
    ESTAT = { sw, ess: sw > 0 ? sw * sw / sw2 : 0, q16: q(0.16), q50: q(0.5), q84: q(0.84), strong: strong / Math.max(sw, 1e-12), never: never / Math.max(sw, 1e-12) };
    const nv = t => t >= TEND * 0.999, ag = t => nv(t) ? 'never' : (AGE0 - t / 1000).toFixed(2);
    $('eMed').textContent = sw <= 0 ? '–' : nv(ESTAT.q50) ? 'never' : words(ESTAT.q50); $('eRange').textContent = sw <= 0 ? '–' : nv(ESTAT.q16) ? 'never' : Math.round(ESTAT.q16).toLocaleString('en-US') + (nv(ESTAT.q84) ? ' or later' : ' to ' + Math.round(ESTAT.q84).toLocaleString('en-US'));
    $('eStrong').textContent = sw <= 0 ? '–' : Math.round(100 * ESTAT.strong) + '%'; $('eNever').textContent = sw <= 0 ? '–' : Math.round(100 * ESTAT.never) + '%';
    $('eStatus').textContent = sw <= 0 ? 'No pools fit.' : (nv(ESTAT.q50) ? '' : 'Halfway point: ' + ag(ESTAT.q50) + ' billion years ago. ') + (ESTAT.ess > n - 1 ? 'No beliefs set: all ' + n + ' pools count the same.' : 'About ' + Math.round(ESTAT.ess) + ' of the ' + n + ' pools fit your beliefs well.') + (ESTAT.ess < 100 ? ' That is few, so the numbers are rough. Loosen a belief for a steadier answer.' : '');
    for (const [id, , , f] of BEL) { const off = $(id + 's').value === '0'; $('o' + id).textContent = off ? 'anything' : f(val(id)); $(id).closest('.ctl').classList.toggle('off', off); }
  }
  // Two ways a dike could make the signal, and what each needs.
  //   A: the dike itself is the magnet (ordinary basalt, little iron metal). It only has to get through (clock 1), but needs a very strong field.
  //   B: the dike heats the reef and the reef's new iron is the magnet. All three clocks must have finished, but a weak field is enough.
  let DK = null; const NBY = 44, BLO = Math.log(0.03), BHI = Math.log(3000);
  function dikeCalc() {
    if (!EN || !EW || !AG) { DK = null; return; } const nb = TV.length - 1, n = EN.length, h1 = new Float64Array(nb + 1), h3 = new Float64Array(nb + 1); let sw = 0;
    for (let i = 0; i < n; i++) { const w = EW[i]; sw += w; const k1 = Math.min(nb, Math.floor(EN[i][15] / (TV[1] - TV[0]))), k3 = Math.min(nb, Math.floor(EDATE[i] / (TV[1] - TV[0]))); h1[k1] += w; h3[k3] += w; }
    const S0 = AG.S, R1 = new Float64Array(nb), R3 = new Float64Array(nb), pA = new Float64Array(nb), pB = new Float64Array(nb), Sn = new Float64Array(nb), my = new Float64Array(NBY); let c1 = 0, c3 = 0, st = 0; for (let k = 0; k < nb; k++) st += S0[k];
    const RF = reefAt(val('H')), needA = needField(FE_BASALT), needB = needField(RF.fe); let sA = 0, sB = 0, sR = 0;
    for (let k = 0; k < nb; k++) { R1[k] = sw > 0 ? (c1 + 0.5 * h1[k]) / sw : 0; R3[k] = sw > 0 ? (c3 + 0.5 * h3[k]) / sw : 0; c1 += h1[k]; c3 += h3[k]; const age = AGE0 - 0.5 * (TV[k] + TV[k + 1]) / 1000; Sn[k] = st > 0 ? S0[k] / st : 0;
      pA[k] = Sn[k] * R1[k] * pAbove(age, needA); pB[k] = Sn[k] * R3[k] * pAbove(age, needB); sA += pA[k]; sB += pB[k]; const w = Sn[k] * R3[k]; sR += w;
      if (w > 0) { const mu = Math.log(fieldMed(age)); let prev = 0; for (let j = 0; j < NBY; j++) { const top = BLO + (j + 1) * (BHI - BLO) / NBY, cdf = 0.5 * (1 + erf((top - mu) / FSIG / Math.SQRT2)); my[j] += w * (cdf - prev); prev = cdf; } } }
    const med = (p, s) => { if (s <= 0) return NaN; let c = 0; for (let k = 0; k < nb; k++) { c += p[k]; if (c >= 0.5 * s) return 0.5 * (TV[k] + TV[k + 1]); } return NaN; };
    DK = { Sn, pA, pB, my, needA, needB, sA, sB, sR, mA: med(pA, sA), mB: med(pB, sB), any: st > 0 };
    const pc = x => !DK.any ? '–' : x < 0.005 ? (x <= 0 ? 'none' : 'under 1%') : Math.round(100 * x) + '%', ag = t => isNaN(t) ? '' : ', mostly near ' + (AGE0 - t / 1000).toFixed(1) + ' billion years ago';
    $('vA').textContent = pc(sA); $('vB').textContent = pc(sB); $('vAn').textContent = fmtNeed(needA) + (sA >= 0.005 ? ag(DK.mA) : ''); $('vBn').textContent = fmtNeed(needB) + (sB >= 0.005 ? ag(DK.mB) : '');
    $('omreq').textContent = val('mreq').toFixed(2) + ' A/m'; $('oilm').textContent = val('ilm').toFixed(1) + '% by weight'; $('ofred').textContent = Math.round(100 * val('fred')) + '%'; $('ilm').closest('.ctl').style.opacity = on('rIn') ? 0.4 : 1; $('fred').closest('.ctl').style.opacity = on('rHy') ? 0.4 : 1;
    $('reefRead').textContent = RF.fe > 0 ? 'For the ' + val('H') + ' km pool of step 1 the reef is ' + (RF.t >= 1000 ? (RF.t / 1000).toFixed(1) + ' km' : Math.round(RF.t) + ' m') + ' thick, ' + (RF.top).toFixed(1) + ' to ' + RF.bot.toFixed(1) + ' km down, with ' + (RF.ilm < 10 ? RF.ilm.toFixed(1) : Math.round(RF.ilm)) + '% ilmenite. ' + (on('rHy') ? 'The pool\u2019s own carbon can turn only ' + (100 * RF.red).toFixed(0) + '% of it to iron. ' : '') + 'That makes ' + (RF.fe < 1 ? RF.fe.toFixed(2) : RF.fe.toFixed(1)) + '% iron metal.' : 'A pool this thin does not sort its minerals into layers, so there is no reef.';
  }
  function fieldDraw() {
    if (!EN || !ESTAT) return; dikeCalc(); const [g, W, Hh] = fit($('fld')), nar = W < 560, m = { l: 46, r: nar ? 44 : 104, t: 14, b: 38 }, pw = W - m.l - m.r, phAll = Hh - m.t - m.b, gap = 24;
    const ph = Math.round((phAll - 2 * gap) * 0.42), PH = Math.round((phAll - 2 * gap) * 0.25), PD = phAll - 2 * gap - ph - PH, yS = m.t + ph + gap, yD = yS + PH + gap, A0 = 4.4, A1 = 0.2, L0 = Math.log10(0.03), L1 = Math.log10(3000);
    const ink = css('--ink'), mute = css('--mute'), melt = css('--melt'), cold = css('--cold'), reef = css('--reef'), rule = css('--rule'), paper = css('--paper'); const X = a => m.l + (A0 - a) / (A0 - A1) * pw, Y = b => m.t + (1 - (Math.log10(Math.min(3000, Math.max(0.03, b))) - L0) / (L1 - L0)) * ph;
    const halo = (txt, x, y) => { g.lineWidth = 4; g.strokeStyle = paper; g.strokeText(txt, x, y); g.fillText(txt, x, y); };
    g.clearRect(0, 0, W, Hh); g.font = '12px Archivo, system-ui, sans-serif';
    // top: the field
    g.strokeStyle = rule; g.lineWidth = 1; for (const b of [0.1, 1, 10, 100, 1000]) { g.beginPath(); g.moveTo(m.l, Y(b)); g.lineTo(m.l + pw, Y(b)); g.stroke(); }
    g.fillStyle = cold; g.globalAlpha = 0.13; g.beginPath(); for (let a = AGE0; a >= A1; a -= 0.02) g.lineTo(X(a), Y(fieldMed(a) * Math.exp(FSIG))); for (let a = A1; a <= AGE0; a += 0.02) g.lineTo(X(a), Y(fieldMed(a) * Math.exp(-FSIG))); g.closePath(); g.fill(); g.globalAlpha = 1;
    for (const [age, lab, al] of [[3.56, nar ? 'strong' : 'field strong before this', 'right'], [3.19, nar ? 'weak' : 'field weak by this', 'left']]) { g.strokeStyle = mute; g.setLineDash([5, 4]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(X(age), m.t); g.lineTo(X(age), yD + PD); g.stroke(); g.setLineDash([]); g.fillStyle = mute; g.textAlign = al; g.textBaseline = 'bottom'; g.fillText(lab, X(age) + (al === 'right' ? -5 : 5), m.t + ph - 3); }
    for (const [nm, age, ea, b, lo, hi, q] of FIELD) { const col = q === 'ce' ? reef : q === 'ul' ? mute : cold, x = X(age), y = Y(b); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(Math.max(m.l, X(age + ea)), y); g.lineTo(Math.min(m.l + pw, X(age - ea)), y); g.stroke();
      if (q === 'ul') { const y1 = Math.min(m.t + ph, y + 16); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y1); g.stroke(); g.beginPath(); g.moveTo(x - 4, y1 - 5); g.lineTo(x, y1); g.lineTo(x + 4, y1 - 5); g.stroke(); g.beginPath(); g.arc(x, y, 4, 0, 6.3); g.fillStyle = paper; g.fill(); g.stroke(); }
      else { g.beginPath(); g.moveTo(x, Y(hi)); g.lineTo(x, Y(lo)); g.stroke(); g.beginPath(); g.arc(x, y, q === 'ce' ? 6 : 4.5, 0, 6.3); g.fill(); g.strokeStyle = paper; g.lineWidth = 1.5; g.stroke(); } }
    if (DK && Math.abs(Math.log(DK.needA / (100 * 0.22 / (1.6 * FE_BASALT)))) > 0.2) { const nP = 100 * 0.22 / (1.6 * FE_BASALT), yP = Y(nP); g.strokeStyle = melt; g.lineWidth = 1.5; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(m.l, yP); g.lineTo(m.l + pw, yP); g.stroke(); g.setLineDash([]); g.font = '12px Archivo, system-ui, sans-serif'; g.fillStyle = melt; g.textAlign = 'left'; g.textBaseline = 'bottom'; halo(nar ? 'Purucker et al. swarm' : 'ordinary basalt in the wide, crust-deep swarm of Purucker et al. (2012): ' + Math.round(nP) + ' µT', X(3.0), yP - 3); }
    if (DK) { g.font = '700 12px Archivo, system-ui, sans-serif'; g.textAlign = 'right'; for (const [need, col, lab] of [[DK.needA, melt, nar ? 'needed: basalt' : 'needed if the dike’s own basalt is the magnet'], [DK.needB, reef, nar ? 'needed: reef iron' : 'needed if the reef’s new iron is the magnet']]) { const y = Y(need); g.strokeStyle = col; g.lineWidth = 2.5; g.beginPath(); g.moveTo(m.l, y); g.lineTo(m.l + pw + (nar ? 0 : m.r - 22), y); g.stroke(); g.fillStyle = col; g.textBaseline = need > 2500 ? 'top' : 'bottom'; halo(lab + ': ' + (!isFinite(need) ? 'no field is enough' : need > 3000 ? 'over 3,000 µT' : (need < 10 ? need.toFixed(1) : Math.round(need)) + ' µT'), m.l + pw - 6, need > 2500 ? y + 3 : y - 3); }
      g.font = '12px Archivo, system-ui, sans-serif';
      if (!nar && DK.sR > 0) { let mx = 1e-12; for (let j = 0; j < NBY; j++) mx = Math.max(mx, DK.my[j]); const x0 = m.l + pw + 8, wM = m.r - 32; g.fillStyle = ink; g.globalAlpha = 0.45; for (let j = 0; j < NBY; j++) { const b0 = Math.exp(BLO + j * (BHI - BLO) / NBY), b1 = Math.exp(BLO + (j + 1) * (BHI - BLO) / NBY), ya = Y(b1), yb = Y(b0); g.fillRect(x0, ya + 0.5, DK.my[j] / mx * wM, Math.max(1, yb - ya - 1)); } g.globalAlpha = 1;
        g.save(); g.translate(W - 4, m.t + ph / 2); g.rotate(-Math.PI / 2); g.fillStyle = mute; g.textAlign = 'center'; g.textBaseline = 'bottom'; g.fillText('field when dikes reach a ready reef', 0, 0); g.restore(); } }
    const xi = X(AGE0); g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xi, m.t); g.lineTo(xi, yD + PD); g.stroke(); g.fillStyle = ink; g.textAlign = 'left'; g.textBaseline = 'top'; halo('impact', xi + 4, m.t + 4);
    // middle strip: when the pools are ready
    const nb = nar ? 60 : 105, wd = (A0 - A1) / nb, hp = new Float64Array(nb), hq = new Float64Array(nb); let sp = 0;
    for (let i = 0; i < EN.length; i++) { sp += EW[i]; if (EDATE[i] >= TEND * 0.999) continue; const a = AGE0 - EDATE[i] / 1000, k = Math.floor((A0 - a) / wd); if (k < 0 || k >= nb) continue; hp[k] += EW[i]; hq[k] += 1; }
    let mx = 1e-12; for (let k = 0; k < nb; k++) { hp[k] /= Math.max(sp, 1e-12); hq[k] /= EN.length; mx = Math.max(mx, hp[k], hq[k]); }
    for (let k = 0; k < nb; k++) { const x0 = X(A0 - k * wd), x1 = X(A0 - (k + 1) * wd), t0 = (AGE0 - (A0 - k * wd)) * 1000, t1 = t0 + wd * 1000, inr = t1 > ESTAT.q16 && t0 < ESTAT.q84; g.fillStyle = ink; g.globalAlpha = inr ? 0.5 : 0.22; const hh = hp[k] / mx * (PH - 4); g.fillRect(x0 + 0.5, yS + PH - hh, Math.max(1, x1 - x0 - 1), hh); } g.globalAlpha = 1;
    g.strokeStyle = mute; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k < nb; k++) { const x0 = X(A0 - k * wd), x1 = X(A0 - (k + 1) * wd), y = yS + PH - hq[k] / mx * (PH - 4); k ? g.lineTo(x0, y) : g.moveTo(x0, y); g.lineTo(x1, y); } g.stroke();
    if (S.c && !S.c.censored && S.c.tOpen > 0) { const xs = X(AGE0 - S.c.tOpen / 1000); g.fillStyle = melt; g.beginPath(); g.moveTo(xs - 6, yS - 10); g.lineTo(xs + 6, yS - 10); g.lineTo(xs, yS + 1); g.closePath(); g.fill(); g.strokeStyle = melt; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xs, yS); g.lineTo(xs, yS + PH); g.stroke();
      g.textBaseline = 'bottom'; g.textAlign = 'left'; g.fillText(nar ? 'step 1 pool' : 'the one pool in step 1: ' + words(S.c.tOpen), xs + 10, yS - 1); }
    const YC = f => yS + PH - f * (PH - 4), y50 = YC(0.5); g.strokeStyle = mute; g.lineWidth = 1; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(m.l, y50); g.lineTo(m.l + pw, y50); g.stroke(); g.setLineDash([]);
    g.fillStyle = mute; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('all', m.l + pw + 5, YC(1) + 4); g.fillText('half', m.l + pw + 5, y50); g.fillText('none', m.l + pw + 5, YC(0) - 4);
    if (ESTAT.sw > 0) { let c = 0; g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); g.moveTo(X(AGE0), YC(0)); for (let k = 0; k < nb; k++) { if (A0 - (k + 1) * wd > AGE0) continue; c += hp[k]; g.lineTo(X(A0 - (k + 1) * wd), YC(Math.min(1, c))); } g.stroke();
      g.font = '700 12px Archivo, system-ui, sans-serif'; g.textBaseline = 'bottom'; g.fillStyle = ink;
      if (ESTAT.q50 < TEND * 0.999) { const xm = X(AGE0 - ESTAT.q50 / 1000); g.strokeStyle = ink; g.lineWidth = 1.5; g.beginPath(); g.moveTo(xm, y50); g.lineTo(xm, yS + PH); g.stroke(); g.beginPath(); g.arc(xm, y50, 6, 0, 6.3); g.fill(); g.strokeStyle = paper; g.lineWidth = 2; g.stroke();
        const right = xm < m.l + pw * 0.55; g.textAlign = right ? 'left' : 'right'; halo(nar ? 'half the pools ready' : 'half the pools are ready by here: ' + words(ESTAT.q50) + ' after the impact', xm + (right ? 10 : -10), y50 - 6); }
      else { g.textAlign = 'right'; halo('fewer than half are ever ready', m.l + pw - 8, y50 - 6); } g.font = '12px Archivo, system-ui, sans-serif'; }
    // bottom strip: when magma comes, and which dikes leave a mark
    if (DK && DK.any) { const nk = TV.length - 1; let mk = 1e-12; for (let k = 0; k < nk; k++) mk = Math.max(mk, DK.Sn[k]); const YD = v => yD + PD - v / mk * (PD - 6), fillP = (p, col, al) => { g.fillStyle = col; g.globalAlpha = al; g.beginPath(); g.moveTo(X(AGE0), yD + PD); for (let k = 0; k < nk; k++) { const a = AGE0 - TV[k] / 1000, b = AGE0 - TV[k + 1] / 1000; if (b < A1) break; g.lineTo(X(a), YD(p[k])); g.lineTo(X(b), YD(p[k])); } g.lineTo(X(Math.max(A1, AGE0 - TV[nk] / 1000)), yD + PD); g.closePath(); g.fill(); g.globalAlpha = 1; };
      fillP(DK.pB, reef, 0.75); fillP(DK.pA, melt, 0.85);
      g.strokeStyle = cold; g.lineWidth = 2; g.beginPath(); g.moveTo(X(AGE0), YD(DK.Sn[0])); for (let k = 0; k < nk; k++) { const a = AGE0 - TV[k] / 1000, b = AGE0 - TV[k + 1] / 1000; if (b < A1) break; g.lineTo(X(a), YD(DK.Sn[k])); g.lineTo(X(b), YD(DK.Sn[k])); } g.stroke();
      g.font = '700 12px Archivo, system-ui, sans-serif'; g.textAlign = 'right'; g.textBaseline = 'top'; g.fillStyle = cold; halo(nar ? 'blue: magma supply' : 'blue line: when magma comes', m.l + pw - 6, yD + 4); g.fillStyle = reef; halo(nar ? 'green: marks via reef' : 'green: dikes that leave a mark through the reef', m.l + pw - 6, yD + 20); g.fillStyle = melt; halo(nar ? 'red: marks via basalt' : 'red: dikes that leave a mark on their own', m.l + pw - 6, yD + 36); g.font = '12px Archivo, system-ui, sans-serif'; }
    else { g.fillStyle = mute; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('No magma arrives with the step 5 settings.', m.l + pw / 2, yD + PD / 2); }
    g.strokeStyle = ink; g.lineWidth = 1.2; g.strokeRect(m.l, m.t, pw, ph); g.strokeRect(m.l, yS, pw, PH); g.strokeRect(m.l, yD, pw, PD); g.fillStyle = mute; g.textAlign = 'center'; g.textBaseline = 'top'; for (let a = 4; a >= A1 + 0.2; a -= (nar ? 1 : 0.5)) g.fillText(a.toFixed(1), X(a), yD + PD + 5); g.fillText('billions of years ago', m.l + pw / 2, yD + PD + 20);
    g.textAlign = 'right'; g.textBaseline = 'middle'; for (const b of [0.1, 1, 10, 100, 1000]) g.fillText(b, m.l - 5, Y(b)); g.save(); g.translate(2, m.t + ph / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(nar ? 'field (µT)' : 'strength of the field (µT)', 0, 0); g.restore();
  }
  // label, value, low, high, ticks, short label, log scale?, top/bottom labels?
  const CV = [['pool depth (km)', r => r[0], 10, 80, [10, 45, 80], 'depth', 0, 0], ['rubble on top (km)', r => LEQ(r), 0, 3.5, [0, 1.75, 3.5], 'rubble', 0, 0], ['rock carries heat (W/m/K)', r => r[1], 1.6, 3.0, [1.6, 2.3, 3.0], 'heat', 0, 0], ['where the last melt collects', r => r[2], 0.1, 1, [0.1, 1], 'last melt', 0, 1], ['thorium (ppm)', r => Math.log10(r[3]), Math.log10(0.3), Math.log10(2.5), [0.3, 1, 2.5], 'thorium', 1, 0],
    ['earliest mark (million years)', (r, i) => Math.log10(Math.max(10, Math.min(TEND, EDATE[i]))), 1, Math.log10(TEND), [10, 100, 1000], 'first mark', 1, 0]];
  function depDraw() {
    if (!EN || !EW) return; const cv = $('dep'), wCss = cv.parentElement.getBoundingClientRect().width, NS = CV.length - 1, per = wCss < 620 ? 2 : wCss < 1000 ? 3 : NS, rows = Math.ceil(NS / per), ml = 50, mb = 40, cw = Math.floor((wCss - ml - 8) / per), chh = Math.min(cw, 230), Hpx = rows * (chh + mb) + 8, d = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.height = Hpx + 'px'; cv.width = Math.round(wCss * d); cv.height = Math.round(Hpx * d); const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, wCss, Hpx);
    const ink = css('--ink'), mute = css('--mute'), rule = css('--rule'), n = EN.length, yc = CV[NS]; let wmax = 1e-12; for (let i = 0; i < n; i++) wmax = Math.max(wmax, EW[i]);
    for (let c = 0; c < NS; c++) { const cc = CV[c], lg = cc[6], x0 = ml + (c % per) * cw + 4, y0 = 8 + Math.floor(c / per) * (chh + mb), w = cw - 12, hh = chh; g.strokeStyle = rule; g.lineWidth = 1; g.strokeRect(x0, y0, w, hh); g.fillStyle = ink;
      for (let i = 0; i < n; i++) { const a = EW[i] / wmax; if (a < 0.03) continue; const fx = (cc[1](EN[i], i) - cc[2]) / (cc[3] - cc[2]), fy = (yc[1](EN[i], i) - yc[2]) / (yc[3] - yc[2]); g.globalAlpha = Math.min(0.8, 0.1 + 0.6 * a); g.fillRect(x0 + fx * (w - 2), y0 + (1 - fy) * (hh - 2), 2, 2); } g.globalAlpha = 1;
      if (c === 0) { g.font = '11px Archivo, system-ui, sans-serif'; for (const [v, lab] of [[20, 'Citron'], [50, 'Potter; Hurwitz & Kring']]) { const xm = x0 + (v - cc[2]) / (cc[3] - cc[2]) * w; g.strokeStyle = css('--melt'); g.lineWidth = 1.5; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(xm, y0); g.lineTo(xm, y0 + hh); g.stroke(); g.setLineDash([]); g.fillStyle = css('--melt'); g.textAlign = 'left'; g.textBaseline = 'top'; g.lineWidth = 3; g.strokeStyle = css('--paper'); g.strokeText(lab, xm + 3, y0 + 3); g.fillText(lab, xm + 3, y0 + 3); } }
      g.fillStyle = mute; g.font = '11px Archivo, system-ui, sans-serif'; g.textBaseline = 'top'; for (const t of cc[4]) { const f = ((lg ? Math.log10(t) : t) - cc[2]) / (cc[3] - cc[2]); g.textAlign = f < 0.08 ? 'left' : f > 0.92 ? 'right' : 'center'; g.fillText(cc[7] ? (t < 0.5 ? 'top' : 'bottom') : t, x0 + f * w, y0 + hh + 3); }
      g.fillStyle = ink; g.font = '600 12px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(cc[0], x0 + w / 2, y0 + hh + 18, w);
      if (c % per === 0) { g.fillStyle = mute; g.font = '11px Archivo, system-ui, sans-serif'; g.textAlign = 'right'; for (const [t, lab] of [[10, '10'], [100, '100'], [1000, '1,000'], [TEND, 'never']]) { const f = (Math.log10(t) - yc[2]) / (yc[3] - yc[2]); g.textBaseline = f > 0.92 ? 'top' : f < 0.08 ? 'bottom' : 'middle'; g.fillText(lab, x0 - 4, y0 + (1 - f) * hh); }
        g.save(); g.translate(10, y0 + hh / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = ink; g.fillText('million years', 0, 0); g.restore(); } }
  }
  function cornerDraw() {
    if (!EN || !EW || !$('pairs').open) return; const cv = $('cor'), wCss = cv.parentElement.getBoundingClientRect().width, nv = CV.length, ml = 50, mb = 44, cell = Math.floor((wCss - ml - 6) / nv), Hpx = cell * nv + mb + 6, d = Math.min(window.devicePixelRatio || 1, 2);
    cv.style.height = Hpx + 'px'; cv.width = Math.round(wCss * d); cv.height = Math.round(Hpx * d); const g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, wCss, Hpx);
    const ink = css('--ink'), mute = css('--mute'), rule = css('--rule'), n = EN.length; let wmax = 1e-12; for (let i = 0; i < n; i++) wmax = Math.max(wmax, EW[i]);
    const vals = CV.map(c => { const a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = (c[1](EN[i], i) - c[2]) / (c[3] - c[2]); return a; }), pad = 4, in_ = cell - 2 * pad, small = cell < 110;
    for (let row = 0; row < nv; row++) for (let col = 0; col <= row; col++) { const x0 = ml + col * cell + pad, y0 = 4 + row * cell + pad; g.strokeStyle = rule; g.lineWidth = 1; g.strokeRect(x0, y0, in_, in_);
      if (row === col) { const nb = small ? 14 : 30, hp = new Float64Array(nb), hq = new Float64Array(nb); let mx = 1e-12, sp = 0; for (let i = 0; i < n; i++) { const k = Math.min(nb - 1, Math.max(0, Math.floor(vals[col][i] * nb))); hp[k] += EW[i]; hq[k] += 1; sp += EW[i]; }
        for (let k = 0; k < nb; k++) { hp[k] /= Math.max(sp, 1e-12); hq[k] /= n; mx = Math.max(mx, hp[k], hq[k]); }
        g.fillStyle = ink; g.globalAlpha = 0.8; for (let k = 0; k < nb; k++) { const hh = hp[k] / mx * (in_ - 4); g.fillRect(x0 + k * in_ / nb + 0.5, y0 + in_ - hh, in_ / nb - 1, hh); } g.globalAlpha = 1;
        g.strokeStyle = mute; g.lineWidth = 1.5; g.beginPath(); for (let k = 0; k < nb; k++) { const y = y0 + in_ - hq[k] / mx * (in_ - 4); k ? g.lineTo(x0 + k * in_ / nb, y) : g.moveTo(x0, y); g.lineTo(x0 + (k + 1) * in_ / nb, y); } g.stroke(); }
      else { g.fillStyle = ink; const xs = vals[col], ys = vals[row], sz = small ? 1 : 2, thin = small ? 3 : 1; for (let i = 0; i < n; i += thin) { const a = EW[i] / wmax; if (a < 0.03) continue; g.globalAlpha = Math.min(0.75, (small ? 0.2 : 0.12) + 0.6 * a); g.fillRect(x0 + xs[i] * (in_ - sz), y0 + (1 - ys[i]) * (in_ - sz), sz, sz); } g.globalAlpha = 1; }
      g.fillStyle = mute; g.font = (small ? 10 : 11) + 'px Archivo, system-ui, sans-serif';
      if (row === nv - 1) { g.textBaseline = 'top'; const c = CV[col], lg = c[6], tk = small ? [c[4][0], c[4][c[4].length - 1]] : c[4]; for (const t of tk) { const f = ((lg ? Math.log10(t) : t) - c[2]) / (c[3] - c[2]); g.textAlign = f < 0.08 ? 'left' : f > 0.92 ? 'right' : 'center'; g.fillText(c[7] ? (t < 0.5 ? 'top' : 'bottom') : t, x0 + f * in_, y0 + in_ + 3); } g.textAlign = 'center';
        g.fillStyle = ink; g.fillText(small ? c[5] : c[0], x0 + in_ / 2, y0 + in_ + 18, cell - 2); }
      if (col === 0 && row > 0) { const c = CV[row], lg = c[6]; g.fillStyle = mute; g.textAlign = 'right'; const tk = small ? [c[4][0], c[4][c[4].length - 1]] : c[4]; for (const t of tk) { const f = ((lg ? Math.log10(t) : t) - c[2]) / (c[3] - c[2]); g.textBaseline = f < 0.08 ? 'bottom' : f > 0.92 ? 'top' : 'middle'; g.fillText(c[7] ? (t < 0.5 ? 'top' : 'btm') : t, x0 - 4, y0 + (1 - f) * in_); } } }
    g.save(); g.fillStyle = ink; g.font = '11px Archivo, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top'; for (let row = 1; row < nv; row++) { g.save(); g.translate(2, 4 + row * cell + cell / 2); g.rotate(-Math.PI / 2); g.fillText(small ? CV[row][5] : CV[row][0], 0, 0, cell - 2); g.restore(); } g.restore();
  }
  // ---------- across the basin ----------
  // A south-to-north slice. Each point has a melt thickness; its clocks come from the step 6 pools of that thickness.
  const SPX = [], SPR = 1250; for (let x = -SPR; x <= SPR; x += 25) SPX.push(x);          // km from the basin center along its long axis, north positive
  // Published melt shapes, as [distance, thickness] in km. Citron's are read off their Figure 2 (good to about 5 km and 50 km) and are
  // listed with the impact travelling toward positive distance; they are flipped if the impact travelled south.
  const SHAPES = {
    spPot: { dir: 0, t: [[-1250, 0], [-230, 0], [-200, 50], [200, 50], [230, 0], [1250, 0]], note: 'Potter et al. (2012), as used by Hurwitz and Kring (2014): a pool 50 km deep and 200 km in radius. Its edge is drawn sharp because the papers do not give its shape.' },
    spVau: { dir: 0, t: [[-1250, 0], [-1000, 0], [-970, 25], [970, 25], [1000, 0], [1250, 0]], note: 'Vaughan et al. (2013): the same melt spread 25 km thick over the whole inner basin.' },
    spGen: { dir: 1, t: [[-1250, 0], [-637, 0], [-546, 2], [-455, 10.1], [-364, 32.9], [-273, 56.9], [-182, 66.4], [-91, 72.4], [0, 69.6], [91, 60.9], [182, 48.8], [273, 40.1], [364, 40.1], [455, 39.3], [546, 46.5], [637, 51.4], [728, 22.5], [819, 3.5], [910, 3.8], [1000, 0], [1250, 0]], note: 'Citron et al. (2024), melt where their simulation leaves it, read off their Figure 2. It is deepest just behind the center and a thick lobe runs on in the direction the impact was travelling.' },
    spCit: { dir: 1, t: [[-1250, 0], [-700, 0], [-690, 11], [-650, 17.5], [800, 17.5], [850, 17], [870, 10], [900, 0], [1250, 0]], note: 'Citron et al. (2024), after they spread the melt evenly over the basin floor. The text says about 20 km; their figure shows about 17.5.' } };
  const DEBRIS = [[-1250, 0], [-1000, 0], [-950, 0.9], [-900, 2.7], [-850, 9.2], [-800, 9.4], [-750, 9.5], [-700, 4.8], [-650, 0], [850, 0], [900, 20.4], [950, 21.6], [1000, 20.7], [1100, 21.3], [1250, 21]];   // mantle and impactor material on the rim, Citron Fig. 2e
  // What is where on the Moon, along the same line (distances from Garrick-Bethell & Zuber's basin center; field read off Purucker et al. 2012, Fig. 2).
  const OBS_FIELD = [[-1125, 0.67], [-975, 1.04], [-825, 0.8], [-675, 0.85], [-525, 0.92], [-375, 0.74], [-225, 1.14], [-75, 1.15], [75, 1.68], [225, 0.91], [375, 0.76], [525, 1.21], [675, 2.19], [825, 2.96], [975, 2.42], [1125, 1.7], [1250, 1.65]];
  const OBS_MARKS = [{ x0: 675, x1: 1125, label: 'strongest magnetic signals', row: 0, c: 'cold' }, { x0: 860, x1: 890, label: 'the one dike swarm fitted by Purucker et al.', row: 1, c: 'cold' },
    { x0: 655, x1: 700, label: 'points opposite the Imbrium and Serenitatis impacts', row: 2, c: 'mute' }, { x0: 745, x1: 775, label: 'thorium hot spot', row: 4, c: 'mute' },
    { x0: 300, x1: 670, label: 'largest lava ponds', row: 3, c: 'mute', right: 0 }, { x0: -720, x1: -650, label: 'Schrödinger, a large later crater', row: 1, c: 'mute' }];
  const interp = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return t[i - 1][1] + (t[i][1] - t[i - 1][1]) * (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0]); return t[t.length - 1][1]; };
  const spShape = () => Object.keys(SHAPES).find(k => on(k)), spSign = () => on('spDirS') ? -1 : 1;
  const spH = x => { const k = spShape(); if (k) return interp(SHAPES[k].t, SHAPES[k].dir ? spSign() * x : x); const a = val('spA'), base = val('spHm') + (val('spHc') - val('spHm')) * Math.exp(-Math.pow(x / val('spW'), 2)); return Math.max(0, base * (1 - a * x / SPR)); };
  let SP = null; const NLB = 70, LB0 = Math.log(3), LB1 = Math.log(3000);
  function spatialCalc() {
    if (!EN || !EW || !AG || !DK) { SP = null; return; } const n = EN.length, nk = TV.length - 1, dtv = TV[1] - TV[0], out = [];
    for (const x of SPX) { const H = spH(x); if (H < 0.5) { out.push({ x, H: 0, q16: NaN, q50: NaN, q84: NaN, mark: 0, reef: false, rf: { fe: 0, t: 0, top: 0, bot: 0 }, sig: 0 }); continue; } const Hq = Math.min(80, Math.max(10, H)), hb = new Float64Array(nk + 1), lb = new Float64Array(NLB + 1); let sw = 0;
      for (let i = 0; i < n; i++) { const z = (EN[i][0] - Hq) / 4; if (z > 3 || z < -3) continue; const w = EW[i] * Math.exp(-0.5 * z * z); if (w <= 0) continue; sw += w; const d = EDATE[i]; hb[Math.min(nk, Math.floor(d / dtv))] += w; lb[d >= TEND * 0.999 ? NLB : Math.min(NLB - 1, Math.max(0, Math.floor((Math.log(Math.max(d, 3)) - LB0) / (LB1 - LB0) * NLB)))] += w; }
      const q = p => { if (sw <= 0) return NaN; let c = 0; for (let j = 0; j < NLB; j++) { c += lb[j]; if (c >= p * sw) return Math.exp(LB0 + (j + 0.5) * (LB1 - LB0) / NLB); } return TEND; };
      const rf = reefAt(H), need = needField(rf.fe), reef = rf.fe > 0; let c = 0, mark = 0; for (let k = 0; k < nk; k++) { const R = sw > 0 ? (c + 0.5 * hb[k]) / sw : 0; c += hb[k]; if (reef) mark += DK.Sn[k] * pAbove(AGE0 - 0.5 * (TV[k] + TV[k + 1]) / 1000, need) * R; }
      out.push({ x, H, q16: q(0.16), q50: q(0.5), q84: q(0.84), mark, reef, rf, sig: mark * rf.t }); }
    SP = out; const at = x0 => out.reduce((a, b) => Math.abs(b.x - x0) < Math.abs(a.x - x0) ? b : a), pc = v => v < 0.005 ? (v <= 0 ? 'none' : 'under 1%') : Math.round(100 * v) + '%', N = at(850), C = at(0), So = at(-850);
    $('spN').textContent = pc(N.mark); $('spC').textContent = pc(C.mark); $('spS').textContent = pc(So.mark);
    const wd = o => o.H <= 0 ? 'there is no melt' : (isNaN(o.q50) ? '' : (o.q50 >= TEND * 0.999 ? 'a dike can never leave a mark' : 'a dike could first leave a mark after ' + words(o.q50)) + ' (' + Math.round(o.H) + ' km of melt, reef ' + (o.rf.t >= 1000 ? (o.rf.t / 1000).toFixed(1) + ' km' : Math.round(o.rf.t) + ' m') + ' thick)');
    const k = spShape(); $('spStatus').textContent = (k ? SHAPES[k].note + ' ' : '') + 'Near the northern rim ' + wd(N) + '. At the center ' + wd(C) + '. Near the southern rim ' + wd(So) + '.';
    $('spDirRow').style.opacity = k && SHAPES[k].dir ? 1 : 0.4;
    for (const [id, f] of [['spHc', v => v + ' km'], ['spHm', v => v + ' km'], ['spW', v => v + ' km'], ['spA', v => v === 0 ? 'even' : v > 0 ? 'thicker in the south' : 'thicker in the north']]) $('o' + id).textContent = f(val(id));
  }
  function spatialDraw() {
    spatialCalc(); if (!SP) return; const [g, W, Hh] = fit($('sp')), nar = W < 560, m = { l: 50, r: 16, t: 74, b: 36 }, pw = W - m.l - m.r, phAll = Hh - m.t - m.b, gap = 22, p1 = Math.round((phAll - 2 * gap) * 0.3), p2 = Math.round((phAll - 2 * gap) * 0.38), p3 = phAll - 2 * gap - p1 - p2, y1 = m.t, y2 = y1 + p1 + gap, y3 = y2 + p2 + gap;
    const ink = css('--ink'), mute = css('--mute'), melt = css('--melt'), cold = css('--cold'), reef = css('--reef'), rule = css('--rule'), paper = css('--paper'); const X = x => m.l + (x + SPR) / (2 * SPR) * pw; g.clearRect(0, 0, W, Hh); g.font = '12px Archivo, system-ui, sans-serif';
    const halo = (txt, x, y) => { g.lineWidth = 4; g.strokeStyle = paper; g.strokeText(txt, x, y); g.fillText(txt, x, y); };
    // observations, if the data file is present
    g.font = '11px Archivo, system-ui, sans-serif'; for (const o of OBS_MARKS) { const xa = X(o.x0), xb = X(o.x1), y = 4 + o.row * 13, col = o.c === 'cold' ? cold : mute; g.fillStyle = col; g.fillRect(xa, y + 2, Math.max(4, xb - xa), 6); g.textBaseline = 'middle'; const left = o.right === 0 || xb > m.l + pw - (nar ? 60 : 250); g.textAlign = left ? 'right' : 'left'; if (!nar || o.row === 0) halo(o.label, left ? xa - 5 : xb + 5, y + 5); } g.font = '12px Archivo, system-ui, sans-serif';
    // top: the slice
    const Zm = Math.max(30, ...SP.map(o => o.H)) * 1.08, YZ = z => y1 + z / Zm * p1; if (on('spDeb')) { g.fillStyle = mute; g.globalAlpha = 0.5; g.beginPath(); g.moveTo(X(-SPR), y1); for (const x of SPX) g.lineTo(X(x), YZ(Math.min(Zm, interp(DEBRIS, spSign() * x)))); g.lineTo(X(SPR), y1); g.closePath(); g.fill(); g.globalAlpha = 1; } g.fillStyle = melt; g.globalAlpha = 0.55; g.beginPath(); g.moveTo(X(-SPR), y1); for (const o of SP) g.lineTo(X(o.x), YZ(o.H)); g.lineTo(X(SPR), y1); g.closePath(); g.fill(); g.globalAlpha = 1;
    g.fillStyle = reef; g.beginPath(); g.moveTo(X(SP[0].x), YZ(SP[0].rf.top)); for (const o of SP) g.lineTo(X(o.x), YZ(o.rf.top)); for (let i = SP.length - 1; i >= 0; i--) g.lineTo(X(SP[i].x), Math.max(YZ(SP[i].rf.bot), YZ(SP[i].rf.top) + (SP[i].reef ? 2.5 : 0))); g.closePath(); g.fill();
    g.strokeStyle = ink; g.lineWidth = 1.2; g.strokeRect(m.l, y1, pw, p1); g.fillStyle = mute; g.textAlign = 'right'; g.textBaseline = 'middle'; for (let z = 0; z <= Zm; z += Zm > 60 ? 20 : 10) g.fillText(z + ' km', m.l - 5, YZ(z)); g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillStyle = ink; halo('melt', m.l + 6, y1 + p1 - 4); for (const xr of [-970, 970]) { g.strokeStyle = mute; g.lineWidth = 1; g.setLineDash([2, 4]); g.beginPath(); g.moveTo(X(xr), y1); g.lineTo(X(xr), y3 + p3); g.stroke(); g.setLineDash([]); g.fillStyle = mute; g.textAlign = xr < 0 ? 'left' : 'right'; g.textBaseline = 'bottom'; g.fillText('rim', X(xr) + (xr < 0 ? 4 : -4), y1 + p1 - 4); }
    // middle: date of the first possible mark
    const LY0 = Math.log10(5), LY1 = Math.log10(TEND), YT = t => y2 + (1 - (Math.log10(Math.min(TEND, Math.max(5, t))) - LY0) / (LY1 - LY0)) * p2;
    for (const [t, lab] of [[(AGE0 - 3.56) * 1000, 'field strong until here'], [(AGE0 - 3.19) * 1000, 'field weak from here']]) { g.strokeStyle = mute; g.setLineDash([5, 4]); g.lineWidth = 1.2; g.beginPath(); g.moveTo(m.l, YT(t)); g.lineTo(m.l + pw, YT(t)); g.stroke(); g.setLineDash([]); g.fillStyle = mute; g.textAlign = 'right'; g.textBaseline = 'bottom'; if (!nar || t < 800) g.fillText(lab, m.l + pw - 5, YT(t) - 2); }
    const hw = 12.5 / (2 * SPR) * pw; g.fillStyle = ink; g.globalAlpha = 0.18; for (const o of SP) if (o.H > 0) g.fillRect(X(o.x) - hw, YT(o.q84), 2 * hw + 0.5, YT(o.q16) - YT(o.q84)); g.globalAlpha = 1;
    g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); let pen2 = false; for (const o of SP) { if (o.H > 0) { pen2 ? g.lineTo(X(o.x), YT(o.q50)) : g.moveTo(X(o.x), YT(o.q50)); pen2 = true; } else pen2 = false; } g.stroke();
    g.strokeStyle = ink; g.lineWidth = 1.2; g.strokeRect(m.l, y2, pw, p2); g.fillStyle = mute; g.textAlign = 'right'; g.textBaseline = 'middle'; for (const t of [10, 100, 1000]) g.fillText(t.toLocaleString('en-US'), m.l - 5, YT(t)); g.fillText('never', m.l - 5, YT(TEND) + 5);
    g.save(); g.translate(3, y2 + p2 / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(nar ? 'million years' : 'million years after the impact', 0, 0); g.restore();
    // bottom: share of magma that can leave a mark
    const mx = Math.max(0.05, ...SP.map(o => o.mark)) * 1.1, YM = v => y3 + p3 - v / mx * p3; g.fillStyle = reef; g.globalAlpha = 0.75; g.beginPath(); g.moveTo(X(-SPR), y3 + p3); for (const o of SP) g.lineTo(X(o.x), YM(o.mark)); g.lineTo(X(SPR), y3 + p3); g.closePath(); g.fill(); g.globalAlpha = 1;
    const sx = Math.max(1e-12, ...SP.map(o => o.sig)); g.strokeStyle = ink; g.lineWidth = 3; g.beginPath(); SP.forEach((o, i) => { const y = y3 + p3 - o.sig / sx * p3 * 0.92; i ? g.lineTo(X(o.x), y) : g.moveTo(X(o.x), y); }); g.stroke();
    { const pm = Math.max(...OBS_FIELD.map(q => q[1])); g.strokeStyle = cold; g.lineWidth = 2.5; g.beginPath(); OBS_FIELD.forEach((q, i) => { const y = y3 + p3 - q[1] / pm * p3 * 0.92; i ? g.lineTo(X(q[0]), y) : g.moveTo(X(q[0]), y); }); g.stroke(); }
    g.strokeStyle = ink; g.lineWidth = 1.2; g.strokeRect(m.l, y3, pw, p3); g.fillStyle = mute; g.textAlign = 'right'; g.textBaseline = 'middle'; for (const v of [0, mx / 1.1]) g.fillText(Math.round(100 * v) + '%', m.l - 5, YM(v));
    g.textAlign = 'center'; g.textBaseline = 'top'; for (let x = -1000; x <= 1000; x += nar ? 1000 : 500) g.fillText(x === 0 ? 'center' : Math.abs(x) + ' km', X(x), y3 + p3 + 5); g.fillStyle = ink; g.font = '700 12px Archivo, system-ui, sans-serif'; g.textAlign = 'left'; g.fillText('south', m.l, y3 + p3 + 20); g.textAlign = 'right'; g.fillText('north', m.l + pw, y3 + p3 + 20);
  }
  function ensRefresh() { ensWeigh(); fieldDraw(); depDraw(); cornerDraw(); spatialDraw(); }
  if (EN) { for (const [id] of BEL) { $(id).addEventListener('input', () => { if ($(id + 's').value === '0') $(id + 's').value = '1'; ensRefresh(); }); $(id + 's').addEventListener('change', ensRefresh); }
    $('bUse').addEventListener('click', () => { $('bH').value = Math.min(80, Math.max(10, val('H'))); $('bks').value = Math.min(3, Math.max(1.6, val('ks'))); $('bL').value = Math.min(3.5, Math.max(0.05, 0.2 * val('Llid') / val('klid'))); $('bx').value = Math.max(0.1, val('xres')); $('bTh').value = Math.min(2.5, Math.max(0.3, val('Th'))); for (const [id] of BEL) $(id + 's').value = '1'; ensRefresh(); });
    $('bClear').addEventListener('click', () => { for (const [id] of BEL) $(id + 's').value = '0'; ensRefresh(); }); }
  else { $('ensBox').hidden = true; $('spBox').hidden = true; }
  if (EN) { for (const id of Object.keys(SHAPES)) $(id).addEventListener('click', () => { for (const k of Object.keys(SHAPES)) $(k).setAttribute('aria-pressed', k === id ? 'true' : 'false'); spatialDraw(); });
    for (const id of ['spHc', 'spHm', 'spW', 'spA']) $(id).addEventListener('input', () => { for (const k of Object.keys(SHAPES)) $(k).setAttribute('aria-pressed', 'false'); });
    for (const id of ['spDirN', 'spDirS']) $(id).addEventListener('click', () => { $('spDirN').setAttribute('aria-pressed', id === 'spDirN' ? 'true' : 'false'); $('spDirS').setAttribute('aria-pressed', id === 'spDirS' ? 'true' : 'false'); spatialDraw(); });
    $('spDeb').addEventListener('click', () => { $('spDeb').setAttribute('aria-pressed', on('spDeb') ? 'false' : 'true'); spatialDraw(); });
    for (const id of RMECH) $(id).addEventListener('click', () => { for (const k of RMECH) $(k).setAttribute('aria-pressed', k === id ? 'true' : 'false'); update(); });
    $('mPur').addEventListener('click', () => { $('mreq').value = 0.22; update(); }); $('mHT').addEventListener('click', () => { $('mreq').value = 1; update(); }); }
  if (EN) { $('pairs').open = window.innerWidth >= 900; $('pairs').addEventListener('toggle', cornerDraw); }
  // ---------- wiring ----------
  const MODEL = ['H', 'ks', 'Llid', 'klid', 'Th', 'fres', 'xres', 'Tp', 'dT160', 'lam', 'eta', 'dg', 'ThM', 'zExt', 'phid', 'sweep'], INSTANT = ['Trec', 'zreef', 'shelf', 'rhoM', 'rhoS', 'head', 'qTh', 'qTp', 'qImp', 'mreq', 'spHc', 'spHm', 'spW', 'spA', 'ilm', 'fred'];
  for (const id of MODEL) { $(id).addEventListener('input', () => { if (['Tp', 'Th', 'ks'].includes(id)) S.force = {}; if (id === 'ThM' || id === 'sweep') syncStory(); $('pNote').textContent = ''; showOutputs(); schedule(true); }); $(id).addEventListener('change', () => schedule(false)); }
  for (const id of INSTANT) $(id).addEventListener('input', () => { if (id === 'shelf' && which(SUP) !== 'sMare') for (const o of SUP) $(o).setAttribute('aria-pressed', o === 'sMare' ? 'true' : 'false');
    showOutputs(); update(); });
  for (const id of PROC) $(id).addEventListener('click', () => { $(id).setAttribute('aria-pressed', on(id) ? 'false' : 'true'); syncMantle(); schedule(false); });
  for (const k of Object.keys(STORY)) $(k).addEventListener('click', () => { $('ThM').value = STORY[k][0]; $('sweep').value = STORY[k][1]; syncStory(); showOutputs(); schedule(false); });
  $('xMantle').addEventListener('click', () => { const v = on('xMantle') ? 'false' : 'true'; for (const id of ['xMantle', 'xUp', 'xMig']) $(id).setAttribute('aria-pressed', v); syncMantle(); syncStory(); $('pNote').textContent = ''; schedule(false); });
  for (const id of SUP) $(id).addEventListener('click', () => { for (const o of SUP) $(o).setAttribute('aria-pressed', o === id ? 'true' : 'false'); update(); });
  for (const id of ['fW', 'bOn']) $(id).addEventListener('click', () => { $(id).setAttribute('aria-pressed', on(id) ? 'false' : 'true'); update(); });
  $('swAdd').addEventListener('click', sweepAdd); $('swClear').addEventListener('click', () => { if (SW.busy) return; SW.curves.length = 0; sweepKey(); $('swStatus').textContent = 'No curves. Add one for these settings.'; sweepDraw(); });
  document.querySelectorAll('[data-p]').forEach(b => b.addEventListener('click', () => { applyPreset(b.dataset.p); schedule(false); }));
  $('xmode').addEventListener('click', () => { S.xlog = !S.xlog; $('xmode').setAttribute('aria-pressed', S.xlog ? 'true' : 'false'); setPlayFromSlider(); update(); });
  $('zmax').addEventListener('change', () => { S.zmax = parseFloat($('zmax').value); update(); });
  function setPlayFromSlider() { S.tPlay = Math.max(0.02, tOfX(val('tp') / 1000)); }
  $('tp').addEventListener('input', () => { setPlayFromSlider(); update(); });
  const sec = $('sec'); let drag = false;
  const pick = ev => { const b = sec.getBoundingClientRect(), x = (ev.clientX - b.left - M.l) / (b.width - M.l - M.r); if (x < 0 || x > 1) return; $('tp').value = Math.round(x * 1000); setPlayFromSlider(); update(); };
  sec.addEventListener('pointerdown', ev => { drag = true; sec.setPointerCapture(ev.pointerId); pick(ev); });
  sec.addEventListener('pointermove', ev => { if (drag) pick(ev); });
  sec.addEventListener('pointerup', () => { drag = false; });
  let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(update, 80); });
  if (window.matchMedia) window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', update);
  new MutationObserver(update).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  $('phid').value = 0.15; $('Trec').value = 500; $('zreef').value = 8;
  $('xmode').setAttribute('aria-pressed', 'true'); $('tp').value = 600; applyPreset('pub'); setPlayFromSlider(); compute(false); setTimeout(sweepAdd, 2500);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(update);
})();
