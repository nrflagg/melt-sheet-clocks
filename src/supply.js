// Magma supply from a mantle column under the basin.
// A 1-D stand-in for what a 3-D mantle model does: (1) a heat budget for the mantle (radioactive heating in, loss through a
// lid that thickens), (2) rock rising through the melting zone at a rate set by a convection scaling, (3) melting by the
// Katz et al. (2003) dry-peridotite law, and (4) an extra warm, thin-lidded start under the basin left by the impact.
// Everything sideways (how much area drains to the basin) is one multiplying factor and does not change the timing.
// Time zero is the impact, 4.25 billion years ago. Returns the supply rate through time.
(function (root) {
  'use strict';
  const YR = 3.15576e7, MYR = 1e6 * YR, RG = 8.314;
  const R0 = 1737e3, RC = 380e3, RHO = 3300, CP = 1200, KM = 3.0, ALPHA = 3e-5, G = 1.62, TSURF = 250, KAPPA = KM / (RHO * CP);
  const RACRIT = 450, THETA = 2.9, TREF = 1600;
  // heat made per kg of rock for a given thorium content (ppm), at an age in billions of years. Th/U = 3.7, K/U = 2500.
  function heat(thPpm, ageGa) {
    const th = thPpm * 1e-6, u = th / 3.7, k = 2500 * u, e = (lam) => Math.exp(lam * ageGa * 1e9);
    return th * 2.64e-5 * e(4.948e-11) + u * 0.9928 * 9.46e-5 * e(1.551e-10) + u * 0.0072 * 5.69e-4 * e(9.849e-10) + k * 1.19e-4 * 2.92e-5 * e(5.543e-10);
  }
  // Katz et al. (2003), dry: solidus and lherzolite liquidus in kelvin for pressure in GPa; melt fraction (cpx-out ignored).
  const tsol = P => 1085.7 + 132.9 * P - 5.1 * P * P + 273.15, tliq = P => 1475.0 + 80.0 * P - 3.2 * P * P + 273.15;
  const meltF = (T, P, dSol) => { const s = tsol(P) + dSol, l = tliq(P) + dSol; return T <= s ? 0 : Math.min(1, Math.pow((T - s) / (l - s), 1.5)); };
  const pres = zKm => RHO * G * zKm * 1e3 / 1e9;           // GPa; gravity taken as constant over the top few hundred km
  const DEFAULTS = {
    Tp0: 1350,        // mantle temperature at the impact, deg C
    ThM: 0.04,        // thorium in the mantle under the basin, ppm
    sweep: 0,         // if > 0: that thorium is carried away over this many million years, down to ThFloor
    ThFloor: 0.03,
    eta0: 20.5,       // log10 viscosity (Pa s) at 1600 K
    E: 300e3,         // activation energy, J/mol
    L0: 50,           // lid thickness under the basin at the start, km
    dTimp: 100,       // extra warmth left under the basin by the impact, K
    tauImp: 150,      // how long that lasts, Myr
    fUp: 0.3,         // share of the area where rock is rising
    dSol: 0,          // shift of the melting point, K (lunar mantle vs Earth peridotite)
    Rb: 0,            // rubble blanket on the surface: thickness (m) divided by its conductivity (W/m/K)
    tEnd: 3000, dt: 1
  };
  function run(over) {
    const p = Object.assign({}, DEFAULTS, over || {}), n = Math.round(p.tEnd / p.dt), t = new Float64Array(n + 1), S = new Float64Array(n + 1), Tm = new Float64Array(n + 1), Lk = new Float64Array(n + 1), Ft = new Float64Array(n + 1);
    let T = p.Tp0 + 273.15, L = p.L0 * 1e3, th = p.ThM, C = 0; const eta0 = Math.pow(10, p.eta0), dts = p.dt * MYR;
    for (let i = 0; i <= n; i++) {
      const tm = i * p.dt, age = 4.25 - tm / 1000, D = R0 - RC - L;
      const eta = eta0 * Math.exp(p.E / RG * (1 / T - 1 / TREF)), dTr = THETA * RG * T * T / p.E, Tl = T - dTr;
      const Ra = ALPHA * RHO * G * dTr * D * D * D / (KAPPA * eta), du = Math.min(D, D * Math.pow(RACRIT / Math.max(Ra, 1e-30), 1 / 3)), qu = KM * dTr / du;
      const u = Ra > RACRIT ? 2 * KAPPA / D * Math.pow(Ra / RACRIT, 2 / 3) : 0;
      // melting where rising rock reaches the base of the lid, under the basin
      const zTop = (L + du) / 1e3, Tloc = T + p.dTimp * Math.exp(-tm / p.tauImp), F = meltF(Tloc, pres(zTop), p.dSol), Fe = Math.max(0, F - C / D);
      const rate = p.fUp * u * Fe;                                             // m of melt per second, per unit area
      t[i] = tm; S[i] = rate * MYR / 1e3; Tm[i] = T - 273.15; Lk[i] = L / 1e3; Ft[i] = Fe;   // km per Myr
      // step
      C += rate * dts;
      const A = 4 * Math.PI * Math.pow(R0 - L, 2), V = 4 / 3 * Math.PI * (Math.pow(R0 - L, 3) - RC * RC * RC);
      const H = heat(th, Math.max(age, 0));
      T += (H / CP - qu * A / (RHO * CP * V) - rate * 6e5 / (CP * D)) * dts;    // heating, loss to the lid, heat carried off by melt
      L += (-qu + (Tl - TSURF) / (L / KM + p.Rb)) / (RHO * CP * dTr) * dts; L = Math.min(Math.max(L, 5e3), R0 - RC - 50e3);
      if (p.sweep > 0 && th > p.ThFloor) th -= (th - p.ThFloor) * Math.min(1, p.dt / p.sweep);
    }
    let tot = 0, pk = 0, ipk = 0; for (let i = 0; i <= n; i++) { tot += S[i] * p.dt; if (S[i] > pk) { pk = S[i]; ipk = i; } }
    let last = 0; for (let i = n; i >= 0; i--) if (S[i] > 0.01 * pk) { last = i; break; }
    let i2 = 250; for (let i = 250; i <= n; i++) if (S[i] > S[i2]) i2 = i;                 // a later hump, if supply rises again after the early burst
    return { t, S, Tm, L: Lk, F: Ft, total: tot, tPeak: t[ipk], tLast: pk > 0 ? t[last] : 0, tHump: i2 > 260 && S[i2] > 1.02 * S[250] ? t[i2] : NaN };
  }
  const SUPPLY = { run, DEFAULTS, heat };
  if (typeof module !== 'undefined' && module.exports) module.exports = SUPPLY; else root.SUPPLY = SUPPLY;
})(typeof window !== 'undefined' ? window : this);
