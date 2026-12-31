/* The line to your server. It only works when "api" is set in backoffice.json; without it the sample stays in the memory of the page.
   The pages change D as they like. After every action this file compares D with what the server knows and sends only the difference.
   What is sent and answered is written down in references/connect.md of the skill. The server decides: a refusal puts the page back. */
const localDay = (v) => (v ? fromIso(String(v).slice(0, 10)) : null), thisMonday = () => addDays(TODAY, -weekday(TODAY));
// out: what the server gets. in: what the page works with.
const WIRE = {
    rows: { out: (x) => ({ name: x.name, cat: x.cat, amount: x.amount, num: x.num, status: x.status, note: x.note ?? '' }), in: (x) => ({ note: '', ...x, at: localDay(x.at) ?? TODAY, hist: x.hist ?? [0, 0, 0, 0, 0, 0] }) },
    tasks: { out: (x, i) => ({ text: x.text, who: x.who, branch: x.branch, due: iso(x.due), col: x.col, note: x.note ?? '', pos: i }), in: (x) => ({ ...x, due: localDay(x.due) ?? TODAY }) },
    bills: { out: (x) => ({ who: x.who, branch: x.branch, at: iso(x.at), due: iso(x.due), tax: x.tax, lines: x.lines, paid: x.paid ? iso(x.paid) : null }), in: (x) => ({ ...x, at: localDay(x.at), due: localDay(x.due), paid: localDay(x.paid) }) },
    asks: { out: (x) => ({ kind: x.kind, v: x.kind === 'leave' ? x.v.map(iso) : x.v, why: x.why, state: x.state, answer: x.answer ?? null }), in: (x) => ({ ...x, v: x.kind === 'leave' ? x.v.map(localDay) : +x.v, at: new Date(x.at), when: x.when ? new Date(x.when) : null }) },
    shifts: { out: (x) => ({ who: x.who, date: iso(addDays(thisMonday(), x.week * 7 + x.day)), from: x.from, to: x.to }), in: (x) => { const n = apart(localDay(x.date)) + weekday(TODAY); return { id: x.id, who: x.who, from: x.from, to: x.to, week: Math.floor(n / 7), day: ((n % 7) + 7) % 7 }; } },
    team: { out: (x) => ({ name: x.name, role: x.role, branch: x.branch, on: x.on, ...(x.login && { login: x.login }) }), in: (x) => ({ seen: 0, ...x, on: !!x.on }) },
};
const LISTS = Object.keys(WIRE), ONES = ['info', 'can'];
const PIN = BO.choices?.login === 3;
let token = '', known = null, heard = '', waitingList = null, busy = false, lost = false, heardAt = 0;

async function call(what, body) {
    const at = `${API}${API.includes('?') ? '&' : '?'}do=${what}`;
    const r = await fetch(at, { method: body ? 'POST' : 'GET', credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json', ...(body && { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': token }) }, ...(body && { body: JSON.stringify(body) }) });
    const text = await r.text();
    let answer = null;
    try { answer = JSON.parse(text); } catch {}
    if (answer?.token) token = answer.token;
    if (!r.ok || !answer) throw Object.assign(new Error(`server ${r.status}`), { status: r.ok ? 500 : r.status, answer });
    return [answer, text];
}

