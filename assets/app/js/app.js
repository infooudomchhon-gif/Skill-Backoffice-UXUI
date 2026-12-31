// The working part: state, the frame around every page, and what each button does.
let S = { trade: Object.keys(TRADES)[0], look: 'warm', tone: 'clay', mode: 'light', font: 'clear', motion: 'calm', nav: 1, phone: 1, dash: 1, list: 1, form: 1, login: 1, chart: 1, share: 1, days: 1, board: 1, invoice: 1, role: 'owner', dense: 'no', lang: BO.langs[0], state: 'normal', ...BO.choices };
// Light or dark, language, row height and the way of working belong to this device, not to the business.
const OWN = 'backoffice-device', own = () => { try { return JSON.parse(localStorage.getItem(OWN)) ?? {}; } catch { return {}; } };
const remember = () => { if (BO.preview) return; try { localStorage.setItem(OWN, JSON.stringify({ mode: S.mode, lang: S.lang, dense: S.dense, prefs: D?.prefs })); } catch {} };
if (!BO.preview) for (const k of ['mode', 'lang', 'dense']) if (own()[k] && (k !== 'lang' || BO.langs.includes(own()[k]))) S[k] = own()[k];
const fresh = () => ({ page: 1, q: '', cat: '', st: '', sort: 'id', dir: 1, sel: new Set(), id: null, period: '28d', table: false, week: 0, staff: 'people', kind: 'all', by: '', set: 'general', pinWho: null, pin: '', only: 'all', bst: '', bill: null, draft: null, ask: '0', imp: null });
let A = { ...fresh(), route: 'dashboard' }, D, compact = null, drawer = false;
// Who stands for each role in the sample: the owner, the first manager and the first person of the last role.
const SHOPS = {}, STANDS = { owner: 0, manager: Math.max(0, TEAM.findIndex((m) => m[2] === 1)), staff: Math.max(0, TEAM.findIndex((m) => m[2] > 2), TEAM.findIndex((m) => m[2] > 1)) };
const $ = (s, at = document) => at.querySelector(s), $$ = (s, at = document) => [...at.querySelectorAll(s)];
const still = () => S.motion === 'off' || matchMedia('(prefers-reduced-motion: reduce)').matches;
const isPhone = () => innerWidth <= 720;

// Pages of your own, added with addPage() in js/custom.js. group: 0 Today, 1 Business, 2 Team, 3 System.
const OWN_PAGES = [];
function addPage({ route, name, icon: i = 'list', group = 1, right = null, draw }) { PAGES[route] = draw; if (right) NEEDS[route] = right; BO.pages?.push(route); OWN_PAGES.push({ route, name, icon: i, group }); }

const NAV = () => [
    [L('Today', 'ថ្ងៃនេះ'), [['dashboard', 'grid', L('Dashboard', 'ផ្ទាំងគ្រប់គ្រង')], ['board', 'board', L('Tasks', 'ការងារ')], ['schedule', 'calendar', L('Schedule', 'កាលវិភាគ')]], 'home'],
    [L('Business', 'អាជីវកម្ម'), [['list', D.T.icon, t(D.T.many)], ['invoices', 'bill', L('Invoices', 'វិក្កយបត្រ')], ['reports', 'chart', L('Reports', 'របាយការណ៍')]], D.T.icon],
    [L('Team', 'ក្រុម'), [['requests', 'inbox', L('Requests', 'សំណើ')], ['staff', 'users', L('Staff', 'បុគ្គលិក')], ['activity', 'clock', L('Activity log', 'កំណត់ហេតុ')]], 'users'],
    [L('System', 'ប្រព័ន្ធ'), may('settings') ? [['settings', 'settings', L('Settings', 'ការកំណត់')]] : [], 'settings'],
].map(([name, items, i], n) => [name, [...items, ...OWN_PAGES.filter((p) => p.group === n).map((p) => [p.route, p.icon, t(p.name)])].filter(([r]) => allowed(r)), i]).filter((g) => g[1].length);
const at = (route) => ((UNDER[A.route] ?? A.route) === route ? 'aria-current="page"' : '');
const bad = () => D.rows.filter((r) => r.status === D.T.watch).length;

