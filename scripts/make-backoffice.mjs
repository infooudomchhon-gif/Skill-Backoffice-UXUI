// Choices and facts in, a working back office out.
//   node make-backoffice.mjs new <folder> [--choices "<text of Copy my choices>"] [--set 1-6] [--trade shop] [--name "…"] [--langs en,km] [--pages board,invoices] [--branches 1]
//   node make-backoffice.mjs build <folder>
//   node make-backoffice.mjs php <folder>       adds the small PHP server and connects the pages to it
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { APP, SKILL, CSS, JS, choices, fonts, icons, read, samples } from './lib/app.mjs';

const ALWAYS = ['dashboard', 'list', 'settings'], MORE = ['board', 'schedule', 'invoices', 'requests', 'reports', 'charts', 'import', 'staff', 'activity'], RIGHTS = ['reports', 'records', 'remove', 'plan', 'settings', 'staff', 'approve', 'invoices'];
const LOOKS = ['look', 'tone', 'mode', 'font', 'motion'], stop = (text) => { throw Object.assign(new Error(text), { told: true }); };
const one = (list) => list.join(', ');

/* ---------- new ---------- */
// "Look: Band · Colour: Ocean · Light · … Menu: 4 (Across the top)": the text the preview copies.
export function readChoices(text) {
    const { T, PARTS } = choices(), out = {}, parts = text.replace(/^\s*Back office\.\s*/i, '').split(/[·\n]/).map((x) => x.trim()).filter(Boolean), unknown = [];
    const find = (k, word) => Object.keys(T[k][1]).find((v) => T[k][1][v][0].toLowerCase() === word.toLowerCase() || v === word.toLowerCase());
    for (const p of parts) {
        const [label, value] = p.split(/:\s*/), part = Object.keys(PARTS).find((k) => PARTS[k][1].toLowerCase() === label.toLowerCase()), group = ['trade', ...LOOKS].find((k) => T[k]?.[0]?.[0].toLowerCase() === label.toLowerCase());
        if (part && parseInt(value, 10) >= 1 && parseInt(value, 10) <= PARTS[part][0]) out[part] = parseInt(value, 10);
        else if (group && find(group, value ?? '')) out[group] = find(group, value);
        else if (value === undefined && find('mode', label)) out.mode = find('mode', label);
        else unknown.push(p);
    }
    if (unknown.length) stop(`These choices were not understood: ${one(unknown)}`);
    return out;
}
export function create({ choices: text, set = 1, trade, name, langs = ['en', 'km'], pages = MORE.filter((p) => p !== 'charts'), branches }) {
    const S = samples(), { SETS } = choices(), base = SETS[set - 1]?.[1] ?? stop(`--set is a number from 1 to ${SETS.length}`);
    const { trade: own, ...look } = { ...base, ...(text && readChoices(text)) }, key = trade ?? own, t = S.TRADES[key] ?? stop(`--trade is one of: ${one(Object.keys(S.TRADES))}`);
    const wrong = pages.filter((p) => ![...ALWAYS, ...MORE].includes(p));
    if (wrong.length) stop(`Unknown pages: ${one(wrong)}. Choose from: ${one(MORE)}. (${one(ALWAYS)} are always there.)`);
    return {
        choices: look, langs, pages: [...ALWAYS, ...MORE.filter((p) => pages.includes(p))], api: '', logo: '', currency: S.BO.currency, tax: S.BO.tax, bill: S.BO.bill,
        info: { name: name ? [name, name] : t.name, phone: '012 000 000', address: ['Street 1, Phnom Penh', 'ផ្លូវលេខ 1 ភ្នំពេញ'], mail: 'hello@example.com', start: '08:00', end: '21:00' },
        branches: S.BRANCHES.slice(0, branches ?? 3), roles: t.roles, rights: Object.fromEntries(RIGHTS.map((r, i) => [r, S.CAN[i].slice(1)])),
        words: { icon: t.icon, people: !!t.people, many: t.many, one: t.one, code: t.code, category: t.cat, amount: t.amount, number: t.num, unit: t.unit, watch: t.watch, watchText: t.watchText, income: t.income, count: t.count, average: t.avg, history: t.hist },
        categories: t.cats, statuses: t.status, invoiceLines: t.lines,
        sample: { trade: key, team: S.TEAM, records: t.rows, more: t.more, customers: S.PEOPLE, tasks: [...t.jobs, ...S.JOBS], income: { day: t.base, each: t.ticket, share: t.share, week: t.week }, small: !!t.few },
    };
}

