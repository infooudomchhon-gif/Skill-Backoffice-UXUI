// Work that goes from person to person: tasks, invoices, requests, bringing in a file, and the day of one member of staff.
const ROLES = () => ['owner', 'manager', 'staff'].filter((k, i) => D.T.roles.length > i).map((k) => [k, t(D.T.roles[D.team[STANDS[k]].role])]);
const logOf = () => D.log.filter((e) => inside(who(e.who)));
const shut403 = () => `<section class="card">${empty('lock', L('This page is closed for you', 'ទំព័រនេះមិនបើកសម្រាប់អ្នកទេ'), L('Ask the owner if you need it. Permissions are under Staff.', 'សូមសួរម្ចាស់ បើអ្នកត្រូវការ។ សិទ្ធិនៅក្នុងទំព័របុគ្គលិក។'), btn('go', L('Back to my page', 'ត្រឡប់ទៅទំព័រខ្ញុំ'), { arg: 'dashboard', kind: 'primary' }))}</section>`;
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fromIso = (v) => { const [y, m, d] = v.split('-').map(Number); return new Date(y, m - 1, d, 12); };
const apart = (d) => Math.round((fromIso(iso(d)) - fromIso(iso(TODAY))) / DAY);
const cents = (v) => money(v / 100, true);
const wrongLine = '<em class="wrong" role="alert"></em>';

/* ---------- Tasks ---------- */
const STEPS = [['New', 'ថ្មី', 'off'], ['Doing', 'កំពុងធ្វើ', 'info'], ['Done', 'រួចរាល់', 'ok']];
const myTasks = () => D.tasks.filter((x) => (may('plan') && A.only === 'all' ? inside(x) : x.who === D.me));
function dueBadge(x) {
    const n = apart(x.due);
    if (x.col === 2) return `<span class="due">${day(x.due)}</span>`;
    return `<span class="due ${n < 0 ? 'is-late' : n === 0 ? 'soon' : ''}">${n < 0 ? L(`${-n} d late`, `យឺត ${-n} ថ្ងៃ`) : n === 0 ? L('Today', 'ថ្ងៃនេះ') : n === 1 ? L('Tomorrow', 'ថ្ងៃស្អែក') : day(x.due)}</span>`;
}
function taskCard(x) {
    const p = who(x.who), to = (n, i) => btn('move', L(`Move to ${STEPS[n][0]}: ${x.text[0]}`, `ប្ដូរទៅ${STEPS[n][1]}៖ ${x.text[1]}`), { icon: i, only: true, kind: 'quiet tiny', arg: `${x.id}:${n}` });
    const words = `<b>${esc(t(x.text))}</b>${x.note ? `<small>${esc(x.note)}</small>` : ''}`;
    return `<article class="job" data-task="${x.id}">${may('plan') ? `<button type="button" class="job-text" data-act="task" data-arg="${x.id}">${words}</button>` : `<div class="job-text">${words}</div>`}<footer>${person(p)}<span class="job-who">${esc(nameOf(p))}</span>${dueBadge(x)}<span class="job-move">${x.col ? to(x.col - 1, 'left') : ''}${x.col < 2 ? to(x.col + 1, x.col ? 'check' : 'right') : ''}</span></footer></article>`;
}
function boardPage() {
    const list = myTasks(), open = list.filter((x) => x.col < 2).length;
    return `${head(L('Tasks', 'ការងារ'), L(`${open} still open`, `នៅសល់ ${open}`), may('plan') ? btn('task', L('Add task', 'បន្ថែមការងារ'), { icon: 'plus', kind: 'primary', arg: 'new' }) : '')}
    ${may('plan') ? `<div class="filters">${tabs('only', A.only, [['all', L('Everyone', 'គ្រប់គ្នា'), 'users'], ['mine', L('Only mine', 'របស់ខ្ញុំ'), 'check']], L('Whose tasks', 'ការងាររបស់អ្នកណា'))}</div>` : ''}
    <div class="board" data-part="board">${STEPS.map((c, i) => { const mine = list.filter((x) => x.col === i);
        return `<section class="step s-${c[2]}" data-col="${i}"><header><h2>${t(c)}</h2><em>${mine.length}</em>${may('plan') ? btn('task', L(`Add a task to ${c[0]}`, `បន្ថែមការងារក្នុង${c[1]}`), { icon: 'plus', only: true, kind: 'quiet tiny', arg: `new:${i}` }) : ''}</header><div class="jobs">${mine.map(taskCard).join('')}</div><p class="muted none">${i === 2 ? L('Nothing finished yet', 'មិនទាន់មានអ្វីរួចរាល់') : L('Nothing here', 'គ្មានការងារ')}</p></section>`; }).join('')}</div>
    <p class="muted hint for-mouse">${L('Drag a task to another column, or use its arrows.', 'អូសការងារទៅជួរផ្សេង ឬចុចសញ្ញាព្រួញរបស់វា។')}</p>`;
}
// Everything that changed place slides from where it was.
function glide(change, extra) {
    const old = new Map($$('[data-task]').map((x) => [x.dataset.task, x.getBoundingClientRect()]));
    if (extra) old.set(extra[0], extra[1]);
    change();
    if (still()) return;
    for (const x of $$('[data-task]')) {
        const a = old.get(x.dataset.task), b = x.getBoundingClientRect();
        if (!a || (Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1)) continue;
        const z = extra?.[0] === x.dataset.task ? 4 : 1;
        x.animate([{ translate: `${a.left - b.left}px ${a.top - b.top}px`, zIndex: z }, { translate: '0 0', zIndex: z }], { duration: S.motion === 'lively' ? 440 : 260, easing: S.motion === 'lively' ? 'cubic-bezier(.34, 1.3, .64, 1)' : 'cubic-bezier(.22, 1, .36, 1)' });
    }
}
const keepTasks = () => { const old = D.tasks.map((x) => ({ ...x })); return () => glide(() => { D.tasks = old; render(); }); };
function moveTask(id, col) {
    const x = D.tasks.find((y) => y.id === id), back = keepTasks();
    if (!x || !STEPS[col] || !(may('plan') || x.who === D.me)) return;
    glide(() => { x.col = col; D.tasks = [...D.tasks.filter((y) => y !== x), x]; note('task', x.text); render(); }, [String(id), $(`[data-task="${id}"]`).getBoundingClientRect()]);
    $(`[data-task="${id}"] .job-move button:last-child`)?.focus({ preventScroll: true });
    toast(L(`Moved to ${STEPS[col][0]}`, `បានប្ដូរទៅ${STEPS[col][1]}`), back);
}
function taskForm(arg) {
    if (!may('plan')) return;
    const x = D.tasks.find((y) => String(y.id) === arg), col = x?.col ?? +(arg.split(':')[1] ?? 0);
    const d = dialog(sheet(x ? L('Change task', 'កែការងារ') : L('Add task', 'បន្ថែមការងារ'), `<label class="field full"><span>${L('What needs doing', 'ត្រូវធ្វើអ្វី')} *</span><input name="text" value="${esc(x ? t(x.text) : '')}" autocomplete="off">${wrongLine}</label>
        <label class="field"><span>${L('Person', 'បុគ្គលិក')}</span><select name="who">${crew().filter((m) => m.on || m.id === x?.who).map((m) => `<option value="${m.id}" ${m.id === (x?.who ?? D.me) ? 'selected' : ''}>${esc(nameOf(m))}</option>`).join('')}</select></label>
        <label class="field"><span>${L('Ready by', 'ត្រូវរួចនៅថ្ងៃ')}</span><input type="date" name="due" value="${iso(x?.due ?? addDays(TODAY, 1))}"></label>
        <fieldset class="field full"><legend>${L('Where it stands', 'ដល់ណា')}</legend><div class="radio">${STEPS.map((s, i) => `<label class="${s[2]}"><input type="radio" name="col" value="${i}" ${i === col ? 'checked' : ''}><span>${t(s)}</span></label>`).join('')}</div></fieldset>
        <label class="field full"><span>${L('Note', 'កំណត់ចំណាំ')}</span><textarea name="note" rows="2">${esc(x?.note ?? '')}</textarea></label>`,
        (x ? btn('untask', L('Delete', 'លុប'), { icon: 'trash', arg: x.id, kind: 'start' }) : '') + btn('shut', L('Cancel', 'បោះបង់')) + btn('', L('Save', 'រក្សាទុក'), { kind: 'primary', type: 'submit' }), 'task'), S.form === 2 ? 'drawer' : 'modal');
    d.dataset.id = x?.id ?? '';
    $('[name="text"]', d).focus();
}

