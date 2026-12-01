# melt-sheet-clocks

An interactive cooling model. Working draft, shared with coauthors for discussion. Not peer reviewed; please do not cite.

**Open it here: https://nrflagg.github.io/melt-sheet-clocks/**

Or download `index.html` and open it in a browser. It is one self-contained file: no server, no install.

## What is here

| Path | What it is |
|---|---|
| `index.html` | The page, assembled. |
| `src/model.js` | The model: a 1-D column that conserves heat. Runs in a browser and in Node. |
| `src/supply.js` | A second 1-D column, for the mantle below: when melt is made and supplied. Runs in a browser and in Node. |
| `src/reef.js` | How an ilmenite-rich layer forms in the pool, and how much iron it can make. Runs in a browser and in Node. |
| `src/ui.js`, `src/page_top.html` | Page logic, markup and styles. |
| `ensemble/run.js` | Runs many cases with settings drawn from wide ranges (listed at the top of the file). |
| `ensemble/pools.json` | The 9,000 cases used in step 6 of the page. Column order is in `run.js`. |
| `build.sh` | Rebuilds `index.html` from the parts. |

To reproduce the 9,000 cases (about 20 minutes on two cores):

```
cd ensemble
for i in 1 2 3 4 5 6; do node run.js $((9000 + i * 101)) 1500 $i & done; wait
node merge.js
cd .. && ./build.sh
```

Assumptions, sources, known rough edges and open questions are in the notes at the bottom of the page.