/* ---------- colours of the client ---------- */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), hex = (c) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`, mix = (a, b, p) => a.map((v, i) => v * p + b[i] * (1 - p));
const light = (c) => { const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
export const contrast = (a, b) => { const [x, y] = [light(a), light(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const WHITE = [255, 255, 255], BLACK = [0, 0, 0];
const until = (c, to, ok) => { for (let p = 1; p > 0; p -= 0.02) { const x = mix(c, to, p); if (ok(x)) return x; } return to; };
export function brandCss(value) {
    const own = rgb(value), pale = contrast(own, WHITE) < 3, notes = [];
    // A pale brand colour keeps its place and gets dark letters. Any other one gets white letters, a little darker when it has to be.
    const brand = pale ? own : until(own, BLACK, (x) => contrast(x, WHITE) >= 4.6), on = pale ? [24, 20, 16] : WHITE;
    if (hex(brand) !== value.toLowerCase()) notes.push(`${value} is made a little darker on buttons (${hex(brand)}), or white letters on it would be hard to read.`);
    const soft = mix(own, WHITE, 0.13), ink = until(own, BLACK, (x) => contrast(x, soft) >= 5 && contrast(x, [238, 238, 238]) >= 5), deep = pale ? mix(brand, BLACK, 0.9) : mix(brand, BLACK, 0.84);
    const night = pale ? own : until(mix(brand, WHITE, 0.94), BLACK, (x) => contrast(x, WHITE) >= 4.6), inkNight = until(own, WHITE, (x) => contrast(x, mix(own, [32, 30, 32], 0.32)) >= 5 && contrast(x, [58, 58, 62]) >= 5);
    return { notes, css: `/* The colour of the business, made from ${value}. */\n[data-tone='own'] { --brand: ${hex(brand)}; --brand-2: ${hex(deep)}; --ink: ${hex(ink)}; --soft: ${hex(soft)}; --on: ${hex(on)}; }\n[data-mode='dark'][data-tone='own'] { --brand: ${hex(night)}; --brand-2: ${hex(mix(night, pale ? BLACK : WHITE, 0.92))}; --ink: ${hex(inkNight)}; --soft: color-mix(in oklab, var(--brand) 32%, var(--sf)); }\n` };
}

/* ---------- checking what somebody typed ---------- */
export function problems(j) {
    const out = [], { T, PARTS } = choices(), I = icons(), pair = (v, where) => { if (!Array.isArray(v) || v.length < 2 || v.slice(0, 2).some((x) => typeof x !== 'string')) out.push(`${where} must be ["English", "Khmer"]`); };
    const icon = (v, where) => { if (!I.includes(v)) out.push(`${where}: there is no icon "${v}". Icons: ${one(I)}`); }, between = (list, a, b, where) => { if (!Array.isArray(list) || list.length < a || list.length > b) out.push(`${where}: ${a} to ${b} of them, please`); };
    for (const k of LOOKS) if (!T[k][1][j.choices?.[k]] && !(k === 'tone' && /^#[0-9a-f]{6}$/i.test(j.choices?.tone))) out.push(`choices.${k} is one of: ${one(Object.keys(T[k][1]))}${k === 'tone' ? ', or your own colour such as "#1a5fb4"' : ''}`);
    for (const [k, [n]] of Object.entries(PARTS)) if (!(Number.isInteger(j.choices?.[k]) && j.choices[k] >= 1 && j.choices[k] <= n)) out.push(`choices.${k} is a number from 1 to ${n}`);
    if (!j.langs?.length || j.langs.some((l) => !['en', 'km'].includes(l))) out.push('langs holds "en", "km" or both');
    for (const p of ALWAYS) if (!j.pages?.includes(p)) out.push(`pages must hold "${p}"`);
    for (const p of j.pages ?? []) if (![...ALWAYS, ...MORE].includes(p)) out.push(`pages: "${p}" is not one of ${one([...ALWAYS, ...MORE])}. A page of your own is added in js/custom.js`);
    if (j.pages?.includes('charts') && !j.pages.includes('reports')) out.push('pages: "charts" needs "reports"');
    between(j.branches, 1, 12, 'branches'); between(j.roles, 2, 6, 'roles'); between(j.categories, 2, 4, 'categories (the charts have four colours; put the rest together in one)'); between(j.statuses, 2, 5, 'statuses');
    j.branches?.forEach((b, i) => pair(b, `branches[${i}]`)); j.roles?.forEach((b, i) => pair(b, `roles[${i}]`));
    j.categories?.forEach((c, i) => { pair(c, `categories[${i}]`); icon(c[2], `categories[${i}]`); });
    j.statuses?.forEach((c, i) => { pair(c, `statuses[${i}]`); if (!['ok', 'warn', 'bad', 'info', 'off'].includes(c[2])) out.push(`statuses[${i}] ends with ok, warn, bad, info or off`); });
    for (const k of ['many', 'one', 'category', 'amount', 'number', 'income', 'count', 'average', 'history']) pair(j.words?.[k], `words.${k}`);
    pair(j.info?.name, 'info.name'); pair(j.info?.address, 'info.address'); icon(j.words?.icon, 'words.icon');
    if (!(j.words?.watch >= 0 && j.words.watch < (j.statuses?.length ?? 0))) out.push('words.watch is the place of the status that needs attention, counted from 0');
    for (const r of RIGHTS) if (j.rights?.[r]?.length !== j.roles?.length - 1) out.push(`rights.${r} needs one 0 or 1 for every role after the owner (${j.roles?.length - 1})`);
    if (![0, 2].includes(j.currency?.decimals)) out.push('currency.decimals is 2 (dollar) or 0 (riel)');
    if (!(j.tax >= 0 && j.tax <= 100)) out.push('tax is a percentage, 0 for none');
    if (!j.api) { j.sample?.records?.forEach((r, i) => { if (!Array.isArray(r[0]) || !(r[1] >= 0 && r[1] < j.categories?.length) || !(r[4] >= 0 && r[4] < j.statuses?.length) || typeof r[2] !== 'number' || typeof r[3] !== 'number') out.push(`sample.records[${i}] is [["English", "Khmer"], category from 0, amount, number, status from 0]`); }); if (!j.sample?.records?.length || !j.sample?.team?.length || !j.sample?.customers?.length) out.push('sample needs records, team and customers as long as "api" is empty'); }
    return out;
}
// What a client would see that is still invented.
export function stillSample(j) {
    const S = samples(), t = S.TRADES[j.sample?.trade], out = [], has = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    if (Object.values(S.TRADES).some((x) => has(x.name, j.info.name))) out.push('info.name'); for (const [k, v] of [['phone', '012 000 000'], ['mail', 'hello@example.com'], ['address', ['Street 1, Phnom Penh', 'ផ្លូវលេខ 1 ភ្នំពេញ']]]) if (has(j.info[k], v)) out.push(`info.${k}`);
    if (j.branches.length > 1 && j.branches.some((b) => S.BRANCHES.some((x) => has(x, b)))) out.push('branches');
    if (j.pages.includes('invoices') && j.invoiceLines.some((l) => t?.lines.some((x) => has(x, l)))) out.push('invoiceLines');
    if (!j.api) { const n = j.sample.records.filter((r) => t?.rows.some((x) => has(x[0], r[0]))).length; if (n) out.push(`sample.records (${n})`); if (j.sample.team.some((m) => S.TEAM.some((x) => x[0] === m[0]))) out.push('sample.team'); }
    return out;
}

/* ---------- build ---------- */
export function config(j) {
    const w = j.words, x = j.sample ?? {}, live = !!j.api, n = j.categories.length;
    let share = x.income?.share ?? []; share = share.length === n ? share : j.categories.map((_, i) => 1 / (i + 1.5)); const all = share.reduce((a, b) => a + b, 0);
    const T = { trade: ['', ''], name: j.info.name, icon: w.icon, people: w.people, few: !!x.small, many: w.many, one: w.one, code: w.code, cat: w.category, cats: j.categories, amount: w.amount, num: w.number, unit: w.unit ?? '', status: j.statuses, watch: w.watch, watchText: w.watchText, income: w.income, count: w.count, avg: w.average, hist: w.history, roles: j.roles, lines: j.invoiceLines ?? [],
        ...(live ? {} : { base: x.income?.day ?? 400, ticket: x.income?.each ?? 15, share: share.map((v) => v / all), week: x.income?.week ?? [1, 1, 1, 1, 1.1, 1.2, 0.9], jobs: x.tasks ?? [], more: x.more ?? [], rows: x.records }) };
    const BO = { langs: j.langs, pages: j.pages, api: j.api ?? '', logo: j.logo ? `img/logo${extname(j.logo)}` : '', currency: j.currency, tax: j.tax, bill: j.bill ?? 'INV-', notices: !!j.notices, info: live ? null : j.info, choices: { ...j.choices, tone: j.choices.tone.startsWith('#') ? 'own' : j.choices.tone } };
    const line = (name, v) => `const ${name} = ${JSON.stringify(v, null, name === 'TRADES' || name === 'BO' ? 2 : 0)};`;
    return `// Written from backoffice.json by make-backoffice.mjs. Change that file and build again; changes here are lost.\n${[line('BO', BO), line('BRANCHES', j.branches), line('CAN', RIGHTS.map((r) => [1, ...j.rights[r]])), line('TEAM', live ? [] : x.team), line('PEOPLE', live ? [] : x.customers), line('JOBS', []), line('TRADES', { mine: T })].join('\n')}\n`;
}
const CUSTOM = `// Your own pages and buttons. This file is loaded last and the build never touches it.
// references/edit.md of the skill explains every helper. An example:
//
// addPage({
//     route: 'suppliers', name: ['Suppliers', 'អ្នកផ្គត់ផ្គង់'], icon: 'cart', group: 1, right: 'records',
//     draw: () => \`\${head(L('Suppliers', 'អ្នកផ្គត់ផ្គង់'), '')}\${card(L('All', 'ទាំងអស់'), '<p>…</p>')}\`,
// });
`;
const hash = (v) => createHash('sha256').update(v).digest('hex').slice(0, 16);
export function build(folder, change = {}, out = join(folder, 'dist')) {
    const j = { ...JSON.parse(readFileSync(join(folder, 'backoffice.json'), 'utf8')), ...change }, bad = problems(j);
    if (bad.length) stop(`backoffice.json needs work:\n  - ${bad.join('\n  - ')}`);
    const list = join(folder, '.built.json'), old = existsSync(list) ? JSON.parse(readFileSync(list, 'utf8')) : {}, made = {}, kept = [], notes = [];
    const put = (file, text, mine = true) => {
        const to = join(out, file); mkdirSync(dirname(to), { recursive: true });
        // Somebody changed this file by hand: it stays as it is.
        if (mine && existsSync(to) && old[file] && hash(readFileSync(to)) !== old[file]) { kept.push(file); made[file] = old[file]; return readFileSync(to, 'utf8'); }
        writeFileSync(to, text); made[file] = hash(text); return text;
    };
    const own = j.choices.tone.startsWith('#') && brandCss(j.choices.tone); if (own) notes.push(...own.notes);
    const f = fonts({ name: j.choices.font, langs: j.langs, url: (x) => `../fonts/${x}` }), sheets = ['fonts', ...CSS, ...(own ? ['brand'] : []), 'custom'], codes = ['config', ...JS, 'custom'], stamp = {};
    stamp['css/fonts.css'] = put('css/fonts.css', f.css + '\n', false);
    for (const c of CSS) stamp[`css/${c}.css`] = put(`css/${c}.css`, read(`css/${c}.css`));
    if (own) stamp['css/brand.css'] = put('css/brand.css', own.css, false);
    stamp['js/config.js'] = put('js/config.js', config(j), false);
    for (const c of JS) stamp[`js/${c}.js`] = put(`js/${c}.js`, read(`js/${c}.js`));
    for (const [file, text] of [['js/custom.js', CUSTOM], ['css/custom.css', '/* Your own styles. This file is loaded last and the build never touches it. */\n']]) { const to = join(out, file); if (!existsSync(to)) { const from = join(folder, 'dist', file); writeFileSync(to, out !== join(folder, 'dist') && existsSync(from) ? readFileSync(from) : text); } stamp[file] = readFileSync(to, 'utf8'); }
    for (const x of f.files) { mkdirSync(join(out, 'fonts', dirname(x)), { recursive: true }); cpSync(join(APP, 'fonts', x), join(out, 'fonts', x)); cpSync(join(APP, 'fonts', dirname(x), 'LICENSE.txt'), join(out, 'fonts', dirname(x), 'LICENSE.txt')); }
    cpSync(join(APP, 'LICENSE-ICONS.txt'), join(out, 'LICENSE-ICONS.txt'));
    if (j.logo) { if (!existsSync(join(folder, j.logo))) stop(`logo: ${j.logo} was not found in ${folder}`); mkdirSync(join(out, 'img'), { recursive: true }); cpSync(join(folder, j.logo), join(out, 'img', `logo${extname(j.logo)}`)); }
    const v = (file) => `${file}?v=${hash(stamp[file]).slice(0, 8)}`, title = (j.langs[0] === 'km' ? j.info.name[1] : j.info.name[0]).replace(/[<&]/g, (c) => ({ '<': '&lt;', '&': '&amp;' })[c]);
    put('index.html', `<!doctype html>
<html lang="${j.langs[0]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>${title}</title>
<link rel="icon" href="${j.logo ? `img/logo${extname(j.logo)}` : 'data:,'}">
${sheets.map((s) => `<link rel="stylesheet" href="${v(`css/${s}.css`)}">`).join('\n')}
</head>
<body>
<noscript>${j.langs.includes('km') ? 'សូមបើក JavaScript។ ' : ''}Please switch on JavaScript.</noscript>
${codes.map((s) => `<script src="${v(`js/${s}.js`)}"></script>`).join('\n')}
</body>
</html>
`, false);
    if (out === join(folder, 'dist')) writeFileSync(list, JSON.stringify(made, null, 1));
    return { j, out, kept, notes, sample: stillSample(j) };
}

