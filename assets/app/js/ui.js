// Small helpers every page uses: language, numbers, dates, rights and controls.
const API = BO.api; // where the server answers; empty: sample data in the memory of the page
const km = () => S.lang === 'km';
const L = (en, kh) => (km() ? kh : en);
const t = (pair) => pair[km() ? 1 : 0];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (v) => Math.round(v).toLocaleString('en-US');
// Money as text. The sign and its place come from "currency" in backoffice.json.
const money = (v, cents = false) => { const c = BO.currency, n = cents ? c.decimals : 0, text = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: n, maximumFractionDigits: n }); return (v < 0 ? '−' : '') + (c.after ? `${text}${c.sign}` : `${c.sign}${text}`); };
const MONTHS = [['Jan', 'មករា'], ['Feb', 'កុម្ភៈ'], ['Mar', 'មីនា'], ['Apr', 'មេសា'], ['May', 'ឧសភា'], ['Jun', 'មិថុនា'], ['Jul', 'កក្កដា'], ['Aug', 'សីហា'], ['Sep', 'កញ្ញា'], ['Oct', 'តុលា'], ['Nov', 'វិច្ឆិកា'], ['Dec', 'ធ្នូ']];
const WEEK = [['Monday', 'ចន្ទ', 'Mon'], ['Tuesday', 'អង្គារ', 'Tue'], ['Wednesday', 'ពុធ', 'Wed'], ['Thursday', 'ព្រហស្បតិ៍', 'Thu'], ['Friday', 'សុក្រ', 'Fri'], ['Saturday', 'សៅរ៍', 'Sat'], ['Sunday', 'អាទិត្យ', 'Sun']];
const weekday = (date) => (date.getDay() + 6) % 7;
const dayName = (i) => L(WEEK[i][2], WEEK[i][1]);
const day = (d) => `${d.getDate()} ${t(MONTHS[d.getMonth()])}`;
const longDay = (d) => L(`${WEEK[weekday(d)][0]}, ${d.getDate()} ${MONTHS[d.getMonth()][0]} ${d.getFullYear()}`, `ថ្ងៃ${WEEK[weekday(d)][1]} ទី ${d.getDate()} ${MONTHS[d.getMonth()][1]} ${d.getFullYear()}`);
const clock = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const hour = (h) => `${String(h).padStart(2, '0')}:00`;
const ago = (min) => (min < 1 ? L('now', 'ឥឡូវនេះ') : min < 60 ? L(`${Math.round(min)} min ago`, `${Math.round(min)} នាទីមុន`) : min < 1440 ? L(`${Math.floor(min / 60)} h ago`, `${Math.floor(min / 60)} ម៉ោងមុន`) : L(`${Math.floor(min / 1440)} d ago`, `${Math.floor(min / 1440)} ថ្ងៃមុន`));
const initials = (name) => (km() ? name[1].split(' ').map((w) => w.match(/^[\u1780-\u17b3]/)?.[0] ?? w[0]) : name[0].split(' ').map((w) => w[0])).slice(0, km() ? 1 : 2).join('');

const btn = (act, label, { icon: i, kind = '', arg = '', only = false, type = 'button', extra = '' } = {}) =>
    `<button type="${type}" class="btn ${kind}${only ? ' only' : ''}" ${act ? `data-act="${act}"` : ''} ${arg !== '' ? `data-arg="${esc(arg)}"` : ''} ${only ? `aria-label="${esc(label)}" data-tip="${esc(label)}"` : ''} ${extra}>${i ? icon(i, 18) : ''}${only ? '' : `<span>${label}</span>`}</button>`;
const badge = ([en, kh, tone]) => `<span class="badge ${tone}">${L(en, kh)}</span>`;
const face = (r, big = '') => (D.T.people ? `<span class="face c${r.cat} ${big}" aria-hidden="true">${esc(initials(r.name))}</span>` : `<span class="face c${r.cat} ${big}" aria-hidden="true">${icon(D.T.cats[r.cat][2], big ? 30 : 19)}</span>`);
const person = (m, big = '') => `<span class="face person c${m.id % 4} ${big}" aria-hidden="true">${esc(initials(m.name))}</span>`;
const card = (title, body, { note = '', side = '', cls = '' } = {}) => `<section class="card ${cls}"><header class="card-head"><div><h2>${title}</h2>${note ? `<p class="muted">${note}</p>` : ''}</div>${side}</header>${body}</section>`;
const tabs = (act, now, list, label, cls = '') => `<div class="seg ${cls}" role="group" aria-label="${esc(label)}">${list.map(([v, text, i]) => `<button type="button" data-act="${act}" data-arg="${v}" aria-pressed="${String(now) === String(v)}" ${cls ? `data-tip="${esc(text)}"` : ''}>${i ? icon(i, 17) : ''}<span>${text}</span></button>`).join('')}</div>`;
const toggle = (act, arg, on, label, extra = '') => `<button type="button" class="switch" role="switch" aria-checked="${!!on}" aria-label="${esc(label)}" data-act="${act}" data-arg="${arg}" ${extra}><i></i></button>`;
const logo = (size = 22) => (BO.logo ? `<span class="logo pic"><img src="${esc(BO.logo)}" alt=""></span>` : `<span class="logo">${icon(D.T.icon, size)}</span>`);
const empty = (i, title, text, action = '') => `<div class="empty">${icon(i, 34)}<h3>${title}</h3><p>${text}</p>${action}</div>`;

