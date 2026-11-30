// Join the two halves written by run.js into pools.json. Runs that never finish within 3,000 million years are stored as 3000.
const fs = require('fs'), a = require('./ens_a.json').concat(require('./ens_b.json'));
for (const r of a) for (const k of [15, 16, 17]) if (r[k] === null || !(r[k] < 3000)) r[k] = 3000;
fs.writeFileSync(__dirname + '/pools.json', JSON.stringify(a)); console.log(a.length, 'pools');
