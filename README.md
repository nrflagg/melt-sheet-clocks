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
node run.js 5101 1500 a & node run.js 5202 1500 b & wait
node merge.js
cd .. && ./build.sh
```

## Headline numbers (this version)

Pool geometry now starts from Citron et al. (2024): impact melt spread evenly over the basin floor makes a layer about 20 km thick. Potter et al. (2012) have a pool 50 km deep in the middle; that is kept as a preset.

| | Clock 1 | Clock 2 | Clock 3 | Earliest mark |
|---|---|---|---|---|
| 20 km layer (Citron) | 18 | 9 | 36 | 36 million years after the impact |
| 50 km central pool (Potter) | 133 | 14 | 27 | 133 |

- 3,000 pools, depth 10-60 km, no beliefs set: middle pool 94 million years; middle two-thirds 30 to 569; 86% are ready while the Moon's field is still strong (before 3.56 billion years ago); 1% never finish within 3 billion years.
- By depth: 10-25 km, middle 35 million years; 25-40 km, 63; 40-60 km, 230.
- Clock 1 is the slowest in 55% of pools and clock 3 in 45%.
- What moves the date most: pool depth. For a 20 km layer, then how deep the reef is and the clock 3 temperature.

## Known rough edges

From two independent checks of the previous version (pool depths 20-80 km). The model is unchanged since; the sizes quoted are for that older set of pools.

- **Reef depth drifts.** Magma let in after the pool freezes thickens the pool in the model (median 8 km, sometimes far more) and pushes the reef deeper. Holding the reef at fixed depth moved the middle date by about -15%.
- **Re-melting.** Clock 1 is the *first* time the pool is frozen through. In about 29% of pools it turned slushy again later. Using the last time moved the middle date by about +15%.
- **Thorium stories drive the tail.** The three stories for thorium under the basin (little to begin with; plenty then swept away, after Jones et al. 2022; plenty and it stays) each get one-third of the pools. In the current set their middle dates are 77, 97 and 150 million years. The model moves mantle thorium crudely; treat its effect as an upper limit.
- **Last-melt layer is a fixed 5 km.** In a few percent of pools it ends up with more than 15 ppm thorium, and those are most of the pools that never finish.
- **Resolution.** At the quick setting used for the 3,000 pools, clock 1 is within about 1% of a fine run (worst case 11%); clocks 2 and 3 run a few percent late and can miss a short reheating.
- **One column.** Nothing moves sideways. A real pool was thicker in the middle than at the edges. The model does not follow a dike heating the reef.
- **Open question.** By the published kinetics the reef could make its iron during first cooling, with no dike. Then a dike resets magnetism rather than creating it, unless something else (such as the reducing gas) is missing until the dike arrives.

## To verify before citing

- The field-strength points in step 6 (`FIELD` in `src/ui.js`) are the Apollo values in Table S1 of Cai et al. (2025, the Chang'e-5 paper), which lists each with its original study. 15498, 15015 and 15465 were checked against Mighani et al. (2020). [10049 is plotted at 3.56 Ga following Weiss & Tikoo (2014); Cai's table prints 3.336 Ga, which looks like a slip. Chang'e-6 (2.8 Ga, 5-21 µT) is from Cai et al. (2024) and has not been re-checked against the paper.]
- [Citron et al. give the ~20 km melt thickness as an even spread over the basin floor, and note it depends on how melt is treated. Their supplement (Table S2) has the per-run basin sizes; not yet used.]
- [The "mare-shaped" supply curve in step 5 is sketched after Pasckert et al. (2018), not digitised.]

## Sources

Potter et al. 2012 (Icarus); Hurwitz & Kring 2014 (JGR Planets); Pasckert et al. 2018 (Icarus); Hemingway & Tikoo 2018 (JGR Planets); Jones et al. 2022 (Science Advances); Liang et al. 2024 (JGR Planets); Citron et al. 2024 (GRL); Weiss & Tikoo 2014 (Science); Mighani et al. 2020 (Science Advances); Cai et al. 2024 (Nature); Cai et al. 2025 (Science Advances); Katz et al. 2003 (G-cubed) for mantle melting.
