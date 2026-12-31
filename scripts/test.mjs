// After a change to the skill itself.
//   node test.mjs            choices, builder and every business, a few seconds
//   node test.mjs --use      the same, and uses every page in Chrome or Edge (about two minutes)
//   node test.mjs --look     every style in every colour, light and dark, at six screen sizes (a few minutes)
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { alone } from './build-preview.mjs';
import { JS, choices, read, samples } from './lib/app.mjs';
import { open } from './lib/browser.mjs';
import { PARTS as USES, use } from './lib/use.mjs';
import { brandCss, build, config, contrast, create, problems, readChoices } from './make-backoffice.mjs';

const want = process.argv.slice(2), only = want.find((x) => !x.startsWith('--')), tmp = mkdtempSync(join(tmpdir(), 'backoffice-test-')), here = dirname(fileURLToPath(import.meta.url));
let ok = 0; const bad = [], is = (name, v) => (v ? ok++ : bad.push(name)), say = (t) => console.log(t);
const { T, PARTS, WORDS, SETS } = choices(), S = samples(), whole = join(tmp, 'app.html');
writeFileSync(whole, alone());
const url = pathToFileURL(whole).href, probe = readFileSync(join(here, 'lib', 'probe.js'), 'utf8').replace(/^const /gm, 'var ');

