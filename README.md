# melt-sheet-clocks

An interactive cooling model. Working draft, shared with coauthors for discussion. Not peer reviewed; please do not cite.

**Open it here: https://nrflagg.github.io/melt-sheet-clocks/**

Or download `index.html` and open it in a browser. It is one self-contained file: no server, no install.

## What is here

| Path | What it is |
|---|---|
| `index.html` | The page, assembled. |
| `src/model.js` | The model: a 1-D column that conserves heat. Runs in a browser and in Node. |
| `src/ui.js`, `src/page_top.html` | Page logic, markup and styles. |
| `ensemble/run.js` | Runs many cases with settings drawn from wide ranges (listed at the top of the file). |
| `ensemble/pools.json` | The 3,000 cases used in step 6 of the page. Column order is in `run.js`. |
| `build.sh` | Rebuilds `index.html` from the parts. |

To reproduce the 3,000 cases (about 7 minutes on two cores):

```
cd ensemble
node run.js 6101 1500 a & node run.js 6202 1500 b & wait
node merge.js
cd .. && ./build.sh
```

Assumptions, sources, known rough edges and open questions are in the notes at the bottom of the page.
