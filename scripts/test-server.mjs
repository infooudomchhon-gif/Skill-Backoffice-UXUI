// Tests the small PHP server with a real database and a real browser. Needs PHP 8.1+ and MySQL or MariaDB.
//   node test-server.mjs [--php <path to php>] [--host 127.0.0.1] [--port 3306] [--user root] [--password ""] [--shots <folder>]
// It makes its own database with a random name (backoffice_test_…) and removes only that one at the end.
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { closeSync, openSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { open, sleep } from './lib/browser.mjs';
import { build, create, php as addPhp } from './make-backoffice.mjs';

const o = { php: 'php', host: '127.0.0.1', port: '3306', user: 'root', password: '', shots: '' }, args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 2) { const k = args[i].replace(/^--/, ''); if (!(k in o)) throw new Error(`Unknown option ${args[i]}`); o[k] = args[i + 1] ?? ''; }
const base = `backoffice_test_${randomBytes(4).toString('hex')}`, tmp = mkdtempSync(join(tmpdir(), 'backoffice-server-')), servers = [], bad = [], log = openSync(join(tmp, 'errors.txt'), 'a'); let ok = 0;
const is = (name, v) => (v ? ok++ : (bad.push(name), console.log(`FAILED: ${name}`)));
const sql = (code, db = base) => execFileSync(o.php, ['-r', '$p = new PDO("mysql:host=$argv[1];port=$argv[2];charset=utf8mb4" . ($argv[5] ? ";dbname=$argv[5]" : ""), $argv[3], $argv[4]); $s = $p->query(stream_get_contents(STDIN)); echo json_encode($s->columnCount() ? $s->fetchAll(PDO::FETCH_ASSOC) : []);', '--', o.host, o.port, o.user, o.password, db], { input: code, encoding: 'utf8' });
const rows = (code) => JSON.parse(sql(code));
const free = () => new Promise((r) => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => r(port)); }); });

/* ---------- a project with the server ---------- */
async function project(name, change = {}, set = 1) {
    const dir = join(tmp, name), j = { ...create({ trade: 'shop', set }), ...change }; mkdirSync(dir);
    writeFileSync(join(dir, 'backoffice.json'), JSON.stringify(j, null, 2)); addPhp(dir); build(dir);
    writeFileSync(join(dir, 'server', 'config.php'), `<?php return ${`['dsn' => 'mysql:host=${o.host};port=${o.port};dbname=${base};charset=utf8mb4', 'user' => '${o.user}', 'password' => base64_decode('${Buffer.from(o.password).toString('base64')}'), 'backoffice' => __DIR__ . '/../backoffice.json', 'timezone' => 'Asia/Phnom_Penh']`};\n`);
    const ports = []; for (let i = 0; i < 3; i++) { const port = await free(); servers.push(spawn(o.php, ['-S', `127.0.0.1:${port}`, '-t', join(dir, 'dist')], { stdio: ['ignore', 'ignore', log] })); ports.push(port); }
    await sleep(700); return { dir, ports };
}
const setup = (dir, ...a) => execFileSync(o.php, [join(dir, 'server', 'setup.php'), ...a], { encoding: 'utf8' }), secretIn = (t) => t.match(/(?:Password|PIN): (\S+)/)?.[1];
// Somebody with their own cookie.
function visitor(port) {
    let cookie = '', token = '';
    const v = { port, async call(what, body, head = {}) {
        const r = await fetch(`http://127.0.0.1:${v.port}/api.php?do=${what}`, { method: body ? 'POST' : 'GET', headers: { cookie, 'X-CSRF-TOKEN': token, ...(body && { 'Content-Type': 'application/json' }), ...head }, ...(body && { body: JSON.stringify(body) }) });
        for (const c of r.headers.getSetCookie()) cookie = c.split(';')[0]; const j = JSON.parse(await r.text()); if (j.token) token = j.token; return { status: r.status, ...j };
    }, save: (...changes) => v.call('save', { key: randomBytes(9).toString('hex'), changes }), async enter(user, pass) { await v.call('data'); return v.call('signin', { user, pass }); } };
    return v;
}
const add = (where, data, id = -1) => ({ in: where, do: 'add', id, data }), change = (where, id, data) => ({ in: where, do: 'change', id, data }), remove = (where, id) => ({ in: where, do: 'remove', id });
const day = (n) => { const d = new Date(Date.now() + 7 * 36e5 + n * 864e5); return d.toISOString().slice(0, 10); }; // the shop is in Phnom Penh