/* ---------- Frame ---------- */
function shell() {
    const name = esc(t(D.info.name)), groups = NAV(), all = groups.flatMap((g) => g[1]);
    const counts = { list: bad(), requests: D.asks.filter(waitsForMe).length, invoices: D.bills.filter((b) => inside(b) && billState(b) === 'late').length }, count = (r) => (counts[r] ? `<em class="count">${counts[r]}</em>` : '');
    const link = ([r, i, text]) => (r === 'settings' && S.nav === 1
        ? `<details class="group" ${A.route === 'settings' ? 'open' : ''}><summary class="nav-item" data-tip="${esc(text)}">${icon(i)}<span>${text}</span>${icon('down', 16, 'chev-down')}</summary><div>${SETTINGS.map(([k, x, en, kh]) => `<button type="button" class="nav-item" data-act="settings" data-arg="${k}" ${A.route === 'settings' && A.set === k ? 'aria-current="page"' : ''}>${icon(x, 18)}<span>${L(en, kh)}</span></button>`).join('')}</div></details>`
        : `<button type="button" class="nav-item" data-act="go" data-arg="${r}" data-tip="${esc(text)}" ${at(r)}>${icon(i)}<span>${text}</span>${count(r)}</button>`);
    const mine = `<button type="button" class="me" data-act="menu" data-arg="account" aria-haspopup="true" data-tip="${L('Account', 'គណនី')}">${person(me())}<span><b>${esc(t(me().name))}</b><small>${t(D.T.roles[me().role])}</small></span></button>`;
    const place = !many ? `<span class="place"><span><b>${name}</b></span></span>` : me().branch === null ? `<button type="button" class="place" data-act="menu" data-arg="branch" aria-haspopup="true" aria-label="${esc(L(`Branch: ${branchName(here())}`, `សាខា៖ ${branchName(here())}`))}">${icon('pin', 17)}<span><b>${name}</b><em>${branchName(here())}</em></span>${icon('down', 15)}</button>` : `<span class="place">${icon('pin', 17)}<span><b>${name}</b><em>${branchName(here())}</em></span></span>`;
    const brand = `<div class="brand">${logo()}<strong>${name}</strong></div>`;
    const list = groups.map(([g, items]) => `<div class="nav-group"><p>${g}</p>${items.map(link).join('')}</div>`).join('');
    const nowIn = groups.find((g) => g[1].some((x) => at(x[0]))) ?? groups[0];
    const rail = S.nav === 3 ? `<div class="rail">${logo()}${groups.map((g) => `<button type="button" data-act="go" data-arg="${g[1][0][0]}" ${g === nowIn ? 'aria-current="true"' : ''}>${icon(g[2], 21)}<span>${g[0]}</span></button>`).join('')}</div><div class="rail-panel"><h2>${nowIn[0]}</h2>${nowIn[1][0][0] === 'settings' ? SETTINGS.map(([k, x, en, kh]) => `<button type="button" class="nav-item" data-act="settings" data-arg="${k}" ${A.route === 'settings' && A.set === k ? 'aria-current="page"' : ''}>${icon(x)}<span>${L(en, kh)}</span></button>`).join('') : nowIn[1].map(link).join('')}</div>` : '';
    const top = S.nav === 4 ? `<nav class="top-nav" aria-label="${L('Main', 'ម៉ឺនុយមេ')}"><i class="slide"></i>${all.map(link).join('')}<button type="button" class="nav-item more-nav" data-act="menu" data-arg="more" aria-haspopup="true" hidden><span>${L('More', 'ផ្សេងទៀត')}</span>${icon('down', 15)}</button></nav>` : '';
    // The four pages this person opens most; the rest is behind “More”.
    const tabItems = [...new Set([...(may('reports') ? ['dashboard', 'list', 'reports', 'board'] : ['dashboard', 'board', 'schedule', 'requests']), ...all.map((x) => x[0])])].map((r) => all.find((x) => x[0] === r)).filter(Boolean).slice(0, 4).map((x) => (x[0] === 'dashboard' ? [x[0], x[1], L('Home', 'ដើម')] : x));
    return `<a class="skip" href="#page">${L('Skip to the page', 'រំលងទៅទំព័រ')}</a>
    <aside class="side" id="side" aria-label="${L('Menu', 'ម៉ឺនុយ')}">${rail}<div class="side-main">${brand}<nav aria-label="${L('Main', 'ម៉ឺនុយមេ')}"><i class="slide"></i>${list}</nav>${mine}</div></aside><div class="shade" data-act="drawer"></div>
    <div class="col"><header class="bar">${S.nav === 4 ? brand : ''}${btn('drawer', L('Menu', 'ម៉ឺនុយ'), { icon: 'menu', only: true, kind: 'quiet for-phone' })}${S.nav === 4 ? '' : btn('compact', L('Narrow or wide menu', 'បង្រួម ឬពង្រីកម៉ឺនុយ'), { icon: 'panel', only: true, kind: 'quiet for-desk' })}${S.nav === 4 ? '' : place}${top}<button type="button" class="jump" data-act="palette" aria-label="${L('Search everything', 'ស្វែងរកទាំងអស់')}">${icon('search', 18)}<span>${L('Search', 'ស្វែងរក')}</span><kbd>Ctrl K</kbd></button><div class="bar-end">${S.nav === 4 ? place : ''}${btn('mode', S.mode === 'dark' ? L('Light', 'ភ្លឺ') : L('Dark', 'ងងឹត'), { icon: S.mode === 'dark' ? 'sun' : 'moon', only: true, kind: 'quiet', arg: S.mode === 'dark' ? 'light' : 'dark' })}<span class="bell">${btn('menu', L('Needs attention', 'ត្រូវពិនិត្យ'), { icon: 'bell', only: true, kind: 'quiet', arg: 'bell' })}${Object.entries(counts).some(([r, n]) => n && allowed(r)) ? '<i></i>' : ''}</span>${[3, 4].includes(S.nav) ? `<button type="button" class="me" data-act="menu" data-arg="account" aria-label="${L('Account', 'គណនី')}">${person(me())}</button>` : ''}</div></header>
    ${BO.preview || API ? '' : `<div class="viewing">${icon('file', 17)}<p>${L('Sample data. Nothing you do here is saved.', 'ទិន្នន័យគំរូ។ អ្វីដែលអ្នកធ្វើនៅទីនេះ មិនត្រូវបានរក្សាទុកទេ។')}</p></div>`}
    ${!API && me().role ? `<div class="viewing">${icon('eye', 17)}<p>${L(`You are looking as <b>${esc(t(me().name))}</b>, ${t(D.T.roles[me().role])}`, `អ្នកកំពុងមើលក្នុងនាម <b>${esc(t(me().name))}</b>, ${t(D.T.roles[me().role])}`)}</p>${btn('role', L('Back to the owner', 'ត្រឡប់ទៅម្ចាស់'), { kind: 'small', arg: 'owner' })}</div>` : ''}
    <main id="page" tabindex="-1"></main></div>
    <nav class="tabbar" aria-label="${L('Main', 'ម៉ឺនុយមេ')}">${tabItems.map(([r, i, text]) => `<button type="button" data-act="go" data-arg="${r}" ${at(r)}>${icon(i, 22)}<span>${text}</span></button>`).join('')}<button type="button" data-act="drawer">${icon('menu', 22)}<span>${L('More', 'ផ្សេងទៀត')}</span></button></nav>`;
}
const waiting = () => ({
    loading: () => `${head('<span class="bone w30"></span>', '')}<div class="kpis">${'<div class="kpi"><span class="bone w50"></span><span class="bone tall w70"></span><span class="bone w40"></span></div>'.repeat(4)}</div><section class="card">${'<span class="bone row"></span>'.repeat(6)}</section><p class="sr" role="status">${L('Loading', 'កំពុងផ្ទុក')}</p>`,
    empty: () => `<section class="card">${empty(D.T.icon, L(`No ${D.T.many[0].toLowerCase()} yet`, `មិនទាន់មាន${D.T.many[1]}`), L(`Add the first ${D.T.one[0]}. The dashboard and reports fill up by themselves.`, `បន្ថែម${D.T.one[1]}ដំបូង។ ផ្ទាំងគ្រប់គ្រង និងរបាយការណ៍នឹងបង្ហាញដោយខ្លួនឯង។`), newButton())}</section>`,
    error: () => `<section class="card">${empty('alert', L('The page could not load', 'បើកទំព័រនេះមិនបាន'), L('Check the internet connection, then try again. Nothing was lost.', 'សូមពិនិត្យអ៊ីនធឺណិត រួចសាកម្ដងទៀត។ ទិន្នន័យមិនបាត់ទេ។'), btn('retry', L('Try again', 'សាកម្ដងទៀត'), { icon: 'refresh', kind: 'primary' }))}</section>`,
}[S.state])();

