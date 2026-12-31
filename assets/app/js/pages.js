// One function per page. Each returns HTML; app.js puts it on the screen and listens.
const head = (title, note, actions = '', back = '') => `<header class="page-head"><div>${back}<h1>${title}</h1>${note ? `<p>${note}</p>` : ''}</div><div class="actions">${actions}</div></header>`;
const newButton = () => (!may('records') ? '' : btn('new', L(`Add ${D.T.one[0]}`, `បន្ថែម${D.T.one[1]}`), { icon: 'plus', kind: 'primary' }));
const who = (id) => D.team.find((m) => m.id === id) ?? { id: -1, name: ['Former staff', 'បុគ្គលិកចាស់'], role: 0 };
const act = (e) => ({
    add: L(`added ${t(e.what ?? ['', ''])}`, `បានបន្ថែម ${t(e.what ?? ['', ''])}`), edit: L(`changed ${t(e.what ?? ['', ''])}`, `បានកែ ${t(e.what ?? ['', ''])}`), delete: L(`deleted ${t(e.what ?? ['', ''])}`, `បានលុប ${t(e.what ?? ['', ''])}`),
    status: L(`changed the status of ${t(e.what ?? ['', ''])}`, `បានប្ដូរស្ថានភាព ${t(e.what ?? ['', ''])}`), login: L('signed in', 'បានចូលប្រព័ន្ធ'), settings: L('saved the settings', 'បានរក្សាទុកការកំណត់'), schedule: L('changed the schedule', 'បានកែកាលវិភាគ'), staff: L('changed staff access', 'បានកែសិទ្ធិបុគ្គលិក'), task: L(`moved the task “${t(e.what ?? ['', ''])}”`, `បានប្ដូរការងារ «${t(e.what ?? ['', ''])}»`),
    invoice: L(`changed invoice ${t(e.what ?? ['', ''])}`, `បានកែវិក្កយបត្រ ${t(e.what ?? ['', ''])}`), request: L(`answered or sent a request: ${t(e.what ?? ['', ''])}`, `បានផ្ញើ ឬឆ្លើយសំណើ៖ ${t(e.what ?? ['', ''])}`), import: L(`imported ${t(e.what ?? ['', ''])}`, `បាននាំចូល ${t(e.what ?? ['', ''])}`),
})[e.kind];
const KIND = { add: 'plus', edit: 'edit', delete: 'trash', status: 'refresh', login: 'lock', settings: 'settings', schedule: 'calendar', staff: 'users', task: 'board', invoice: 'bill', request: 'inbox', import: 'upload' };
const feed = (list) => `<ol class="feed">${list.map((e) => `<li><span class="mark k-${e.kind}">${icon(KIND[e.kind], 16)}</span><p><b>${esc(nameOf(who(e.who)))}</b> ${esc(act(e))}<time>${ago((Date.now() - e.at) / 6e4)}</time></p></li>`).join('')}</ol>`;

/* ---------- What needs a person ---------- */
function todo() {
    const T = D.T, n = D.rows.filter((r) => r.status === T.watch).length, out = [];
    if (n) out.push({ icon: 'alert', tone: T.status[T.watch][2], text: L(`${n} ${T.watchText[0][n === 1 ? 0 : 1]}`, T.watchText[1].replace('#', n)), act: 'filter', arg: T.watch, go: L('See them', 'មើល') });
    const asks = D.asks.filter(waitsForMe).length, late = may('invoices') ? D.bills.filter((b) => inside(b) && billState(b) === 'late').length : 0;
    if (asks && hasPage('requests')) out.push({ icon: 'inbox', tone: 'warn', text: L(`${asks} request${asks > 1 ? 's wait' : ' waits'} for your answer`, `សំណើ ${asks} រង់ចាំចម្លើយពីអ្នក`), act: 'go', arg: 'requests', go: L('Answer', 'ឆ្លើយ') });
    if (late) out.push({ icon: 'bill', tone: 'bad', text: L(`${late} invoice${late > 1 ? 's are' : ' is'} late`, `វិក្កយបត្រ ${late} ហួសថ្ងៃបង់`), act: 'billtab', arg: 'late', go: L('See them', 'មើល') });
    const week = D.shifts.filter((s) => s.week === 1 && inside(who(s.who))).length;
    if (may('plan') && hasPage('schedule')) out.push({ icon: 'calendar', tone: 'info', text: L(`Next week has ${week} shifts planned`, `សប្ដាហ៍ក្រោយមាន ${week} វេន`), act: 'nextweek', go: L('Plan', 'រៀបចំ') });
    const off = may('staff') ? crew().filter((m) => !m.on).length : 0;
    if (off) out.push({ icon: 'users', tone: 'off', text: L(`${off} staff account${off > 1 ? 's are' : ' is'} switched off`, `គណនីបុគ្គលិក ${off} ត្រូវបានបិទ`), act: 'go', arg: 'staff', go: L('Check', 'ពិនិត្យ') });
    return out;
}
const todoList = () => (!todo().length ? `<p class="muted">${L('Nothing right now.', 'ពេលនេះគ្មានអ្វីទេ។')}</p>` : `<ul class="todo">${todo().map((x) => `<li><span class="mark ${x.tone}">${icon(x.icon, 17)}</span><p>${x.text}</p>${btn(x.act, x.go, { kind: 'small', arg: x.arg ?? '' })}</li>`).join('')}</ul>`);
function metrics(p, prev) {
    const T = D.T, w = D.rows.filter((r) => r.status === T.watch).length, avg = (x) => (x.n ? x.sum / x.n : 0), m = [
        { label: t(T.income), v: p.now.sum, fmt: 'money', d: change(p.now.sum, p.old.sum), s: p.rows.map((r) => r.now.sum) },
        { label: t(T.count), v: p.now.n, fmt: 'num', d: change(p.now.n, p.old.n), s: p.rows.map((r) => r.now.n) },
        { label: t(T.avg), v: avg(p.now), fmt: 'cents', d: change(avg(p.now), avg(p.old)), s: p.rows.map((r) => avg(r.now)) },
    ];
    return m.map((x) => ({ ...x, note: prev })).concat({ label: `${t(T.many)}: ${t(T.status[T.watch])}`, v: w, fmt: 'num', of: D.rows.length, act: true });
}
const FMT = { money: (v) => money(v), num: (v) => num(v), cents: (v) => money(v, true), pct: (v) => `${Math.round(v)}%` };
const kpis = (list, { sparks = false } = {}) => `<div class="kpis">${list.map((x) => `<${x.act ? 'button type="button" data-act="filter" data-arg="' + D.T.watch + '"' : 'div'} class="kpi"><span class="kpi-label">${x.label}</span><strong data-count="${x.v}" data-fmt="${x.fmt}">${FMT[x.fmt](x.v)}</strong>${sparks && x.s ? spark(x.s) : ''}<small>${x.act ? L(`of ${x.of} in total`, `ក្នុងចំណោម ${x.of}`) : `${delta(x.d)} ${x.note}`}</small></${x.act ? 'button' : 'div'}>`).join('')}</div>`;
const chartRows = (p) => p.rows.map((r) => ({ label: r.label, long: r.long, v: r.now.sum, old: r.old.sum, cats: r.now.cats }));
const byCat = (p) => D.T.cats.map((c, i) => ({ label: t(c), v: p.now.cats[i] }));