/* ---------- From the server into D ---------- */
function fromServer(j) {
    const T = Object.values(TRADES)[0], blank = () => Array.from({ length: 762 }, (_, i) => ({ date: addDays(TODAY, -i), cats: T.cats.map(() => 0), sum: 0, n: 0 })), books = BRANCHES.map(blank), all = blank();
    for (const d of j.days ?? []) {
        const i = -apart(localDay(d.date));
        if (i < 0 || i > 761) continue;
        for (const b of [books[d.branch ?? 0] ?? books[0], all]) { d.cats.forEach((v, c) => (b[i].cats[c] += v)); b[i].sum += d.cats.reduce((a, v) => a + v, 0); b[i].n += d.n; }
    }
    const old = SHOPS[S.trade], d = { key: S.trade, T, me: j.me ?? null, branch: old?.branch ?? 'all', all, books, days: all, next: 1, prefs: old?.prefs ?? { confirm: true, remember: true, ...own().prefs }, info: j.info ?? BO.info ?? { name: T.name, phone: '', address: ['', ''], mail: '', start: '', end: '' }, can: j.can ?? CAN.map((r) => [...r]), log: (j.log ?? []).map((e, i) => ({ id: i, ...e, at: new Date(e.at) })) };
    for (const k of LISTS) d[k] = (j[k] ?? []).map(WIRE[k].in);
    return (SHOPS[S.trade] = d);
}
const snapshot = () => ({ ...Object.fromEntries(LISTS.map((k) => [k, new Map(D[k].map((x, i) => [x.id, WIRE[k].out(x, i)]))])), ...Object.fromEntries(ONES.map((k) => [k, JSON.parse(JSON.stringify(D[k]))])) });
async function load() {
    const [j, text] = await call('data');
    heardAt = Date.now(); lost = false;
    if (text === heard) return false;
    heard = text; D = fromServer(j); known = snapshot();
    return true;
}

