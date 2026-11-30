// Join the parts written by run.js (ens_<tag>.json) into pools.json. Runs that never finish within 3,000 million years are stored as 3000.
const fs = require('fs'); let a = [];
for (const f of fs.readdirSync(__dirname).filter(f => /^ens_.+\.json$/.test(f)).sort()) a = a.concat(require('./' + f));
for (const r of a) for (const k of [15, 16, 17]) if (r[k] === null || !(r[k] < 3000)) r[k] = 3000;
fs.writeFileSync(__dirname + '/pools.json', JSON.stringify(a)); console.log(a.length, 'pools');
