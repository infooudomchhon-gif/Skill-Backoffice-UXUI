// Opens every page of a finished back office, as every role, in every language, light and dark, at seven screen sizes.
//   node check.mjs <folder> [--out shots]
// It works on a copy with sample data, so a connected back office is checked too and your server is never touched.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { samples } from './lib/app.mjs';
import { open } from './lib/browser.mjs';
import { config, create, problems, stillSample } from './make-backoffice.mjs';

const [where, ...rest] = process.argv.slice(2), here = dirname(fileURLToPath(import.meta.url));
if (!where || !existsSync(join(where, 'dist', 'index.html'))) { console.error('Use:  node check.mjs <folder with backoffice.json and dist> [--out shots]\nBuild it first with make-backoffice.mjs.'); process.exit(1); }
const out = rest[0] === '--out' && rest[1] ? resolve(rest[1]) : '', folder = resolve(where), real = JSON.parse(readFileSync(join(folder, 'backoffice.json'), 'utf8')), found = new Map(), short = new Set(); let views = 0;
// The same thing at another width is one problem, told once with the first place.
const tell = (what, at) => { const key = `${at.split(' ')[0]} ${what.replace(/-?\d+/g, '#')}`, x = found.get(key); x ? x.n++ : found.set(key, { what, at, n: 1 }); };

/* ---------- a copy that shows sample data ---------- */
const tmp = mkdtempSync(join(tmpdir(), 'backoffice-look-')), dist = join(tmp, 'dist'); cpSync(join(folder, 'dist'), dist, { recursive: true });
const plain = create({ trade: 'shop' }).sample, j = { ...real, api: '', sample: { ...plain, ...real.sample } };
if (!real.sample?.records?.length) j.sample.records = Array.from({ length: 14 }, (_, i) => [[`${real.words.one[0]} ${i + 1}`, `${real.words.one[1]} ${i + 1}`], i % real.categories.length, 12 + i * 7, i * 3, i % real.statuses.length]);
problems(j).forEach((x) => tell(`backoffice.json: ${x}`, 'build'));
writeFileSync(join(dist, 'js/config.js'), config(j));
const url = pathToFileURL(join(dist, 'index.html')).href, probe = readFileSync(join(here, 'lib', 'probe.js'), 'utf8').replace(/^const /gm, 'var ');

/* ---------- looking ---------- */
const PAGES = `['dashboard','login',...NAV().flatMap(g=>g[1]).map(x=>x[0]),'detail','form','import','charts','invoice','newbill'].filter((r,i,a)=>a.indexOf(r)===i&&(r==='login'||allowed(r)))`;
const SHOW = `const show=(lang,role,r,mode)=>{closeAll();dirty=false;drawer=false;Object.assign(S,{lang,role,mode,motion:'off'});D.me=STANDS[role];A={...fresh(),id:D.rows[0]?.id,route:r};if(r==='invoice')A.bill=D.bills.find(inside)?.id;render()};`;
async function look(sizes, contrast) {
    const p = await open(url); await p.run(`const s=document.createElement('script');s.textContent=${JSON.stringify(probe)};document.head.append(s)`);
    for (const [w, h] of sizes) {
        await p.size(w, h, w < 721);
        for (const [at, what] of await p.run(`${SHOW}const out=[];for(const lang of BO.langs)for(const role of ROLES().map(x=>x[0]))for(const r of (S.role=role,D.me=STANDS[role],${PAGES}))for(const mode of ${contrast ? "['light','dark']" : "['light']"}){
            const at=[r,role,lang,innerWidth+'x'+innerHeight,mode].join(' ');let list=[];
            try{show(lang,role,r,mode);await document.fonts.ready;list=${contrast ? "probeContrast().map(x=>'hard to read: '+x)" : 'probeLayout()'};
              const bad=document.body.innerText.match(/.{0,30}(NaN|undefined|Infinity|\\[object).{0,20}/);if(bad)list.push('broken text: '+bad[0].trim());
              for(const b of document.querySelectorAll('[data-act]')){if(b.dataset.act&&!ACTS[b.dataset.act])list.push('a button does nothing: '+b.dataset.act);if(b.dataset.act==='go'&&!allowed(b.dataset.arg||'dashboard'))list.push('a button leads to a closed page: '+b.dataset.arg)}
              for(const i of document.images){await i.decode().catch(()=>list.push('broken picture: '+i.getAttribute('src')))}
              if(!document.querySelector('h1'))list.push('no title on the page')}catch(e){list.push('stops working: '+e.message)}
            out.push([at,null],...list.map(x=>[at,x]))}return out`)) { if (!what) views++; else if (what.startsWith('cut ')) short.add(what.slice(4)); else tell(what, at); }
    }
    p.errors.forEach((e) => tell(`script error: ${e.slice(0, 200)}`, 'console')); p.asked.filter((u) => /^https?:/.test(u)).forEach((u) => tell(`asks another site: ${u}`, 'network'));
    if (out && contrast) { mkdirSync(out, { recursive: true }); for (const [w, h] of [[1440, 900], [390, 844]]) { await p.size(w, h, w < 721); for (const r of await p.run(`S.role='owner';D.me=STANDS.owner;return ${PAGES}`)) { await p.run(`${SHOW}show(BO.langs[0],'owner',${JSON.stringify(r)},${JSON.stringify(j.choices.mode === 'dark' ? 'dark' : 'light')});scrollTo(0,0);await document.fonts.ready;await new Promise(r=>setTimeout(r,60))`); await p.shot(join(out, `${r}-${w}.png`), true); } } }
    await p.close();
}
await Promise.all([look([[1440, 900]], true), look([[320, 640], [390, 844], [844, 390]]), look([[768, 1024], [1024, 768], [1440, 900], [1920, 1080]])]);
try { rmSync(tmp, { recursive: true, force: true }); } catch {} // the copy made above

/* ---------- the answer ---------- */
console.log(`${views} views opened.`);
if (short.size) console.log(`Shortened with … where the place is narrow (fine for a long name): ${[...short].slice(0, 5).join(', ')}${short.size > 5 ? ` and ${short.size - 5} more` : ''}`);
const left = stillSample(real); console.log(left.length ? `Still sample: ${left.join(', ')}` : 'Nothing is left from the sample.'); if (!real.api) console.log('Not connected yet: nothing is saved.');
if (out) console.log(`Pictures: ${out}. Look at them yourself, this script cannot judge taste.`);
const list = [...found.values()], first = list.filter((x) => !x.what.startsWith('outside ')), edges = list.filter((x) => x.what.startsWith('outside '));
const line = (x) => `  ${x.what}   (${x.at}${x.n > 1 ? `, and ${x.n - 1} more views` : ''})`;
console.log(list.length ? `\n${list.length} PROBLEMS, the first place of each:\n${[...first.slice(0, 40), ...edges.slice(0, 8)].map(line).join('\n')}${first.length > 40 || edges.length > 8 ? '\n  … repair these first, the others often go with them.' : ''}` : '\nNo problems found.');
process.exit(found.size ? 1 : 0);