// The page is drawn again, and each chart moves from what it showed to what it shows now.
function redrawCharts() { const old = memory(); render(); animate($$('[data-chart]'), old); }
function render(enter = false) {
    const root = document.documentElement, page = $('#page'), keep = document.activeElement?.closest?.('[data-act]'), mark = keep && [keep.dataset.act, keep.dataset.arg, !!keep.closest('#page')], y = scrollY;
    D = SHOPS[S.trade] ??= shop(S.trade);
    if (API) S.role = me() ? kindOf(me()) : 'staff'; else if (kindOf(me()) !== S.role) D.me = STANDS[S.role];
    if (!me() && A.route !== 'login') A.route = 'login';
    D.days = !me() ? D.all : here() === 'all' ? D.all : D.books[here()];
    TIP.length = 0;
    root.lang = S.lang;
    for (const k of ['look', 'tone', 'mode', 'font', 'motion', 'nav', 'phone', 'dense', 'trade', 'board']) root.dataset[k] = S[k];
    root.dataset.route = A.route;
    root.toggleAttribute('data-compact', compact ?? (innerWidth <= 1080 && !isPhone()));
    root.toggleAttribute('data-drawer', drawer);
    if (S.look === 'band') root.dataset.band = ['login', 'detail', 'form', 'invoice'].includes(A.route) || !me() || !allowed(A.route) ? 'low' : 'high';
    const old = $$('.slide').map((s) => s.style.cssText);
    if (A.route === 'login') document.body.innerHTML = login() + '<div id="toasts" role="status"></div>';
    else {
        const nav = $('.side nav')?.scrollTop;
        document.body.innerHTML = shell() + '<div id="toasts" role="status"></div>';
        if (nav) $('.side nav').scrollTop = nav;
        $('#page').innerHTML = !allowed(A.route) ? shut403() : S.state !== 'normal' && ['dashboard', 'list', 'reports', 'charts'].includes(A.route) ? waiting() : PAGES[A.route]();
        // The narrow menu keeps its groups shut, or their text would be cut.
        if (root.hasAttribute('data-compact') && !isPhone()) $$('.side details').forEach((d) => (d.open = false));
        $$('.slide').forEach((s, i) => (s.style.cssText = old[i] ?? ''));
    }
    track();
    fitTop();
    slide(!old.length);
    watch.disconnect(); skip = true; $$('.slide').forEach((s) => watch.observe(s.parentElement));
    drawer || $('#side')?.toggleAttribute('inert', isPhone());
    if (enter) {
        scrollTo(0, 0);
        $$('#page > *, .login > *').forEach((el, i) => { el.style.setProperty('--n', Math.min(i, 6)); el.classList.add('enter'); });
        root.classList.add('draw');
        if (S.motion === 'lively' && !still()) countUp();
        setTimeout(() => root.classList.remove('draw'), 1600);
        animate($$('[data-chart]'));
    } else {
        scrollTo(0, y);
        if (mark) $$(`[data-act="${mark[0]}"]`).find((b) => b.dataset.arg === mark[1] && !!b.closest('#page') === mark[2] && b.offsetParent)?.focus({ preventScroll: true });
    }
}
// Across the top: what does not fit goes behind “More”.
function fitTop() {
    const nav = $('.top-nav'), more = $('.more-nav');
    if (!nav || !nav.offsetParent) return;
    const items = $$('.nav-item:not(.more-nav)', nav);
    items.forEach((x) => (x.hidden = false)); more.hidden = true; more.removeAttribute('aria-current');
    for (let i = items.length - 1; i > 0 && nav.scrollWidth > nav.clientWidth + 1; i--) { more.hidden = false; items[i].hidden = true; }
    if (items.some((x) => x.hidden && x.hasAttribute('aria-current'))) more.setAttribute('aria-current', 'page');
}
// The coloured shape behind the current menu item glides to the next one.
function slide(jump) {
    for (const s of $$('.slide')) {
        const on = $$('[aria-current="page"]', s.parentElement).find((x) => x.offsetParent) ?? (document.documentElement.hasAttribute('data-compact') && A.route === 'settings' ? $('summary', s.parentElement) : null);
        s.hidden = !on;
        if (!on) continue;
        const a = on.getBoundingClientRect(), b = s.parentElement.getBoundingClientRect();
        const put = () => Object.assign(s.style, { width: `${a.width}px`, height: `${a.height}px`, translate: `${a.left - b.left + s.parentElement.scrollLeft}px ${a.top - b.top + s.parentElement.scrollTop}px` });
        if (jump || !s.style.width) { s.style.transition = 'none'; put(); s.offsetWidth; s.style.transition = ''; } else { s.offsetWidth; put(); }
    }
}
let skip = true;
const watch = new ResizeObserver(() => { if (skip) skip = false; else slide(true); });
document.fonts.addEventListener('loadingdone', () => { fitTop(); slide(true); });
function countUp() {
    for (const el of $$('[data-count]')) {
        const to = +el.dataset.count, f = FMT[el.dataset.fmt], from = performance.now();
        const step = (now) => { const p = Math.min(1, (now - from) / 700); el.textContent = f(to * (1 - (1 - p) ** 3)); if (p < 1 && el.isConnected) requestAnimationFrame(step); };
        requestAnimationFrame(step);
    }
}
function go(route, more = {}) {
    if (isDirty()) return ask(L('Leave without saving?', 'ចាកចេញដោយមិនរក្សាទុក?'), L('Your changes on this page will be lost.', 'ការកែលើទំព័រនេះនឹងបាត់។'), L('Leave', 'ចាកចេញ'), () => { dirty = false; go(route, more); });
    const name = A.route === 'detail' || route === 'detail';
    if (!D.prefs.remember && route === 'list' && !more.keep) Object.assign(A, { q: '', cat: '', st: '', page: 1 });
    if (route !== 'newbill') A.draft = null;
    if (route !== 'import') A.imp = null;
    const same = A.route === route && !Object.keys(more).length, from = A.route;
    Object.assign(A, { route }, more);
    drawer = false; closeAll();
    const draw = () => { render(!same); $('#page')?.focus({ preventScroll: true }); };
    // The picture of a record travels from the list to its own page.
    if (name && from !== route && document.startViewTransition && !still() && !document.hidden) {
        const tag = () => { $$('.face').forEach((f) => (f.style.viewTransitionName = '')); const f = A.route === 'detail' ? $('.record-head .face') : $(`[data-row="${A.id}"] .face`); if (f) f.style.viewTransitionName = 'record'; };
        const f = $(`[data-row="${A.id}"] .face`) ?? $('.record-head .face');
        if (f) f.style.viewTransitionName = 'record';
        document.startViewTransition(() => { draw(); $$('.enter').forEach((e) => e.classList.remove('enter')); tag(); }).finished.finally(() => $$('.face').forEach((x) => (x.style.viewTransitionName = '')));
    } else draw();
    tell({ route: A.route });
}
/* The address follows the page: #/list, #/detail/7. So a link, a reload and the Back button work. Not inside the preview. */
const ALONE = parent === window;
const address = () => '#/' + [A.route, A.route === 'detail' || A.route === 'form' ? A.id : A.route === 'invoice' ? A.bill : A.route === 'settings' ? A.set : null].filter((x) => x !== null && x !== undefined).join('/');
function track() {
    if (!ALONE || A.route === 'login') return;
    const page = NAV().flatMap((g) => g[1]).find((x) => x[0] === (UNDER[A.route] ?? A.route));
    document.title = [page?.[2], t(D.info.name)].filter(Boolean).join(' · ');
    if (location.hash !== address()) history[location.hash ? 'pushState' : 'replaceState'](null, '', address());
}
function fromAddress() {
    const [route, id] = location.hash.replace(/^#\//, '').split('/');
    return !PAGES[route] || !hasPage(route) ? null : [route, route === 'detail' ? { id: +id } : route === 'form' ? { id: +id || null } : route === 'invoice' ? { bill: +id } : route === 'settings' ? { set: id || 'general' } : {}];
}
addEventListener('popstate', () => {
    const to = fromAddress();
    if (!ALONE || !me() || !to) return;
    if (isDirty() || $('dialog[data-dirty="1"]')) history.pushState(null, '', address());
    if (!$('dialog[data-dirty="1"]')) go(to[0], { ...to[1], keep: 1 });
});
const tell = (m) => parent !== window && parent.postMessage({ bo: 1, ...m }, '*');
const set = (v) => { Object.assign(S, v); remember(); render(); tell({ set: v }); };
const redraw = () => { const box = $('#rows'); if (!box) return render(); TIP.length = 0; box.innerHTML = rowsView(); };
const note = (kind, what) => D.log.unshift({ id: Date.now(), at: new Date(), who: D.me, kind, what });

/* ---------- Messages, menus and dialogs ---------- */
function toast(text, undo) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `${icon('check', 18)}<span>${text}</span>${undo ? `<button type="button">${L('Undo', 'ត្រឡប់វិញ')}</button>` : ''}`;
    if (undo) el.lastChild.onclick = () => { undo(); el.remove(); };
    $$('#toasts .toast').slice(0, -1).forEach((x) => x.remove());
    $('#toasts').append(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 250); }, undo ? 7000 : 3200);
}
function closeAll() { $('.pop')?.remove(); $$('dialog').forEach((d) => d.remove()); }
function dialog(html, cls = 'modal') {
    closeAll();
    const d = document.createElement('dialog');
    d.className = cls;
    d.innerHTML = html;
    document.body.append(d);
    d.addEventListener('click', (e) => { if (e.target === d && d.dataset.dirty !== '1') shut(d); });
    d.addEventListener('close', () => setTimeout(() => d.remove(), 260));
    d.showModal();
    return d;
}
const shut = (d = $('dialog[open]')) => d?.close();
const sheet = (title, body, foot, form) => `<form data-form="${form}" novalidate><header class="dialog-head"><h2>${title}</h2>${btn('shut', L('Close', 'បិទ'), { icon: 'x', only: true, kind: 'quiet' })}</header><div class="dialog-body fields">${body}</div><footer class="form-foot">${foot}</footer></form>`;
function ask(title, text, yes, then, danger = true) {
    const d = dialog(`<div class="ask"><span class="mark ${danger ? 'bad' : 'info'}">${icon('alert', 22)}</span><h2>${title}</h2><p>${text}</p><footer class="form-foot">${btn('shut', L('Cancel', 'បោះបង់'))}${btn('yes', yes, { kind: danger ? 'danger' : 'primary' })}</footer></div>`, 'modal small');
    $('[data-act="yes"]', d).onclick = () => { shut(d); then(); };
}
function popover(from, html, cls = '') {
    const had = $('.pop')?.dataset.for === from.dataset.arg;
    $('.pop')?.remove();
    if (had) return;
    const p = document.createElement('div'), r = from.getBoundingClientRect();
    p.className = `pop ${cls}`; p.dataset.for = from.dataset.arg; p.innerHTML = html;
    document.body.append(p);
    const w = p.offsetWidth, h = p.offsetHeight, under = r.bottom + 8 + h < innerHeight;
    p.style.left = `${Math.max(10, Math.min(innerWidth - w - 10, r.left > innerWidth / 2 ? r.right - w : r.left))}px`;
    p.style.top = `${under ? r.bottom + 8 : Math.max(10, r.top - h - 8)}px`;
    p.style.transformOrigin = under ? 'top' : 'bottom';
    $('button', p)?.focus();
}
function palette() {
    const d = dialog(`<label class="find">${icon('search', 20)}<span class="sr">${L('Search everything', 'ស្វែងរកទាំងអស់')}</span><input type="search" autocomplete="off" placeholder="${L('Go to a page or a record', 'ទៅទំព័រ ឬទិន្នន័យ')}"></label><ul class="hits" role="listbox"></ul>`, 'modal palette');
    const input = $('input', d), box = $('.hits', d);
    let hits = [], on = 0;
    const draw = () => {
        const q = input.value.trim().toLowerCase(), pages = NAV().flatMap((g) => g[1]).map(([r, i, text]) => [text, i, () => go(r), L('Page', 'ទំព័រ')]);
        const doing = L('Action', 'សកម្មភាព'), more = [...(may('records') ? [[formTitle(), 'plus', () => openForm(), doing], ...(allowed('import') ? [[L('Import from a file', 'នាំចូលពីឯកសារ'), 'upload', () => go('import'), doing]] : [])] : []), ...(may('invoices') ? [[L('New invoice', 'វិក្កយបត្រថ្មី'), 'bill', () => go('newbill'), doing]] : []), ...(hasPage('requests') ? [[L('New request', 'សំណើថ្មី'), 'inbox', () => { go('requests'); askForm(); }, doing]] : []), ...settingsOf().map(([k, i, en, kh]) => [L(en, kh), i, () => go('settings', { set: k }), L('Settings', 'ការកំណត់')])];
        hits = [...pages, ...more, ...(q ? D.rows.map((r) => [t(r.name), D.T.cats[r.cat][2], () => go('detail', { id: r.id }), t(D.T.many), r.name.join(' ')]) : [])].filter((h) => `${h[0]} ${h[4] ?? ''}`.toLowerCase().includes(q)).slice(0, 8);
        on = Math.min(on, Math.max(0, hits.length - 1));
        box.innerHTML = hits.map((h, i) => `<li role="option" aria-selected="${i === on}" data-n="${i}">${icon(h[1], 18)}<span>${esc(h[0])}</span><small>${h[3]}</small></li>`).join('') || `<li class="muted">${L('Nothing matches', 'រកមិនឃើញ')}</li>`;
    };
    input.oninput = () => { on = 0; draw(); };
    input.onkeydown = (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); on = (on + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % (hits.length || 1); draw(); } if (e.key === 'Enter' && hits[on]) { e.preventDefault(); shut(d); hits[on][2](); } };
    box.onclick = (e) => { const n = e.target.closest('[data-n]'); if (n) { shut(d); hits[+n.dataset.n][2](); } };
    draw();
}

