// Days, the book of income and the working copy of one business. js/samples.js (preview) or js/config.js (finished) comes first.
const DAY = 864e5;
const TODAY = new Date(new Date().setHours(12, 0, 0, 0));
const addDays = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d; };
const random = (seed) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// One book of days per business. The dashboard and the report both add up from it, so a number is the same everywhere.
function book(key) {
    const T = TRADES[key], roll = random(key.length * 7919);
    return Array.from({ length: 762 }, (_, back) => {
        const date = addDays(TODAY, -back), grow = 1 - back * 0.00045;
        const total = T.base * T.week[(date.getDay() + 6) % 7] * grow * (0.84 + roll() * 0.32);
        const cats = T.share.map((s) => Math.round(total * s * (0.85 + roll() * 0.3)));
        const sum = cats.reduce((a, b) => a + b, 0);
        return { date, cats, sum, n: Math.max(sum ? 1 : 0, Math.round(sum / (T.ticket * (0.92 + roll() * 0.16)))) };
    });
}
// The same days, shared out over the branches. The parts always add up to the whole.
const CUT = { 1: [1], 2: [0.6, 0.4], 3: [0.46, 0.32, 0.22] };
function split(days) {
    const roll = random(4242), n = BRANCHES.length, part = CUT[n] ?? BRANCHES.map(() => 1 / n);
    const cut = (v) => { let left = v; return part.map((p, i) => { const x = i === n - 1 ? left : Math.min(left, Math.round(v * p * (0.9 + roll() * 0.2))); left -= x; return x; }); };
    const out = BRANCHES.map(() => []);
    for (const d of days) { const cats = d.cats.map(cut), n = cut(d.n); out.forEach((list, i) => { const c = cats.map((x) => x[i]); list.push({ date: d.date, cats: c, sum: c.reduce((a, b) => a + b, 0), n: n[i] }); }); }
    return out;
}
// The working copy a visitor changes. Reloading the page brings the sample back.
function shop(key) {
    const T = TRADES[key], roll = random(key.length * 104729);
    const rows = T.rows.map(([name, cat, amount, num, status], i) => ({
        id: i + 1, code: `${T.code}-${String(101 + i)}`, name, cat, amount, num, status, at: addDays(TODAY, -Math.floor(roll() * 26)),
        hist: Array.from({ length: 6 }, () => (T.unit ? Math.min(100, Math.round(num - 5 + roll() * 10)) : T.few ? Math.round(roll() * 3) : Math.round((num || 20) * (2.4 + roll() * 2)))),
        note: '',
    }));
    const one = BRANCHES.length < 2;
    const team = TEAM.map(([en, kh, role, branch], i) => ({ id: i, name: [en, kh], role: Math.min(role, T.roles.length - 1), branch: one || branch === null ? null : branch % BRANCHES.length, on: i !== 5, seen: [0, 2, 14, 55, 190, 4300, 1500, 36, 420][i % 9] }));
    const staff = (p) => p % team.length;
    // Shifts: person, day 0-6 (Monday first), from, to, week offset
    const shifts = [];
    let id = 1;
    for (const w of [-1, 0, 1]) for (let d = 0; d < 7; d++) for (const [p, a, b] of [[1, 8, 16], [2, 7, 15], [3, 10, 18], [4, 13, 21], [6, 14, 22], [7, 9, 17], [8, 8, 16]])
        if ((p + d + w + 8) % 4 && !(w === 1 && d > 3) && p < team.length) shifts.push({ id: id++, week: w, day: d, who: p, from: a, to: b });
    const names = Array.from({ length: 10 }, (_, i) => rows[i % rows.length]?.name ?? [T.one[0], T.one[1]]);
    // [days ago, minutes ago or "hour:minute", person, kind, what]
    const log = [
        [0, 9, 1, 'edit', names[1]], [0, 31, 2, 'add', names[4]], [0, 74, 3, 'login'], [0, 128, 1, 'status', names[5]],
        [1, '17:42', 6, 'edit', names[9]], [1, '16:05', 0, 'settings'], [1, '14:20', 1, 'delete', T.people ? ['a double entry', 'ទិន្នន័យស្ទួន'] : ['an old entry', 'ទិន្នន័យចាស់']], [1, '11:36', 6, 'edit', names[0]], [1, '08:02', 2, 'login'],
        [2, '16:48', 3, 'add', names[2]], [2, '10:15', 1, 'settings'], [2, '09:30', 2, 'status', names[7]], [2, '07:58', 0, 'login'],
    ].filter((e) => e[2] < team.length).map(([back, when, who, kind, what], i) => ({ id: i, at: typeof when === 'number' ? new Date(Date.now() - when * 6e4) : new Date(new Date(addDays(TODAY, -back)).setHours(...when.split(':'))), who, kind, what }));
    // Work for the board: words, person, days until it is due, column
    const jobs = [...T.jobs, ...JOBS], tasks = [[0, 2, 1, 0], [1, 0, 3, 0], [4, 3, 0, 0], [2, 3, 0, 1], [5, 1, 1, 1], [6, 0, 6, 0], [7, 7, -1, 1], [3, 3, -1, 2], [8, 0, -3, 2]]
        .filter(([w]) => jobs[w]).map(([w, p, due, col], i) => ({ id: i + 1, text: jobs[w], who: staff(p), branch: one ? null : team[staff(p)].branch ?? i % BRANCHES.length, due: addDays(TODAY, due), col, note: '' }));
    // Invoices: money is kept in cents
    const bills = (T.lines.length ? [2, 4, 6, 9, 11, 18, 21, 24, 29, 33, 40] : []).map((back, i) => ({
        id: i + 1, code: `${BO.bill}${1058 - i}`, who: PEOPLE[(i * 5 + 3) % PEOPLE.length].slice(0, 2), branch: one ? null : i % BRANCHES.length, at: addDays(TODAY, -back), due: addDays(TODAY, 14 - back), tax: BO.tax,
        lines: T.lines.slice((i % 3) % T.lines.length, (i % 3) % T.lines.length + 1 + (i % 2) + (i % 4 === 0)).map(([en, kh, price], x) => ({ text: [en, kh], n: 1 + Math.floor(roll() * (x ? 3 : 8)), price: Math.round(price * 100) })),
        paid: [2, 4, 6, 7, 9, 10].includes(i) ? addDays(TODAY, -Math.round(back / 2)) : null }));
    // Requests: person, kind, value, reason, hours ago, answer, answered by, why
    const asks = [
        [3, 'leave', [2, 4], ['Family ceremony in Kampot', 'បុណ្យគ្រួសារនៅកំពត'], 2], [2, 'discount', 15, ['Regular customer, large booking', 'អតិថិជនប្រចាំ កក់ច្រើន'], 5], [4, 'purchase', 85, ['The old fan is broken', 'កង្ហារចាស់ខូចហើយ'], 21], [1, 'purchase', 240, ['New shelves for the store room', 'ធ្នើរថ្មីសម្រាប់ឃ្លាំង'], 27],
        [6, 'leave', [-6, -5], ['Doctor visit', 'ទៅជួបគ្រូពេទ្យ'], 190, 1, 0], [3, 'purchase', 32, ['Cleaning supplies', 'សម្ភារៈសម្អាត'], 220, 1, 1], [8, 'discount', 40, ['First-time customer', 'អតិថិជនមកលើកដំបូង'], 260, 2, 0, ['Too much. We give 20% at most.', 'ច្រើនពេក។ យើងបញ្ចុះបានច្រើនបំផុត 20%។']],
    ].filter((a) => a[0] < team.length).map(([p, kind, v, why, h, state = 0, by = null, answer = null], i) => ({ id: i + 1, who: p, branch: team[p].branch, kind, v: kind === 'leave' ? v.map((d) => addDays(TODAY, d)) : v, why, at: new Date(Date.now() - h * 36e5), state, by, answer, when: state ? new Date(Date.now() - (h - 9) * 36e5) : null }));
    const all = book(key);
    return { key, T, rows, tasks, bills, asks, me: 0, branch: 'all', all, books: split(all), team, shifts, log, days: all, next: rows.length + 1,
        prefs: { stock: true, confirm: true, daily: true, weekly: false, sound: true, copy: false, compact: false, remember: true },
        info: BO.info ?? { name: T.name, phone: '012 000 000', address: ['Street 1, Phnom Penh', 'ផ្លូវលេខ 1 ភ្នំពេញ'], mail: 'hello@example.com', start: '08:00', end: '21:00' },
        can: CAN.map((r) => [...r]) };
}
