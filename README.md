# When could a dike first leave a magnetic mark at South Pole–Aitken?

An interactive model of how the South Pole–Aitken (SPA) impact melt pool cooled, and of the earliest date at which a dike could cut through it and leave a magnetic mark in the shallow ilmenite-rich layer ("the reef").

**Open `index.html` in a browser.** It is one self-contained file: no server, no install. (It loads one web font from Google Fonts; it works without it.)

Status: working draft, shared for discussion. Not peer reviewed.

## The idea

Three clocks start at the impact. A dike can leave a mark only after all three have finished.

1. **A dike can get through.** The pool has frozen all the way down.
2. **The reef can hold a magnetic field.** It is below 770 °C (kamacite Curie temperature).
3. **Ilmenite is ready.** The reef is below about 500 °C, so only a dike's heat can make new iron (kinetics from Liang et al. 2024; Hemingway & Tikoo 2018).

The date reported is the slowest of the three. It is the *earliest a dike could leave a mark*, not when dikes came.

## What is here

| Path | What it is |
|---|---|
| `index.html` | The page, assembled. Open this. |
| `src/model.js` | The physics: a 1-D column that conserves heat (conduction, latent heat, rubble lid, radioactive heating, mantle melting and melt transport, a thorium-rich last-melt layer). Works in a browser and in Node (`require('./src/model.js')`). |
| `src/ui.js`, `src/page_top.html` | Page logic, markup and styles. |
| `ensemble/run.js` | Runs many pools with settings drawn from wide ranges. The ranges are at the top of the file. |
| `ensemble/pools.json` | The 3,000 pools used in step 6 of the page. Column order is in `run.js`. |
| `build.sh` | Rebuilds `index.html` from the parts. |

To reproduce the pools (about 7 minutes on two cores):

```
cd ensemble
node run.js 4101 1500 a & node run.js 4202 1500 b & wait
node merge.js
cd .. && ./build.sh
```

## Headline numbers (this version)

- Starting settings (50 km pool): clock 1 finishes 133 million years after the impact; clocks 2 and 3 in 14 and 27.
- 3,000 pools, no beliefs set: middle pool 233 million years; middle two-thirds 53 to 1,411; 72% are ready while the Moon's field is still strong (before 3.56 billion years ago); 5% never finish within 3 billion years.
- What moves the date most: pool depth, then how well the rock carries heat, then where the last melt collects, then thorium in the pool.

## Known rough edges

From two independent checks of this version.

- **Reef depth drifts.** Magma let in after the pool freezes thickens the pool in the model (median 8 km, sometimes far more) and pushes the reef deeper. Holding the reef at fixed depth moves the middle date from 233 to 195 million years.
- **Re-melting.** Clock 1 is the *first* time the pool is frozen through. In about 29% of pools it turns slushy again later. Using the last time gives 264 million years.
- **Thorium stories drive the tail.** The three stories for thorium under the basin (little to begin with; plenty then swept away, after Jones et al. 2022; plenty and it stays) each get one-third of the pools. Their middle dates are 140, 233 and 532 million years. The model moves mantle thorium crudely; treat its effect as an upper limit.
- **Last-melt layer is a fixed 5 km.** In 4% of pools it ends up with more than 15 ppm thorium, and those are most of the pools that never finish.
- **Resolution.** At the quick setting used for the 3,000 pools, clock 1 is within about 1% of a fine run (worst case 11%); clocks 2 and 3 run a few percent late and can miss a short reheating.
- **One column.** Nothing moves sideways. The model does not follow a dike heating the reef.
- **Open question.** By the published kinetics the reef could make its iron during first cooling, with no dike. Then a dike resets magnetism rather than creating it, unless something else (such as the reducing gas) is missing until the dike arrives.

## To verify before citing

- The field-strength points in step 6 (`FIELD` in `src/ui.js`) are the Apollo values compiled in Table S1 of Cai et al. (2025, the Chang'e-5 paper) from the original studies, with 15498, 15015 and 15465 from Mighani et al. (2020), plus Chang'e-5 and Chang'e-6 (Cai et al. 2024). [Three ages were unreadable in our copy of that table and were filled from the original papers: 10017 and 10049 (3.56 Ga) and 76535 (4.249 Ga). Confirm these, and the 76535 value of 40 ± 10 µT.]
- [Pool depth and radius follow Potter et al. (2012) as used by Hurwitz & Kring (2014). Not yet updated to Citron et al. (2024).]
- [The "mare-shaped" supply curve in step 5 is sketched after Pasckert et al. (2018), not digitised.]

## Sources

Potter et al. 2012 (Icarus); Hurwitz & Kring 2014 (JGR Planets); Pasckert et al. 2018 (Icarus); Hemingway & Tikoo 2018 (JGR Planets); Jones et al. 2022 (Science Advances); Liang et al. 2024 (JGR Planets); Mighani et al. 2020 (Science Advances); Cai et al. 2024 (Nature); Cai et al. 2025 (Science Advances); Katz et al. 2003 (G-cubed) for mantle melting.