/* Dragging a task: with a mouse or a pen. A finger scrolls the page and uses the arrows. */
let drag = null, dragged = false;
document.addEventListener('pointerdown', (e) => {
    const card = e.target.closest?.('.job');
    if (!card || !card.closest('.board') || e.button || e.pointerType === 'touch' || e.target.closest('.btn')) return;
    drag = { card, x: e.clientX, y: e.clientY, id: card.dataset.task };
});
document.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.ghost) {
        if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
        const r = drag.card.getBoundingClientRect(), g = drag.card.cloneNode(true);
        g.className = 'job lifted'; g.removeAttribute('data-task'); g.inert = true;
        Object.assign(g.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
        document.body.append(g);
        Object.assign(drag, { ghost: g, back: keepTasks(), from: drag.card.closest('.step') });
        drag.card.classList.add('gap'); document.documentElement.toggleAttribute('data-dragging', true); hideTip();
    }
    drag.ghost.style.translate = `${e.clientX - drag.x}px ${e.clientY - drag.y}px`;
    const step = document.elementsFromPoint(e.clientX, e.clientY).find((x) => x.closest('.step'))?.closest('.step');
    if (step) {
        const box = $('.jobs', step), next = $$('.job:not(.gap)', box).find((x) => { const r = x.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; }) ?? null;
        if (box !== drag.card.parentElement || next !== drag.card.nextElementSibling) glide(() => box.insertBefore(drag.card, next));
        $$('.step').forEach((s) => s.classList.toggle('over', s === step));
    }
    if (e.clientY < 90) scrollBy(0, -12); else if (e.clientY > innerHeight - 60) scrollBy(0, 12);
});
function drop(cancel) {
    const d = drag; drag = null;
    if (!d?.ghost) return;
    dragged = true; setTimeout(() => (dragged = false));
    document.documentElement.removeAttribute('data-dragging');
    const from = d.ghost.getBoundingClientRect(), x = D.tasks.find((y) => String(y.id) === d.id), old = x.col, before = D.tasks.map((y) => y.id).join();
    d.ghost.remove();
    if (!cancel) {
        const order = $$('.board [data-task]').map((c) => +c.dataset.task);
        x.col = +d.card.closest('.step').dataset.col;
        D.tasks = [...order.map((id) => D.tasks.find((y) => y.id === id)), ...D.tasks.filter((y) => !order.includes(y.id))];
    }
    glide(() => { if (x.col !== old) note('task', x.text); render(); }, [d.id, from]);
    if (x.col !== old) toast(L(`Moved to ${STEPS[x.col][0]}`, `បានប្ដូរទៅ${STEPS[x.col][1]}`), d.back);
    else if (!cancel && before !== D.tasks.map((y) => y.id).join()) toast(L('Order saved', 'បានរក្សាទុកលំដាប់'), d.back);
}
document.addEventListener('pointerup', () => drop(false));
document.addEventListener('pointercancel', () => drop(true));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drag?.ghost) drop(true); });
document.addEventListener('click', (e) => { if (dragged) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ---------- Invoices. Money is counted in cents. ---------- */
const BILL = { wait: ['Waiting', 'រង់ចាំបង់', 'warn'], late: ['Late', 'ហួសថ្ងៃ', 'bad'], paid: ['Paid', 'បានបង់', 'ok'] };
const billState = (b) => (b.paid ? 'paid' : apart(b.due) < 0 ? 'late' : 'wait');
const whole = (v) => (BO.currency.decimals ? Math.round(v) : Math.round(v / 100) * 100); // riel has no cents
function sums(lines, tax) { const sub = lines.reduce((a, l) => a + whole(l.n * l.price), 0), vat = whole((sub * tax) / 100); return { sub, vat, total: sub + vat }; }
const total = (b) => sums(b.lines, b.tax).total;
function invoicesPage() {
    const all = D.bills.filter(inside), of = (k) => all.filter((b) => billState(b) === k), list = A.bst ? of(A.bst) : all, add = (l) => l.reduce((a, b) => a + total(b), 0) / 100;
    const box = (label, l) => ({ label, v: add(l), fmt: 'cents', d: null, note: L(`${l.length} invoice${l.length === 1 ? '' : 's'}`, `វិក្កយបត្រ ${l.length}`) });
    const make = btn('go', L('New invoice', 'វិក្កយបត្រថ្មី'), { icon: 'plus', kind: 'primary', arg: 'newbill' });
    return `${head(L('Invoices', 'វិក្កយបត្រ'), many ? branchName(here()) : '', make)}
    ${kpis([box(L('Waiting for payment', 'រង់ចាំការបង់ប្រាក់'), of('wait')), box(L('Late', 'ហួសថ្ងៃបង់'), of('late')), box(L('Paid', 'បានបង់'), of('paid'))])}
    <section class="card flush"><div class="chips" role="group" aria-label="${L('Status', 'ស្ថានភាព')}">${[['', L('All', 'ទាំងអស់'), all], ...Object.entries(BILL).map(([k, w]) => [k, t(w), of(k)])].map(([k, text, l]) => `<button type="button" data-act="billtab" data-arg="${k}" aria-pressed="${A.bst === k}">${text}<em>${l.length}</em></button>`).join('')}</div>
    ${!list.length ? empty('bill', L('No invoices here', 'គ្មានវិក្កយបត្រ'), L('Choose another status, or make a new one.', 'ជ្រើសស្ថានភាពផ្សេង ឬធ្វើថ្មីមួយ។')) : `<table class="data bills"><thead><tr><th>${L('Invoice', 'វិក្កយបត្រ')}</th><th class="hide-s">${L('Sent', 'ថ្ងៃចេញ')}</th><th class="hide-m">${L('Pay by', 'បង់ត្រឹម')}</th><th class="r">${L('Total', 'សរុប')}</th><th>${L('Status', 'ស្ថានភាព')}</th><th class="r"><span class="sr">${L('Actions', 'សកម្មភាព')}</span></th></tr></thead><tbody>${list.map((b) => `<tr data-row="b${b.id}"><td><button type="button" class="name" data-act="bill" data-arg="${b.id}"><span><b>${esc(t(b.who))}</b><small>${b.code}</small></span></button></td><td class="hide-s">${day(b.at)}</td><td class="hide-m">${day(b.due)}</td><td class="r n">${cents(total(b))}</td><td class="st">${badge(BILL[billState(b)])}</td><td class="r end">${b.paid ? '' : btn('paid', L(`Mark ${b.code} as paid`, `${b.code} បានបង់ហើយ`), { icon: 'check', only: true, kind: 'quiet', arg: b.id })}${btn('printbill', L(`Print ${b.code}`, `បោះពុម្ព ${b.code}`), { icon: 'print', only: true, kind: 'quiet hide-s', arg: b.id })}</td></tr>`).join('')}</tbody></table>`}</section>`;
}
function paper(b) {
    const s = sums(b.lines, b.tax), f = D.info, name = esc(t(f.name));
    const from = `<p>${esc(t(f.address))}<br>${esc(f.phone)}<br>${esc(f.mail)}</p>`;
    const dates = `<dl><div><dt>${L('Number', 'លេខ')}</dt><dd>${b.code}</dd></div><div><dt>${L('Date', 'កាលបរិច្ឆេទ')}</dt><dd>${day(b.at)} ${b.at.getFullYear()}</dd></div><div><dt>${L('Pay by', 'បង់ត្រឹម')}</dt><dd>${day(b.due)} ${b.due.getFullYear()}</dd></div></dl>`;
    return `<article class="paper p${S.invoice}" data-part="invoice" lang="${S.lang}"><header><div class="from">${logo(24)}<div><strong>${name}</strong>${from}</div></div><div class="title"><h2>${L('Invoice', 'វិក្កយបត្រ')}</h2>${b.paid ? `<span class="paid-mark">${L('Paid', 'បានបង់')} · ${day(b.paid)}</span>` : ''}</div></header>
    <div class="meet"><div><small>${L('To', 'ជូន')}</small><strong>${esc(t(b.who))}</strong><p>${b.branch === null || !many ? '' : L(`Branch: ${BRANCHES[b.branch][0]}`, `សាខា៖ ${BRANCHES[b.branch][1]}`)}</p></div>${dates}</div>
    <table><thead><tr><th>${L('Description', 'ការពិពណ៌នា')}</th><th>${L('Qty', 'ចំនួន')}</th><th>${L('Price', 'តម្លៃ')}</th><th>${L('Amount', 'សរុប')}</th></tr></thead><tbody>${b.lines.map((l) => `<tr><td>${esc(t(l.text))}</td><td>${l.n}</td><td>${cents(l.price)}</td><td>${cents(whole(l.n * l.price))}</td></tr>`).join('')}</tbody></table>
    <dl class="adds"><div><dt>${L('Subtotal', 'សរុបរង')}</dt><dd>${cents(s.sub)}</dd></div>${!b.tax ? '' : `<div><dt>${L(`Tax ${b.tax}%`, `ពន្ធ ${b.tax}%`)}</dt><dd>${cents(s.vat)}</dd></div>`}<div class="all"><dt>${L('Total', 'សរុបទាំងអស់')}</dt><dd>${cents(s.total)}</dd></div></dl>
    <footer><p><b>${L('How to pay', 'របៀបបង់')}</b><br>${L(`Bank transfer or cash. Please write ${b.code} with your payment.`, `ផ្ទេរតាមធនាគារ ឬសាច់ប្រាក់។ សូមសរសេរ ${b.code} ពេលបង់។`)}</p><p>${L('Thank you.', 'សូមអរគុណ។')}</p></footer></article>`;
}
function invoicePage() {
    const b = D.bills.find((x) => x.id === A.bill && inside(x)), back = `<button type="button" class="crumb" data-act="go" data-arg="invoices">${icon('back', 17)}${L('Invoices', 'វិក្កយបត្រ')}</button>`;
    if (!b) return `${back}<section class="card">${empty('bill', L('This invoice is not here', 'រកមិនឃើញវិក្កយបត្រនេះ'), L('It may belong to another branch.', 'វាប្រហែលជារបស់សាខាផ្សេង។'))}</section>`;
    const k = billState(b), n = -apart(b.due);
    return `${back}<div class="bill-page"><h1 class="sr">${L('Invoice', 'វិក្កយបត្រ')} ${b.code}</h1>${paper(b)}<aside class="card"><p class="muted">${b.code}</p><strong class="due-sum">${cents(total(b))}</strong>${badge(BILL[k])}<p class="muted">${k === 'paid' ? L(`Paid on ${day(b.paid)}`, `បានបង់នៅ ${day(b.paid)}`) : k === 'late' ? L(`${n} day${n > 1 ? 's' : ''} late`, `ហួស ${n} ថ្ងៃ`) : L(`Pay by ${day(b.due)}`, `បង់ត្រឹម ${day(b.due)}`)}</p>
    <div class="stack-btns">${b.paid ? '' : btn('paid', L('Mark as paid', 'បានបង់ហើយ'), { icon: 'check', kind: 'primary', arg: b.id })}${btn('printbill', L('Print or save as PDF', 'បោះពុម្ព ឬរក្សាជា PDF'), { icon: 'print', arg: b.id, kind: b.paid ? 'primary' : '' })}${b.paid ? btn('unpaid', L('Not paid after all', 'មិនទាន់បង់ទេ'), { arg: b.id }) : ''}</div></aside></div>`;
}
const blank = () => ({ who: '', days: 14, lines: [{ text: '', n: 1, price: '' }] });
const draftSums = () => sums(A.draft.lines.map((l) => ({ n: amount(l.n) || 0, price: Math.round((amount(l.price) || 0) * 100) })), BO.tax);
const draftTotal = () => { const s = draftSums(); return `<div><dt>${L('Subtotal', 'សរុបរង')}</dt><dd>${cents(s.sub)}</dd></div>${!BO.tax ? '' : `<div><dt>${L(`Tax ${BO.tax}%`, `ពន្ធ ${BO.tax}%`)}</dt><dd>${cents(s.vat)}</dd></div>`}<div class="all"><dt>${L('Total', 'សរុបទាំងអស់')}</dt><dd>${cents(s.total)}</dd></div>`; };
// Customers to offer while typing: the people in the list, and everybody who had an invoice before.
const customers = () => [...new Map([...(D.T.people ? D.rows.map((r) => r.name) : []), ...D.bills.map((b) => b.who), ...(API ? [] : PEOPLE)].map((n) => [n[0], n])).values()];
function newbillPage() {
    const d = (A.draft ??= blank()), cell = (i, k, label, value, extra = '') => `<label class="field"><span>${label}</span><input name="${k}${i}" data-line="${i}" data-k="${k}" value="${esc(value)}" autocomplete="off" ${extra}>${wrongLine}</label>`;
    return `${head(L('New invoice', 'វិក្កយបត្រថ្មី'), L('The number is given when you save.', 'លេខនឹងចេញពេលរក្សាទុក។'), '', `<button type="button" class="crumb" data-act="go" data-arg="invoices">${icon('back', 17)}${L('Invoices', 'វិក្កយបត្រ')}</button>`)}
    <form class="form-page" data-form="bill" novalidate><div class="stack">${card(L('Customer', 'អតិថិជន'), `<div class="fields"><label class="field"><span>${L('Name', 'ឈ្មោះ')} *</span><input name="who" list="known" value="${esc(d.who)}" autocomplete="off">${wrongLine}</label><label class="field"><span>${L('Time to pay', 'រយៈពេលបង់')}</span><select name="days">${[7, 14, 30].map((n) => `<option value="${n}" ${n === d.days ? 'selected' : ''}>${L(`${n} days`, `${n} ថ្ងៃ`)}</option>`).join('')}</select></label></div>`)}
    ${card(L('What for', 'សម្រាប់អ្វី'), `<ol class="bill-lines">${d.lines.map((l, i) => `<li>${cell(i, 'text', L('Description', 'ការពិពណ៌នា'), l.text, 'list="known-lines"')}${cell(i, 'n', L('Qty', 'ចំនួន'), l.n, 'inputmode="decimal"')}${cell(i, 'price', L('Price', 'តម្លៃ'), l.price, 'inputmode="decimal"')}<output data-sum="${i}">${cents(sums([{ n: amount(l.n) || 0, price: Math.round((amount(l.price) || 0) * 100) }], 0).sub)}</output>${btn('unline', L(`Remove line ${i + 1}`, `ដកជួរទី ${i + 1}`), { icon: 'x', only: true, kind: 'quiet', arg: i, extra: d.lines.length === 1 ? 'disabled' : '' })}</li>`).join('')}</ol>${btn('addline', L('Add a line', 'បន្ថែមជួរ'), { icon: 'plus' })}`)}</div>
    <aside class="card look"><dl class="adds" id="draft-total">${draftTotal()}</dl><div class="form-foot">${btn('', L('Save the invoice', 'រក្សាទុកវិក្កយបត្រ'), { kind: 'primary', type: 'submit' })}${btn('go', L('Cancel', 'បោះបង់'), { arg: 'invoices' })}</div></aside>
    <datalist id="known">${customers().map((n) => `<option value="${esc(t(n))}">`).join('')}</datalist><datalist id="known-lines">${D.T.lines.map((l) => `<option value="${esc(t(l))}">`).join('')}</datalist></form>`;
}
function saveBill(f) {
    const d = A.draft, bad = [wrong(f, 'who', d.who.trim() ? '' : L('Write a name', 'សូមសរសេរឈ្មោះ'))];
    d.lines.forEach((l, i) => bad.push(wrong(f, `text${i}`, l.text.trim() ? '' : L('Say what it is', 'សូមសរសេរថាជាអ្វី')), wrong(f, `n${i}`, amount(l.n) > 0 ? '' : L('More than 0', 'លើស 0')), wrong(f, `price${i}`, amount(l.price) >= 0 ? '' : L('A number', 'ជាលេខ'))));
    if (bad.some(Boolean)) return $('[aria-invalid]', f).focus();
    const pair = (v, known) => known.find((k) => t(k) === v.trim())?.slice(0, 2) ?? [v.trim(), v.trim()], next = Math.max(0, ...D.bills.map((b) => +b.code.match(/\d+$/)?.[0] || 0)) + 1;
    const b = { id: newId(D.bills), code: API ? '…' : `${BO.bill}${next}`, who: pair(d.who, customers()), branch: !many ? null : here() === 'all' ? 0 : here(), at: TODAY, due: addDays(TODAY, d.days), tax: BO.tax, paid: null, lines: d.lines.map((l) => ({ text: pair(l.text, D.T.lines), n: amount(l.n), price: Math.round(amount(l.price) * 100) })) };
    D.bills.unshift(b); note('invoice', [b.code, b.code]); dirty = false; A.draft = null;
    go('invoice', { bill: b.id }); toast(API ? L('Invoice saved', 'បានរក្សាទុកវិក្កយបត្រ') : L(`${b.code} saved`, `បានរក្សាទុក ${b.code}`));
}
function pay(id, on) {
    const b = D.bills.find((x) => x.id === +id), old = b.paid;
    b.paid = on ? new Date() : null; note('invoice', [b.code, b.code]); render(); flash(`b${b.id}`);
    toast(on ? L(`${b.code} is paid`, `${b.code} បានបង់`) : L(`${b.code} is open again`, `${b.code} មិនទាន់បង់`), () => { b.paid = old; render(); });
}
// The name of the page becomes the name of the PDF file.
function printBill(id) {
    if (A.route !== 'invoice' || A.bill !== +id) go('invoice', { bill: +id });
    const old = document.title; document.title = D.bills.find((b) => b.id === +id).code;
    setTimeout(() => { print(); document.title = old; }, 60);
}

/* ---------- Requests ---------- */
const ASK = { leave: ['Leave', 'ច្បាប់ឈប់', 'calendar'], discount: ['Discount', 'បញ្ចុះតម្លៃ', 'percent'], purchase: ['Purchase', 'ទិញរបស់', 'cart'] };
const ANSWER = [['Waiting', 'រង់ចាំ', 'warn'], ['Approved', 'បានអនុម័ត', 'ok'], ['Refused', 'មិនអនុម័ត', 'bad']];
const seesAsk = (r) => inside(r) && (may('approve') || r.who === D.me);
const waitsForMe = (r) => !r.state && may('approve') && inside(r) && r.who !== D.me; // nobody answers their own request
const daysOf = (r) => apart(r.v[1]) - apart(r.v[0]) + 1;
const askValue = (r) => (r.kind === 'leave' ? L(`${daysOf(r)} day${daysOf(r) > 1 ? 's' : ''}: ${day(r.v[0])}${daysOf(r) > 1 ? ` – ${day(r.v[1])}` : ''}`, `${daysOf(r)} ថ្ងៃ៖ ${day(r.v[0])}${daysOf(r) > 1 ? ` – ${day(r.v[1])}` : ''}`) : r.kind === 'discount' ? L(`${r.v}% off`, `បញ្ចុះ ${r.v}%`) : money(r.v, r.v % 1 !== 0));
function clashOf(r) { // shifts that nobody would cover
    if (r.kind !== 'leave' || r.state) return 0;
    const monday = addDays(TODAY, -weekday(TODAY)), a = apart(r.v[0]), b = apart(r.v[1]);
    return D.shifts.filter((s) => { const d = apart(addDays(monday, s.week * 7 + s.day)); return s.who === r.who && d >= a && d <= b; }).length;
}
function askCard(r) {
    const p = who(r.who), k = ASK[r.kind], n = clashOf(r), can = waitsForMe(r), hours = (Date.now() - r.at) / 6e4;
    return `<article class="card request" data-row="a${r.id}"><span class="mark a-${r.kind}">${icon(k[2], 19)}</span><div class="request-text"><p class="muted">${t(k)} · ${ago(hours)}</p><h2>${askValue(r)}</h2><p>${esc(t(r.why))}</p>${n ? `<p class="heads-up">${icon('alert', 16)}${L(`${n} planned shift${n > 1 ? 's' : ''} on those days`, `មាន ${n} វេននៅថ្ងៃទាំងនោះ`)}</p>` : ''}</div>
    <ol class="trail"><li class="done"><b>${esc(nameOf(p))}</b><small>${L('sent it', 'បានផ្ញើ')} · ${day(r.at)}</small></li><li class="${r.state === 1 ? 'done' : r.state === 2 ? 'no' : ''}"><b>${r.state ? esc(nameOf(who(r.by))) : L('Waiting for an answer', 'រង់ចាំចម្លើយ')}</b><small>${r.state ? `${t(ANSWER[r.state])} · ${day(r.when)}` : r.who === D.me && may('approve') ? L('The owner answers this one', 'ម្ចាស់ជាអ្នកឆ្លើយ') : t(D.T.roles[p.role === 1 ? 0 : 1])}</small>${r.answer ? `<q>${esc(t(r.answer))}</q>` : ''}</li></ol>
    <footer>${can ? btn('refuse', L('Refuse', 'មិនអនុម័ត'), { arg: r.id }) + btn('approve', L('Approve', 'អនុម័ត'), { icon: 'check', kind: 'primary', arg: r.id }) : badge(ANSWER[r.state])}${!r.state && r.who === D.me ? btn('unask', L('Take back', 'ដកសំណើ'), { kind: 'small', arg: r.id }) : ''}</footer></article>`;
}
function requestsPage() {
    const all = D.asks.filter(seesAsk), list = A.ask === '' ? all : all.filter((r) => r.state === +A.ask);
    return `${head(L('Requests', 'សំណើ'), may('approve') ? L('Your team asks, you answer', 'ក្រុមស្នើ អ្នកឆ្លើយ') : L('What you asked for', 'អ្វីដែលអ្នកបានស្នើ'), btn('asknew', L('New request', 'សំណើថ្មី'), { icon: 'plus', kind: 'primary' }))}
    <div class="filters">${tabs('asktab', A.ask, [...ANSWER.map((w, i) => [String(i), `${t(w)} (${all.filter((r) => r.state === i).length})`]), ['', L('All', 'ទាំងអស់')]], L('Status', 'ស្ថានភាព'))}</div>
    <div class="requests">${list.map(askCard).join('') || `<section class="card">${empty('inbox', A.ask === '0' ? L('Nothing is waiting', 'គ្មានអ្វីរង់ចាំទេ') : L('Nothing here yet', 'មិនទាន់មានអ្វីទេ'), L('Leave, discounts and purchases show up here.', 'ច្បាប់ឈប់ ការបញ្ចុះតម្លៃ និងការទិញ នឹងបង្ហាញនៅទីនេះ។'))}</section>`}</div>`;
}
function askForm() {
    dialog(sheet(L('New request', 'សំណើថ្មី'), `<fieldset class="field full"><legend>${L('What do you need?', 'ត្រូវការអ្វី?')}</legend><div class="radio">${Object.entries(ASK).map(([k, w], i) => `<label class="info"><input type="radio" name="kind" value="${k}" ${i ? '' : 'checked'}><span>${t(w)}</span></label>`).join('')}</div></fieldset>
    <label class="field for-leave"><span>${L('First day', 'ថ្ងៃដំបូង')}</span><input type="date" name="from" min="${iso(TODAY)}" value="${iso(addDays(TODAY, 7))}">${wrongLine}</label><label class="field for-leave"><span>${L('Last day', 'ថ្ងៃចុងក្រោយ')}</span><input type="date" name="to" min="${iso(TODAY)}" value="${iso(addDays(TODAY, 7))}">${wrongLine}</label>
    <label class="field full for-discount"><span>${L('How much off (%)', 'បញ្ចុះប៉ុន្មាន (%)')} *</span><input name="discount" inputmode="numeric" autocomplete="off">${wrongLine}</label><label class="field full for-purchase"><span>${L(`Price (${BO.currency.code})`, `តម្លៃ (${BO.currency.code})`)} *</span><input name="purchase" inputmode="decimal" autocomplete="off">${wrongLine}</label>
    <label class="field full"><span>${L('Why', 'មូលហេតុ')} *</span><textarea name="why" rows="3"></textarea>${wrongLine}</label>`, btn('shut', L('Cancel', 'បោះបង់')) + btn('', L('Send', 'ផ្ញើ'), { kind: 'primary', type: 'submit' }), 'ask'), S.form === 2 ? 'drawer' : 'modal');
}
function sendAsk(f) {
    const kind = f.kind.value, why = f.why.value.trim(), v = kind === 'leave' ? [f.from.value, f.to.value] : amount(f[kind].value);
    const bad = [kind === 'leave' ? wrong(f, 'from', !v[0] || v[0] < iso(TODAY) ? L('Choose today or later', 'ជ្រើសថ្ងៃនេះ ឬក្រោយ') : '') || wrong(f, 'to', !v[1] || v[1] < v[0] ? L('Must not be before the first day', 'មិនត្រូវមុនថ្ងៃដំបូង') : '') : wrong(f, kind, v > 0 && (kind !== 'discount' || v <= 100) ? '' : kind === 'discount' ? L('Write 1 to 100', 'សូមសរសេរ 1 ដល់ 100') : L('Write a number, for example 25', 'សូមសរសេរលេខ ឧទាហរណ៍ 25')), wrong(f, 'why', why ? '' : L('A few words help the answer', 'សរសេរពីរបីពាក្យ ដើម្បីឱ្យងាយឆ្លើយ'))];
    if (bad.some(Boolean)) return $('[aria-invalid]', f).focus();
    const r = { id: newId(D.asks), who: D.me, branch: me().branch, kind, v: kind === 'leave' ? v.map(fromIso) : v, why: [why, why], at: new Date(), state: 0, by: null, answer: null, when: null };
    D.asks.unshift(r); note('request', ASK[kind]); shut(); A.ask = '0'; render(); flash(`a${r.id}`); toast(L('Request sent', 'បានផ្ញើសំណើ'));
}
function answer(id, state, words = null) {
    const r = D.asks.find((x) => x.id === +id), old = { ...r };
    if (!r || !waitsForMe(r)) return;
    const box = $(`[data-row="a${id}"]`), run = () => { Object.assign(r, { state, by: D.me, when: new Date(), answer: words && [words, words] }); note('request', ASK[r.kind]); render(); toast(state === 1 ? L('Approved', 'បានអនុម័ត') : L('Refused', 'មិនបានអនុម័ត'), () => { Object.assign(r, old); render(); flash(`a${id}`); }); };
    if (still() || !box) return run();
    box.classList.add('leave'); setTimeout(run, 220);
}

/* ---------- Bring in a file ---------- */
// "$1,200.50", "4,50" and "4.50" are all numbers. Anything else is not.
function amount(v) {
    let s = String(v ?? '').replace(/[\s$៛%]/g, '');
    if (/^-?\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.'); else if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replaceAll(',', '');
    return /^-?\d+(\.\d+)?$/.test(s) ? +s : NaN;
}
function cells(text) {
    text = text.replace(/^\ufeff/, '');
    const first = text.split(/\r?\n/, 1)[0].replace(/"[^"]*"/g, ''), cut = ['\t', ';', ','].map((c) => [first.split(c).length, c]).sort((a, b) => b[0] - a[0])[0][1];
    const rows = [[]]; let cell = '', quoted = false;
    const put = () => { rows.at(-1).push(cell.trim()); cell = ''; };
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quoted) { if (c === '"' && text[i + 1] === '"') { cell += c; i++; } else if (c === '"') quoted = false; else cell += c; }
        else if (c === '"' && !cell.trim()) { quoted = true; cell = ''; } else if (c === cut) put(); else if (c === '\n') { put(); rows.push([]); } else if (c !== '\r') cell += c;
    }
    put();
    return rows.filter((r) => r.some(Boolean));
}
// The names of the columns are recognised by the words of this business and by common ones.
const likely = (pair, more) => new RegExp([...pair.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')), more].join('|'), 'i');
const COLS = () => [['name', L('Name', 'ឈ្មោះ'), true, /name|ឈ្មោះ|item|product|ទំនិញ/i], ['cat', t(D.T.cat), true, likely(D.T.cat, 'categ|class|depart|group|ប្រភេទ|ថ្នាក់|ផ្នែក')], ['amount', t(D.T.amount), true, likely(D.T.amount, 'price|amount|fee|balance|cost|តម្លៃ|ប្រាក់|ថ្លៃ')], ['num', t(D.T.num), false, likely(D.T.num, 'sold|stock|qty|visit|attend|number|លក់|ស្តុក|ចំនួន|វត្តមាន')]];
function sampleFile() {
    const T = D.T, i = km() ? 1 : 0, cat = (n) => T.cats[n][i], q = (v) => (/[",\n]/.test(v) ? `"${v}"` : v);
    const rows = T.more.map((n, x) => [n[i], cat(n[2]), n[3].toFixed(2), T.unit ? 90 + x : 10 + x * 7]);
    rows[1][2] = L('four', 'បួន'); rows[3][1] = L('Snacks and more', 'ផ្សេងៗ'); rows[4][0] = '';
    rows.splice(3, 0, [T.rows[2][0][i], cat(T.rows[2][1]), (T.rows[2][2] + 1).toFixed(2), 60]);
    return [[...COLS().map((c) => c[1])], ...rows].map((r) => r.map((v) => q(String(v))).join(',')).join('\r\n');
}
function readText(text, name) {
    const rows = cells(text);
    if (text.includes('\ufffd')) return complain(L('Some letters could not be read. In Excel, save it as “CSV UTF-8”.', 'អក្សរខ្លះអានមិនបាន។ ក្នុង Excel សូមរក្សាទុកជា “CSV UTF-8”។'));
    if (rows.length < 2 || rows[0].length < 2) return complain(L('There is no table in it. The first line must hold the names of the columns.', 'រកមិនឃើញតារាង។ ជួរទីមួយត្រូវមានឈ្មោះជួរឈរ។'));
    if (rows.length > 1001) return complain(L('That is more than 1,000 rows. Please split the file.', 'លើស 1,000 ជួរ។ សូមបំបែកឯកសារ។'));
    const head = rows[0], used = new Set(), map = {};
    for (const [k, , , like] of COLS()) { const i = head.findIndex((h, n) => !used.has(n) && like.test(h)); map[k] = i; if (i >= 0) used.add(i); }
    A.imp = { step: 2, name, head, rows: rows.slice(1).map((r) => head.map((_, i) => r[i] ?? '')), map, tab: 'all', update: false };
    if (A.route === 'import') render(true);
}
function complain(text) { A.imp = { step: 1, error: text }; render(); }
async function readFile(file) {
    if (!file) return;
    const start = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    if (/\.(xlsx?|numbers|ods)$/i.test(file.name) || (start[0] === 0x50 && start[1] === 0x4b)) return complain(L('That is an Excel file. In Excel choose Save as, then “CSV UTF-8”. Or copy the cells and paste them below.', 'នេះជាឯកសារ Excel។ ក្នុង Excel ជ្រើស Save as រួច “CSV UTF-8”។ ឬចម្លងក្រឡា ហើយបិទភ្ជាប់ខាងក្រោម។'));
    if (file.size > 2e6) return complain(L('The file is over 2 MB. Please split it.', 'ឯកសារលើស 2 MB។ សូមបំបែកវា។'));
    readText(await file.text(), file.name);
}
// Looks at every row: what is wrong with it, and is it already in the list?
function inspect() {
    const I = A.imp, T = D.T, seen = new Map(), known = new Map(D.rows.flatMap((r) => r.name.map((n) => [n.toLowerCase(), r]))), cats = T.cats.map((c) => [c[0].toLowerCase(), c[1]]);
    return I.rows.map((r, i) => {
        const get = (k) => (I.map[k] >= 0 ? r[I.map[k]] : ''), bad = {}, name = get('name').trim(), cat = cats.findIndex((c) => c.includes(get('cat').trim().toLowerCase())), price = amount(get('amount')), n = get('num').trim() === '' ? 0 : amount(get('num'));
        if (!name) bad.name = L('Missing', 'ខ្វះ'); else if (seen.has(name.toLowerCase())) bad.name = L(`Same as row ${seen.get(name.toLowerCase()) + 1}`, `ដូចជួរទី ${seen.get(name.toLowerCase()) + 1}`); else seen.set(name.toLowerCase(), i);
        if (cat < 0) bad.cat = get('cat') ? L('Not in your list', 'មិនមានក្នុងបញ្ជី') : L('Missing', 'ខ្វះ');
        if (!(price >= 0)) bad.amount = get('amount') ? L('Not a number', 'មិនមែនលេខ') : L('Missing', 'ខ្វះ');
        if (!(n >= 0 && Number.isInteger(n) && (T.unit !== '%' || n <= 100))) bad.num = L('Not a whole number', 'មិនមែនលេខគត់');
        return { i, bad, name, cat, price, n, old: known.get(name.toLowerCase()), wrong: Object.keys(bad).length > 0 };
    });
}
function importPage() {
    const I = (A.imp ??= { step: 1 }), T = D.T, steps = [L('Choose', 'ជ្រើស'), L('Check', 'ពិនិត្យ'), L('Finished', 'រួចរាល់')];
    const top = `${head(L(`Import ${T.many[0].toLowerCase()}`, `នាំចូល${T.many[1]}`), L('From Excel, Google Sheets or another program', 'ពី Excel, Google Sheets ឬកម្មវិធីផ្សេង'), '', `<button type="button" class="crumb" data-act="go" data-arg="list">${icon('back', 17)}${t(T.many)}</button>`)}<section class="card importer"><ol class="steps">${steps.map((s, i) => `<li class="${i + 1 < I.step ? 'done' : ''}" ${i + 1 === I.step ? 'aria-current="step"' : ''}><i>${i + 1 < I.step || (i === 2 && I.step === 3) ? icon('check', 15) : i + 1}</i>${s}</li>`).join('')}</ol>`;
    if (I.step === 1) return `${top}<label class="drop-zone"><input type="file" accept=".csv,.tsv,.txt,text/csv" data-in="file">${icon('upload', 30)}<b>${L('Drop a CSV file here, or press to choose one', 'ទម្លាក់ឯកសារ CSV ទីនេះ ឬចុចដើម្បីជ្រើស')}</b><small>${L('Up to 1,000 rows. Nothing is saved until you say so.', 'រហូតដល់ 1,000 ជួរ។ មិនរក្សាទុកអ្វីទេ រហូតដល់អ្នកយល់ព្រម។')}</small></label>${I.error ? `<p class="heads-up bad" role="alert">${icon('alert', 17)}${I.error}</p>` : ''}
        <label class="field"><span>${L('Or paste cells copied from Excel', 'ឬបិទភ្ជាប់ក្រឡាដែលចម្លងពី Excel')}</span><textarea id="paste" rows="4" placeholder="${COLS().map((c) => c[1]).join('    ')}"></textarea></label>
        <div class="form-foot">${btn('template', L('Empty file to fill in', 'ឯកសារទទេសម្រាប់បំពេញ'), { icon: 'download', kind: 'start' })}${API || !(T.more?.length > 4) ? '' : btn('sample', L('Try with a sample file', 'សាកជាមួយឯកសារគំរូ'), { icon: 'file' })}${btn('usepaste', L('Read the pasted cells', 'អានក្រឡាដែលបានបិទភ្ជាប់'), { kind: 'primary' })}</div></section>`;
    if (I.step === 3) return `${top}<div class="import-end"><span class="mark ok">${icon('check', 30)}</span><h2>${L('The list is up to date', 'បញ្ជីបានធ្វើបច្ចុប្បន្នភាព')}</h2><dl>${[[L('Added', 'បានបន្ថែម'), I.added], [L('Updated', 'បានកែ'), I.updated], [L('Left out', 'មិនបាននាំចូល'), I.left]].map(([k, v]) => `<div><dd>${v}</dd><dt>${k}</dt></div>`).join('')}</dl><div class="actions">${btn('unimport', L('Undo the import', 'លុបការនាំចូលវិញ'))}${btn('go', L('See the list', 'មើលបញ្ជី'), { arg: 'list', kind: 'primary' })}</div></div></section>`;
    const cols = COLS(), missing = cols.filter(([k, , must]) => must && I.map[k] < 0), all = inspect(), wrongs = all.filter((r) => r.wrong), olds = all.filter((r) => !r.wrong && r.old), good = all.length - wrongs.length - (I.update ? 0 : olds.length), list = (I.tab === 'fix' ? wrongs : all).slice(0, 60);
    const cell = (r, k) => {
        const raw = I.map[k] >= 0 ? I.rows[r.i][I.map[k]] : '';
        if (!r.bad[k] || I.map[k] < 0) return `<td class="${k === 'amount' || k === 'num' ? 'r n' : ''}">${k === 'name' ? `<b>${esc(raw)}</b>${r.old && !r.wrong ? `<small>${I.update ? L('will be updated', 'នឹងត្រូវកែ') : L('already in the list', 'មានក្នុងបញ្ជីហើយ')}</small>` : ''}` : k === 'amount' && r.price >= 0 ? money(r.price, true) : esc(raw)}</td>`;
        const label = esc(L(`Row ${r.i + 1}: ${k}`, `ជួរទី ${r.i + 1}`));
        return `<td class="fix">${k === 'cat' ? `<select data-fix="${r.i}:cat" aria-label="${label}"><option value="">${esc(raw) || '—'}</option>${T.cats.map((c) => `<option>${t(c)}</option>`).join('')}</select>` : `<input data-fix="${r.i}:${k}" value="${esc(raw)}" aria-label="${label}">`}<em class="wrong">${r.bad[k]}</em></td>`;
    };
    return `${top}<p class="import-file">${icon('file', 18)}<b>${esc(I.name)}</b><span class="muted">${L(`${all.length} rows`, `${all.length} ជួរ`)}</span>${btn('reimport', L('Another file', 'ឯកសារផ្សេង'), { kind: 'small' })}</p>
        <div class="match">${cols.map(([k, label, must]) => `<label class="field"><span>${label}${must ? ' *' : ''}</span><select data-map="${k}"><option value="-1">${L('Not in the file', 'មិនមានក្នុងឯកសារ')}</option>${I.head.map((h, i) => `<option value="${i}" ${I.map[k] === i ? 'selected' : ''}>${esc(h) || i + 1}</option>`).join('')}</select></label>`).join('')}</div>
        ${missing.length ? `<p class="heads-up bad" role="alert">${icon('alert', 17)}${L(`Choose a column for: ${missing.map((m) => m[1]).join(', ')}`, `សូមជ្រើសជួរឈរសម្រាប់៖ ${missing.map((m) => m[1]).join(', ')}`)}</p>` : `<div class="filters">${tabs('imptab', I.tab, [['all', L(`All rows (${all.length})`, `គ្រប់ជួរ (${all.length})`)], ['fix', L(`To fix (${wrongs.length})`, `ត្រូវកែ (${wrongs.length})`)]], L('Rows', 'ជួរ'))}${olds.length ? `<label class="check"><input type="checkbox" data-in="impupdate" ${I.update ? 'checked' : ''}>${L(`Update the ${olds.length} already in the list`, `កែ ${olds.length} ដែលមានក្នុងបញ្ជីហើយ`)}</label>` : ''}</div>
        <div class="scroll-x"><table class="data plain checks"><thead><tr><th>#</th>${cols.map(([k, label]) => `<th class="${k === 'amount' || k === 'num' ? 'r' : ''}">${label}</th>`).join('')}</tr></thead><tbody>${list.map((r) => `<tr class="${r.wrong ? 'is-wrong' : ''}"><td>${r.i + 1}</td>${cols.map(([k]) => cell(r, k)).join('')}</tr>`).join('') || `<tr><td colspan="5">${L('Everything is right.', 'ត្រឹមត្រូវទាំងអស់។')}</td></tr>`}</tbody></table></div>${(I.tab === 'fix' ? wrongs : all).length > 60 ? `<p class="muted">${L('The first 60 rows are shown. All of them are checked.', 'បង្ហាញ 60 ជួរដំបូង។ គ្រប់ជួរត្រូវបានពិនិត្យ។')}</p>` : ''}
        <div class="form-foot"><p class="muted start">${wrongs.length ? L(`${wrongs.length} with a mistake will be left out.`, `${wrongs.length} ជួរមានកំហុស នឹងមិននាំចូលទេ។`) : L('No mistakes found.', 'រកមិនឃើញកំហុស។')}</p>${btn('saveimport', L(`Import ${good} rows`, `នាំចូល ${good} ជួរ`), { kind: 'primary', extra: good ? '' : 'disabled' })}</div>`}</section>`;
}
function saveImport() {
    const I = A.imp, T = D.T, before = D.rows.map((r) => ({ ...r })), next = D.next, all = inspect(); let added = 0, updated = 0;
    for (const r of all) {
        if (r.wrong || (r.old && !I.update)) continue;
        if (r.old) { Object.assign(D.rows.find((x) => x.id === r.old.id), { cat: r.cat, amount: r.price, ...(I.map.num >= 0 && { num: r.n }) }); updated++; continue; }
        D.rows.push({ ...newRow(), name: T.more?.find((n) => n.includes(r.name))?.slice(0, 2) ?? [r.name, r.name], cat: r.cat, amount: r.price, num: r.n, status: 0, at: new Date(), hist: [0, 0, 0, 0, 0, r.n], note: '' }); added++;
    }
    note('import', [`${added + updated} records`, `${added + updated} ទិន្នន័យ`]);
    Object.assign(A, { q: '', cat: '', st: '', page: 1, sort: 'id', dir: -1 });
    A.imp = { step: 3, added, updated, left: all.length - added - updated, undo: () => { D.rows = before; D.next = next; } };
    render(true);
}

/* ---------- The day of one member of staff ---------- */
function myDay() {
    const h = new Date().getHours(), hi = h < 12 ? ['Good morning', 'អរុណសួស្ដី'] : h < 18 ? ['Good afternoon', 'ទិវាសួស្ដី'] : ['Good evening', 'សាយ័ណ្ហសួស្ដី'], now = weekday(TODAY);
    const shifts = D.shifts.filter((s) => s.who === D.me && (s.week > 0 || (s.week === 0 && s.day >= now))).sort((a, b) => a.week - b.week || a.day - b.day), first = shifts[0], date = (s) => addDays(TODAY, s.week * 7 + s.day - now), today = first && !first.week && first.day === now;
    const mates = first ? D.shifts.filter((s) => s.week === first.week && s.day === first.day && s.who !== D.me && inside(who(s.who))) : [], tasks = D.tasks.filter((x) => x.who === D.me).sort((a, b) => a.col - b.col), asks = D.asks.filter((r) => r.who === D.me).slice(0, 3);
    return `${head(`${t(hi)}, ${esc(t(me().name))}`, longDay(TODAY), !hasPage('requests') ? '' : btn('asknew', L('New request', 'សំណើថ្មី'), { icon: 'plus', kind: 'primary' }))}
    <div class="day"><div class="stack">${!hasPage('schedule') ? '' : card(today ? L('Your shift today', 'វេនរបស់អ្នកថ្ងៃនេះ') : L('Your next shift', 'វេនបន្ទាប់របស់អ្នក'), first ? `<p class="big-shift"><strong>${hour(first.from)}–${hour(first.to)}</strong><span class="muted">${today ? '' : `${longDay(date(first))}<br>`}${many && me().branch !== null ? t(BRANCHES[me().branch]) : ''}${mates.length ? ` · ${L('with', 'ជាមួយ')} ${mates.map((s) => esc(t(who(s.who).name))).join(', ')}` : ''}</span></p>${shifts.length > 1 ? `<ul class="next-shifts">${shifts.slice(1, 5).map((s) => `<li><b>${dayName(s.day)} ${date(s).getDate()}</b><span>${hour(s.from)}–${hour(s.to)}</span></li>`).join('')}</ul>` : ''}` : empty('calendar', L('No shift is planned', 'មិនទាន់មានវេន'), L('Ask the manager if this is not right.', 'សួរអ្នកគ្រប់គ្រង បើវាមិនត្រឹមត្រូវ។')), { side: btn('go', L('Schedule', 'កាលវិភាគ'), { kind: 'small', arg: 'schedule' }) })}
    ${!hasPage('requests') ? '' : card(L('My requests', 'សំណើរបស់ខ្ញុំ'), asks.length ? `<ul class="mini">${asks.map((r) => `<li><span class="mark a-${r.kind}">${icon(ASK[r.kind][2], 17)}</span><p><b>${t(ASK[r.kind])}</b><small>${askValue(r)}</small></p>${badge(ANSWER[r.state])}</li>`).join('')}</ul>` : `<p class="muted">${L('You have not asked for anything.', 'អ្នកមិនទាន់ស្នើអ្វីទេ។')}</p>`, { side: btn('go', L('All', 'ទាំងអស់'), { kind: 'small', arg: 'requests' }) })}</div>
    <div class="stack">${!hasPage('board') ? '' : card(L('My tasks', 'ការងាររបស់ខ្ញុំ'), tasks.length ? `<div class="jobs">${tasks.map(taskCard).join('')}</div>` : `<p class="muted">${L('Nothing to do right now.', 'ពេលនេះគ្មានការងារ។')}</p>`, { side: btn('go', L('All', 'ទាំងអស់'), { kind: 'small', arg: 'board' }) })}</div></div>`;
}

/* ---------- Pages and buttons ---------- */
Object.assign(PAGES, { board: boardPage, invoices: invoicesPage, invoice: invoicePage, newbill: newbillPage, requests: requestsPage, import: importPage });
Object.assign(ACTS, {
    only: (v) => { A.only = v; glide(() => render()); }, task: taskForm, move: (v) => { const [id, col] = v.split(':').map(Number); moveTask(id, col); },
    untask: (v) => { const back = keepTasks(); shut(); D.tasks = D.tasks.filter((x) => x.id !== +v); glide(() => render()); toast(L('Task deleted', 'បានលុបការងារ'), back); },
    billtab: (v) => (A.route === 'invoices' ? (A.bst = v, render()) : go('invoices', { bst: v })), bill: (v) => go('invoice', { bill: +v }), paid: (v) => pay(v, true), unpaid: (v) => pay(v, false), printbill: printBill,
    addline: () => { A.draft.lines.push({ text: '', n: 1, price: '' }); dirty = true; render(); $(`[name="text${A.draft.lines.length - 1}"]`).focus(); }, unline: (v) => { A.draft.lines.splice(+v, 1); render(); $(`[name="text${Math.min(+v, A.draft.lines.length - 1)}"]`).focus(); },
    asktab: (v) => { A.ask = v; render(); }, asknew: () => { if (A.route !== 'requests') go('requests'); askForm(); }, approve: (v) => answer(v, 1),
    refuse: (v) => { const d = dialog(sheet(L('Refuse the request', 'មិនអនុម័តសំណើ'), `<label class="field full"><span>${L('Tell them why', 'ប្រាប់មូលហេតុ')} *</span><textarea name="why" rows="3"></textarea>${wrongLine}</label>`, btn('shut', L('Cancel', 'បោះបង់')) + btn('', L('Refuse', 'មិនអនុម័ត'), { kind: 'danger', type: 'submit' }), 'refuse'), 'modal small'); d.dataset.id = v; $('textarea', d).focus(); },
    unask: (v) => { const old = D.asks; D.asks = old.filter((r) => r.id !== +v); render(); toast(L('Request taken back', 'បានដកសំណើ'), () => { D.asks = old; render(); }); },
    sample: () => readText(sampleFile(), L('sample.csv', 'គំរូ.csv')), template: () => csv('import', [COLS().map((c) => c[1]), [L('Example', 'ឧទាហរណ៍'), t(D.T.cats[0]), 4.5, 10]]), usepaste: () => { const v = $('#paste').value; v.trim() ? readText(v, L('Pasted cells', 'ក្រឡាដែលបានបិទភ្ជាប់')) : complain(L('Paste the cells first.', 'សូមបិទភ្ជាប់ក្រឡាជាមុនសិន។')); },
    reimport: () => { A.imp = null; render(true); }, imptab: (v) => { A.imp.tab = v; render(); }, saveimport: saveImport, unimport: () => { A.imp.undo(); A.imp = null; go('list'); toast(L('The import was undone', 'បានលុបការនាំចូលវិញ')); },
});
document.addEventListener('submit', (e) => {
    const f = e.target, kind = f.dataset.form;
    if (kind === 'task') {
        const id = +f.closest('dialog').dataset.id, words = f.text.value.trim(), x = D.tasks.find((y) => y.id === id), back = keepTasks();
        if (wrong(f, 'text', words ? '' : L('Say what needs doing', 'សូមសរសេរថាត្រូវធ្វើអ្វី'))) return f.text.focus();
        const v = { text: x && t(x.text) === words ? x.text : [words, words], who: +f.who.value, due: f.due.value ? fromIso(f.due.value) : TODAY, col: +f.col.value, note: f.note.value.trim(), branch: !many ? null : who(+f.who.value).branch ?? x?.branch ?? (here() === 'all' ? 0 : here()) };
        shut(); glide(() => { if (x) Object.assign(x, v); else D.tasks.push({ ...v, id: newId(D.tasks) }); note('task', v.text); render(); });
        toast(x ? L('Task saved', 'បានរក្សាទុកការងារ') : L('Task added', 'បានបន្ថែមការងារ'), back);
    }
    if (kind === 'bill') saveBill(f);
    if (kind === 'ask') sendAsk(f);
    if (kind === 'refuse') { const why = f.why.value.trim(), id = f.closest('dialog').dataset.id; if (wrong(f, 'why', why ? '' : L('A few words are needed', 'ត្រូវការពីរបីពាក្យ'))) return f.why.focus(); shut(); answer(id, 2, why); }
});
document.addEventListener('input', (e) => {
    const el = e.target, f = el.closest('[data-form="bill"]');
    if (!f) return;
    dirty = true;
    if (el.name === 'who') A.draft.who = el.value;
    if (el.dataset.line) {
        const i = +el.dataset.line, l = A.draft.lines[i], known = el.dataset.k === 'text' && D.T.lines.find((x) => t(x) === el.value);
        l[el.dataset.k] = el.value;
        if (known && l.price === '') { l.price = String(known[2]); f[`price${i}`].value = l.price; }
        $(`[data-sum="${i}"]`).textContent = cents(whole((amount(l.n) || 0) * Math.round((amount(l.price) || 0) * 100)));
        $('#draft-total').innerHTML = draftTotal();
    }
});
document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.closest('[data-form="bill"]') && el.name === 'days') A.draft.days = +el.value;
    if (el.dataset.in === 'file') readFile(el.files[0]);
    if (el.dataset.in === 'impupdate') { A.imp.update = el.checked; render(); $('[data-in="impupdate"]')?.focus(); }
    if (el.dataset.map) { const v = +el.value; for (const k in A.imp.map) if (v >= 0 && A.imp.map[k] === v) A.imp.map[k] = -1; A.imp.map[el.dataset.map] = v; render(); $(`[data-map="${el.dataset.map}"]`).focus(); }
    if (el.dataset.fix) { const [i, k] = el.dataset.fix.split(':'); A.imp.rows[i][A.imp.map[k]] = el.value; const n = $$('[data-fix]').indexOf(el), y = $('.importer .scroll-x').scrollTop; render(); $('.importer .scroll-x').scrollTop = y; ($$('[data-fix]')[n] ?? $('[data-act="saveimport"]'))?.focus({ preventScroll: true }); }
});
document.addEventListener('dragover', (e) => { if (A.route === 'import' && e.dataTransfer.types.includes('Files')) { e.preventDefault(); $('.drop-zone')?.classList.toggle('over', !!e.target.closest?.('.drop-zone')); } });
document.addEventListener('drop', (e) => { if (A.route === 'import' && e.dataTransfer.files.length) { e.preventDefault(); $('.drop-zone')?.classList.remove('over'); readFile(e.dataTransfer.files[0]); } });