/* ---------- Records ---------- */
let dirty = false;
const isDirty = () => dirty;
function openForm(id) {
    if (!may('records')) return;
    const r = D.rows.find((x) => x.id === +id);
    if (S.form === 3) return go('form', { id: r?.id ?? null });
    const d = dialog(sheet(formTitle(r), fields(r), btn('shut', L('Cancel', 'បោះបង់')) + btn('', L('Save', 'រក្សាទុក'), { kind: 'primary', type: 'submit' }), 'record'), S.form === 2 ? 'drawer' : 'modal');
    d.dataset.id = r?.id ?? '';
    $('[name="name"]', d).focus();
}
// A new thing gets its number here in the sample. With a server it gets a number below zero until the server gives the real one.
let unsaved = 0;
const newId = (list) => (API ? --unsaved : Math.max(0, ...list.map((x) => x.id)) + 1);
const newRow = () => (API ? { id: --unsaved, code: '…' } : { id: D.next, code: `${D.T.code}-${100 + D.next++}` });
function wrong(form, name, text) {
    const input = form.elements[name], box = input.closest('.field').querySelector('.wrong');
    input.toggleAttribute('aria-invalid', !!text);
    if (box) box.textContent = text;
    return !!text;
}
const read = (form) => ({ name: form.name.value.trim(), cat: +form.cat.value, amount: parseFloat(form.amount.value.replace(',', '.')), num: parseInt(form.num.value || '0', 10), status: +form.status.value, note: form.note.value.trim() });
function check(form) {
    const v = read(form), T = D.T;
    const errors = [wrong(form, 'name', v.name ? '' : L('Write a name', 'សូមសរសេរឈ្មោះ')), wrong(form, 'amount', v.amount >= 0 ? '' : L('Write a number, for example 4.50', 'សូមសរសេរលេខ ឧទាហរណ៍ 4.50')), wrong(form, 'num', v.num >= 0 && (T.unit !== '%' || v.num <= 100) ? '' : T.unit === '%' ? L('Write 0 to 100', 'សូមសរសេរ 0 ដល់ 100') : L('Write a whole number', 'សូមសរសេរលេខគត់'))];
    if (errors.some(Boolean)) { $('[aria-invalid]', form).focus(); return null; }
    return v;
}
function save(form) {
    const v = check(form), id = +(form.closest('dialog')?.dataset.id ?? A.id) || null, r = D.rows.find((x) => x.id === id);
    if (!v) return;
    const name = r ? r.name.map((n, i) => (i === (km() ? 1 : 0) ? v.name : r.name[0] === r.name[1] ? v.name : n)) : [v.name, v.name], before = r && { ...r };
    if (r) Object.assign(r, v, { name }); else D.rows.push({ ...v, name, ...newRow(), at: new Date(), hist: [0, 0, 0, 0, 0, D.T.unit ? v.num : 0] });
    const now = r ?? D.rows.at(-1);
    note(r ? 'edit' : 'add', now.name);
    shut();
    if (A.route === 'form') { A.route = r ? 'detail' : 'list'; A.id = now.id; }
    if (!r) { Object.assign(A, { q: '', cat: '', st: '', page: 1, sort: 'id', dir: -1 }); if (A.route !== 'list') A.route = 'list'; }
    render(); flash(now.id); tell({ route: A.route });
    toast(r ? L('Changes saved', 'បានរក្សាទុក') : L(`${esc(v.name)} added`, `បានបន្ថែម ${esc(v.name)}`), r && (() => { Object.assign(r, before); render(); }));
}
const flash = (id) => $$(`[data-row="${id}"]`).forEach((x) => x.classList.add('flash'));
function remove(arg) {
    if (!may('remove')) return;
    const ids = arg === 'many' ? [...A.sel] : [+arg], gone = D.rows.filter((r) => ids.includes(r.id));
    if (!gone.length) return;
    const what = gone.length === 1 ? t(gone[0].name) : L(`${gone.length} records`, `${gone.length} ទិន្នន័យ`);
    const run = () => {
        const before = [...D.rows], run2 = () => { D.rows = D.rows.filter((r) => !ids.includes(r.id)); A.sel.clear(); note('delete', gone.length === 1 ? gone[0].name : [`${gone.length} records`, `${gone.length} ទិន្នន័យ`]); if (['detail', 'form'].includes(A.route)) A.route = 'list'; render(); toast(L(`${esc(what)} deleted`, `បានលុប ${esc(what)}`), () => { D.rows = before; render(); gone.forEach((g) => flash(g.id)); }); };
        const rows = ids.flatMap((id) => $$(`[data-row="${id}"]`));
        if (still() || !rows.length) return run2();
        rows.forEach((x) => x.classList.add('leave'));
        setTimeout(run2, 220);
    };
    D.prefs.confirm ? ask(L(`Delete ${esc(what)}?`, `លុប ${esc(what)}?`), L('You can undo it right after.', 'អ្នកអាចត្រឡប់វិញបានភ្លាមៗក្រោយលុប។'), L('Delete', 'លុប'), run) : run();
}
function status(id, to) { const r = D.rows.find((x) => x.id === id); if (r.status === to) return; const old = r.status; r.status = to; note('status', r.name); render(); toast(L('Status changed', 'បានប្ដូរស្ថានភាព'), () => { r.status = old; render(); }); }
function csv(name, rows) {
    const text = '\ufeff' + rows.map((r) => r.map((c) => { const v = String(c); return `"${(/^[=+\-@\t\r]/.test(v) && typeof c === 'string' ? `'${v}` : v).replaceAll('"', '""')}"`; }).join(',')).join('\r\n'), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = `${name}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast(L('File downloaded', 'បានទាញយកឯកសារ'));
}
function shiftForm(arg) {
    if (!may('plan')) return;
    const s = D.shifts.find((x) => String(x.id) === arg), d = s ? s.day : +(arg.split(':')[1] ?? weekday(TODAY)), hours = (now, a, b) => Array.from({ length: b - a + 1 }, (_, i) => `<option value="${a + i}" ${now === a + i ? 'selected' : ''}>${hour(a + i)}</option>`).join('');
    const body = `<label class="field full"><span>${L('Person', 'បុគ្គលិក')}</span><select name="who">${crew().filter((m) => m.on || m.id === s?.who).map((m) => `<option value="${m.id}" ${m.id === (s?.who ?? 1) ? 'selected' : ''}>${esc(nameOf(m))}</option>`).join('')}</select><em class="wrong" role="alert"></em></label><label class="field full"><span>${L('Day', 'ថ្ងៃ')}</span><select name="day">${WEEK.map((w, i) => `<option value="${i}" ${i === d ? 'selected' : ''}>${L(w[0], w[1])}</option>`).join('')}</select></label><label class="field"><span>${L('From', 'ពី')}</span><select name="from">${hours(s?.from ?? 8, 5, 22)}</select></label><label class="field"><span>${L('To', 'ដល់')}</span><select name="to">${hours(s?.to ?? 16, 6, 23)}</select><em class="wrong" role="alert"></em></label>`;
    const x = dialog(sheet(s ? L('Change shift', 'កែវេន') : L('Add shift', 'បន្ថែមវេន'), body, (s ? btn('unshift', L('Delete', 'លុប'), { icon: 'trash', arg: s.id, kind: 'start' }) : '') + btn('shut', L('Cancel', 'បោះបង់')) + btn('', L('Save', 'រក្សាទុក'), { kind: 'primary', type: 'submit' }), 'shift'), S.form === 2 ? 'drawer' : 'modal');
    x.dataset.id = s?.id ?? '';
}
const clash = (v, id) => D.shifts.some((s) => s.id !== id && s.week === A.week && s.day === v.day && s.who === v.who && s.from < v.to && s.to > v.from);

/* ---------- What each button does ---------- */
const ACTS = {
    go: (v) => go(v || 'dashboard'), open: (v) => go('detail', { id: +v }), new: () => openForm(), edit: (v) => openForm(v), delete: remove,
    peek: (v) => { if (isPhone()) return go('detail', { id: +v }); A.id = +v; redraw(); $(`[data-act="peek"][data-arg="${v}"]`)?.focus({ preventScroll: true }); },
    settings: (v) => go('settings', { set: v }), filter: (v) => go('list', { st: String(v), q: '', cat: '', page: 1, keep: 1 }), nextweek: () => go('schedule', { week: 1 }),
    st: (v) => { A.st = v; A.page = 1; redraw(); $(`[data-act="st"][data-arg="${v}"]`)?.focus(); }, clear: () => { Object.assign(A, { q: '', cat: '', st: '', page: 1 }); render(); }, page: (v) => { A.page = +v; redraw(); }, unpick: () => { A.sel.clear(); redraw(); },
    sort: (v) => { if (A.sort === v) A.dir = -A.dir; else { A.sort = v; A.dir = 1; } redraw(); $(`[data-act="sort"][data-arg="${v}"]`)?.focus(); },
    style: (v) => { A.page = 1; set({ list: +v }); }, period: (v) => { A.period = v; redrawCharts(); }, chart: (v) => { A.table = v === 'table'; if (!A.table) { S.chart = +v; tell({ set: { chart: +v } }); } redrawCharts(); }, share: (v) => { S.share = +v; tell({ set: { share: +v } }); redrawCharts(); }, days: (v) => { S.days = +v; tell({ set: { days: +v } }); redrawCharts(); },
    replay: (_, b) => animate($$('[data-chart]', b.closest('.card'))), pause: () => { paused = !liveOff(); if (paused === still()) paused = null; render(); },
    setstatus: (v) => { const [id, to] = v.split(':').map(Number); status(id, to); }, week: (v) => { A.week = +v ? Math.max(-1, Math.min(1, A.week + +v)) : 0; render(); },
    shift: shiftForm, unshift: (v) => { const old = [...D.shifts]; D.shifts = D.shifts.filter((s) => s.id !== +v); shut(); note('schedule'); render(); toast(L('Shift deleted', 'បានលុបវេន'), () => { D.shifts = old; render(); }); },
    stafftab: (v) => { A.staff = v; render(); }, kind: (v) => { A.kind = v; render(); }, mode: (v) => set({ mode: v }), lang: (v) => set({ lang: v }), role: (v) => { if (dirty) return go(A.route); D.me = STANDS[v]; S.role = v; A.sel.clear(); tell({ set: { role: v } }); if (!allowed(A.route)) A.route = 'dashboard'; go(A.route, { by: '' }); },
    branch: (v) => { D.branch = v === 'all' ? v : +v; Object.assign(A, { by: '' }); redrawCharts(); toast(L(`Showing ${branchName(D.branch)}`, `កំពុងបង្ហាញ ${branchName(D.branch)}`)); }, dense: (v) => set({ dense: v }),
    member: (v) => { const m = D.team.find((x) => x.id === +v); m.on = !m.on; flip(); note('staff'); setTimeout(render, 240); }, right: (v) => { const [i, j] = v.split(':'); D.can[i][j] = D.can[i][j] ? 0 : 1; flip(); note('staff'); }, pref: (v) => { D.prefs[v] = !D.prefs[v]; flip(); remember(); BO.preview && note('settings'); },
    invite: () => dialog(sheet(L('Add staff', 'បន្ថែមបុគ្គលិក'), `<label class="field full"><span>${L('Name', 'ឈ្មោះ')} *</span><input name="name" autocomplete="off"><em class="wrong" role="alert"></em></label><label class="field full"><span>${L('Role', 'តួនាទី')}</span><select name="role">${D.T.roles.map((r, i) => (i > me().role ? `<option value="${i}">${t(r)}</option>` : '')).join('')}</select></label>${!many ? '' : `<label class="field full"><span>${L('Branch', 'សាខា')}</span><select name="branch">${BRANCHES.map((b, i) => (me().branch === null || me().branch === i ? `<option value="${i}" ${here() === i ? 'selected' : ''}>${t(b)}</option>` : '')).join('')}${me().branch === null ? `<option value="">${L('Every branch', 'គ្រប់សាខា')}</option>` : ''}</select></label>`}${API ? `<label class="field full"><span>${L('Username', 'ឈ្មោះអ្នកប្រើ')} *</span><input name="login" autocomplete="off" autocapitalize="none"><em class="wrong" role="alert"></em></label>` : ''}`, btn('shut', L('Cancel', 'បោះបង់')) + btn('', L('Add', 'បន្ថែម'), { kind: 'primary', type: 'submit' }), 'invite'), S.form === 2 ? 'drawer' : 'modal'),
    drawer: () => { drawer = !drawer; document.documentElement.toggleAttribute('data-drawer', drawer); $('#side').toggleAttribute('inert', !drawer); if (drawer) { slide(true); $('#side .nav-item')?.focus(); } },
    compact: () => { compact = !document.documentElement.hasAttribute('data-compact'); document.documentElement.toggleAttribute('data-compact', compact); if (compact) $$('.side details').forEach((d) => (d.open = false)); slide(true); setTimeout(() => slide(true), 300); },
    palette, shut: () => shut(), yes: () => {}, retry: () => set({ state: 'normal' }), discard: () => { dirty = false; render(); },
    menu: (v, from) => popover(from, v === 'bell' ? `<h2>${L('Needs attention', 'ត្រូវពិនិត្យ')}</h2>${todoList()}` : v === 'branch' ? ['all', ...BRANCHES.keys()].map((b) => `<button type="button" data-act="branch" data-arg="${b}" ${here() === b ? 'aria-current="true"' : ''}>${icon(b === 'all' ? 'home' : 'pin', 18)}${branchName(b)}${here() === b ? icon('check', 17, 'last') : ''}</button>`).join('') : v === 'more' ? NAV().flatMap((g) => g[1]).filter(([r]) => $(`.top-nav [data-arg="${r}"]`)?.hidden).map(([r, i, text]) => `<button type="button" data-act="go" data-arg="${r}" ${at(r)}>${icon(i, 18)}${text}</button>`).join('') : `<h2>${esc(t(me().name))}<small>${t(D.T.roles[me().role])} ${many ? ` · ${branchName(here())}` : ''}</small></h2>${API ? '' : `<p class="pop-label">${L('See it as', 'មើលក្នុងនាម')}</p>${ROLES().map(([k, text]) => `<button type="button" data-act="role" data-arg="${k}" ${S.role === k ? 'aria-current="true"' : ''}>${icon(k === 'owner' ? 'home' : k === 'manager' ? 'sliders' : 'users', 18)}${text}${S.role === k ? icon('check', 17, 'last') : ''}</button>`).join('')}<hr>`}<button type="button" data-act="settings" data-arg="looks">${icon('sun', 18)}${L('Appearance', 'រូបរាង')}</button>${BO.langs.length < 2 ? '' : `<button type="button" data-act="lang" data-arg="${km() ? 'en' : 'km'}">${icon('globe', 18)}${km() ? 'English' : 'ខ្មែរ'}</button>`}${API ? `<button type="button" data-act="password">${icon('lock', 18)}${L('Change password', 'ប្ដូរពាក្យសម្ងាត់')}</button>` : ''}<button type="button" data-act="signout">${icon('logout', 18)}${L('Sign out', 'ចាកចេញ')}</button>`, v),
    signout: () => { if (API) return signOut(); Object.assign(A, { pinWho: null, pin: '' }); go('login'); }, pinwho: (v) => { A.pinWho = +v; A.pin = ''; A.pinWrong = ''; render(true); }, pinback: () => { A.pinWho = null; render(true); },
    key: (v) => { if (v === 'x') A.pin = A.pin.slice(0, -1); else if (A.pin.length < 4) A.pin += v; $$('.pin .dots i').forEach((d, i) => d.classList.toggle('on', i < A.pin.length)); if (A.pin.length === 4) setTimeout(() => { if (A.route !== 'login') return; if (API) return signIn({ who: A.pinWho, pin: A.pin }); D.me = A.pinWho; S.role = kindOf(me()); tell({ set: { role: S.role } }); A.pin = ''; go('dashboard'); }, 260); },
    peekpass: () => { const i = $('[name="pass"]'); i.type = i.type === 'password' ? 'text' : 'password'; },
    export: () => csv('records', [['Code', L('Name', 'ឈ្មោះ'), t(D.T.cat), t(D.T.amount), t(D.T.num), L('Status', 'ស្ថានភាព')], ...found().map((r) => [r.code, t(r.name), t(D.T.cats[r.cat]), r.amount, r.num, t(D.T.status[r.status])])]),
    csv: () => csv(`report-${A.period}`, [[L('Date', 'កាលបរិច្ឆេទ'), t(D.T.income), t(D.T.count), L('Before', 'មុននេះ')], ...period(A.period).rows.map((r) => [r.long, r.now.sum, r.now.n, r.old.sum])]),
};
let last;
const flip = () => last?.setAttribute('aria-checked', last.getAttribute('aria-checked') !== 'true');

document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    hideTip();
    if (!e.target.closest('.pop') && !(b?.dataset.act === 'menu')) $('.pop')?.remove();
    if (e.target.closest('.skip')) { e.preventDefault(); $('#page').focus(); }
    const sum = e.target.closest('.side summary');
    if (sum && document.documentElement.hasAttribute('data-compact') && !isPhone()) { e.preventDefault(); return go('settings', { set: A.set }); }
    if (!b || b.disabled || b.type === 'submit') return;
    if (b.closest('.pop') && b.dataset.act !== 'menu') $('.pop')?.remove();
    last = b;
    ACTS[b.dataset.act]?.(b.dataset.arg ?? '', b);
});
document.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target, kind = f.dataset.form;
    if (kind === 'record') return save(f);
    if (kind === 'login') { const a = wrong(f, 'user', f.user.value.trim() ? '' : L('Write your email or username', 'សូមសរសេរអ៊ីមែល ឬឈ្មោះអ្នកប្រើ')), b = wrong(f, 'pass', f.pass.value ? '' : L('Write your password', 'សូមសរសេរពាក្យសម្ងាត់')); if (a || b) return $('[aria-invalid]', f).focus(); if (API) return signIn({ user: f.user.value.trim(), pass: f.pass.value }, f); note('login'); return go('dashboard'); }
    if (kind === 'general') { for (const k of ['phone', 'mail', 'start', 'end']) D.info[k] = f[k].value; for (const k of ['name', 'address']) { const i = km() ? 1 : 0; if (f[k].value.trim() !== D.info[k][i]) D.info[k] = D.info[k].with(i, f[k].value.trim() || D.info[k][i]); } dirty = false; note('settings'); render(); return toast(L('Settings saved', 'បានរក្សាទុកការកំណត់')); }
    if (kind === 'invite') { const n = f.name.value.trim(); if (wrong(f, 'name', n ? '' : L('Write a name', 'សូមសរសេរឈ្មោះ'))) return f.elements.name.focus(); if (API && wrong(f, 'login', /^[a-z0-9._-]{3,40}$/i.test(f.login.value.trim()) ? '' : L('3 letters or more, no spaces', 'យ៉ាងតិច 3 អក្សរ គ្មានដកឃ្លា'))) return f.login.focus(); D.team.push({ id: newId(D.team), name: [n, n], role: +f.role.value, branch: f.branch?.value ? +f.branch.value : null, on: true, seen: 0, ...(API && { login: f.login.value.trim() }) }); note('staff'); shut(); render(); return toast(L(`${esc(n)} added`, `បានបន្ថែម ${esc(n)}`)); }
    if (kind === 'shift') {
        const id = +f.closest('dialog').dataset.id, v = { who: +f.who.value, day: +f.day.value, from: +f.from.value, to: +f.to.value };
        if (wrong(f, 'to', v.to > v.from ? '' : L('Must be after the start', 'ត្រូវក្រោយម៉ោងចាប់ផ្ដើម')) || wrong(f, 'who', clash(v, id) ? L('Already works at that time', 'មានវេនម៉ោងនោះរួចហើយ') : '')) return;
        const s = D.shifts.find((x) => x.id === id);
        s ? Object.assign(s, v) : D.shifts.push({ ...v, week: A.week, id: newId(D.shifts) });
        note('schedule'); shut(); render(); toast(L('Schedule saved', 'បានរក្សាទុកកាលវិភាគ'));
    }
});
document.addEventListener('input', (e) => {
    const el = e.target, k = el.dataset.in;
    if (k === 'q') { A.q = el.value; A.page = 1; return redraw(); }
    const f = el.closest('form');
    if (el.hasAttribute('aria-invalid')) wrong(f, el.name, '');
    if (f?.dataset.form === 'general') { dirty = true; $('#save-bar').classList.add('on'); $('#save-bar').inert = false; }
    if (f?.dataset.form === 'record') { f.closest('dialog')?.setAttribute('data-dirty', '1'); if ($('#live')) { const v = read(f); $('#live').innerHTML = live({ ...v, name: [v.name, v.name], amount: v.amount || 0, code: D.rows.find((r) => r.id === A.id)?.code ?? `${D.T.code}-${100 + D.next}` }); } }
});
document.addEventListener('change', (e) => {
    const el = e.target, k = el.dataset.in;
    if (k === 'cat') { A.cat = el.value; A.page = 1; redraw(); }
    if (k === 'by') { A.by = el.value; render(); }
    if (k === 'sel') { el.checked ? A.sel.add(+el.value) : A.sel.delete(+el.value); redraw(); $(`[data-in="sel"][value="${el.value}"]`)?.focus({ preventScroll: true }); }
    if (k === 'all') { $$('[data-in="sel"]').forEach((x) => (el.checked ? A.sel.add(+x.value) : A.sel.delete(+x.value))); redraw(); $('[data-in="all"]')?.focus({ preventScroll: true }); }
    if (k === 'bulk' && el.value !== '') { const old = D.rows.filter((r) => A.sel.has(r.id)).map((r) => [r, r.status]); old.forEach(([r]) => (r.status = +el.value)); note('status', [`${old.length} records`, `${old.length} ទិន្នន័យ`]); A.sel.clear(); render(); toast(L('Status changed', 'បានប្ដូរស្ថានភាព'), () => { old.forEach(([r, s]) => (r.status = s)); render(); }); }
});
document.addEventListener('toggle', (e) => { if (e.target.matches?.('.side details')) { slide(); setTimeout(slide, 300); } }, true);
document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k' && A.route !== 'login') { e.preventDefault(); palette(); }
    if (e.key === 'Escape') { hideTip(); if ($('.pop')) $('.pop').remove(); else if (drawer) ACTS.drawer(); }
    if (A.route === 'login' && S.login === 3 && A.pinWho !== null) { if (/^\d$/.test(e.key)) ACTS.key(e.key); if (e.key === 'Backspace') ACTS.key('x'); }
    const p = e.target.closest?.('[data-plot]');
    if (p && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); const n = $$('[data-i]', p), i = n.findIndex((x) => x.classList.contains('on')); mark(p, n[Math.max(0, Math.min(n.length - 1, i < 0 ? n.length - 1 : i + (e.key === 'ArrowRight' ? 1 : -1)))]); }
});