/* ---------- the small PHP server ---------- */
// Only dist/ is meant to be public. The server's own files stay beside it, out of reach of a browser.
export function php(folder) {
    const file = join(folder, 'backoffice.json'), text = readFileSync(file, 'utf8'), from = join(SKILL, 'assets', 'connect', 'php'), to = join(folder, 'server'), left = [];
    if (!/"api": ""/.test(text)) stop('"api" in backoffice.json is already filled in. Empty it first if you want the PHP server of this skill.');
    mkdirSync(to, { recursive: true }); mkdirSync(join(folder, 'dist'), { recursive: true });
    const put = (path, make) => (existsSync(path) ? left.push(path) : make());
    for (const f of ['api.php', 'setup.php', 'schema.sql', 'config.sample.php']) put(join(to, f), () => cpSync(join(from, f), join(to, f)));
    put(join(folder, 'dist', 'api.php'), () => writeFileSync(join(folder, 'dist', 'api.php'), "<?php\nrequire __DIR__ . '/../server/api.php';\n"));
    put(join(folder, '.gitignore'), () => writeFileSync(join(folder, '.gitignore'), 'server/config.php\n'));
    writeFileSync(file, text.replace('"api": ""', '"api": "api.php"'));
    return left;
}

/* ---------- the command line ---------- */
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) try {
    const [what, where, ...rest] = process.argv.slice(2), o = {};
    for (let i = 0; i < rest.length; i += 2) { const k = rest[i].replace(/^--/, ''); if (!['choices', 'set', 'trade', 'name', 'langs', 'pages', 'branches'].includes(k) || rest[i + 1] === undefined) stop(`Unknown or empty option: ${rest[i]}`); o[k] = ['langs', 'pages'].includes(k) ? rest[i + 1].split(',').map((x) => x.trim()).filter(Boolean) : ['set', 'branches'].includes(k) ? +rest[i + 1] : rest[i + 1]; }
    if (!['new', 'build', 'php'].includes(what) || !where) stop('Use:  new <folder> [--choices "…"] [--set 1-6] [--trade shop] [--name "…"] [--langs en,km] [--pages board,invoices] [--branches 1]\n      build <folder>\n      php <folder>');
    const folder = resolve(where);
    if (what === 'new') {
        if (existsSync(join(folder, 'backoffice.json'))) stop(`${folder} already has a backoffice.json. Change that file and run build.`);
        const j = create(o); mkdirSync(folder, { recursive: true });
        writeFileSync(join(folder, 'backoffice.json'), JSON.stringify(j, null, 2).replace(/\[\n\s+([^[\]{}]*?)\n\s+\]/g, (_, x) => `[${x.replace(/\n\s+/g, ' ')}]`).replace(/\[\n\s+(\[[^\n]*\],(?:\n\s+[^[\]{}\n]+)+)\n\s+\]/g, (_, x) => `[${x.replace(/\n\s+/g, ' ')}]`) + '\n');
    }
    if (what === 'php') { const left = php(folder); if (left.length) console.log(`Was there already, so left alone: ${one(left)}`); console.log(`Next: copy ${join(folder, 'server', 'config.sample.php')} to config.php and fill it in, then run  php server/setup.php owner <username> "<name>"  in ${folder}`); }
    const r = build(folder);
    console.log(`Built ${join(r.out, 'index.html')}`);
    console.log(`Pages: ${one(r.j.pages)}`);
    console.log(r.j.api ? `Connected to: ${r.j.api}` : 'Not connected: sample data, nothing is saved. Set "api" when the server is ready (references/connect.md).');
    r.notes.forEach((x) => console.log(`Note: ${x}`));
    if (r.kept.length) console.log(`Changed by hand, so left alone: ${one(r.kept)}`);
    console.log(r.sample.length ? `Still sample: ${one(r.sample)}` : 'Nothing is left from the sample.');
} catch (e) { if (!e.told) throw e; console.error(e.message); process.exit(1); }