/* ---------- From D to the server ---------- */
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
function difference() {
    const now = snapshot(), list = [];
    for (const k of LISTS) {
        for (const [id, data] of now[k]) {
            const old = known[k].get(id);
            if (!old) { list.push({ in: k, do: 'add', id, data }); continue; }
            const part = Object.fromEntries(Object.entries(data).filter(([key, v]) => !same(v, old[key])));
            if (Object.keys(part).length) list.push({ in: k, do: 'change', id, data: part });
        }
        for (const id of known[k].keys()) if (!now[k].has(id)) list.push({ in: k, do: 'remove', id });
    }
    for (const k of ONES) if (!same(now[k], known[k])) list.push({ in: k, do: 'change', id: 0, data: now[k] });
    return { now, list };
}
async function send() {
    if (busy || !known || !me()) return;
    // The same package is sent again after a lost connection. Its key lets the server see that it had it already.
    if (!waitingList) { const c = difference(); if (!c.list.length) return; waitingList = { ...c, key: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}` }; }
    busy = true;
    try {
        const [j] = await call('save', { key: waitingList.key, changes: waitingList.list });
        known = waitingList.now; waitingList = null; lost = false; heard = '';
        for (const s of j.saved ?? []) settleRow(s);
        busy = false;
        lostBar();
        if ((j.saved ?? []).length && quiet()) render();
        if (j.show) showOnce(j.show);
        send();
    } catch (e) {
        busy = false;
        if (!e.status) { lost = true; return lostBar(); } // no connection: keep it and try again
        waitingList = null;
        await refused(e);
    }
}
// The server gave the real number (and the code) of something new.
function settleRow({ in: k, was, id, code }) {
    const x = D[k].find((r) => r.id === was), seen = known[k].get(was);
    if (x) Object.assign(x, { id }, code && { code });
    if (seen) { known[k].delete(was); known[k].set(id, seen); }
    if (k === 'rows' && A.id === was) A.id = id;
    if (k === 'bills' && A.bill === was) A.bill = id;
    // Buttons that are already on the screen still carry the number it had before.
    for (const el of $$(`[data-arg^="${was}"], [data-row$="${was}"], [data-task="${was}"]`)) for (const a of ['arg', 'row', 'task']) if (el.dataset[a]) el.dataset[a] = el.dataset[a].replace(new RegExp(`${was}(?=:|$)`), id);
    const box = $('dialog[open]');
    if (box?.dataset.id === String(was)) box.dataset.id = id;
}
async function refused(e) {
    if (e.status === 401) { heard = ''; known = null; D.me = null; closeAll(); dirty = false; go('login'); return toast(L('Please sign in again. Your last change was not saved.', 'សូមចូលម្ដងទៀត។ ការកែចុងក្រោយមិនបានរក្សាទុកទេ។')); }
    const why = e.answer?.say ? t(e.answer.say) : L('The server could not save it.', 'ម៉ាស៊ីនមេរក្សាទុកមិនបាន។');
    heard = '';
    try { await load(); closeAll(); if (!isDirty()) render(); } catch { lost = true; }
    toast(`${L('Not saved.', 'មិនបានរក្សាទុក។')} ${esc(why)}`);
}
function lostBar() {
    $('#lost')?.remove();
    if (!lost || A.route === 'login') return;
    $('.col .bar')?.insertAdjacentHTML('afterend', `<div class="viewing is-bad" id="lost" role="alert">${icon('alert', 17)}<p>${waitingList ? L('No connection. Your last change is kept here and sent as soon as it is back.', 'គ្មានអ៊ីនធឺណិត។ ការកែចុងក្រោយត្រូវបានរក្សាទីនេះ ហើយនឹងផ្ញើពេលភ្ជាប់វិញ។') : L('No connection. These figures may be old.', 'គ្មានអ៊ីនធឺណិត។ លេខទាំងនេះអាចចាស់។')}</p>${btn('again', L('Try again', 'សាកម្ដងទៀត'), { kind: 'small' })}</div>`);
}
// Something the server shows once, such as a first password. The page cannot get it back later.
const showOnce = (s) => dialog(`<div class="ask"><span class="mark info">${icon('lock', 22)}</span><h2>${esc(t(s.title))}</h2><p>${esc(t(s.text))}</p><p class="secret">${esc(s.secret)}</p><footer class="form-foot">${btn('shut', L('I wrote it down', 'ខ្ញុំបានកត់ទុកហើយ'), { kind: 'primary' })}</footer></div>`, 'modal small');

/* ---------- Signing in and out ---------- */
async function signIn(v, form) {
    const button = form && $('[type="submit"]', form);
    if (button) button.disabled = true;
    try {
        await call('signin', v); heard = ''; await load();
        Object.assign(A, { pinWho: null, pin: '', pinWrong: '' });
        const to = fromAddress();
        Object.assign(A, { route: 'dashboard' }, to && { route: to[0], ...to[1] });
        dirty = false; render(true);
    } catch (e) {
        if (button) button.disabled = false;
        const why = !e.status ? L('No connection. Try again.', 'គ្មានអ៊ីនធឺណិត។ សូមសាកម្ដងទៀត។') : e.answer?.say ? t(e.answer.say) : L('That did not work. Try again.', 'មិនបានទេ។ សូមសាកម្ដងទៀត។');
        if (form) { wrong(form, 'pass', esc(why)); form.pass.focus(); form.pass.select(); } else { A.pin = ''; A.pinWrong = esc(why); render(); }
    }
}
async function signOut() {
    await send();
    if (waitingList) return lostBar();
    try { await call('signout', {}); } catch {}
    location.hash = ''; location.reload();
}
Object.assign(ACTS, {
    again: () => (waitingList ? send() : refresh(true)),
    newpass: (v) => ask(L('Give a new password?', 'ផ្ដល់ពាក្យសម្ងាត់ថ្មី?'), L('The old one stops working at once.', 'ពាក្យសម្ងាត់ចាស់ឈប់ប្រើបានភ្លាម។'), L('Yes, make one', 'បាទ បង្កើតថ្មី'), async () => { try { const [j] = await call('reset', { id: +v }); showOnce(j.show); } catch (e) { toast(e.answer?.say ? esc(t(e.answer.say)) : L('That did not work. Try again.', 'មិនបានទេ។ សូមសាកម្ដងទៀត។')); } }, false),
    // With the PIN page a PIN is changed, otherwise a password.
    password: () => dialog(sheet(L('Change password', 'ប្ដូរពាក្យសម្ងាត់'), `<label class="field full"><span>${PIN ? L('PIN now', 'លេខ PIN បច្ចុប្បន្ន') : L('Password now', 'ពាក្យសម្ងាត់បច្ចុប្បន្ន')}</span><input name="old" type="password" autocomplete="current-password">${wrongLine}</label><label class="field full"><span>${PIN ? L('New PIN, 4 digits', 'លេខ PIN ថ្មី 4 ខ្ទង់') : L('New password, 10 letters or more', 'ពាក្យសម្ងាត់ថ្មី យ៉ាងតិច 10 តួ')}</span><input name="new" type="password" autocomplete="new-password">${wrongLine}</label>`, btn('shut', L('Cancel', 'បោះបង់')) + btn('', L('Save', 'រក្សាទុក'), { kind: 'primary', type: 'submit' }), 'password'), 'modal small'),
});
document.addEventListener('submit', async (e) => {
    const f = e.target;
    if (!API || f.dataset.form !== 'password') return;
    const a = f.elements.old.value, b = f.elements.new.value;
    if (wrong(f, 'old', a ? '' : L('Write your password', 'សូមសរសេរពាក្យសម្ងាត់')) || wrong(f, 'new', PIN ? /^\d{4}$/.test(b) ? '' : L('4 digits', 'លេខ 4 ខ្ទង់') : b.length >= 10 ? '' : L('At least 10 letters', 'យ៉ាងតិច 10 តួ'))) return;
    try { await call('password', { old: a, new: b }); shut(); toast(L('Password changed', 'បានប្ដូរពាក្យសម្ងាត់')); } catch (x) { wrong(f, 'old', x.answer?.say ? esc(t(x.answer.say)) : L('That did not work. Try again.', 'មិនបានទេ។ សូមសាកម្ដងទៀត។')); }
});

/* ---------- Keeping up with the others ---------- */
// Nobody is typing, dragging or choosing, so the page may be drawn again.
const quiet = () => !busy && !waitingList && !isDirty() && !drag && !$('dialog[open], .pop') && !A.sel.size && !document.activeElement?.matches('input, textarea, select');
async function refresh(now) {
    if (!me() || document.hidden || !quiet() || (!now && Date.now() - heardAt < 20000)) return;
    if (iso(new Date()) !== iso(TODAY)) return location.reload(); // a new day: every date on the page moves
    try { if (difference().list.length) return send(); if (await load() && quiet()) render(); lostBar(); } catch (e) { if (e.status === 401) refused(e); else if (!e.status) { lost = true; lostBar(); } }
}
async function start() {
    document.body.innerHTML = `<p class="sr" role="status">${L('Loading', 'កំពុងផ្ទុក')}</p>`;
    try { await load(); } catch (e) {
        if (e.status !== 401) { document.body.innerHTML = `<main class="login centre"><section class="card pad">${(D = fromServer({})) && empty('alert', L('The server does not answer', 'ម៉ាស៊ីនមេមិនឆ្លើយតប'), L('Check the internet connection, then try again.', 'សូមពិនិត្យអ៊ីនធឺណិត រួចសាកម្ដងទៀត។'), `<button type="button" class="btn primary" onclick="location.reload()">${L('Try again', 'សាកម្ដងទៀត')}</button>`)}</section></main>`; for (const k of ['look', 'tone', 'mode', 'font']) document.documentElement.dataset[k] = S[k]; return; }
        // Before signing in the server may tell the names for the PIN page, and nothing else.
        D = fromServer({ team: e.answer?.faces ?? [], info: e.answer?.info });
        A.route = 'login';
        return render(true);
    }
    const to = fromAddress();
    if (to) Object.assign(A, { route: to[0] }, to[1]);
    render(true);
}
if (API) {
    // Every way to change something ends in one of these. Comparing is quick, sending happens only when there is a difference.
    let soon;
    const look = () => { clearTimeout(soon); soon = setTimeout(send, 60); };
    for (const e of ['click', 'submit', 'change', 'drop', 'pointerup', 'keyup']) document.addEventListener(e, () => { look(); setTimeout(look, 400); });
    addEventListener('online', () => (waitingList ? send() : refresh(true)));
    addEventListener('focus', () => refresh());
    setInterval(() => (waitingList && !busy ? send() : refresh()), 30000);
    addEventListener('beforeunload', (e) => { if (waitingList || (known && me() && difference().list.length)) e.preventDefault(); });
}
