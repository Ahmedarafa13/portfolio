// Node version of make-bundle.py: copies data/*.json into data/bundle.js (needed only for the double-click preview).
// Run: node tools/make-bundle.mjs
import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
const d = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data');
const b = {};
for (const n of ['site','en','ar','projects','logos','industries']) b[n] = JSON.parse(fs.readFileSync(path.join(d, n + '.json'), 'utf8'));
fs.writeFileSync(path.join(d, 'bundle.js'), 'window.__SITE_DATA__=' + JSON.stringify(b) + ';\n');
console.log('wrote data/bundle.js');