/* ---------- Who is looking: person, rights and branch ---------- */
const RIGHTS = [['reports', 'See reports', 'មើលរបាយការណ៍'], ['records'], ['remove', 'Delete records', 'លុបទិន្នន័យ'], ['plan', 'Plan the schedule and tasks', 'រៀបចំកាលវិភាគ និងការងារ'], ['settings', 'Change settings', 'កែការកំណត់'], ['staff', 'Manage staff', 'គ្រប់គ្រងបុគ្គលិក'], ['approve', 'Approve requests', 'អនុម័តសំណើ'], ['invoices', 'Make invoices', 'ធ្វើវិក្កយបត្រ']];
const me = () => D.team.find((m) => m.id === D.me);
// Is this page part of this back office? The list is "pages" in backoffice.json; the dashboard is always there.
const PART = { detail: 'list', form: 'list', invoice: 'invoices', newbill: 'invoices' };
const hasPage = (route) => !BO.pages || route === 'dashboard' || BO.pages.includes(PART[route] ?? route);
// A right without its page means nothing.
const RIGHT_PAGE = { staff: ['staff'], approve: ['requests'], invoices: ['invoices'], plan: ['schedule', 'board'] };
const inUse = (right) => !RIGHT_PAGE[right] || RIGHT_PAGE[right].some(hasPage);
const may = (right) => inUse(right) && (me().role === 0 || !!D.can[RIGHTS.findIndex((r) => r[0] === right)][me().role]);
const kindOf = (m) => ['owner', 'manager'][m.role] ?? 'staff';
// The owner looks at one branch or all of them. Everybody else sees their own branch.
const many = BRANCHES.length > 1;
const here = () => (many ? me().branch ?? D.branch : 'all');
const inside = (x) => here() === 'all' || x.branch === null || x.branch === undefined || x.branch === here();
const branchName = (b) => (b === 'all' ? L('All branches', 'គ្រប់សាខា') : t(BRANCHES[b]));
const crew = () => D.team.filter(inside);
// Whose account may I switch off: only somebody below me, and from my own branch when I have one.
const over = (m) => m.role > me().role && m.id !== D.me && (me().branch === null || me().branch === undefined || m.branch === me().branch);
const nameOf = (m) => (m.id === D.me ? L('You', 'អ្នក') : t(m.name));
// Which right a page asks for. A page that is not here is open to everybody.
const NEEDS = { reports: 'reports', charts: 'reports', staff: 'staff', activity: 'settings', form: 'records', import: 'records', invoices: 'invoices', invoice: 'invoices', newbill: 'invoices' };
const allowed = (route) => hasPage(route) && (!NEEDS[route] || may(NEEDS[route]));
// The page of the menu a smaller page belongs to.
const UNDER = { detail: 'list', form: 'list', import: 'list', charts: 'reports', invoice: 'invoices', newbill: 'invoices' };

/* ---------- Sums ---------- */
const sumDays = (list) => list.reduce((a, d) => ({ sum: a.sum + d.sum, n: a.n + d.n, cats: a.cats.map((v, i) => v + d.cats[i]) }), { sum: 0, n: 0, cats: D.T.cats.map(() => 0) });
// Groups the book of days: the period asked for, and the same length just before it.
function period(key) {
    const days = D.days, out = [], cut = (a, b) => days.slice(a, b);
    if (key === '12m') {
        for (let m = 11; m >= 0; m--) {
            const of = (back) => { const d = new Date(TODAY.getFullYear(), TODAY.getMonth() - back, 1); return days.filter((x) => x.date.getMonth() === d.getMonth() && x.date.getFullYear() === d.getFullYear()); };
            const d = new Date(TODAY.getFullYear(), TODAY.getMonth() - m, 1);
            const last = of(m + 12).slice(m ? 0 : -of(0).length); // this month so far, against the same days last year
            out.push({ label: t(MONTHS[d.getMonth()]), long: `${t(MONTHS[d.getMonth()])} ${d.getFullYear()}`, now: sumDays(of(m)), old: sumDays(last) });
        }
    } else {
        const [count, size] = { '7d': [7, 1], '28d': [28, 1], '12w': [12, 7] }[key], whole = count * size;
        for (let i = count - 1; i >= 0; i--) {
            const part = cut(i * size, (i + 1) * size), from = part[part.length - 1].date;
            out.push({ label: key === '7d' ? dayName(weekday(from)) : key === '28d' ? String(from.getDate()) : day(from), long: size === 1 ? longDay(from) : `${day(from)} – ${day(part[0].date)}`, now: sumDays(part), old: sumDays(cut(whole + i * size, whole + (i + 1) * size)) });
        }
    }
    return { rows: out, now: sumDays(out.map((r) => r.now)), old: sumDays(out.map((r) => r.old)) };
}
const change = (now, old) => (old ? Math.round(((now - old) / old) * 100) : null);
const delta = (v) => (v === null ? '' : `<span class="delta ${v > 0 ? 'good' : v < 0 ? 'low' : ''}">${v ? icon(v > 0 ? 'up' : 'fall', 14) : ''}${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v)}%</span>`);
