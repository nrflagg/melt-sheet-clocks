// Many melt pools at once: each one draws its settings from wide, flat ranges, and we record its three clocks.
// Same model as the page (model.js v10), run at the page's quick resolution. usage: node run.js <seed> <N> <tag>
const SPA = require('../src/model.js'), fs = require('fs'); const [seed, N, tag] = [parseInt(process.argv[2]), parseInt(process.argv[3]), process.argv[4]];
let a = seed >>> 0; const rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const U = (lo, hi) => lo + (hi - lo) * rnd(), LU = (lo, hi) => Math.exp(U(Math.log(lo), Math.log(hi))); const rows = [], t0 = Date.now();
for (let m = 0; m < N; m++) {
  const story = Math.floor(rnd() * 3);            // 0 little thorium in the mantle, 1 plenty then swept away (Jones et al. 2022), 2 plenty and it stays
  const d = { H: U(10, 80), ks: U(1.6, 3.0), x_res: U(0.1, 1.0), Th: LU(0.3, 2.5), f_res: U(0.2, 0.8), Leq: U(0.05, 3.5), klid: LU(0.15, 0.6), story,
    ThM: story === 0 ? LU(0.02, 0.05) : U(0.08, 0.15), ThSweep: story === 1 ? LU(100, 600) : 0, Tp: U(1200, 1400), dT160: U(150, 400), lam: U(120, 260), eta: LU(3e19, 3e20), d_grain: U(0.8e-3, 3e-3),
    phi_d: U(0.05, 0.40), z_reef: 0, T3: U(400, 600) };
  d.z_reef = U(2, Math.min(13, 0.65 * d.H));        // the reef sits in the upper part of the pool
  const p = Object.assign({}, SPA.DEFAULTS, d, { Llid: d.Leq * d.klid / 0.2,   /* Leq = rubble thickness if it carried heat at 0.2 W/m/K */ phi_gate: d.phi_d, zExt: 500, ThFloor: 0.03 });
  const r = SPA.run(p, { hpe: 1, tail: 1, migr: 0, upwell: 0, gate: 1, nm: 0.4, dzKm: 1, nSamp: 180 });
  const c3 = SPA.clocks(r, { phi_d: d.phi_d, T_rec: d.T3, z_reef: d.z_reef }), c2 = SPA.clocks(r, { phi_d: d.phi_d, T_rec: 770, z_reef: d.z_reef });
  rows.push([d.H, d.ks, d.x_res, d.Th, d.f_res, p.Llid, d.klid, story, d.ThM, d.ThSweep, d.Tp, d.dT160, d.phi_d, d.z_reef, d.T3, r.tRigidFirst, c2.tCold, c3.tCold, r.resid].map(x => +x.toPrecision(4)));
  if ((m + 1) % 250 === 0) console.log(m + 1, ((Date.now() - t0) / 1e3).toFixed(0) + 's');
}
fs.writeFileSync(`ens_${tag}.json`, JSON.stringify(rows)); console.log('done');