function gantt() {
    const list = D.shifts.filter((s) => s.week === 0 && s.day === weekday(TODAY) && inside(who(s.who))), from = 6, to = 22, at = Math.min(to, Math.max(from, new Date().getHours() + new Date().getMinutes() / 60)), x = (h) => ((h - from) / (to - from)) * 100;
    if (!list.length) return empty('calendar', L('Nobody is planned today', 'ថ្ងៃនេះមិនទាន់មានអ្នកធ្វើការ'), L('Add a shift so the team knows who works.', 'បន្ថែមវេន ដើម្បីឱ្យក្រុមដឹងថាអ្នកណាធ្វើការ។'), btn('go', L('Open the schedule', 'បើកកាលវិភាគ'), { arg: 'schedule' }));
    return `<div class="gantt"><div class="hours" aria-hidden="true">${[6, 10, 14, 18, 22].map((h) => `<span style="left:${x(h)}%">${hour(h)}</span>`).join('')}</div>${list.map((s, i) => `<div class="lane"><span>${esc(nameOf(who(s.who)))}</span><div><i class="c${s.who % 4}" style="left:${x(s.from)}%;width:${x(s.to) - x(s.from)}%;--i:${i}">${s.from}–${s.to}</i></div></div>`).join('')}<div class="now-line" style="--x:${x(at)}"></div></div>`;
}

// Cards next to each other. A card that is not there leaves no hole.
const row = (...cards) => { const list = cards.filter(Boolean); return list.length > 1 ? `<div class="${list.length > 2 ? 'three' : 'two'}">${list.join('')}</div>` : list.join(''); };
const part = (name, html) => html.replace('<section', `<section data-part="${name}"`);
const BEFORE = () => ({ '7d': L('7 days before', '7 ថ្ងៃមុន'), '28d': L('4 weeks before', '4 សប្ដាហ៍មុន'), '12w': L('12 weeks before', '12 សប្ដាហ៍មុន'), '12m': L('the year before', 'ឆ្នាំមុន') });
const periods = () => tabs('period', A.period, [['7d', L('7 days', '7 ថ្ងៃ')], ['28d', L('4 weeks', '4 សប្ដាហ៍')], ['12w', L('12 weeks', '12 សប្ដាហ៍')], ['12m', L('12 months', '12 ខែ')]], L('Period', 'រយៈពេល'));

// What each branch earned. Press one to look at that branch only.
function branches() {
    const list = D.books.map((b, i) => ({ i, now: sumDays(b.slice(0, 7)), old: sumDays(b.slice(7, 14)) })), top = Math.max(...list.map((x) => x.now.sum)) || 1;
    return card(L('Branches', 'សាខា'), `<ul class="places">${list.map((x) => `<li><button type="button" data-act="branch" data-arg="${x.i}"><span>${t(BRANCHES[x.i])}</span><b>${money(x.now.sum)}</b><i><em style="width:${(x.now.sum / top) * 100}%"></em></i><small>${delta(change(x.now.sum, x.old.sum))}</small></button></li>`).join('')}</ul>`, { note: L(`${D.T.income[0]}, last 7 days`, `${D.T.income[1]} 7 ថ្ងៃចុងក្រោយ`) });
}

