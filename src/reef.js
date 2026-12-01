// Where does an ilmenite-rich layer ("the reef") form in a differentiating impact melt pool, and how magnetic can it get?
// A scaling model in the style of ore-deposit models for layered intrusions. Three ways to make the reef:
//   "settling"      ilmenite crystallizes with pyroxene and plagioclase and is laid down in their natural (cotectic) proportion,
//                   giving a thick, low-grade zone (the Hurwitz & Kring 2014 picture). The baseline.
//   "insitu"        a nearly pure ilmenite layer grows directly on the floor from the convecting melt (Latypov and co-workers);
//                   thin and very rich; its thickness is set by how much melt is processed. The rest is laid down as in "settling".
//   "hydromagmatic" the settling pile, then reworked by gas rising through it (Boudreau and co-workers). On the Moon the gas is
//                   CO made from the pool's own carbon at shallow depth; it is also the reductant, so the iron yield is
//                   limited by the carbon supply. Fluid upgrading of the layer itself turns out to be tiny on a dry Moon.
// Everything is per unit area of pool (a 1-D column). Depths are below the pool surface. Mass fraction crystallized is treated
// as thickness fraction, with the pile building from the floor up (as in Hurwitz & Kring).
// Every number is sourced or labeled an assumption in notes.md. Returns a plain object; nothing is thrown.
(function (root) {
  'use strict';
  const YR = 3.15576e7, RG = 8.314;
  const TIO2_IN_ILM = 79.866 / 151.71;     // mass fraction of TiO2 in FeTiO3 (0.526)
  const FE_IN_ILM = 55.845 / 151.71;       // mass fraction of Fe in FeTiO3 (0.368): FeTiO3 -> Fe + TiO2 + 1/2 O2
  const M_C = 12.011, M_FE = 55.845, M_CO = 28.010;
  const G_MOON = 1.62;

  const DEFAULTS = {
    mechanism: 'settling',  // 'settling' | 'insitu' | 'hydromagmatic'
    H: 50,                  // pool depth, km (Potter et al. 2012 central pool; Citron et al. 2024 basin average ~20)
    g: 1.62,                // gravity, m/s2
    TiO2: 2.21,             // bulk TiO2 of the melt, wt% (Hurwitz & Kring 2014, Table 3, scenario 1a; scenarios span 0.20-2.21)
    Fsat: 0.74,             // fraction crystallized when ilmenite appears (H&K: 13 km depth in a 50 km pool = 37/50).
                            //   null = work it out: the point where the melt reaches TiO2resid (use this when changing TiO2)
    Fend: 0.94,             // fraction crystallized where the ilmenite zone ends (H&K: 3 km depth; ~5% melt left over)
    DTi: 0.25,              // bulk crystal/melt partitioning of Ti before ilmenite appears. ASSUMPTION, range 0.1-0.65
    TiO2resid: 5,           // TiO2 of the last melt, wt% (H&K: ~5 wt% in the final ~5% of melt)
    xIlmOverride: null,     // if set (mass fraction, e.g. 0.0225), forces the ilmenite content of the cotectic zone
    rhoMelt: 3220,          // kg/m3 (H&K Table 3, scenario 1a)
    rhoIlm: 4720,           // kg/m3 (H&K)
    rhoSil: 3200,           // silicate part of the upper cumulates, kg/m3 (H&K give 2.97-3.41 for these layers). ASSUMPTION
    // does the pool differentiate at all?
    Hmin: 1.0,              // thinnest sheet known to have differentiated, km (Manicouagan: sections with ~1 km of clast-poor
                            //   melt fractionated; O'Connell-Cooper & Spray 2011). Earth analog, not a law; range 0.5-2.5
    grainMm: null,          // dominant crystal diameter, mm. null = estimate from H: 1.5 mm x (H / Hmin)^(2/3). ASSUMPTION
    grainOnsetMm: 1.5,      // settling starts above this diameter (Cassanelli & Head 2016, lunar gravity)
    grainFullMm: 4.0,       // settling complete above this diameter (Cassanelli & Head 2016)
    // in-situ growth on the floor
    dXinsitu: 0.01,         // mass of ilmenite the melt gives up to the floor layer, per mass of melt above it.
                            //   ASSUMPTION, range 0.001-0.05 (Bushveld chromitite ~0.001; magnetitite a few percent; see notes)
    xReef: 0.9,             // ilmenite mass fraction of the floor-grown layer (Bushveld magnetitite >90% oxide; Kruger & Latypov 2022)
    nLayers: 1,             // how many such layers (Bushveld has at least 26 magnetitite layers). ASSUMPTION for a closed pool
    // hydromagmatic reworking and reductant
    cPpm: 50,               // reduced carbon in the pool melt, ppm by mass (Wetzel et al. 2015: 44-64 ppm in lunar volcanic
                            //   glass magma). Range 1-300 if hydrogen is counted as carbon-equivalent (1 ppm H2 = 6 ppm C)
    cRetained: 0.5,         // share of that carbon still in the pile when the reef forms. ASSUMPTION, range 0.1-1
    ilmPerC: 1,             // moles of ilmenite reduced per mole of carbon: 1 if C -> CO, 2 if C -> CO2
    zCO: 8.5,               // CO forms from graphite only shallower than this, km, at lunar gravity
                            //   (Nicholis & Rutherford 2009, as cited by Hemingway & Tikoo 2018). Scales as 1/g
    fluidPerRock: 8,        // kg of fluid needed to rework 1 kg of rock in the terrestrial model (from Marsh, Pasecznyk &
                            //   Boudreau 2021: ~1.2 litres/cm2 per ~0.5 m of rock; brine density 1000 kg/m3 ASSUMED). Range 3-30
    xSeam: 0.6,             // oxide fraction of a fluid-made seam (Marsh et al. 2021: chromite ~60% of the seam)
    // iron metal and magnetization
    fRed: 0.3,              // fraction of the ilmenite reduced to iron metal. Liang et al. 2024 take 0-0.6
    fRedMax: 0.6,           // ceiling on that fraction (Liang et al. 2024)
    kMag: 1.6,              // A/m per wt% iron metal in a 100 microtesla field (Hemingway & Tikoo 2018; uncertain by ~4x)
    B: 50,                  // field when the reef cooled, microtesla. ASSUMPTION, range ~1-110
    // reduction kinetics check (Liang et al. 2024, eq. 1-2; diffusion data of Prissel et al. 2020)
    tSolidMyr: null,        // time for the pool to freeze, Myr. null = conduction scaling H^2 / (4 lambda^2 kappa)
    kappa: 1e-6,            // thermal diffusivity, m2/s (Cassanelli & Head 2016)
    lambdaStefan: 0.8,      // freezing-front constant. ASSUMPTION, range 0.5-1
    windowShare: 0.1,       // share of the freezing time the reef spends hot enough to reduce. ASSUMPTION
    Tred: 600,              // temperature of the reduction window, deg C (reduction seen at >= 575-600 C)
    ilmHalfWidthMm: 0.5     // half-width of ilmenite plates, mm. ASSUMPTION, range 0.05-2
  };

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  // rock density and volume fraction for an ilmenite mass fraction x
  const rhoRock = (x, p) => 1 / (x / p.rhoIlm + (1 - x) / p.rhoSil);
  const volFrac = (x, p) => x * rhoRock(x, p) / p.rhoIlm;

  // Titanium budget. Returns ilmenite as a mass fraction of the whole pool, and the melt TiO2 when ilmenite appears.
  function budget(p) {
    const C0 = p.TiO2 / 100, left = 1 - p.Fsat;
    const Csat = C0 * Math.pow(left, p.DTi - 1);              // melt TiO2 at ilmenite-in (fractional crystallization)
    const inMelt = C0 * Math.pow(left, p.DTi);                // TiO2 still in the melt then, per mass of pool
    const Cres = Math.min(Csat, p.TiO2resid / 100);
    const toResid = Cres * (1 - p.Fend);                      // locked in the last melt
    const toSil = p.DTi * 0.5 * (Csat + Cres) * (p.Fend - p.Fsat);   // taken by pyroxene etc. growing alongside
    const max = Math.max(0, inMelt - toResid) / TIO2_IN_ILM;  // hard ceiling: all Ti not in the last melt
    let ilm = Math.max(0, inMelt - toResid - toSil) / TIO2_IN_ILM;
    if (p.xIlmOverride != null) ilm = Math.min(max, p.xIlmOverride * (p.Fend - p.Fsat));
    return { Csat: Csat * 100, ilmPool: ilm, ilmPoolMax: max, allTi: C0 / TIO2_IN_ILM };
  }

  // Does the pool differentiate? Returns a 0-1 efficiency and the reasons.
  function differentiation(p) {
    const gScale = Math.sqrt(G_MOON / p.g);                   // Stokes: critical size goes as g^-1/2
    const on = p.grainOnsetMm * gScale, full = p.grainFullMm * gScale;
    const d = p.grainMm != null ? p.grainMm : p.grainOnsetMm * Math.pow(Math.max(p.H, 1e-6) / p.Hmin, 2 / 3);
    const thick = p.H >= p.Hmin;
    let eff = thick ? 1 : 0;
    // only settling needs big crystals; floor growth separates crystals from melt without them
    if (p.mechanism !== 'insitu') eff *= clamp((d - on) / (full - on), 0, 1);
    return { efficiency: eff, thickEnough: thick, grainMm: d, grainOnsetMm: on, grainFullMm: full,
      verdict: eff >= 1 ? 'yes' : eff > 0 ? 'partial' : 'no' };
  }

  // Liang et al. (2024): fraction reduced by diffusion into a plate of half-width l in time t; valid to 0.6.
  function kineticFraction(p, tSolidMyr) {
    const D = 1e-6 * Math.exp(-188e3 / (RG * (p.Tred + 273.15)));       // Prissel et al. 2020 via Liang et al.
    const t = p.windowShare * tSolidMyr * 1e6 * YR, l = p.ilmHalfWidthMm * 1e-3;
    return Math.min(p.fRedMax, 2 / Math.sqrt(Math.PI) * Math.sqrt(D * t) / l);
  }

  // One layer: thickness (m), ilmenite mass fraction x, fraction reduced f -> the outputs for that layer.
  function layer(top, bot, x, f, p) {
    const t = Math.max(0, bot - top) * 1e3, rho = rhoRock(x, p), fe = x * FE_IN_ILM * f * 100, M = p.kMag * fe * p.B / 100;
    return { top_km: top, bottom_km: bot, thickness_m: t, ilm_wt: x * 100, ilm_vol: volFrac(x, p) * 100,
      ilm_kg_m2: x * rho * t, fracReduced: f, feMetal_wt: fe, feMetal_kg_m2: x * rho * t * FE_IN_ILM * f,
      M_Am: M, Mt_A: M * t };
  }

  function run(over) {
    const p = Object.assign({}, DEFAULTS, over || {});
    if (p.Fsat == null) p.Fsat = clamp(1 - Math.pow(p.TiO2 / p.TiO2resid, 1 / (1 - p.DTi)), 0, 0.99);
    if (p.Fend <= p.Fsat) p.Fend = p.Fsat + 0.2 * (1 - p.Fsat);            // keep the same share of last melt as the default
    const H = p.H, colMass = p.rhoMelt * H * 1e3;             // kg of pool per m2
    const b = budget(p), dif = differentiation(p);
    const tSolid = p.tSolidMyr != null ? p.tSolidMyr : Math.pow(H * 1e3, 2) / (4 * p.lambdaStefan * p.lambdaStefan * p.kappa) / YR / 1e6;
    const fKin = kineticFraction(p, tSolid);
    const zTop = H * (1 - p.Fend), zBot = H * (1 - p.Fsat);  // the ilmenite zone of the settling picture
    const zCO = p.zCO * G_MOON / p.g;
    const avail = b.ilmPool * colMass;                         // ilmenite that crystallizes after ilmenite-in, kg/m2
    const sorted = avail * dif.efficiency;                     // the part that ends up in the zone rather than spread through the pool
    const fAsk = Math.min(p.fRed, fKin);
    const out = { mechanism: p.mechanism, H_km: H, differentiates: dif.verdict, differentiation: dif,
      TiO2_at_saturation_wt: b.Csat, tSolid_Myr: tSolid, kineticFraction: fKin, zCO_km: zCO,
      ilmAvailable_kg_m2: avail, ilmCeiling_kg_m2: b.ilmPoolMax * colMass, notes: [] };

    // cotectic zone holding a given ilmenite mass between two depths: solve x from mass = x * rho(x) * thickness
    const gradeFor = (mass, thick_m) => {
      if (thick_m <= 0 || mass <= 0) return 0;
      const q = mass / thick_m;                                // = x * rho(x)
      return clamp(q / (p.rhoSil + q * (1 - p.rhoSil / p.rhoIlm)), 0, 1);
    };

    let reef, zone = null, seam = null;
    if (sorted <= 0) {
      reef = layer(zTop, zTop, 0, 0, p);
      out.notes.push(dif.thickEnough ? 'Crystals too small to settle: ilmenite stays spread through the pool, no reef.'
        : 'Sheet thinner than the thinnest known differentiated melt sheet: no reef.');
    } else if (p.mechanism === 'insitu') {
      // floor layer: ilmenite pulled from the melt column that sits above the floor when ilmenite appears
      const want = p.nLayers * p.dXinsitu * p.rhoMelt * (zBot * 1e3);          // kg/m2 of ilmenite
      const perM = p.xReef * rhoRock(p.xReef, p), room = (zBot - zTop) * 1e3;       // kg of ilmenite per m of reef; space available
      const got = Math.min(want, sorted, room * perM), tReef = got / perM;      // m
      if (want > got) out.notes.push('Floor layer capped by the titanium budget (or by the space between ilmenite-in and the last melt).');
      reef = layer(zBot - tReef / 1e3, zBot, p.xReef, fAsk, p);
      const rest = sorted - got, zt = (zBot - zTop) * 1e3 - tReef;
      zone = layer(zTop, zBot - tReef / 1e3, gradeFor(rest, zt), fAsk, p);
    } else {
      const x = gradeFor(sorted, (zBot - zTop) * 1e3);
      if (p.mechanism === 'settling') reef = layer(zTop, zBot, x, fAsk, p);
      else {
        // hydromagmatic: only the part shallower than zCO sees CO; carbon supply caps the iron
        const bot = Math.min(zBot, zCO), has = bot > zTop;
        const ilmIn = has ? x * rhoRock(x, p) * (bot - zTop) * 1e3 : 0;
        const carbon = p.cPpm * 1e-6 * colMass * p.cRetained;                  // kg C per m2
        const fSupply = ilmIn > 0 ? carbon * p.ilmPerC / M_C * 151.71 / ilmIn : 0;
        const f = has ? Math.min(fAsk, fSupply) : 0;
        reef = layer(zTop, has ? bot : zTop, has ? x : 0, f, p);
        reef.limitedBy = !has ? 'ilmenite zone lies below the CO depth' : fSupply < fAsk ? 'carbon supply' : fKin < p.fRed ? 'kinetics' : 'fRed';
        if (zBot > zCO && has) zone = layer(zCO, zBot, x, 0, p);              // deeper ilmenite, unreduced
        // fluid upgrading in Boudreau's sense: rock reworked = fluid mass / (fluid needed per kg rock)
        const fluid = carbon * M_CO / M_C, reworked = fluid / p.fluidPerRock;  // kg rock per m2
        const sIlm = Math.min(reworked * x, ilmIn), sT = sIlm / (p.xSeam * rhoRock(p.xSeam, p));
        seam = { thickness_m: sT, ilm_wt: p.xSeam * 100, rockReworked_m: reworked / rhoRock(x, p), top_km: zTop };
        if (!has) out.notes.push('No reduction: the ilmenite zone is deeper than CO can form.');
      }
    }
    out.reef = reef; out.rest = zone; out.seam = seam; out.Fsat = p.Fsat; out.Fend = p.Fend;
    if (b.Csat < p.TiO2resid * 0.999) out.notes.push('Melt TiO2 at the chosen Fsat is below that of the ilmenite-saturated last melt: ilmenite probably appears later. Try Fsat: null.');

    // totals over the column, and bookkeeping
    const parts = [reef, zone].filter(Boolean);
    const sum = k => parts.reduce((s, L) => s + L[k], 0);
    out.ilmInLayers_kg_m2 = sum('ilm_kg_m2');
    out.ilmDispersed_kg_m2 = avail - sorted;
    out.total = { thickness_m: sum('thickness_m'), feMetal_kg_m2: sum('feMetal_kg_m2'), Mt_A: sum('Mt_A') };
    out.massBalanceOK = out.ilmInLayers_kg_m2 <= avail * (1 + 1e-9) && avail <= out.ilmCeiling_kg_m2 * (1 + 1e-9) &&
      b.ilmPoolMax <= b.allTi;
    // carbon the whole pool would have to hold (ppm) to make this much iron metal
    out.carbonNeeded_ppm = out.total.feMetal_kg_m2 / M_FE * M_C / p.ilmPerC / (colMass * p.cRetained) * 1e6;
    out.carbonShort = out.carbonNeeded_ppm > p.cPpm * (1 + 1e-9);
    out.fractionOfReefAboveCO = reef.thickness_m > 0 ? clamp((zCO - reef.top_km) / (reef.bottom_km - reef.top_km), 0, 1) : 0;
    return out;
  }

  const REEF = { run, DEFAULTS, budget, differentiation };
  if (typeof module !== 'undefined' && module.exports) module.exports = REEF; else root.REEF = REEF;
})(typeof window !== 'undefined' ? window : this);