/* ---------- Moving a shift, hints, resizing ---------- */
document.addEventListener('dragstart', (e) => { const s = e.target.closest?.('.shift[draggable]'); if (s) { e.dataTransfer.setData('text/plain', s.dataset.arg); e.dataTransfer.effectAllowed = 'move'; s.classList.add('lift'); } });
document.addEventListener('dragend', () => $$('.lift, .drop').forEach((x) => x.classList.remove('lift', 'drop')));
document.addEventListener('dragover', (e) => { const d = e.target.closest?.('.day-col'); $$('.drop').forEach((x) => x !== d && x.classList.remove('drop')); if (d) { e.preventDefault(); d.classList.add('drop'); } });
document.addEventListener('drop', (e) => {
    const d = e.target.closest?.('.day-col'), s = D?.shifts.find((x) => x.id === +e.dataTransfer.getData('text/plain'));
    if (!d || !s) return;
    e.preventDefault();
    const old = s.day, day = +d.dataset.day;
    if (day === old) return;
    if (clash({ ...s, day }, s.id)) return toast(L('They already work at that time', 'គេមានវេនម៉ោងនោះរួចហើយ'));
    s.day = day; note('schedule'); render(); toast(L('Shift moved', 'បានប្ដូរថ្ងៃវេន'), () => { s.day = old; render(); });
});
let tip;
function showTip(html, x, y, cls = '') {
    if (!tip?.isConnected) { tip = document.createElement('div'); document.body.append(tip); }
    tip.className = `tip ${cls}`; tip.innerHTML = html;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, cls === 'beside' ? x + 10 : x - w / 2))}px`;
    tip.style.top = `${cls === 'beside' ? y - h / 2 : y - h - 10 < 8 ? y + 18 : y - h - 10}px`;
}
function hideTip() { tip?.remove(); $$('[data-plot] .on').forEach((x) => x.classList.remove('on')); }
function mark(plot, tick) {
    $$('.on', plot).forEach((x) => x.classList.remove('on'));
    tick.classList.add('on');
    const r = tick.getBoundingClientRect(), v = $('.fillbar, .dot, .slab:last-child', tick)?.getBoundingClientRect() ?? r;
    showTip(TIP[plot.dataset.plot][tick.dataset.i], r.left + r.width / 2, v.top, 'chart');
}
document.addEventListener('pointermove', (e) => {
    const t1 = e.target.closest?.('[data-plot] [data-i]');
    if (t1?.matches('.tick')) return mark(t1.closest('.plot'), t1);
    if (t1) { $$('[data-plot] .on').forEach((x) => x.classList.remove('on')); t1.classList.add('on'); return showTip(TIP[t1.closest('[data-plot]').dataset.plot][t1.dataset.i], e.clientX, e.clientY, 'chart'); }
    if (tip?.isConnected && tip.classList.contains('chart') && !document.activeElement?.matches('[data-plot]')) hideTip();
});
const hint = (e) => {
    const b = e.target.closest?.('[data-tip]');
    if (!b) return;
    const nav = b.matches('.nav-item, .me'), narrow = document.documentElement.hasAttribute('data-compact') && b.closest('.side') && !isPhone();
    if (nav && !narrow) return;
    const r = b.getBoundingClientRect();
    nav ? showTip(esc(b.dataset.tip), r.right, r.top + r.height / 2, 'beside') : showTip(esc(b.dataset.tip), r.left + r.width / 2, r.top);
};
document.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') { if (e.target.closest?.('[data-tip]')) hint(e); else if (tip?.isConnected && !tip.classList.contains('chart')) hideTip(); } });
document.addEventListener('focusin', (e) => { if (e.target.matches?.(':focus-visible')) hint(e); });
document.addEventListener('focusout', hideTip);
let wide = innerWidth;
addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; if (isPhone() || compact === null) { drawer = false; document.documentElement.removeAttribute('data-drawer'); document.documentElement.toggleAttribute('data-compact', compact ?? (innerWidth <= 1080 && !isPhone())); } $('#side')?.toggleAttribute('inert', isPhone() && !drawer); hideTip(); fitTop(); slide(true); });
addEventListener('message', ({ data: m }) => {
    if (!m?.bo) return;
    if (m.state) {
        const trade = m.state.trade !== S.trade, first = !D, charts = ['chart', 'share', 'days'].some((k) => m.state[k] !== S[k]);
        Object.assign(S, m.state);
        if (trade) { A = { ...fresh(), route: { detail: 'list', form: 'list', invoice: 'invoices', newbill: 'invoices' }[A.route] ?? A.route }; dirty = false; closeAll(); }
        if (m.state.chart !== undefined && charts) A.table = false;
        if (charts && !(first || trade || m.replay)) redrawCharts(); else render(first || trade || m.replay);
    }
    if (m.route) { dirty = false; go(m.route, m.route === 'detail' ? { id: A.id ?? 2 } : m.route === 'form' ? { id: null } : m.route === 'invoice' ? { bill: A.bill ?? D.bills.find(inside).id } : {}); }
    if (m.find) setTimeout(() => $(`[data-part="${m.find}"]`)?.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' }), 60);
    if (m.act === 'form') { dirty = false; drawer = false; closeAll(); if (S.form !== 3) { Object.assign(A, { route: 'list' }); render(true); } openForm(); }
    if (m.replay && !m.state) render(true);
});
window.addEventListener('DOMContentLoaded', () => {
    if (ALONE && API) return start();
    if (ALONE) { D = SHOPS[S.trade] = shop(S.trade); Object.assign(D.prefs, !BO.preview && own().prefs); const to = fromAddress(); if (to) Object.assign(A, { route: to[0] }, to[1]); render(true); }
    tell({ ready: 1 });
});