const PAGES = {
    dashboard() {
        if (!may('reports')) return myDay();
        const p = period('7d'), before = L('vs 7 days before', 'ធៀប 7 ថ្ងៃមុន'), m = metrics(p, before), T = D.T, all = many && here() === 'all' ? branches() : '';
        const actions = (allowed('reports') ? btn('go', L('See the report', 'មើលរបាយការណ៍'), { icon: 'chart', arg: 'reports' }) : '') + newButton();
        const chart = card(L(`${T.income[0]} by day`, `${T.income[1]}តាមថ្ងៃ`), plot(chartRows(p), { type: TYPES[S.chart - 1], name: t(T.income) }) + legend(TYPES[S.chart - 1]), { note: L('Last 7 days', '7 ថ្ងៃចុងក្រោយ') });
        const share = card(L(`By ${T.cat[0].toLowerCase()}`, `តាម${T.cat[1]}`), SHARE[S.share - 1](byCat(p), p.old.cats), { note: L('Last 7 days', '7 ថ្ងៃចុងក្រោយ') });
        const need = todo().length ? card(L('Needs attention', 'ត្រូវពិនិត្យ'), todoList()) : '', recent = card(L('Recent activity', 'សកម្មភាពថ្មីៗ'), feed(logOf().slice(0, 5)), { side: !allowed('activity') ? '' : btn('go', L('All', 'ទាំងអស់'), { kind: 'small', arg: 'activity' }) });
        const today = !hasPage('schedule') ? '' : card(L('Working today', 'អ្នកធ្វើការថ្ងៃនេះ'), gantt(), { note: longDay(TODAY), side: btn('go', L('Schedule', 'កាលវិភាគ'), { kind: 'small', arg: 'schedule' }) });
        if (S.dash === 2) {
            const h = m[0];
            return `<section class="hero card" data-part="chart">${head(t(T.income), `${L('Last 7 days', '7 ថ្ងៃចុងក្រោយ')}`, actions)}<p class="big"><strong data-count="${h.v}" data-fmt="money">${money(h.v)}</strong><small>${delta(h.d)} ${before}</small></p>${plot(chartRows(p), { type: TYPES[S.chart - 1], name: t(T.income), tall: 'tall', old: false })}${S.chart > 2 ? legend('area') : ''}</section>${kpis(m.slice(1))}${all ? row(need, all) + today : row(need, today)}`;
        }
        if (S.dash === 3) {
            const h = new Date().getHours(), hi = h < 12 ? ['Good morning', 'អរុណសួស្ដី'] : h < 18 ? ['Good afternoon', 'ទិវាសួស្ដី'] : ['Good evening', 'សាយ័ណ្ហសួស្ដី'];
            return `${head(t(hi), longDay(TODAY), actions)}<div class="day"><div class="stack">${need}${today}</div><div class="stack">${kpis(m, { sparks: true })}${all}${recent}</div></div>`;
        }
        return `${head(L('Dashboard', 'ផ្ទាំងគ្រប់គ្រង'), longDay(TODAY), actions)}${kpis(m)}<div class="wide-two">${part('chart', chart)}${part('share', share)}</div>${row(need, all, recent)}`;
    },

    list() {
        const T = D.T;
        return `${head(t(T.many), L(`${D.rows.length} in total`, `សរុប ${D.rows.length}`) + (D.T.people || !many || here() === 'all' ? '' : L(', the same list in every branch', ' ប្រើរួមគ្រប់សាខា')), (allowed('import') ? btn('go', L('Import', 'នាំចូល'), { icon: 'upload', arg: 'import' }) : '') + btn('export', L('Export', 'ទាញយក'), { icon: 'download' }) + newButton())}
        <section class="card flush" id="records"><div class="tools"><label class="find">${icon('search', 18)}<span class="sr">${L('Search', 'ស្វែងរក')}</span><input type="search" data-in="q" value="${esc(A.q)}" placeholder="${L('Search a name or code', 'ស្វែងរកឈ្មោះ ឬលេខកូដ')}"></label>
        <label class="pick"><span class="sr">${t(T.cat)}</span><select data-in="cat"><option value="">${L(`Every ${T.cat[0].toLowerCase()}`, `គ្រប់${T.cat[1]}`)}</option>${T.cats.map((c, i) => `<option value="${i}" ${A.cat === String(i) ? 'selected' : ''}>${t(c)}</option>`).join('')}</select></label>
        ${tabs('style', S.list, [[1, L('Table', 'តារាង'), 'table'], [2, L('Cards', 'កាត'), 'grid'], [3, L('Side by side', 'ទន្ទឹមគ្នា'), 'panel']], L('How to show the list', 'របៀបបង្ហាញបញ្ជី'))}</div>
        <div id="rows">${rowsView()}</div></section>`;
    },

    detail() {
        const r = D.rows.find((x) => x.id === A.id);
        if (!r) return empty('inbox', L('This record is gone', 'រកមិនឃើញទិន្នន័យនេះ'), L('It may have been deleted.', 'វាប្រហែលត្រូវបានលុប។'), btn('go', L('Back to the list', 'ត្រឡប់ទៅបញ្ជី'), { arg: 'list' }));
        return `<button type="button" class="crumb" data-act="go" data-arg="list">${icon('back', 17)}${t(D.T.many)}</button>${record(r)}`;
    },

    form() {
        const r = D.rows.find((x) => x.id === A.id);
        return `<button type="button" class="crumb" data-act="${r ? 'open' : 'go'}" data-arg="${r ? r.id : 'list'}">${icon('back', 17)}${r ? esc(t(r.name)) : t(D.T.many)}</button>${head(formTitle(r), L('Fields with * are needed.', 'ប្រអប់ដែលមាន * ត្រូវតែបំពេញ។'))}
        <form class="form-page" data-form="record" novalidate><div class="stack">${card(L('Main details', 'ព័ត៌មានសំខាន់'), `<div class="fields">${fields(r, 'main')}</div>`)}${card(L('Status and note', 'ស្ថានភាព និងកំណត់ចំណាំ'), `<div class="fields">${fields(r, 'more')}</div>`)}</div>
        <aside class="card look"><p class="muted">${L('How it will look in the list', 'របៀបដែលវានឹងបង្ហាញក្នុងបញ្ជី')}</p><div id="live">${live(r)}</div><div class="form-foot">${btn('', L('Save', 'រក្សាទុក'), { kind: 'primary', type: 'submit' })}${btn(r ? 'open' : 'go', L('Cancel', 'បោះបង់'), { arg: r ? r.id : 'list' })}</div></aside></form>`;
    },

    reports() {
        const p = period(A.period), T = D.T, rows = chartRows(p), type = TYPES[S.chart - 1], cats = byCat(p), old = p.old.cats, goal = goalOf(p.old.sum), before = BEFORE()[A.period];
        const share = [[1, L('Donut', 'ដូណាត់'), 'donut'], [2, L('Pie', 'នំ (Pie)'), 'pie'], [3, L('Tiles', 'ក្រឡា'), 'tiles'], [4, L('Bars', 'របារ'), 'ranks']], days = [[1, L('Strip', 'បន្ទះ'), 'strip'], [2, L('Radar', 'រ៉ាដា'), 'radar'], [3, L('Calendar', 'ប្រតិទិន'), 'cells']];
        return `${head(L('Reports', 'របាយការណ៍'), esc(t(D.info.name)) + (many ? ` · ${branchName(here())}` : ''), (allowed('charts') ? btn('go', L('All chart types', 'ក្រាហ្វគ្រប់ប្រភេទ'), { icon: 'chart', arg: 'charts' }) : '') + btn('csv', L('Download CSV', 'ទាញយក CSV'), { icon: 'download' }))}
        <div class="filters">${periods()}</div>
        ${kpis(metrics(p, L(`vs ${before}`, `ធៀប ${before}`)).slice(0, 3))}
        ${part('chart', card(t(T.income), A.table ? plotTable(rows, t(T.income)) : plot(rows, { type, name: t(T.income), tall: 'tall' }) + legend(type), { side: tabs('chart', A.table ? 'table' : S.chart, [[1, L('Bars', 'សសរ'), 'chart'], [2, L('Line', 'បន្ទាត់'), 'line'], [3, L('Area', 'ផ្ទៃ'), 'area'], [4, L('Stacked', 'ត្រួតគ្នា'), 'stack'], ['table', L('Table', 'តារាង'), 'table']], L('Chart type', 'ប្រភេទក្រាហ្វ'), 'thin') }))}
        <div class="two">${part('share', card(L(`By ${T.cat[0].toLowerCase()}`, `តាម${T.cat[1]}`), SHARE[S.share - 1](cats, old), { side: tabs('share', S.share, share, L('Chart type', 'ប្រភេទក្រាហ្វ'), 'icons') }))}
        ${part('days', card(L('Busiest days', 'ថ្ងៃដែលរវល់ជាងគេ'), DAYS[S.days - 1](SPAN[A.period]), { note: DAYS_NOTE(), side: tabs('days', S.days, days, L('Chart type', 'ប្រភេទក្រាហ្វ'), 'icons') }))}</div>
        <div class="two">${card(L('Goal', 'គោលដៅ'), gauge(p.now.sum, goal), { note: L(`10% more than ${before}`, `លើស 10% ធៀប ${before}`) })}${card(L('What changed', 'អ្វីដែលប្រែប្រួល'), changes(cats, old), { note: L(`Compared with ${before}`, `ធៀប ${before}`) })}</div>`;
    },

    charts() {
        return `${head(L('Chart types', 'ប្រភេទក្រាហ្វ'), L('Choose the ones your reports need.', 'ជ្រើសប្រភេទដែលរបាយការណ៍ត្រូវការ។'), '', `<button type="button" class="crumb" data-act="go" data-arg="reports">${icon('back', 17)}${L('Reports', 'របាយការណ៍')}</button>`)}
        <div class="filters">${periods()}</div>${chartWall()}`;
    },

    schedule() {
        const monday = addDays(TODAY, -weekday(TODAY) + A.week * 7), list = D.shifts.filter((s) => s.week === A.week && inside(who(s.who))), plan = may('plan'), hours = list.reduce((a, s) => a + s.to - s.from, 0);
        return `${head(L('Schedule', 'កាលវិភាគ'), L(`${list.length} shifts · ${hours} hours`, `${list.length} វេន · ${hours} ម៉ោង`), !plan ? '' : btn('shift', L('Add shift', 'បន្ថែមវេន'), { icon: 'plus', kind: 'primary', arg: 'new' }))}
        <div class="filters week-nav">${btn('week', L('Week before', 'សប្ដាហ៍មុន'), { icon: 'left', only: true, arg: -1 })}<strong>${day(monday)} – ${day(addDays(monday, 6))}</strong>${btn('week', L('Next week', 'សប្ដាហ៍ក្រោយ'), { icon: 'right', only: true, arg: 1 })}${A.week ? btn('week', L('This week', 'សប្ដាហ៍នេះ'), { kind: 'small', arg: 0 }) : ''}</div>
        <div class="week">${WEEK.map((_, i) => { const d = addDays(monday, i), past = d < addDays(TODAY, 0) && d.toDateString() !== TODAY.toDateString(), mine = list.filter((s) => s.day === i).sort((a, b) => a.from - b.from), now = d.toDateString() === TODAY.toDateString();
            return `<section class="day-col ${past ? 'past' : ''} ${now ? 'today' : ''}" data-day="${i}"><header><h2>${dayName(i)}</h2><time>${d.getDate()}</time>${!plan ? '' : btn('shift', L(`Add a shift on ${WEEK[i][0]}`, `បន្ថែមវេនថ្ងៃ${WEEK[i][1]}`), { icon: 'plus', only: true, kind: 'tiny', arg: `new:${i}` })}</header>${mine.map((s) => `<${plan ? 'button type="button" draggable="true" data-act="shift"' : 'div'} class="shift c${s.who % 4} ${s.who === D.me ? 'mine' : ''}" data-arg="${s.id}"><b>${esc(nameOf(who(s.who)))}</b><span>${hour(s.from)}–${hour(s.to)}</span></${plan ? 'button' : 'div'}>`).join('') || `<p class="muted none">${L('No shifts', 'គ្មានវេន')}</p>`}</section>`; }).join('')}</div>
        <p class="muted hint">${!plan ? !hasPage('requests') ? '' : L('Something wrong with a shift? Send a request.', 'មានបញ្ហាជាមួយវេន? សូមផ្ញើសំណើ។') : L('Drag a shift to another day, or press it to change it.', 'អូសវេនទៅថ្ងៃផ្សេង ឬចុចលើវាដើម្បីកែ។')}</p>`;
    },

    staff() {
        const T = D.T, team = crew(), words = RIGHTS.map(([k, en, kh]) => (!inUse(k) ? null : k === 'records' ? [`Add and change ${T.many[0].toLowerCase()}`, `បន្ថែម និងកែ${T.many[1]}`] : [en, kh]));
        const people = `<div class="people">${team.map((m) => `<article class="card member ${m.on ? '' : 'is-off'}">${person(m)}<div><h2>${esc(nameOf(m))}</h2><p class="muted">${t(T.roles[m.role])}${m.branch === null || !many ? '' : ` · ${t(BRANCHES[m.branch])}`}<br>${m.id !== D.me ? (m.on ? L(`seen ${ago(m.seen)}`, `ចូលចុងក្រោយ ${ago(m.seen)}`) : L('account is off', 'គណនីបិទ')) : L('signed in', 'កំពុងប្រើ')}</p></div>${API && m.id > 0 && over(m) ? btn('newpass', L(`New password for ${m.name[0]}`, `ពាក្យសម្ងាត់ថ្មីសម្រាប់ ${m.name[1]}`), { icon: 'lock', only: true, kind: 'quiet', arg: m.id }) : ''}${over(m) ? toggle('member', m.id, m.on, L(`${m.name[0]} may sign in`, `${m.name[1]} អាចចូលប្រព័ន្ធ`)) : ''}</article>`).join('')}</div>`;
        const matrix = `<section class="card flush"><div class="scroll-x"><table class="data plain rights"><thead><tr><th>${L('What they may do', 'អ្វីដែលអាចធ្វើបាន')}</th>${T.roles.map((r) => `<th>${t(r)}</th>`).join('')}</tr></thead><tbody>${words.map((r, i) => !r ? '' : `<tr><th scope="row">${t(r)}</th>${T.roles.map((role, j) => `<td>${j ? toggle('right', `${i}:${j}`, D.can[i][j], `${t(role)}: ${t(r)}`) : `<span class="always" title="${L('Always allowed', 'អនុញ្ញាតជានិច្ច')}">${icon('check', 18)}<span class="sr">${L('Always allowed', 'អនុញ្ញាតជានិច្ច')}</span></span>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
        return `${head(L('Staff', 'បុគ្គលិក'), L(`${team.filter((m) => m.on).length} can sign in`, `${team.filter((m) => m.on).length} នាក់អាចចូលប្រព័ន្ធ`), btn('invite', L('Add staff', 'បន្ថែមបុគ្គលិក'), { icon: 'plus', kind: 'primary' }))}
        ${me().role ? '' : `<div class="filters">${tabs('stafftab', A.staff, [['people', L('People', 'បុគ្គលិក'), 'users'], ['rights', L('Permissions', 'សិទ្ធិ'), 'lock']], L('Staff pages', 'ទំព័របុគ្គលិក'))}</div>`}${A.staff === 'people' || me().role ? people : matrix}`; // only the owner gives rights
    },

    activity() {
        const kinds = [['all', L('Everything', 'ទាំងអស់')], ['records', t(D.T.many)], ['login', L('Sign-ins', 'ការចូល')], ['settings', L('Settings and staff', 'ការកំណត់ និងបុគ្គលិក')], ...(['board', 'invoices', 'requests'].some(hasPage) ? [['work', L('Tasks, invoices, requests', 'ការងារ វិក្កយបត្រ សំណើ')]] : [])], group = { work: ['task', 'invoice', 'request'], records: ['add', 'edit', 'delete', 'status', 'import'], login: ['login'], settings: ['settings', 'schedule', 'staff'] };
        const list = logOf().filter((e) => (A.kind === 'all' || group[A.kind].includes(e.kind)) && (A.by === '' || e.who === +A.by)), days = [];
        for (const e of list) { const d = longDay(e.at); if (days.at(-1)?.[0] !== d) days.push([d, []]); days.at(-1)[1].push(e); }
        return `${head(L('Activity log', 'កំណត់ហេតុសកម្មភាព'), L('Who changed what, newest first', 'អ្នកណាបានកែអ្វី ថ្មីបំផុតនៅខាងលើ'))}
        <div class="filters">${tabs('kind', A.kind, kinds, L('Kind of activity', 'ប្រភេទសកម្មភាព'))}<label class="pick"><span class="sr">${L('Person', 'បុគ្គលិក')}</span><select data-in="by"><option value="">${L('Everyone', 'គ្រប់គ្នា')}</option>${crew().map((m) => `<option value="${m.id}" ${A.by === String(m.id) ? 'selected' : ''}>${esc(nameOf(m))}</option>`).join('')}</select></label></div>
        <section class="card">${days.map(([d, items]) => `<h2 class="log-day">${d === longDay(TODAY) ? L('Today', 'ថ្ងៃនេះ') : d}</h2><ol class="log">${items.map((e) => `<li><time>${clock(e.at)}</time><span class="mark k-${e.kind}">${icon(KIND[e.kind], 16)}</span><p><b>${esc(nameOf(who(e.who)))}</b> ${esc(act(e))}</p></li>`).join('')}</ol>`).join('') || empty('clock', L('Nothing here yet', 'មិនទាន់មានអ្វីទេ'), L('Choose another person or kind.', 'ជ្រើសរើសបុគ្គលិក ឬប្រភេទផ្សេង។'))}</section>`;
    },

    settings() {
        const own = settingsOf();
        if (!own.some(([k]) => k === A.set)) A.set = 'looks';
        const f = D.info, field = (key, label, value, type = 'text', cls = '') => `<label class="field ${cls}"><span>${label}</span><input type="${type}" name="${key}" value="${esc(value)}"></label>`;
        const row = (key, id, title, text) => `<li><span class="code">#${id}</span><div><b>${title}</b><small>${text}</small></div>${toggle('pref', key, D.prefs[key], title)}</li>`;
        const parts = {
            general: () => `<form data-form="general">${card(L('Business details', 'ព័ត៌មានអាជីវកម្ម'), `<div class="fields">${field('name', L('Name', 'ឈ្មោះ'), t(f.name), 'text', 'full')}${field('phone', L('Phone', 'ទូរស័ព្ទ'), f.phone, 'tel')}${field('mail', L('Email', 'អ៊ីមែល'), f.mail, 'email')}${field('address', L('Address', 'អាសយដ្ឋាន'), t(f.address), 'text', 'full')}${field('start', L('Opens', 'បើក'), f.start, 'time')}${field('end', L('Closes', 'បិទ'), f.end, 'time')}</div>`, { note: L('Shown on reports and messages.', 'បង្ហាញលើរបាយការណ៍ និងសារ។') })}
                <div class="save-bar" id="save-bar" inert><p>${L('You have unsaved changes', 'អ្នកមានការកែដែលមិនទាន់រក្សាទុក')}</p>${btn('discard', L('Discard', 'បោះបង់'))}${btn('', L('Save', 'រក្សាទុក'), { kind: 'primary', type: 'submit' })}</div></form>`,
            preferences: () => card(L('How the work runs', 'របៀបដំណើរការ'), `<ul class="prefs">${row('confirm', '01', L('Ask before deleting', 'សួរមុនពេលលុប'), L('Shows a question first. You can undo it right after.', 'បង្ហាញសំណួរមុន។ អាចត្រឡប់វិញបានភ្លាមៗ។'))}${row('remember', '02', L('Remember filters', 'ចងចាំ filter'), L('Keep the search and filters when you come back to a list.', 'រក្សាការស្វែងរក និង filter ពេលត្រឡប់មកបញ្ជីវិញ។'))}${!notices ? '' : row('sound', '03', L('Sound for new activity', 'សំឡេងពេលមានសកម្មភាពថ្មី'), L('One short tone, never at night.', 'សំឡេងខ្លីមួយ មិនបន្លឺនៅពេលយប់ទេ។'))}</ul>`),
            notices: () => card(L('Messages to you', 'សារផ្ញើទៅអ្នក'), `<ul class="prefs">${row('stock', '04', t(D.T.status[D.T.watch]), L('As soon as it happens.', 'ភ្លាមៗពេលវាកើតឡើង។'))}${row('daily', '05', L('Summary of the day', 'សង្ខេបប្រចាំថ្ងៃ'), L('Every evening after closing.', 'រៀងរាល់ល្ងាច ក្រោយបិទ។'))}${row('weekly', '06', L('Summary of the week', 'សង្ខេបប្រចាំសប្ដាហ៍'), L('Monday morning.', 'ព្រឹកថ្ងៃចន្ទ។'))}${row('copy', '07', L('Copy to the manager', 'ចម្លងជូនអ្នកគ្រប់គ្រង'), L('The same messages, to one more person.', 'សារដូចគ្នា ផ្ញើទៅម្នាក់ទៀត។'))}</ul>`),
            looks: () => card(L('On this device', 'លើឧបករណ៍នេះ'), `<ul class="prefs"><li><div><b>${L('Light or dark', 'ភ្លឺ ឬងងឹត')}</b><small>${L('Dark is easier in the evening.', 'ងងឹត ស្រួលមើលនៅពេលយប់។')}</small></div>${tabs('mode', S.mode, [['light', L('Light', 'ភ្លឺ'), 'sun'], ['dark', L('Dark', 'ងងឹត'), 'moon']], L('Light or dark', 'ភ្លឺ ឬងងឹត'))}</li>${BO.langs.length < 2 ? '' : `<li><div><b>${L('Language', 'ភាសា')}</b><small>${L('Every page changes at once.', 'គ្រប់ទំព័រប្ដូរភ្លាមៗ។')}</small></div>${tabs('lang', S.lang, [['en', 'English'], ['km', 'ខ្មែរ']], L('Language', 'ភាសា'))}</li>`}<li><div><b>${L('Row height', 'កម្ពស់ជួរ')}</b><small>${L('Compact shows more rows on one screen.', 'បង្រួម បង្ហាញជួរបានច្រើនជាង។')}</small></div>${tabs('dense', S.dense, [['no', L('Normal', 'ធម្មតា')], ['yes', L('Compact', 'បង្រួម')]], L('Row height', 'កម្ពស់ជួរ'))}</li></ul>`),
        };
        return `${head(L('Settings', 'ការកំណត់'), '')}<div class="settings"><nav class="subnav" aria-label="${L('Settings', 'ការកំណត់')}">${own.map(([k, i, en, kh]) => `<button type="button" data-act="settings" data-arg="${k}" ${A.set === k ? 'aria-current="page"' : ''}>${icon(i, 18)}${L(en, kh)}</button>`).join('')}</nav><div class="stack">${parts[A.set]()}</div></div>`;
    },
};
const SETTINGS = [['general', 'home', 'General', 'ទូទៅ'], ['preferences', 'sliders', 'Preferences', 'ចំណូលចិត្ត'], ['notices', 'bell', 'Notifications', 'ការជូនដំណឹង'], ['looks', 'sun', 'Appearance', 'រូបរាង']];
// Messages and sounds need a server that sends them, so a finished back office shows those switches only with "notices": true.
const notices = !!(BO.preview || BO.notices);
const settingsOf = () => SETTINGS.filter(([k]) => (k !== 'notices' || notices) && (may('settings') || k === 'looks' || (k === 'preferences' && !BO.preview)));

/* ---------- The list ---------- */
const SIZE = () => (S.list === 1 ? (S.dense === 'yes' ? 12 : 8) : S.list === 2 ? 8 : 50);
function found(noStatus) {
    const q = A.q.trim().toLowerCase(), key = { name: (r) => t(r.name).toLowerCase(), amount: (r) => r.amount, num: (r) => r.num, cat: (r) => r.cat, status: (r) => r.status, id: (r) => r.id }[A.sort];
    return D.rows.filter((r) => (!q || r.name.join(' ').toLowerCase().includes(q) || r.code.toLowerCase().includes(q)) && (A.cat === '' || r.cat === +A.cat) && (noStatus || A.st === '' || r.status === +A.st))
        .sort((a, b) => (key(a) > key(b) ? 1 : key(a) < key(b) ? -1 : 0) * A.dir);
}
function rowsView() {
    const T = D.T, may1 = may('records'), may2 = may('remove'), tick = may1 || may2, all = found(), size = SIZE(), pages = Math.max(1, Math.ceil(all.length / size));
    A.page = Math.min(A.page, pages);
    const list = all.slice((A.page - 1) * size, A.page * size), base = found(true);
    const chips = `<div class="chips" role="group" aria-label="${L('Status', 'ស្ថានភាព')}">${[['', L('All', 'ទាំងអស់'), base.length], ...T.status.map((s, i) => [String(i), t(s), base.filter((r) => r.status === i).length])].map(([v, text, n]) => `<button type="button" data-act="st" data-arg="${v}" aria-pressed="${A.st === v}">${text}<em>${n}</em></button>`).join('')}</div>`;
    if (!all.length) return chips + empty('search', L('Nothing matches', 'រកមិនឃើញ'), L('Try another word, or clear the filters.', 'សាកពាក្យផ្សេង ឬសម្អាត filter។'), btn('clear', L('Clear filters', 'សម្អាត filter')));
    const amount = (r) => money(r.amount, true), th = (key, label, cls = '') => `<th class="${cls}" aria-sort="${A.sort === key ? (A.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-act="sort" data-arg="${key}">${label}${icon('down', 14)}</button></th>`;
    let body;
    if (S.list === 2) body = `<div class="cards">${list.map((r) => `<article class="tile" data-row="${r.id}"><button type="button" class="tile-main" data-act="open" data-arg="${r.id}">${face(r)}<h2>${esc(t(r.name))}</h2><p class="muted">${r.code} · ${t(T.cats[r.cat])}</p></button><dl><div><dt>${t(T.amount)}</dt><dd>${amount(r)}</dd></div><div><dt>${t(T.num)}</dt><dd>${r.num}${T.unit}</dd></div></dl><footer>${badge(T.status[r.status])}${may1 ? btn('edit', L('Change', 'កែ'), { icon: 'edit', only: true, kind: 'quiet', arg: r.id }) : ''}</footer></article>`).join('')}</div>`;
    else if (S.list === 3) {
        const open = all.find((r) => r.id === A.id) ?? all[0];
        body = `<div class="split"><ul class="split-list">${list.map((r) => `<li><button type="button" data-act="peek" data-arg="${r.id}" data-row="${r.id}" ${r === open ? 'aria-current="true"' : ''}>${face(r)}<span><b>${esc(t(r.name))}</b><small>${t(T.cats[r.cat])}</small></span>${badge(T.status[r.status])}</button></li>`).join('')}</ul><div class="split-view">${record(open, true)}</div></div>`;
    } else body = `<table class="data ${tick ? '' : 'no-tick'}"><thead><tr>${!tick ? '' : `<th class="tick-col"><input type="checkbox" data-in="all" aria-label="${L('Choose all on this page', 'ជ្រើសទាំងអស់លើទំព័រនេះ')}" ${list.every((r) => A.sel.has(r.id)) ? 'checked' : ''}></th>`}${th('name', L('Name', 'ឈ្មោះ'))}${th('cat', t(T.cat), 'hide-s')}${th('amount', t(T.amount), 'r')}${th('num', t(T.num), 'r hide-m')}${th('status', L('Status', 'ស្ថានភាព'))}<th class="r"><span class="sr">${L('Actions', 'សកម្មភាព')}</span></th></tr></thead><tbody>${list.map((r) => `<tr data-row="${r.id}" class="${A.sel.has(r.id) ? 'picked' : ''}">${!tick ? '' : `<td class="tick-col"><input type="checkbox" data-in="sel" value="${r.id}" aria-label="${esc(L(`Choose ${r.name[0]}`, `ជ្រើស ${r.name[1]}`))}" ${A.sel.has(r.id) ? 'checked' : ''}></td>`}<td><button type="button" class="name" data-act="open" data-arg="${r.id}">${face(r)}<span><b>${esc(t(r.name))}</b><small>${r.code}<span class="show-s"> · ${t(T.cats[r.cat])}</span></small></span></button></td><td class="hide-s">${t(T.cats[r.cat])}</td><td class="r n">${amount(r)}</td><td class="r n hide-m">${r.num}${T.unit}</td><td class="st">${badge(T.status[r.status])}</td><td class="r end">${may1 ? btn('edit', L('Change', 'កែ'), { icon: 'edit', only: true, kind: 'quiet', arg: r.id }) : ''}${may2 ? btn('delete', L('Delete', 'លុប'), { icon: 'trash', only: true, kind: 'quiet hide-s', arg: r.id }) : ''}</td></tr>`).join('')}</tbody></table>`;
    const foot = pages > 1 ? `<footer class="pager"><p class="muted">${L(`${(A.page - 1) * size + 1}–${Math.min(all.length, A.page * size)} of ${all.length}`, `${(A.page - 1) * size + 1}–${Math.min(all.length, A.page * size)} ក្នុង ${all.length}`)}</p><div>${btn('page', L('Page before', 'ទំព័រមុន'), { icon: 'left', only: true, arg: A.page - 1, extra: A.page === 1 ? 'disabled' : '' })}<span>${A.page} / ${pages}</span>${btn('page', L('Next page', 'ទំព័របន្ទាប់'), { icon: 'right', only: true, arg: A.page + 1, extra: A.page === pages ? 'disabled' : '' })}</div></footer>` : '';
    const bulk = S.list === 1 && A.sel.size ? `<div class="bulk" role="region" aria-label="${L('Chosen rows', 'ជួរដែលបានជ្រើស')}"><b>${L(`${A.sel.size} chosen`, `បានជ្រើស ${A.sel.size}`)}</b>${!may1 ? '' : `<label class="pick"><span class="sr">${L('New status', 'ស្ថានភាពថ្មី')}</span><select data-in="bulk"><option value="">${L('Change status', 'ប្ដូរស្ថានភាព')}</option>${T.status.map((s, i) => `<option value="${i}">${t(s)}</option>`).join('')}</select></label>`}${may2 ? btn('delete', L('Delete', 'លុប'), { icon: 'trash', arg: 'many' }) : ''}${btn('unpick', L('Clear', 'សម្អាត'), { icon: 'x', only: true, kind: 'quiet' })}</div>` : '';
    return chips + body + foot + bulk;
}

/* ---------- One record ---------- */
function record(r, small = false) {
    const T = D.T, d = new Date(TODAY), mine = D.log.filter((e) => e.what?.[0] === r.name[0]).slice(0, 4);
    const rows = r.hist.map((v, i) => { const m = new Date(d.getFullYear(), d.getMonth() - 5 + i, 1); return { label: t(MONTHS[m.getMonth()]), long: `${t(MONTHS[m.getMonth()])} ${m.getFullYear()}`, v }; });
    const facts = [[t(T.cat), t(T.cats[r.cat])], [t(T.amount), money(r.amount, true)], [t(T.num), `${r.num}${T.unit}`], [L('Added', 'បានបន្ថែម'), day(r.at)]];
    return `<article class="record ${small ? 'small' : ''}"><header class="record-head">${face(r, 'big')}<div><${small ? 'h2' : 'h1'}>${esc(t(r.name))}</${small ? 'h2' : 'h1'}><p class="muted">${r.code}</p>${badge(T.status[r.status])}</div><div class="actions">${may('records') ? btn('edit', L('Change', 'កែ'), { icon: 'edit', kind: small ? '' : 'primary', arg: r.id }) : ''}${may('remove') ? btn('delete', L('Delete', 'លុប'), { icon: 'trash', only: true, arg: r.id }) : ''}</div></header>
    <dl class="facts">${facts.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    <div class="record-body">${card(t(T.hist), plot(rows, { fmt: num, name: t(T.hist), old: false }))}${card(may('records') ? L('Status', 'ស្ថានភាព') : L('Note and history', 'កំណត់ចំណាំ និងប្រវត្តិ'), `${!may('records') ? '' : `<div class="states" role="group" aria-label="${L('Status', 'ស្ថានភាព')}">${T.status.map((s, i) => `<button type="button" class="${s[2]}" data-act="setstatus" data-arg="${r.id}:${i}" aria-pressed="${r.status === i}">${t(s)}${icon('check', 17)}</button>`).join('')}</div>`}${r.note ? `<p class="note">${esc(r.note)}</p>` : may('records') ? '' : `<p class="muted">${L('No note yet.', 'មិនទាន់មានកំណត់ចំណាំ។')}</p>`}${mine.length ? `<h3 class="sub">${L('History', 'ប្រវត្តិ')}</h3>${feed(mine)}` : ''}`)}</div></article>`;
}

/* ---------- The form (dialog, side panel or page) ---------- */
const formTitle = (r) => (r ? L(`Change ${D.T.one[0]}`, `កែ${D.T.one[1]}`) : L(`Add ${D.T.one[0]}`, `បន្ថែម${D.T.one[1]}`));
function fields(r, part = 'all') {
    const T = D.T, main = `<label class="field full"><span>${L('Name', 'ឈ្មោះ')} *</span><input name="name" value="${esc(r ? t(r.name) : '')}" required autocomplete="off"><em class="wrong" role="alert"></em></label>
    <label class="field full"><span>${t(T.cat)}</span><select name="cat">${T.cats.map((c, i) => `<option value="${i}" ${r?.cat === i ? 'selected' : ''}>${t(c)}</option>`).join('')}</select></label>
    <label class="field"><span>${t(T.amount)} (${BO.currency.code}) *</span><input name="amount" inputmode="decimal" value="${r ? r.amount : ''}" required autocomplete="off"><em class="wrong" role="alert"></em></label>
    <label class="field"><span>${t(T.num)}${T.unit ? ` (${T.unit})` : ''}</span><input name="num" inputmode="numeric" value="${r ? r.num : T.unit ? 100 : 0}" autocomplete="off"><em class="wrong" role="alert"></em></label>`;
    const more = `<fieldset class="field full"><legend>${L('Status', 'ស្ថានភាព')}</legend><div class="radio">${T.status.map((s, i) => `<label class="${s[2]}"><input type="radio" name="status" value="${i}" ${(r?.status ?? 0) === i ? 'checked' : ''}><span>${t(s)}</span></label>`).join('')}</div></fieldset>
    <label class="field full"><span>${L('Note', 'កំណត់ចំណាំ')}</span><textarea name="note" rows="3">${esc(r?.note ?? '')}</textarea></label>`;
    return part === 'main' ? main : part === 'more' ? more : main + more;
}
function live(r) {
    const T = D.T, x = r ?? { name: [L('Name', 'ឈ្មោះ'), 'ឈ្មោះ'], cat: 0, amount: 0, status: 0, code: `${T.code}-${100 + D.next}` };
    return `<div class="live">${face(x)}<div><b>${esc(t(x.name)) || '—'}</b><small class="muted">${x.code} · ${t(T.cats[x.cat])}</small></div><strong>${money(x.amount || 0, true)}</strong>${badge(T.status[x.status])}</div>`;
}

/* ---------- Sign in ---------- */
function login() {
    const T = D.T, mark = logo(), name = esc(t(D.info.name));
    const form = `<form data-form="login" class="fields one" novalidate><label class="field"><span>${L('Email or username', 'អ៊ីមែល ឬឈ្មោះអ្នកប្រើ')}</span><input name="user" autocomplete="${API ? 'username' : 'off'}"><em class="wrong" role="alert"></em></label><label class="field"><span>${L('Password', 'ពាក្យសម្ងាត់')}</span><span class="with"><input name="pass" type="password" autocomplete="${API ? 'current-password' : 'off'}">${btn('peekpass', L('Show the password', 'បង្ហាញពាក្យសម្ងាត់'), { icon: 'eye', only: true, kind: 'quiet' })}</span><em class="wrong" role="alert"></em></label>${btn('', L('Sign in', 'ចូល'), { kind: 'primary wide', type: 'submit' })}</form>${API ? '' : `<p class="muted hint">${L('This is a sample. Type anything to get in.', 'នេះជាគំរូ។ វាយអ្វីក៏ចូលបាន។')}</p>`}`;
    if (S.login === 3) {
        const m = D.team.find((x) => x.id === A.pinWho);
        return `<div class="login pin"><header>${mark}<b>${name}</b></header>${m ? `<section class="card pad">${person(m, 'big')}<h1>${esc(t(m.name))}</h1><p class="muted">${L('Type your 4-digit PIN', 'វាយលេខ PIN 4 ខ្ទង់')}</p><div class="dots" aria-label="${L(`${A.pin.length} of 4 typed`, `បានវាយ ${A.pin.length} ក្នុង 4`)}">${[0, 1, 2, 3].map((i) => `<i class="${i < A.pin.length ? 'on' : ''}"></i>`).join('')}</div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `<button type="button" data-act="key" data-arg="${n}">${n}</button>`).join('')}<button type="button" class="soft" data-act="pinback">${L('Back', 'ថយ')}</button><button type="button" data-act="key" data-arg="0">0</button><button type="button" class="soft" data-act="key" data-arg="x" aria-label="${L('Delete one', 'លុបមួយខ្ទង់')}">${icon('back', 20)}</button></div><p class="wrong pin-wrong" role="alert">${A.pinWrong ?? ''}</p>${API ? '' : `<p class="muted hint">${L('Sample: any 4 digits work.', 'គំរូ៖ លេខ 4 ខ្ទង់ណាក៏បាន។')}</p>`}</section>` : `<h1>${L('Who is working?', 'អ្នកណាកំពុងធ្វើការ?')}</h1><div class="faces">${D.team.filter((x) => x.on).map((x, i) => `<button type="button" data-act="pinwho" data-arg="${x.id}" style="--i:${i}">${person(x, 'big')}<b>${esc(t(x.name))}</b><small>${t(T.roles[x.role])}</small></button>`).join('')}</div>`}</div>`;
    }
    const intro = `<h1>${L('Sign in', 'ចូលប្រព័ន្ធ')}</h1><p class="muted">${L('Welcome back.', 'សូមស្វាគមន៍។')}</p>`;
    if (S.login === 2) return `<div class="login centre"><section class="card pad"><header>${mark}<b>${name}</b></header>${intro}${form}</section></div>`;
    // Only a picture: before somebody signs in, no real figure may be on the screen.
    const bars = API ? [46, 62, 54, 71, 66, 100, 84] : (() => { const v = period('7d').rows.map((r) => r.now.sum), top = Math.max(...v, 1); return v.map((x) => (x / top) * 100); })();
    return `<div class="login half"><section class="login-side"><header>${mark}<b>${name}</b></header><div><p class="say">${L('Everything about the business, in one place.', 'គ្រប់យ៉ាងអំពីអាជីវកម្ម នៅកន្លែងតែមួយ។')}</p><ul>${[t(T.many), hasPage('reports') && L('Reports', 'របាយការណ៍'), hasPage('schedule') && L('Schedule', 'កាលវិភាគ'), hasPage('staff') && L('Staff', 'បុគ្គលិក')].filter(Boolean).map((x) => `<li>${icon('check', 18)}${x}</li>`).join('')}</ul></div><div class="bars" aria-hidden="true">${bars.map((h, i) => `<i style="height:${h}%;--i:${i}"></i>`).join('')}</div></section><section class="login-main"><div>${intro}${form}</div></section></div>`;
}
