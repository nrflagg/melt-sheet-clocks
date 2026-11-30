// SPA melt-sheet column model v10 (v9 is model_v9.js). v10 adds p.ThSweep (Myr) and p.ThFloor (ppm): thorium in the mantle under the sheet
// is carried away sideways, falling toward ThFloor with that e-folding time (after Jones et al. 2022, where the impact drives flow that moves
// thorium-rich material to the near side within a few hundred Myr). 0 = off.
// v9 (v8 is model_v8.js). v9, after the fourth audit: the moment the sheet freezes through is recorded exactly
// (tRigidFirst, tRigidLast); with opts.gate the gate stays open once it has opened, melt collecting under the sheet occupies its real
// thickness (10 km plus what has collected) so its thorium is not squeezed into a thin layer, and magma released after opening
// freezes as dikes through the whole sheet instead of in one band.
// v8 (v7 is model_v7.js). v8 adds two options used by the page:
//   opts.gate: mantle melt cannot enter a sheet that still holds mush above p.phi_gate. It waits in the pond beneath, and is released as dikes once the sheet is rigid.
//   p.zExt: melt (and its thorium) is drawn only from mantle shallower than this depth (km).
// v7 (after the second pair of audits; v6 is model_v6.js, v5 is model_v5.js).
// v7: the mantle loses heat to its surroundings (tauM); depths follow the sheet as magma thickens it; the residual layer conserves Th exactly.
// v6 (after the first two physics audits):
// Changes: gravity and pressure vary with depth; mantle depletion is tracked; mantle Th is an input (ThM);
// magma entering the sheet adds mass as well as heat; residual liquid and its U-Th-K collect in a layer whose
// depth is an input (x_res) instead of being swept to the base; the melt tail follows that layer.
// Units: z in m, T in C, t in Myr. Returns sampled T(z,t), melt fraction(z,t) and scalar histories.
const SPA = (() => {
  const SEC = 3.15576e13, RHO = 3050, CP0 = 1250, LAT0 = 4.6e5, G = 1.62, ALPHA = 3e-5, DRHO = 400, CPERM0 = 1000, WCAP0 = 6.3e-10;
  const TSURF = -20, AGE0 = 4.25, RMOON = 1737, PCEN = 4.70, AD = 0.07;
  const XN = [0, 0.2, 0.5, 1], FNM = XN.map(x => Math.pow(x, 1.5));

  function heatPerPpmTh(tMyr) {
    const age = AGE0 - tMyr / 1000, U = 1e-6 / 3.7, K = 2500 * U;
    return U * 0.9928 * 9.46e-5 * Math.exp(0.155 * age) + U * 0.0072 * 5.69e-4 * Math.exp(0.985 * age)
      + 1e-6 * 2.64e-5 * Math.exp(0.0495 * age) + K * 1.17e-4 * 2.92e-5 * Math.exp(0.554 * age);
  }
  function katz(zkm) {
    const P = PCEN * (1 - Math.pow((RMOON - zkm) / RMOON, 2));          // uniform-density sphere: g falls linearly with depth
    return [1085.7 + 132.9 * P - 5.1 * P * P, 1475 + 80 * P - 3.2 * P * P];
  }
  function makeGrid(dzKm = 0.5, ztop = 100, zbot = 1200) {
    const e = []; for (let z = 0; z <= ztop + 1e-9; z += dzKm) e.push(z);
    let d = dzKm; while (e[e.length - 1] < zbot) { d = Math.min(d * 1.08, 20); e.push(e[e.length - 1] + d); }
    const n = e.length - 1, zc = new Float64Array(n), dz = new Float64Array(n);
    for (let i = 0; i < n; i++) { zc[i] = 500 * (e[i] + e[i + 1]); dz[i] = 1e3 * (e[i + 1] - e[i]); }
    return { zc, dz, n };
  }

  function run(p, o = {}) {
    const O = Object.assign({ hpe: 1, tail: 1, migr: 1, upwell: 1, nm: 0.4, tEnd: 3000, dtMax: 1, dtMin: 2e-4, dTlim: 100,
      nSamp: 240, zStoreKm: 400, dzKm: 0.5, deplete: 1, mass: 1 }, o);
    const g0 = makeGrid(O.dzKm), zc = g0.zc, dz = g0.dz, n = g0.n, dz0 = Float64Array.from(dz);
    // physics constants that the ensemble treats as uncertain; defaults reproduce spa_cool_v5.py
    const CP = p.CP || CP0, LAT = p.LAT || LAT0, CPERM = p.Cperm || CPERM0, WCAP = p.Wcap || WCAP0, rc = RHO * CP, rL = RHO * LAT;
    if (p.nm !== undefined) O.nm = p.nm;
    const H = p.H * 1e3, L = p.Llid * 1e3;
    const insheet = new Uint8Array(n), lidc = new Uint8Array(n), sheet = new Uint8Array(n), topc = new Uint8Array(n), band = new Uint8Array(n);
    const flid = new Float64Array(n), zk = new Float64Array(n), shape = new Float64Array(n), Tbg = new Float64Array(n), gf = new Float64Array(n), lay = new Float64Array(n);
    const ThM = p.ThM === undefined ? 0.04 : p.ThM, fres = p.f_res === undefined ? 0.6 : p.f_res, hres = Math.min((p.h_res || 5) * 1e3, H), zres = Math.min(Math.max((p.x_res === undefined ? 0.8 : p.x_res) * H, hres / 2), H - hres / 2);
    const Tn = [0, 1, 2, 3].map(() => new Float64Array(n)), Fn = [0, 1, 2, 3].map(() => new Float64Array(n));
    const zA = 160 + 2 * p.lam, z1 = (L + H) / 1e3, z2 = Math.min(2 * zA, 1100);
    let shapethick = 0, bTop = 1e9, bBot = 0;
    for (let i = 0; i < n; i++) {
      const zl = zc[i] - L; zk[i] = zc[i] / 1e3;
      insheet[i] = zl < H ? 1 : 0; lidc[i] = zc[i] < L ? 1 : 0; sheet[i] = insheet[i] && !lidc[i] ? 1 : 0;
      topc[i] = sheet[i] && zl < dz[i] ? 1 : 0;
      flid[i] = Math.min(1, Math.max(0, (L - (zc[i] - dz[i] / 2)) / dz[i]));
      band[i] = sheet[i] && Math.abs(zl - p.x_r * H) < 0.15 * H ? 1 : 0; gf[i] = 1 - zk[i] / RMOON;
      if (band[i]) { bTop = Math.min(bTop, (zc[i] - dz[i] / 2) / 1e3); bBot = Math.max(bBot, (zc[i] + dz[i] / 2) / 1e3); }
      lay[i] = sheet[i] ? Math.max(0, Math.min(zl + dz[i] / 2, zres + hres / 2) - Math.max(zl - dz[i] / 2, zres - hres / 2)) / dz[i] : 0;
      let [ts, tl] = katz(zk[i]); ts += p.dTsol; tl += p.dTsol;
      if (insheet[i]) {
        const useTail = sheet[i] && O.tail;
        Tn[0][i] = useTail ? Math.min(p.TE, p.TS - 5) : p.TS - 50; Tn[1][i] = p.TS; Tn[2][i] = p.TL; Tn[3][i] = p.TL + 50;
        Fn[0][i] = 0; Fn[1][i] = useTail ? p.phi_k : 0; Fn[2][i] = 1; Fn[3][i] = 1;
      } else for (let j = 0; j < 4; j++) { Tn[j][i] = ts + XN[j] * (tl - ts); Fn[j][i] = FNM[j]; }
      shape[i] = zk[i] > z1 && zk[i] < z2 ? Math.pow(Math.sin(Math.PI * (zk[i] - z1) / (z2 - z1)), 2) : 0; shapethick += shape[i] * dz[i];
      Tbg[i] = p.Tp + AD * (zk[i] - zk[i] * zk[i] / (2 * RMOON));
    }
    shapethick = Math.max(shapethick, 1);
    { let sl = 0; for (let i = 0; i < n; i++) sl += lay[i] * dz[i]; if (sl > 0) for (let i = 0; i < n; i++) lay[i] *= hres / sl; }   // layer holds exactly h_res
    // Fx: melt already extracted from a mantle cell. The cell cannot melt again until it passes that degree of melting.
    const Fx = new Float64Array(n), Fxn = new Float64Array(n);
    const TofF = (i, F) => { for (let j = 0; j < 3; j++) if (F <= Fn[j + 1][i]) return Tn[j][i] + (F - Fn[j][i]) / Math.max(Fn[j + 1][i] - Fn[j][i], 1e-12) * (Tn[j + 1][i] - Tn[j][i]); return Tn[3][i]; };
    const phiOf0 = (i, T) => { let f = 0; for (let j = 0; j < 3; j++) { const x = (T - Tn[j][i]) / (Tn[j + 1][i] - Tn[j][i]); f += (Fn[j + 1][i] - Fn[j][i]) * (x < 0 ? 0 : x > 1 ? 1 : x); } return f; };
    const phiOf = (i, T) => Fx[i] > 0 ? Math.max(phiOf0(i, T) - Fx[i], 0) : phiOf0(i, T);
    const capOf0 = (i, T) => { let c = rc; for (let j = 0; j < 3; j++) if (T > Tn[j][i] && T < Tn[j + 1][i]) c += rL * (Fn[j + 1][i] - Fn[j][i]) / (Tn[j + 1][i] - Tn[j][i]); return c; };
    const capOf = (i, T) => (Fx[i] > 0 && phiOf0(i, T) <= Fx[i]) ? rc : capOf0(i, T);
    const TofE = (i, E) => { if (Fx[i] > 0) { const Tx = TofF(i, Fx[i]); if (E <= rc * Tx) return E / rc; return TofE0(i, E + rL * Fx[i]); } return TofE0(i, E); };
    const TofE0 = (i, E) => {
      if (E <= rc * Tn[0][i]) return E / rc;
      for (let j = 0; j < 3; j++) {
        const E0 = rc * Tn[j][i] + rL * Fn[j][i], E1 = rc * Tn[j + 1][i] + rL * Fn[j + 1][i];
        if (E > E0 && E <= E1) return Tn[j][i] + (E - E0) / (rc + rL * (Fn[j + 1][i] - Fn[j][i]) / (Tn[j + 1][i] - Tn[j][i]));
      }
      return (E - rL * Fn[3][i]) / rc;
    };
    // initial state
    const T = new Float64Array(n), E = new Float64Array(n), phi = new Float64Array(n), Cth = new Float64Array(n), Radd = new Float64Array(n);
    const Tsheet0 = p.fast > 0.5 ? p.TS + p.philock * (p.TL - p.TS) : p.T0;
    let Etot0 = 0, ThInv0 = 0;
    for (let i = 0; i < n; i++) {
      let Ti = sheet[i] ? Tsheet0 : lidc[i] ? TSURF : Tbg[i];
      const dTimp = insheet[i] ? 0 : Math.min(p.dT160 * Math.exp(-(zk[i] - 160) / p.lam), 1500);
      let Ei = rc * Ti + rL * phiOf(i, Ti) + rc * dTimp; Ti = TofE(i, Ei);
      if (!insheet[i]) { const Tcap = Tn[0][i] + Math.pow(p.F0max, 1 / 1.5) * (Tn[3][i] - Tn[0][i]); Ti = Math.min(Ti, Tcap); }
      T[i] = Ti; E[i] = rc * Ti + rL * phiOf(i, Ti); Etot0 += E[i] * dz[i];
      Cth[i] = insheet[i] ? p.Th : ThM; ThInv0 += Cth[i] * dz[i];
    }
    let phi0 = 0; for (let i = 0; i < n; i++) if (sheet[i]) phi0 += phiOf(i, T[i]) * dz0[i]; phi0 = Math.max(phi0 / H, 1e-6); let sfrac = 0;
    const Tbot = T[n - 1], K0 = p.d_grain * p.d_grain * DRHO * G / (CPERM * p.mu_melt);
    // sampling
    let nStore = 0; while (nStore < n && zk[nStore] < O.zStoreKm) nStore++;
    const ts = new Float64Array(O.nSamp); for (let s = 0; s < O.nSamp; s++) ts[s] = 0.02 * Math.pow(O.tEnd / 0.02, s / (O.nSamp - 1));
    const Ts = new Float32Array(O.nSamp * nStore), Ps = new Float32Array(O.nSamp * nStore);
    const hq = new Float32Array(O.nSamp), hW = new Float32Array(O.nSamp), hVd = new Float32Array(O.nSamp), hVe = new Float32Array(O.nSamp),
      hPmax = new Float32Array(O.nSamp), hMant = new Float32Array(O.nSamp), hMtop = new Float32Array(O.nSamp).fill(NaN), hGrow = new Float32Array(O.nSamp);
    let is = 0;
    const k = new Float64Array(n), Gi = new Float64Array(n), cap = new Float64Array(n), a = new Float64Array(n), diag = new Float64Array(n),
      rhs = new Float64Array(n), cp = new Float64Array(n), dp = new Float64Array(n), Tst = new Float64Array(n), W = new Float64Array(n), En = new Float64Array(n), dm = new Float64Array(n);
    const gateThr = p.phi_gate === undefined ? 0.15 : p.phi_gate, zExt = p.zExt || 1e9; let ThMref = ThM, pmaxPrev = 1, gateLatched = false, tRigidFirst = NaN, tRigidLast = 0;
    let t = 0, dt = 1e-5, nstep = 0, Wmax = 0, dTrad = 0, Esurf = 0, Ebot = 0, Erad = 0, Eadv = 0, Eerupt = 0, Emass = 0, Eloss = 0, Vdike = 0, Verupt = 0, Vpond = 0, ThErupt = 0, qs = 0;
    while (t < O.tEnd - 1e-9 && nstep < 400000) {
      dt = Math.min(dt, O.tEnd - t);
      const tmid = t + 0.5 * dt, dts = dt * SEC, hpp = heatPerPpmTh(tmid);
      const grow = p.R_f0 + (1 - p.R_f0) * (1 - Math.exp(-tmid / p.tau_R));
      for (let i = 0; i < n; i++) {
        const f = phiOf(i, T[i]), TK = Math.max(T[i] + 273.15, 250);
        let ki = insheet[i] ? p.ks * Math.pow(298 / TK, p.ns) : p.km * Math.pow(298 / TK, O.nm);
        if (sheet[i] && !topc[i]) { const r = Math.min(1, Math.max(0, (f - p.philock) / 0.1)); ki *= Math.pow(p.Nu, r); }
        if (!insheet[i] && T[i] > 1200) ki *= p.Nu_m;
        if (flid[i] > 0) ki = 1 / (flid[i] * grow / p.klid + (1 - flid[i]) / ki);
        k[i] = ki; cap[i] = capOf(i, T[i]);
      }
      for (let i = 0; i < n - 1; i++) Gi[i] = 1 / (dz[i] / (2 * k[i]) + dz[i + 1] / (2 * k[i + 1]));
      const Gtop = 2 * k[0] / dz[0], Gbot = 2 * k[n - 1] / dz[n - 1];
      for (let i = 0; i < n; i++) {
        a[i] = cap[i] * dz[i] / dts; diag[i] = a[i] + (i < n - 1 ? Gi[i] : 0) + (i > 0 ? Gi[i - 1] : 0);
        rhs[i] = a[i] * T[i] + RHO * hpp * Cth[i] * dz[i];
      }
      diag[0] += Gtop; diag[n - 1] += Gbot; rhs[0] += Gtop * TSURF; rhs[n - 1] += Gbot * Tbot;
      cp[0] = -Gi[0] / diag[0]; dp[0] = rhs[0] / diag[0];
      for (let i = 1; i < n; i++) { const m = diag[i] + Gi[i - 1] * cp[i - 1]; cp[i] = i < n - 1 ? -Gi[i] / m : 0; dp[i] = (rhs[i] + Gi[i - 1] * dp[i - 1]) / m; }
      Tst[n - 1] = dp[n - 1]; for (let i = n - 2; i >= 0; i--) Tst[i] = dp[i] - cp[i] * Tst[i + 1];
      let dmax = 0; for (let i = 0; i < n; i++) { const d = Math.abs(Tst[i] - T[i]) * (insheet[i] ? 1 : 0.25); if (d > dmax) dmax = d; }
      if (dmax > O.dTlim && dt > O.dtMin) { dt *= 0.5; continue; }
      qs = Gtop * (Tst[0] - TSURF); Esurf += qs * dts; Ebot += Gbot * (Tbot - Tst[n - 1]) * dts;
      for (let i = 0; i < n; i++) { Erad += RHO * hpp * Cth[i] * dz[i] * dts; E[i] += cap[i] * (Tst[i] - T[i]); T[i] = TofE(i, E[i]); }
      t += dt; nstep++;
      dTrad += hpp * ThMref / CP * dts;
      if (p.ThSweep) { const ks = Math.min(1, dts / (p.ThSweep * SEC)), fl = p.ThFloor === undefined ? 0.03 : p.ThFloor; if (ThMref > fl) ThMref -= (ThMref - fl) * ks;
        for (let i = 0; i < n; i++) if (!insheet[i] && Cth[i] > fl) { const d = (Cth[i] - fl) * ks; Cth[i] -= d; ThErupt += d * dz[i]; } }
      if (p.tauM) {                                    // mantle heat loss to its surroundings: stagnant-lid-like, rate rises as (excess)^(4/3)
        const k0 = dts / (p.tauM * 1e3 * SEC); dTrad -= dTrad * Math.cbrt(Math.max(dTrad, 0) / 100) * k0;
        for (let i = 0; i < n; i++) if (!insheet[i]) { const ex = T[i] - Tbg[i]; if (ex <= 0) continue; const m = (T[i] - 900) / 300, d = ex * Math.cbrt(ex / 100) * k0 * (m < 0 ? 0 : m > 1 ? 1 : m);
          E[i] -= rc * d; Eloss += rc * d * dz[i]; T[i] = TofE(i, E[i]); }
      }
      if (O.upwell) {
        let s = 0; for (let i = 0; i < n; i++) s += Math.max(T[i] - Tbg[i] - dTrad, 0) * shape[i] * dz[i];
        Wmax = Math.min(p.cgeo * RHO * ALPHA * G * (s / shapethick) * Math.pow(zA * 500, 2) / p.eta, WCAP);
        for (let i = 0; i < n; i++) { const m = (T[i] - 900) / 300; W[i] = Wmax * shape[i] * (m < 0 ? 0 : m > 1 ? 1 : m); }
        En[n - 1] = E[n - 1];
        for (let i = n - 2; i >= 0; i--) { const c = W[i] * dts / (zc[i + 1] - zc[i]); En[i] = (E[i] + c * En[i + 1]) / (1 + c); }
        if (O.deplete) { Fxn[n - 1] = Fx[n - 1]; for (let i = n - 2; i >= 0; i--) { const c = W[i] * dts / (zc[i + 1] - zc[i]); Fxn[i] = (Fx[i] + c * Fxn[i + 1]) / (1 + c); } }
        for (let i = 0; i < n; i++) { En[i] -= RHO * ALPHA * G * gf[i] * (T[i] + 273.15) * W[i] * dts; Eadv += (En[i] - E[i]) * dz[i]; E[i] = En[i]; if (O.deplete && !insheet[i]) Fx[i] = Fxn[i]; T[i] = TofE(i, E[i]); }
      } else Wmax = 0;
      for (let i = 0; i < n; i++) phi[i] = phiOf(i, T[i]);
      if (O.migr) {
        let ztop = 1e12; for (let i = 0; i < n; i++) if (!insheet[i] && phi[i] > p.phi_c) { ztop = zc[i]; break; }
        if (ztop < 1e11) {
          let wth = 0, Tp = 0, Tb = 0, tot = 0, bandthick = 0; const gateOpen = O.gate ? (gateLatched || pmaxPrev <= gateThr) : false; if (gateOpen) gateLatched = true;
          const winT = O.gate ? 10e3 + Vpond * 1e3 : 10e3, allSheet = O.gate && gateOpen;
          for (let i = 0; i < n; i++) {
            const win = !insheet[i] && zc[i] >= ztop - 1 && zc[i] <= ztop + winT, inb = allSheet ? sheet[i] : band[i];
            if (win) { wth += dz[i]; Tp += dz[i] * T[i]; }
            if (inb) { Tb += dz[i] * T[i]; bandthick += dz[i]; }
            dm[i] = 0;
            if (!insheet[i] && phi[i] > p.phi_c && (!win || gateOpen) && zk[i] <= zExt) {
              const rate = K0 * gf[i] * phi[i] * phi[i] * SEC / Math.max(zc[i] - ztop, 2e3);
              dm[i] = (phi[i] - p.phi_c) * dz[i] * (1 - Math.exp(-dt * rate)); tot += dm[i];
            }
          }
          wth = Math.max(wth, 1); bandthick = Math.max(bandthick, 1); Tp /= wth; Tb /= bandthick;
          const fd = O.gate ? (gateOpen ? 1 : 0) : p.f_dike, fe = p.f_erupt; let sp = 0, sb = 0, cs = 0;
          for (let i = 0; i < n; i++) if (dm[i] > 0) {
            const ep = RHO * dm[i] * (1 - fd) * (LAT + CP * (T[i] - Tp)), eb = RHO * dm[i] * fd * (1 - fe) * (LAT + CP * (T[i] - Tb)),
              ee = RHO * dm[i] * fd * fe * (LAT + CP * (T[i] - TSURF));
            E[i] -= (ep + eb + ee) / dz[i]; sp += ep; sb += eb; Eerupt += ee; if (O.deplete) Fx[i] += dm[i] / dz[i];
            const cm = Cth[i] * dm[i] / Math.max(phi[i], 1e-6); Cth[i] -= cm / dz[i]; cs += cm;
          }
          for (let i = 0; i < n; i++) {
            const win = !insheet[i] && zc[i] >= ztop - 1 && zc[i] <= ztop + winT, inb = allSheet ? sheet[i] : band[i];
            if (win) { E[i] += sp / wth; Cth[i] += cs * (1 - fd) / wth; if (O.deplete) Fx[i] = Math.max(Fx[i] - tot * (1 - fd) / wth, 0); }
            if (inb) {                                   // magma joins the sheet: its excess heat, its Th, and (O.mass) its volume
              E[i] += sb / bandthick; Radd[i] += cs * fd * (1 - fe) * dz[i] / bandthick;
              if (O.mass) { const ddz = tot * fd * (1 - fe) * dz[i] / bandthick; E[i] = (E[i] * dz[i] + rc * Tb * ddz) / (dz[i] + ddz); Emass += rc * Tb * ddz; dz[i] += ddz; }
            }
          }
          Vdike += tot * fd * (1 - fe) / 1e3; Verupt += tot * fd * fe / 1e3; Vpond += tot * (1 - fd) / 1e3; ThErupt += cs * fd * fe;
          for (let i = 0; i < n; i++) { T[i] = TofE(i, E[i]); phi[i] = phiOf(i, T[i]); }
        }
      }
      // U-Th-K and the residual liquid. Crystals reject them; a fraction f_res of what is rejected collects in a layer
      // h_res thick centred at depth x_res*H, the rest stays where it is. The melt tail follows the same enrichment.
      { let mp = 0; for (let i = 0; i < n; i++) if (sheet[i]) mp += phi[i] * dz0[i]; sfrac = Math.max(sfrac, Math.min(1, 1 - mp / H / phi0));
        const fs = O.hpe ? fres * sfrac : 0;
        for (let i = 0; i < n; i++) if (sheet[i]) {
          const enr = (1 - fs) + fs * (H / hres) * lay[i];
          Cth[i] = (p.Th * enr * dz0[i] + Radd[i]) / dz[i];
          if (O.tail) { Fn[1][i] = Math.min(0.95, p.phi_k * enr); T[i] = TofE(i, E[i]); phi[i] = phiOf(i, T[i]); }
        } }
      let mant = 0, mtop = NaN, pmax = 0;
      for (let i = 0; i < n; i++) {
        if (!insheet[i] && phi[i] > 0.01) { mant += dz[i]; if (isNaN(mtop)) mtop = zk[i]; }
        if (sheet[i] && phi[i] > pmax) pmax = phi[i];
      }
      pmaxPrev = pmax; if (pmax <= gateThr) { if (isNaN(tRigidFirst)) tRigidFirst = t; } else tRigidLast = t;
      while (is < O.nSamp && t >= ts[is] - 1e-12) {
        for (let i = 0; i < nStore; i++) { Ts[is * nStore + i] = T[i]; Ps[is * nStore + i] = phi[i]; }
        hq[is] = qs; hW[is] = Wmax * SEC / 1e3; hVd[is] = Vdike; hVe[is] = Verupt; hPmax[is] = pmax; hMant[is] = mant / 1e3; hMtop[is] = mtop; { let sh = 0; for (let i = 0; i < n; i++) if (sheet[i]) sh += dz[i]; hGrow[is] = (sh - H) / 1e3; } is++;
      }
      dt = Math.min(dt * 1.15, O.dtMax);
      if (Wmax > 0) dt = Math.min(dt, Math.max(6e-6 / (Wmax * Wmax) / SEC, 0.25));
    }
    let Etot = 0, ThInv = 0; for (let i = 0; i < n; i++) { Etot += E[i] * dz[i]; ThInv += Cth[i] * dz[i]; }
    let sheetNow = 0; for (let i = 0; i < n; i++) if (sheet[i]) sheetNow += dz[i];
    const E0sheet = RHO * (LAT + CP * (Tsheet0 - p.TS)) * p.H * 1e3;
    return { ts, nSamp: is, nStore, zk: zk.slice(0, nStore), dzKm: Array.from(dz.slice(0, nStore), d => d / 1e3), T: Ts, phi: Ps, q: hq, W: hW, Vdike: hVd, Verupt: hVe,
      pmax: hPmax, mant: hMant, mtop: hMtop, grow: hGrow, bTop, bBot, nstep, lidKm: p.Llid, sheetKm: p.H, sheetEndKm: sheetNow / 1e3, Vpond, tRigidFirst: isNaN(tRigidFirst) ? O.tEnd : tRigidFirst, tRigidLast,
      resid: ((Etot - Etot0) - (Erad + Ebot + Eadv + Emass - Esurf - Eerupt - Eloss)) / E0sheet, thResid: (ThInv + ThErupt - ThInv0) / ThInv0,
      solidusSheet: [p.TE, p.TS, p.TL] };
  }

  // last sample time at which f(sample) is true; 0 if never; returns Myr
  function lastTime(r, f) { let last = 0; for (let s = 0; s < r.nSamp; s++) if (f(s)) last = r.ts[s]; return last; }
  function cellAt(r, zkm) { let i = 0; while (i < r.nStore - 1 && r.zk[i] < zkm) i++; return i; }
  // true depth of a stored cell at sample s: cells in and below the recharge band sink as magma thickens the sheet
  function trueCell(r, s, zkm) { const g = r.grow ? r.grow[s] : 0, w = Math.max(r.bBot - r.bTop, 1e-9); let i = 0;
    while (i < r.nStore - 1 && r.zk[i] + g * Math.min(1, Math.max(0, (r.zk[i] - r.bTop) / w)) < zkm) i++; return i; }
  function clocks(r, c) {            // c: phi_d, T_rec, z_reef (km below lid base)
    const i30 = 0, ic = cellAt(r, r.lidKm + c.z_reef), i2 = cellAt(r, r.lidKm + 2), i10 = cellAt(r, r.lidKm + 10), i0 = cellAt(r, r.lidKm);
    const tRigid = lastTime(r, s => r.pmax[s] > c.phi_d), tRigid40 = lastTime(r, s => r.pmax[s] > 0.40);
    const tCold = lastTime(r, s => r.T[s * r.nStore + ic] > c.T_rec);
    const tOpen = Math.max(tRigid, tCold);
    const tTop2 = lastTime(r, s => r.phi[s * r.nStore + i2] > 0.01);
    const sAt = tt => { let s = 0; while (s < r.nSamp - 1 && r.ts[s] < tt) s++; return s; };
    const s350 = sAt(350), so = sAt(tOpen), sEnd = r.nSamp - 1;
    return { tRigid, tRigid40, tCold, tOpen, tTop2, T30_350: r.T[s350 * r.nStore + trueCell(r, s350, 30)], T50_350: r.T[s350 * r.nStore + trueCell(r, s350, 50)], Vpre: r.Vdike[so] + r.Verupt[so],
      grad350: (r.T[s350 * r.nStore + i10] - r.T[s350 * r.nStore + i0]) / 10, q350: r.q[s350] * 1e3, qEnd: r.q[sEnd] * 1e3,
      Vlate: r.Vdike[sEnd] + r.Verupt[sEnd] - r.Vdike[so] - r.Verupt[so], Vtot: r.Vdike[sEnd] + r.Verupt[sEnd],
      tMant: lastTime(r, s => r.mant[s] > 0), censored: tOpen >= r.ts[r.nSamp - 1] * 0.999 };
  }
  const DEFAULTS = { H: 40, TS: 1050, TL: 1250, TE: 950, phi_k: 0.09, phi_trap: 0.14, ks: 2.3, ns: 0.275, km: 4.25, Nu: 55 /* stirring boost, scaled down for lunar gravity (g^1/3) */, philock: 0.45, Nu_m: 2.2,
    ThM: 0.04, tauM: 2, x_res: 0.8, f_res: 0.3, h_res: 5, Llid: 0.9, klid: 0.55, R_f0: 0.55, tau_R: 250, Tp: 1300, dTsol: 0, F0max: 0.085, dT160: 275, lam: 190, fast: 0, T0: 1650, Th: 1.6,
    phi_c: 0.0175, d_grain: 1.6e-3, mu_melt: 5.5, f_dike: 0.15, f_erupt: 0.1, x_r: 0.65, eta: 1e20, cgeo: 0.095 };
  return { run, clocks, DEFAULTS, AGE0, katz, cellAt };
})();
if (typeof module !== 'undefined') module.exports = SPA;