try {
    sql(`CREATE DATABASE ${base} CHARACTER SET utf8mb4`, '');
    const { dir, ports } = await project('shop'), pass = secretIn(setup(dir, 'owner', 'dara', 'Dara Owner'));
    is('setup gives a password once', pass?.length === 14);
    let again = false; try { again = /already/.test(setup(dir, 'owner', 'second', 'Second')); } catch {} is('there is only one first owner', again);

    /* ---------- signing in ---------- */
    const owner = visitor(ports[0]), first = await owner.call('data');
    is('nothing is told before signing in', first.status === 401 && !first.team && !first.rows && first.faces.length === 0 && first.info.name.length === 2);
    is('a wrong password is refused', (await owner.call('signin', { user: 'dara', pass: 'wrong wrong' })).status === 422);
    is('an unknown name gets the same answer', JSON.stringify((await owner.call('signin', { user: 'nobody', pass: 'wrong wrong' })).say) === JSON.stringify((await owner.call('signin', { user: 'dara', pass: 'wrong wrong' })).say));
    is('no token, no entry', (await owner.call('signin', { user: 'dara', pass }, { 'X-CSRF-TOKEN': 'x' })).status === 419);
    is('the right password opens', (await owner.call('signin', { user: 'dara', pass })).ok === true);
    const start = await owner.call('data'); is('the owner sees everything', start.status === 200 && start.me && ['team', 'rows', 'tasks', 'bills', 'asks', 'shifts', 'days', 'log', 'can', 'info'].every((k) => start[k]));
    is('passwords never leave the server', !/hash|\$2y/.test(JSON.stringify(start)));

    /* ---------- people ---------- */
    const make = async (who, name, role, branch, login) => { const r = await who.save(add('team', { name: [name, name], role, branch, on: true, login })); return { ...r, id: r.saved?.[0]?.id, pass: r.show?.secret }; };
    const boss = await make(owner, 'Mona', 1, 0, 'mona'), clerk = await make(owner, 'Vanna', 3, 0, 'vanna'), other = await make(owner, 'Rith', 3, 1, 'rith');
    is('new accounts get a first password', [boss, clerk, other].every((x) => x.id && x.pass?.length === 14));
    is('a username is taken once', (await make(owner, 'Mona 2', 2, 0, 'mona')).status === 409);
    const M = visitor(ports[1]), C = visitor(ports[2]), R = visitor(ports[2]); await Promise.all([M.enter('mona', boss.pass), C.enter('vanna', clerk.pass), R.enter('rith', other.pass)]);
    const seen = await C.call('data'); is('staff see less', seen.status === 200 && !seen.bills && !seen.days && seen.team.every((m) => m.login === undefined));
    // Give the manager the right to manage staff: still nobody at their level or above, and only their branch.
    const can = start.can.map((r) => [...r]); can[5][1] = 1;
    is('only the owner changes rights', (await M.save(change('can', 0, can))).status === 403 && (await owner.save(change('can', 0, can))).ok);
    is('a manager cannot make a manager', (await make(M, 'X', 1, 0, 'xxxx')).status === 403); is('or an owner', (await make(M, 'X', 0, 0, 'xxxy')).status === 422);
    is('or somebody in another branch', (await make(M, 'X', 2, 1, 'xxxz')).status === 403); is('or touch the owner', (await M.save(change('team', start.me, { on: false }))).status === 403);
    is('or lift a colleague up', (await M.save(change('team', clerk.id, { role: 1 }))).status === 403); is('or reset another branch', (await M.call('reset', { id: other.id })).status === 403);
    is('a wish to raise oneself is refused', (await M.save(change('team', boss.id, { role: 0 }))).status === 403);

    /* ---------- records ---------- */
    const item = (n) => ({ name: [`Lamp ${n}`, `ចង្កៀង ${n}`], cat: 1, amount: 12.35, num: 4, status: 0, note: '' }), one = await owner.save(add('rows', item(1))), id = one.saved[0].id;
    let all = (await owner.call('data')).rows; is('a record is kept as it was typed', all.length === 1 && all[0].amount === 12.35 && all[0].name[1] === 'ចង្កៀង 1' && all[0].code === one.saved[0].code);
    is('only the changed part is written', (await owner.save(change('rows', id, { num: 9 }))).ok && (all = (await owner.call('data')).rows)[0].num === 9 && all[0].amount === 12.35);
    is('staff without the right cannot change', (await C.save(change('rows', id, { num: 1 }))).status === (start.can[1][3] ? 200 : 403)); is('staff cannot delete', (await C.save(remove('rows', id))).status === 403);
    is('deleting and undo', (await owner.save(remove('rows', id))).ok && !(await owner.call('data')).rows.length && (await owner.save(add('rows', { ...item(1), num: 9 }, id))).saved[0].id === id && (await owner.call('data')).rows[0].id === id);
    is('bad values are refused', (await Promise.all([{ ...item(2), amount: -1 }, { ...item(2), cat: 99 }, { ...item(2), name: ['', ''] }, { ...item(2), num: 'x' }, { ...item(2), price: 1 }, { ...item(2), amount: 1e99 }].map((d) => owner.save(add('rows', d))))).every((r) => r.status === 422));
    is('all of a package or nothing', (await owner.save(add('rows', item(3), -1), add('rows', { ...item(4), cat: 99 }, -2))).status === 422 && (await owner.call('data')).rows.length === 1);
    const key = randomBytes(9).toString('hex'), pack = { key, changes: [add('rows', item(5))] }, [a, b] = await Promise.all([owner.call('save', pack), owner.call('save', pack)]); is('the same package twice is saved once', a.saved[0].id === b.saved[0].id && (await owner.call('data')).rows.length === 2);
    is("somebody else's package is not told", (await M.call('save', { ...pack })).status !== 200);
    is('names with HTML and quotes stay text', (await owner.save(add('rows', { ...item(6), name: [`<img src=x onerror=alert(1)>'"; DROP TABLE bo_staff`, 'x'] }))).ok && (await owner.call('data')).rows.at(-1).name[0].startsWith('<img') && rows('SELECT COUNT(*) n FROM bo_staff')[0].n > 0);
    const big = await owner.save(...Array.from({ length: 500 }, (_, i) => add('rows', item(100 + i), -1 - i))); is('500 records at once', big.saved?.length === 500);

    /* ---------- invoices ---------- */
    const bill = (branch = 0) => ({ who: ['Sok', 'សុខ'], branch, at: day(-300), due: day(7), tax: 0, lines: [{ text: ['Lamp', 'ចង្កៀង'], n: 2, price: 1250 }], paid: null }), O2 = visitor(ports[1]), O3 = visitor(ports[2]); await Promise.all([O2.enter('dara', pass), O3.enter('dara', pass)]);
    const made = await Promise.all(Array.from({ length: 18 }, (_, i) => [owner, O2, O3][i % 3].save(add('bills', bill(i % 2))))), codes = made.map((r) => r.saved?.[0]?.code); is('18 invoices at the same moment get 18 numbers in a row', new Set(codes).size === 18 && !codes.includes(undefined) && Math.max(...codes.map((c) => +c.match(/\d+$/))) - Math.min(...codes.map((c) => +c.match(/\d+$/))) === 17);
    let bills = (await owner.call('data')).bills; is('the date and the tax come from the server', bills.every((x) => x.at === day(0) && x.tax === 10));
    is('a branch sees its own invoices', (await M.call('data')).bills.every((x) => x.branch === 0) && (await M.call('data')).bills.length === 9);
    const far = bills.find((x) => x.branch === 1).id, near = bills.find((x) => x.branch === 0).id; is('and cannot touch the others', (await M.save(change('bills', far, { paid: day(0) }))).status === 403 && (await M.save(add('bills', bill(1)))).status === 403);
    is('paid can be set', (await M.save(change('bills', near, { paid: day(0) }))).ok && (bills = (await owner.call('data')).bills).find((x) => x.id === near).paid === day(0)); is('a sent invoice is never rewritten or removed', (await owner.save(change('bills', near, { lines: [] }))).status === 422 && (await owner.save(remove('bills', near))).status === 422);
    is('staff without the right cannot make one', (await C.save(add('bills', bill()))).status === 403);

    /* ---------- tasks, requests, shifts ---------- */
    const task = (who) => ({ text: ['Count', 'រាប់'], who, branch: 0, due: day(1), col: 0, note: '', pos: 0 }), mine = (await owner.save(add('tasks', task(clerk.id)))).saved[0].id, theirs = (await owner.save(add('tasks', task(boss.id)))).saved[0].id;
    is('staff see and move their own task', (await C.call('data')).tasks.map((x) => x.id).join() === `${mine}` && (await C.save(change('tasks', mine, { col: 2 }))).ok); is('but not change it, or move another one', (await C.save(change('tasks', mine, { due: day(9) }))).status === 403 && (await C.save(change('tasks', theirs, { col: 2 }))).status === 403);
    const leave = { kind: 'leave', v: [day(2), day(3)], why: ['Family', 'Family'], state: 1, answer: null }, mineAsk = (await M.save(add('asks', leave))).saved[0].id, clerkAsk = (await C.save(add('asks', leave))).saved[0].id;
    is('a request always starts waiting, in your own name', (await C.call('data')).asks.every((x) => x.state === 0 && x.who === clerk.id)); is('nobody answers their own', (await M.save(change('asks', mineAsk, { state: 1 }))).status === 403 && (await C.save(change('asks', clerkAsk, { state: 1 }))).status === 403);
    is('refusing needs a reason', (await M.save(change('asks', clerkAsk, { state: 2 }))).status === 422); is('approving works once', (await M.save(change('asks', clerkAsk, { state: 1 }))).ok && (await owner.save(change('asks', clerkAsk, { state: 2, answer: ['No', 'No'] }))).status === 409); is('and can be taken back by the same person', (await owner.save(change('asks', clerkAsk, { state: 0 }))).status === 403 && (await M.save(change('asks', clerkAsk, { state: 0 }))).ok);
    const shift = { who: clerk.id, date: day(1), from: 8, to: 14 }; is('two shifts at one time are refused', (await owner.save(add('shifts', shift))).ok && (await owner.save(add('shifts', { ...shift, from: 13, to: 18 }))).status === 409 && (await owner.save(add('shifts', { ...shift, from: 14, to: 18 }))).ok); is('staff cannot plan', (await C.save(add('shifts', { ...shift, date: day(3) }))).status === 403);

    /* ---------- income, settings, accounts that end ---------- */
    sql(`INSERT INTO bo_income VALUES (CURDATE(), 0, 0, 12345, 3), (CURDATE(), 0, 1, 100, 1), (CURDATE(), 1, 0, 5000, 2)`); is('income adds up per branch', JSON.stringify((await owner.call('data')).days.map((d) => [d.branch, d.cats[0], d.n])) === '[[0,123.45,4],[1,50,2]]' && (!start.can[0][1] || (await M.call('data')).days.every((d) => d.branch === 0)));
    is('settings are kept', (await owner.save(change('info', 0, { ...start.info, phone: '011 222 333' }))).ok && (await owner.call('data')).info.phone === '011 222 333' && (await C.save(change('info', 0, start.info))).status === 403);
    is('switching an account off ends its session', (await owner.save(change('team', other.id, { on: false }))).ok && (await R.call('data')).status === 401 && (await R.enter('rith', other.pass)).status === 422);
    const next = await M.call('reset', { id: clerk.id }); is('a new password ends the old session', next.show?.secret.length === 14 && (await C.call('data')).status === 401 && (await C.enter('vanna', next.show.secret)).ok);
    is('changing your own password', (await C.call('password', { old: 'no no no no', new: 'a long new one' })).status === 422 && (await C.call('password', { old: next.show.secret, new: 'short' })).status === 422 && (await C.call('password', { old: next.show.secret, new: 'a long new one' })).ok && (await C.call('data')).status === 200);
    const thief = await Promise.all([0, 1, 2, 0, 1, 2, 0, 1].map(async (i) => { const v = visitor(ports[i]); return (await v.enter('vanna', `guess ${i}`)).status; })); is('five wrong tries close the name, even at the same moment', thief.filter((s) => s === 422).length === 5 && (await visitor(ports[0]).enter('vanna', 'a long new one')).status === 429);
    is('errors tell nothing about the database', !/SQL|PDO|bo_/.test(JSON.stringify(await owner.call('save', { key: 'k'.repeat(20), changes: [{ in: 'rows', do: 'change', id: 999999, data: { num: 1 } }] }))));
    is('signing out ends it', (await owner.call('signout', {})).ok && (await owner.call('data')).status === 401);
    console.log(`server: ${ok} ok, failed: ${bad.length}`);

    /* ---------- the same with the pages ---------- */
    sql('DELETE FROM bo_tries'); const p = await open(`http://127.0.0.1:${ports[0]}/`), W = 'const wait=(ms)=>new Promise(r=>setTimeout(r,ms)),until=async(f)=>{for(let i=0;i<100;i++){if(f())return true;await wait(60)}return false};', J = async (name, code) => is(`page: ${name}`, await p.run(W + code).catch((e) => (console.log(String(e).slice(0, 300)), false)));
    const enter = (user, word) => `const f=$('[data-form=login]');f.user.value='${user}';f.pass.value=${JSON.stringify(word)};f.requestSubmit();`;
    await J('a wrong password is told', `${enter('dara', 'wrong wrong')}return until(()=>/not right|មិនត្រឹមត្រូវ/.test(document.body.textContent))`);
    await J('signing in', `S.lang='en';${enter('dara', pass)}return until(()=>A.route==='dashboard'&&me()?.role===0)`); if (o.shots) { mkdirSync(o.shots, { recursive: true }); await p.shot(join(resolve(o.shots), 'server-dashboard.png')); }
    await J('no sample is shown', `return !document.body.textContent.includes('Sample data')&&D.rows.length>500&&D.team.length===4`);
    await J('adding with the form', `go('form',{id:null});await wait(200);const f=$('[data-form=record]');f.name.value='Desk <b>1</b>';f.amount.value='80';f.num.value='3';f.requestSubmit();return until(()=>D.rows.some(r=>r.name[0]==='Desk <b>1</b>'&&r.id>0)&&!busy)`);
    await J('and it is still there after a reload', `const {rows}=await (await fetch('api.php?do=data')).json();return rows.some(r=>r.name[0]==='Desk <b>1</b>'&&r.amount===80)`);
    await p.visit(`http://127.0.0.1:${ports[0]}/#/invoices`); await J('a reload stays signed in, on the same page', `return until(()=>A.route==='invoices'&&D.bills.length===18)`);
    await J('an invoice gets its number', `go('newbill');await wait(200);D.bills.unshift({id:newId(D.bills),code:'…',who:['Client A','Client A'],branch:0,at:TODAY,due:addDays(TODAY,7),tax:BO.tax,lines:[{text:['Desk','Desk'],n:1,price:8000}],paid:null});dirty=false;send();return until(()=>D.bills[0].id>0&&/1019$/.test(D.bills[0].code))`);
    // While the connection is away the change waits; afterwards it is saved once.
    await p.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await J('no connection is told', `go('list');await wait(150);D.rows[0].num=77;send();return until(()=>$('#lost'))`);
    await p.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await J('and the change is sent when it is back', `await wait(200);if(waitingList)ACTS.again();return until(()=>!waitingList&&!lost&&!$('#lost'))`);
    is('page: it arrived once', rows(`SELECT number FROM bo_records WHERE id = ${id}`)[0].number === 77);
    await J('a refusal puts the page back', `const n=D.team.length;D.team.push({id:newId(D.team),name:['Q','Q'],role:2,branch:0,on:true,login:'mona'});send();return until(()=>/Not saved/.test(document.body.textContent)&&D.team.length===n)`);
    await J('adding staff shows the password once', `go('staff');await wait(200);ACTS.invite();await wait(200);const f=$('[data-form=invite]');f.elements.name.value='Nika';f.login.value='nika';f.requestSubmit();const a=await until(()=>$('.secret'));window.__pw=$('.secret')?.textContent;return a&&__pw.length===14`);
    await J('and a new one can be given', `shut();await wait(300);const b=$('[data-act=newpass]');b.click();await wait(200);$('dialog [data-act=yes]').click();return until(()=>$('.secret')&&$('.secret').textContent!==__pw)`); if (o.shots) await p.shot(join(resolve(o.shots), 'server-password.png'));
    await J('another person’s change arrives', `shut();await wait(300);go('list');heardAt=0;return true`); sql(`UPDATE bo_records SET number = 5 WHERE id = ${id}`); await J('by itself', `refresh(true);return until(()=>D.rows.find(r=>r.id===${id}).num===5)`);
    await J('signing out', `ACTS.signout();return true`); await sleep(1200); await J('leads to the sign-in page', `return A.route==='login'&&!D.rows.length`);
    is(`page: no errors ${p.errors.filter((e) => !/fetch/i.test(e)).slice(0, 2).join(' | ')}`, !p.errors.filter((e) => !/fetch/i.test(e)).length);

    /* ---------- the PIN page, with the same people ---------- */
    const pins = await project('pins', { choices: { ...create({ set: 1 }).choices, login: 3 } }), pin = secretIn(setup(pins.dir, 'reset', 'dara')); is('PIN: four digits', /^\d{4}$/.test(pin));
    await p.visit('about:blank'); await p.visit(`http://127.0.0.1:${pins.ports[0]}/`); await J('PIN: names to choose from, nothing else', `return A.route==='login'&&D.team.length>=4&&!D.rows.length&&D.team.every(m=>m.login===undefined)`);
    await J('PIN: signing in', `ACTS.pinwho(String(D.team.find(m=>m.role===0).id));await wait(200);for(const n of '${pin}'){ACTS.key(n);await wait(60)}return until(()=>A.route==='dashboard'&&me()?.role===0)`);
    await p.close();
} finally {
    servers.forEach((s) => s.kill()); await sleep(300);
    try { sql(`DROP DATABASE IF EXISTS ${base}`, ''); } catch (e) { console.log(`Please remove the database ${base} yourself.`); } // the one made above
    closeSync(log); const told = readFileSync(join(tmp, 'errors.txt'), 'utf8').split('\n').filter((l) => /back office:|PHP (Fatal|Warning|Deprecated|Notice|Parse)/.test(l)); is(`nothing in the error log: ${[...new Set(told.map((l) => l.replace(/^\[.*?\] /, '').slice(0, 260)))].slice(0, 3).join(' | ')}`, !told.length);
    try { rmSync(tmp, { recursive: true, force: true }); } catch {}
}
console.log(bad.length ? `\n${bad.length} FAILED:\n  ${bad.join('\n  ')}` : `\nAll ${ok} checks passed.`);
process.exit(bad.length ? 1 : 0);