/* ---------- choices and builder ---------- */
const copied = (c) => `Back office. Business: ${T.trade[1][c.trade][0]} · Look: ${T.look[1][c.look][0]} · Colour: ${T.tone[1][c.tone][0]} · ${T.mode[1][c.mode][0]} · Font: ${T.font[1][c.font][0]} · Animation: ${T.motion[1][c.motion][0]}\n` + Object.entries(PARTS).map(([k, p]) => `${p[1]}: ${c[k]} (${WORDS[k][c[k] - 1][0]})`).join(' · ');
SETS.forEach(([n, c]) => is(`copied choices of ${n[0]} are read back`, JSON.stringify(Object.entries(readChoices(copied(c))).sort()) === JSON.stringify(Object.entries(c).sort())));
is('no name is used twice', (() => { const names = ['samples', ...JS].flatMap((f) => [...read(`js/${f}.js`).matchAll(/^(?:async )?(?:function|const|let) (\w+)/gm)].map((m) => m[1])); return new Set(names).size === names.length; })());
let told = false; try { readChoices('Look: Nothing'); } catch { told = true; } is('an unknown choice is refused', told);
for (const [key, t] of Object.entries(S.TRADES)) {
    const j = create({ trade: key }), found = problems(j); is(`${key} is right: ${found[0] ?? ''}`, !found.length);
    is(`${key}: every text has two languages`, !JSON.stringify({ ...t, unit: 'x' }).includes('""') && t.rows.every((r) => r[0].length === 2 && /[\u1780-\u17ff]/.test(r[0][1])));
}
for (const [what, change] of Object.entries({ 'five categories': (j) => j.categories.push(...j.categories), 'an unknown icon': (j) => (j.words.icon = 'rocket'), 'too few rights': (j) => j.rights.staff.pop(), 'a wrong colour': (j) => (j.choices.tone = 'pink'), 'an unknown page': (j) => j.pages.push('stock'), 'one language in a pair': (j) => (j.words.one = ['dish']), 'a record without category': (j) => (j.sample.records[0][1] = 9) })) { const j = create({}); change(j); is(`${what} is noticed`, problems(j).length > 0); }
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
for (const c of ['#1a5fb4', '#ffcc00', '#00aaff', '#ff6600', '#111111', '#e91e63', '#8bc34a', '#777777', '#ffffff']) { const v = Object.fromEntries([...brandCss(c).css.matchAll(/--([\w-]+): (#[0-9a-f]{6})/g)].slice(0, 5).map((m) => [m[1], rgb(m[2])])); is(`${c} can be read`, contrast(v.brand, v.on) >= 4.5 && contrast(v.ink, v.soft) >= 4.5 && contrast(v.ink, [255, 255, 255]) >= 4.5); }
const site = join(tmp, 'site'), write = (j) => { mkdirSync(site, { recursive: true }); writeFileSync(join(site, 'backoffice.json'), JSON.stringify(j)); };
write(create({ trade: 'shop' })); let r = build(site); is('sample is reported', r.sample.length > 4);
writeFileSync(join(site, 'dist/js/pages.js'), readFileSync(join(site, 'dist/js/pages.js'), 'utf8') + '\n// mine\n'); writeFileSync(join(site, 'dist/js/custom.js'), '// my page\n'); r = build(site);
is('work done by hand stays', r.kept.join() === 'js/pages.js' && readFileSync(join(site, 'dist/js/pages.js'), 'utf8').endsWith('// mine\n') && readFileSync(join(site, 'dist/js/custom.js'), 'utf8') === '// my page\n');
r = build(site); is('and still stays the next time', r.kept.join() === 'js/pages.js');
is('a connected back office ships no sample', !config({ ...create({ trade: 'clinic' }), api: '/api' }).match(/Sok Dara|Meas Sokha|012 000/));
say(`builder: ${ok} ok, failed: ${bad.join('; ') || 'none'}`);

/* ---------- used in a browser ---------- */
const report = (x) => { ok += x.ok; bad.push(...x.bad, ...x.errors.map((e) => `error: ${e.slice(0, 160)}`)); say(`${x.part}: ${x.ok} ok, failed: ${[...x.bad, ...x.errors.slice(0, 2)].join('; ') || 'none'}`); };
// Finished back offices of many shapes: fewer pages, one language, one branch, other money, two roles.
async function shapes() {
    const p = await open('about:blank'), out = { part: 'finished', ok: 0, bad: [], errors: p.errors }, all = ['board', 'schedule', 'invoices', 'requests', 'reports', 'import', 'staff', 'activity', 'charts'];
    const list = [...all.map((x) => [`without ${x}`, { pages: all.filter((y) => y !== x && !(x === 'reports' && y === 'charts')) }]), ['smallest', { pages: [], langs: ['en'], branches: 1, trade: 'service' }], ['Khmer only', { langs: ['km'], branches: 2, trade: 'school', set: 4 }], ['one branch', { branches: 1, trade: 'clinic', set: 3 }], ...Object.keys(S.TRADES).map((trade, i) => [`every page, ${trade}`, { trade, set: i + 1, pages: all }]),
        ['riel, two roles, two categories, own colour', { trade: 'shop', set: 2 }, (j) => { j.currency = { code: 'KHR', sign: '៛', decimals: 0, after: true }; j.tax = 0; j.roles = j.roles.slice(0, 2); for (const k in j.rights) j.rights[k] = [1]; j.categories = j.categories.slice(0, 2); j.sample.records = j.sample.records.map((x) => [x[0], x[1] % 2, x[2] * 4000, x[3], x[4]]).slice(0, 5); j.sample.team = j.sample.team.slice(0, 3); j.choices.tone = '#ffcc00'; }]];
    for (const [name, o, change] of list) {
        const dir = join(tmp, name.replace(/\W+/g, '-')), j = create(o); change?.(j); mkdirSync(dir); writeFileSync(join(dir, 'backoffice.json'), JSON.stringify(j)); build(dir);
        p.asked.length = 0; await p.visit(pathToFileURL(join(dir, 'dist/index.html')).href);
        const found = await p.run(`const out=[];for(const lang of BO.langs)for(const role of ROLES().map(x=>x[0]))for(const r of ['dashboard','login',...NAV().flatMap(g=>g[1]).map(x=>x[0]),'detail','form','import','charts','invoice','newbill']){S.lang=lang;S.role=role;D.me=STANDS[role];A={...fresh(),id:1,route:r};if(r!=='login'&&!allowed(r))continue;if(r==='invoice')A.bill=D.bills.find(inside)?.id;for(const dash of r==='dashboard'?[1,2,3]:[S.dash]){S.dash=dash;render();const w=document.body.innerText;if(/NaN|undefined|null|Infinity|\\[object/.test(w))out.push(r+' '+role+' '+lang+': bad text '+w.match(/.{0,30}(NaN|undefined|null|Infinity|\\[object).{0,20}/)[0]);for(const b of document.querySelectorAll('[data-act]')){if(!ACTS[b.dataset.act])out.push(r+': '+b.dataset.act+' does nothing');if(b.dataset.act==='go'&&!allowed(b.dataset.arg||'dashboard'))out.push(r+' '+role+': leads to closed page '+b.dataset.arg);}if(lang==='km'&&BO.langs.length===1&&document.querySelector('[data-act=lang]'))out.push('language button with one language')}}return out`);
        const away = p.asked.filter((u) => /^https?:/.test(u)); found.push(...away.map((u) => `asks another site: ${u}`)); found.length ? out.bad.push(`${name}: ${[...new Set(found)].slice(0, 4).join(', ')}`) : out.ok++;
    }
    // The first day of a new business: signed in, and nothing has been written down yet.
    for (const me of [0, 1]) { const found = await p.run(`D=fromServer({me:${me},team:[{id:0,name:['A','A'],role:0,branch:null,on:true},{id:1,name:['B','B'],role:1,branch:null,on:true}]});const out=[];for(const r of [...NAV().flatMap(g=>g[1]).map(x=>x[0]),'charts','newbill','import','form'])for(const v of [1,2,3]){if(!allowed(r))continue;Object.assign(S,{dash:v,list:v,chart:v,share:v,days:v});A={...fresh(),route:r};S.role=kindOf(me());render(true);if(/NaN|undefined|null|Infinity/.test(document.body.innerHTML))out.push(r+v+' '+document.body.innerHTML.match(/.{0,60}(NaN|undefined|null|Infinity).{0,40}/)[0])}return out`); found.length ? out.bad.push(`empty: ${found.slice(0, 3).join(' | ')}`) : out.ok++; }
    // Address, Back, reload and what belongs to the device.
    const J = async (name, code) => ((await p.run(`const wait=(ms)=>new Promise(r=>setTimeout(r,ms));${code}`)) ? out.ok++ : out.bad.push(name)), wide = pathToFileURL(join(tmp, 'every-page-restaurant/dist/index.html')).href;
    await p.visit('about:blank'); await p.visit(wide);
    await J('the address follows', `go('list');go('detail',{id:3});await wait(700);return location.hash==='#/detail/3'&&document.title.includes('Lotus')`); await J('Back goes back', `history.back();await wait(500);const a=A.route==='list';history.back();await wait(500);return a&&A.route==='dashboard'`);
    await J('unsaved work holds Back', `go('settings',{set:'general'});await wait(200);const f=$('[name=phone]');f.value='1';f.dispatchEvent(new Event('input',{bubbles:true}));history.back();await wait(400);const a=A.route==='settings'&&!!$('.ask')&&location.hash==='#/settings/general';dirty=false;shut();return a`);
    await J('set dark', `ACTS.mode('dark');go('invoice',{bill:4});await wait(200);return true`); await p.visit('about:blank'); await p.visit(`${wide}#/invoice/4`); await J('a link opens its page, the device remembers dark', `return A.route==='invoice'&&A.bill===4&&S.mode==='dark'&&!!$('.paper')&&document.body.textContent.includes('Nothing you do here is saved')`);
    // The example in references/edit.md does what it says.
    const own = join(tmp, 'every-page-restaurant/dist'); writeFileSync(join(own, 'js/custom.js'), readFileSync(join(here, '../references/edit.md'), 'utf8').match(/```js\n([\s\S]*?)```/)[1]); await p.visit('about:blank'); await p.visit(`${pathToFileURL(join(own, 'index.html')).href}#/suppliers`);
    await J('the own page of the guide', `const a=A.route==='suppliers'&&!!$('[data-act=go][data-arg=suppliers]')&&document.body.textContent.includes('Mekong Goods');$('[data-act=addsupplier]').click();await wait(100);return a&&document.body.textContent.includes('New supplier')`);
    await p.close(); return out;
}
if (want.includes('--use')) { if (!only || only === 'finished') report(await shapes()); const parts = USES.filter((x) => !only || x === only); for (let i = 0; i < parts.length; i += 3) (await Promise.all(parts.slice(i, i + 3).map((x) => use(x, url)))).forEach(report); }

/* ---------- looked at ---------- */
const R = ['dashboard', 'list', 'detail', 'form', 'reports', 'charts', 'schedule', 'staff', 'settings', 'activity', 'login', 'board', 'invoices', 'invoice', 'newbill', 'requests', 'import'], TRADE = Object.keys(S.TRADES);
const after = (x, v) => (x === 'invoice' ? `A.bill=D.bills.filter(inside)[${(v % 2) * 2}].id;render();` : x === 'requests' && v === 3 ? "A.ask='';render();" : x === 'import' && v > 1 ? `readText(sampleFile(),'s.csv');${v === 3 ? 'saveImport();' : ''}` : x === 'import' ? "complain('Some words about what went wrong with this file');" : '');
async function looked(name, work) { const p = await open(url), seen = new Map(); let n = 0; await p.run(`const s=document.createElement('script');s.textContent=${JSON.stringify(probe)};document.head.append(s);window.__probe=s.textContent;`); await work(p, async (st, route, v, how, tag) => { n++; for (const x of await p.run(`put(${JSON.stringify(st)},'${route}');${after(route, v)}await document.fonts.ready;return ${how}()`)) seen.set(x, [...(seen.get(x) ?? []), tag]); }); const list = [...seen], out = { part: `${name} (${n} views)`, ok: n, bad: list.filter(([x]) => !x.startsWith('cut ')).map(([x, t]) => `${x} at ${t[0]}`), errors: [...p.errors] }, cut = list.length - out.bad.length; if (cut) say(`${name}: ${cut} long names are shortened with …: ${list.filter(([x]) => x.startsWith('cut ')).slice(0, 4).map(([x]) => x).join(', ')}`); await p.close(); return out; }
const contrastOf = (look) => looked(`colours of ${look}`, async (p, see) => { for (const tone of Object.keys(T.tone[1])) for (const mode of ['light', 'dark']) for (const nav of [1, 2, 3, 4, 5]) for (const x of nav === 1 ? R : ['list']) { const k = tone.length, v = 1 + ((k + (mode === 'dark')) % 3); await see({ look, tone, mode, nav, dash: 1 + (nav % 3), login: 1 + (k % 3), chart: 1 + (k % 4), share: 1 + ((k + (mode === 'dark')) % 4), days: 1 + (k % 3), board: 1 + (k % 2), invoice: 1 + (k % 3), role: x === 'dashboard' ? ['owner', 'manager', 'staff'][k % 3] : x === 'invoices' ? 'manager' : 'owner' }, x, v, 'probeContrast', `${tone}/${mode}/nav${nav}/${x}`); } });
const sizeOf = ([w, h]) => looked(`${w}x${h}`, async (p, see) => { await p.size(w, h, w < 721); for (const lang of ['en', 'km']) for (const [i, look] of Object.keys(T.look[1]).entries()) for (const v of [1, 2, 3]) for (const x of R) { const st = { lang, look, trade: TRADE[(i + v + R.indexOf(x)) % TRADE.length], font: ['clear', 'friendly', 'paper'][(i + v) % 3], nav: ((i + v) % 5) + 1, phone: (v % 2) + 1, dash: v, list: v, login: v, chart: ((i + v) % 4) + 1, share: ((i + v + (lang === 'km')) % 4) + 1, days: v, board: (v % 2) + 1, invoice: v, role: ['staff', 'settings', 'activity', 'import', 'newbill', 'invoice'].includes(x) ? 'owner' : ['owner', 'manager', 'staff'][(i + v + (lang === 'km')) % 3], a: { staff: v === 2 ? 'rights' : 'people', set: ['general', 'notices', 'looks'][v - 1], table: v === 3 && i % 2 > 0, period: ['7d', '28d', '12w', '12m'][(i + v) % 4], pinWho: i % 2 ? 1 : null } }; await see(st, x, v, 'probeLayout', `${lang}/${look}/${v}/${x}/nav${st.nav}/${st.trade}`); } });
if (want.includes('--look')) { const jobs = [...Object.keys(T.look[1]).map((l) => [l, () => contrastOf(l)]), ...[[320, 640], [360, 740], [844, 390], [834, 1112], [1024, 768], [1440, 900]].map((s) => [s.join('x'), () => sizeOf(s)])].filter(([n]) => !only || n === only); for (let i = 0; i < jobs.length; i += 2) (await Promise.all(jobs.slice(i, i + 2).map((j) => j[1]()))).forEach(report); }

rmSync(tmp, { recursive: true, force: true }); // the folder made at the top
say(bad.length ? `\n${bad.length} FAILED` : `\nAll ${ok} checks passed.`);
process.exit(bad.length ? 1 : 0);
