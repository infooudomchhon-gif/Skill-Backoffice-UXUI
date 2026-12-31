// Every chart: plain HTML and SVG, no library. The page is written with the finished picture, so a chart is
// right without any movement; animate() then plays it from its start, or from what the same chart showed before.
const TIP = [];
const keep = (list) => TIP.push(list) - 1;
// Small tops are even, so the line in the middle has a whole number too.
const niceTop = (v) => { if (v > 1 && v <= 10) return Math.ceil(v / 2) * 2; if (v > 10 && v <= 20) return 20; const unit = 10 ** Math.floor(Math.log10(v || 1)); return [1, 1.5, 2, 3, 4, 5, 6, 8, 10].map((x) => x * unit).find((x) => x >= v) || 1; };
const pct = (v) => `${Math.round(v * 100)}%`;
const two = (v) => Math.round(v * 100) / 100;

/* ---------- Shapes: numbers in, one attribute out ---------- */
const column = (i, n) => ((i + 0.5) / n) * 100;
// A smooth line that never swings past its own points.
function curve(ys, xs = ys.map((_, i) => column(i, ys.length)), start = 'M') {
    const d = ys.slice(1).map((y, i) => y - ys[i]), m = ys.map((_, i) => (i === 0 ? d[0] ?? 0 : i === ys.length - 1 ? d[i - 1] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i])));
    return ys.map((y, i) => { if (!i) return `${start}${two(xs[0])} ${two(y)}`; const w = (xs[i] - xs[i - 1]) / 3; return `C${two(xs[i - 1] + w)} ${two(ys[i - 1] + m[i - 1] / 3)} ${two(xs[i] - w)} ${two(y - m[i] / 3)} ${two(xs[i])} ${two(y)}`; }).join('');
}
const spin = (turn, r, cx = 60, cy = 60) => `${two(cx + r * Math.sin(turn * 2 * Math.PI))} ${two(cy - r * Math.cos(turn * 2 * Math.PI))}`;
function arc(a, b, r0, r1) {
    b = Math.min(b, a + 0.9999);
    const far = b - a > 0.5 ? 1 : 0;
    return b <= a ? 'M60 60' : `M${spin(a, r1)}A${two(r1)} ${two(r1)} 0 ${far} 1 ${spin(b, r1)}L${spin(b, r0)}${r0 > 0.05 ? `A${two(r0)} ${two(r0)} 0 ${far} 0 ${spin(a, r0)}` : ''}Z`;
}
const WEB = { x: 150, y: 112, r: 86 };
const SHAPE = {
    h: ([v]) => ['style', `height:${two(Math.max(0, v))}%`],
    w: ([v]) => ['style', `width:${two(Math.max(0, v))}%`],
    at: ([v]) => ['style', `bottom:${two(v)}%`],
    slab: ([b, h]) => ['style', `bottom:${two(b)}%;height:max(0px, ${two(h)}% - 2px)`],
    off: ([l, w]) => ['style', `left:${two(l)}%;width:${two(w)}%`],
    box: ([l, t, w, h]) => ['style', `left:${two(l)}%;top:${two(t)}%;width:max(0px, ${two(w)}% - 2px);height:max(0px, ${two(h)}% - 2px)`],
    line: (ys) => ['d', curve(ys)],
    fill: (ys) => ['d', `${curve(ys)}L${column(ys.length - 1, ys.length)} 100L${column(0, ys.length)} 100Z`],
    band: (v) => { const n = v.length / 2, xs = Array.from({ length: n }, (_, i) => column(i, n)); return ['d', `${curve(v.slice(n))}${curve(v.slice(0, n).reverse(), xs.reverse(), 'L')}Z`]; },
    web: (v) => ['points', v.map((p, i) => spin(i / v.length, p * WEB.r, WEB.x, WEB.y).replace(' ', ',')).join(' ')],
    arc: ([a, b, r0, r1]) => ['d', arc(a, b, r0, r1)],
};
// Where each shape starts when a chart is seen for the first time. Lines have no start: they are uncovered from the left.
const START = { h: () => [0], w: () => [0], slab: () => [0, 0], off: () => [50, 0], box: ([l, t, w, h]) => [l + w / 2, t + h / 2, 0, 0], band: (v) => v.map(() => 100), web: (v) => v.map(() => 0), arc: ([a, , r0, r1], own) => (own ? [a, a, r0, r1] : [0, 0, r0, r1]) };
const shape = (kind, v, key, own = false) => { const [name, value] = SHAPE[kind](v); return `data-g="${kind}" data-n="${v.map((x) => Math.round(x * 1e4) / 1e4).join()}" data-key="${key}" ${own ? 'data-own' : ''} ${name}="${value}"`; };

/* ---------- Movement ---------- */
const parts = (root) => $$('[data-g]', root);
const numbers = (el) => el.now ?? el.dataset.n.split(',').map(Number);
const show = (el, v) => { el.now = v; const [name, value] = SHAPE[el.dataset.g](v); el.setAttribute(name, value); };
const settle = (el) => { el.now = null; show(el, numbers(el)); el.now = null; };
const memory = () => { const m = new Map(); for (const el of parts(document)) (m.get(el.dataset.key) ?? m.set(el.dataset.key, []).get(el.dataset.key)).push(numbers(el)); return m; };
const stretch = (list, n) => (list.length === n ? list : Array.from({ length: n }, (_, i) => { const at = n < 2 ? 0 : (i / (n - 1)) * (list.length - 1), a = list[Math.floor(at)], b = list[Math.ceil(at)], p = at % 1; return Array.isArray(a) ? a.map((v, k) => v + (b[k] - v) * p) : a + (b - a) * p; }));
const stretchBand = (v, n) => [...stretch(v.slice(0, v.length / 2), n / 2), ...stretch(v.slice(v.length / 2), n / 2)];
const WAIT = new Map();
const eye = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { eye.unobserve(e.target); WAIT.get(e.target)?.(); WAIT.delete(e.target); } }), { threshold: 0.25 });
// from: what the charts showed before (memory()). Without it every chart plays from its start when it scrolls into view.
function animate(roots, from) {
    if (still()) return;
    const lively = S.motion === 'lively', long = lively ? 900 : 480;
    for (const root of roots) {
        const box = root.getBoundingClientRect(), seen = box.top < innerHeight && box.bottom > 0, count = {}, moves = [];
        let fresh = !from || !seen;
        for (const el of parts(root)) {
            const { g: kind, key } = el.dataset, to = numbers(el), i = (count[key] = (count[key] ?? -1) + 1), old = seen && from?.get(key);
            let start;
            if (old) { const family = parts(root).filter((x) => x.dataset.key === key).length, v = stretch(old, family)[i]; start = kind === 'band' ? stretchBand(v, to.length) : stretch(v, to.length); } else { fresh = true; start = START[kind]?.(to, 'own' in el.dataset); }
            if (start) moves.push({ el, start, to, i, kind, old });
        }
        moves.forEach((m) => show(m.el, m.start));
        const begin = () => {
            root.classList.remove('hold');
            if (fresh) { root.classList.remove('go'); root.getBoundingClientRect(); root.classList.add('go'); setTimeout(() => root.classList.remove('go'), lively ? 2200 : 1200); }
            const gap = lively ? Math.min(45, 420 / Math.max(1, ...Object.values(count))) : Math.min(14, 140 / Math.max(1, ...Object.values(count)));
            let zero;
            const frame = (now) => {
                zero ??= now;
                let busy = false;
                for (const m of moves) {
                    const p = Math.min(1, Math.max(0, (now - zero - m.i * gap) / long)), bounce = lively && ['h', 'web'].includes(m.kind) && !m.old;
                    const e = bounce ? 1 + 2.3 * (p - 1) ** 3 + 1.3 * (p - 1) ** 2 : 1 - (1 - p) ** 3;
                    if (p < 1) { busy = true; show(m.el, m.to.map((v, k) => m.start[k] + (v - m.start[k]) * e)); } else if (m.el.now) { show(m.el, m.to); m.el.now = null; }
                }
                if (busy && root.isConnected) requestAnimationFrame(frame);
            };
            requestAnimationFrame(frame);
        };
        if (seen && from) begin(); else { root.classList.add('hold'); WAIT.set(root, begin); eye.observe(root); }
    }
}
addEventListener('beforeprint', () => { $$('.hold').forEach((r) => r.classList.remove('hold')); parts(document).forEach(settle); WAIT.clear(); });

/* ---------- Over time: bars, line, stacked area, stacked bars ---------- */
const TYPES = ['bar', 'line', 'area', 'stack'];
const swatches = (list) => list.map((c, i) => `<span data-s="${i}"><i class="s${i}"></i>${esc(c)}</span>`).join('');
const legend = (type = 'bar', goal) => `<p class="legend">${type === 'area' || type === 'stack' ? swatches(D.T.cats.map(t)) : `<span><i class="now of-${type}"></i>${L('This period', 'រយៈពេលនេះ')}</span><span><i class="old of-${type}"></i>${L('Before', 'មុននេះ')}</span>`}${goal ? `<span><i class="goal-key"></i>${goal}</span>` : ''}</p>`;
function plot(rows, { type = 'bar', fmt = money, name, tall = '', old = true, top, key = 'time', goal = 0 }) {
    const split = type === 'area' || type === 'stack', n = rows.length, step = Math.ceil(n / (n > 12 ? 8 : 12));
    old &&= !split;
    top ??= niceTop(Math.max(goal, ...rows.map((r) => Math.max(r.v, old ? r.old ?? 0 : 0))));
    const y = (v) => 100 - (v / top) * 100, h = (v) => (v / top) * 100, piles = rows.map((r) => { let at = 0; return (r.cats ?? []).map((v) => [at, (at += v)]); });
    const id = keep(rows.map((r) => `<b>${fmt(r.v)}</b><span>${esc(r.long ?? r.label)}</span>${split ? r.cats.map((v, i) => `<span class="line"><i class="s${i}"></i>${t(D.T.cats[i])}<em>${fmt(v)}</em></span>`).join('') : ''}${old && r.old != null ? `<span class="was">${L('Before', 'មុននេះ')} ${fmt(r.old)}</span>` : ''}${goal ? `<span class="was">${L('Goal', 'គោលដៅ')} ${fmt(goal)}</span>` : ''}`));
    const best = rows.reduce((a, r) => (r.v > a.v ? r : a), rows[0]), ys = rows.map((r) => y(r.v));
    const svg = (inner) => `<svg class="reveal" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${inner}</svg>`;
    const drawing = type === 'line' ? svg(`<defs><linearGradient id="wash${id}" x1="0" x2="0" y1="0" y2="1"><stop class="wash" offset="0"/><stop class="wash none" offset="1"/></linearGradient></defs><path style="fill:url(#wash${id})" ${shape('fill', ys, `${key}-fill`)}/>${old ? `<path class="stroke before" ${shape('line', rows.map((r) => y(r.old)), `${key}-old`)}/>` : ''}<path class="stroke" ${shape('line', ys, `${key}-line`)}/>`)
        : type === 'area' ? svg(D.T.cats.map((_, i) => `<path class="band s${i}" data-s="${i}" ${shape('band', [...piles.map((p) => y(p[i][0])), ...piles.map((p) => y(p[i][1]))], `${key}-band${i}`)}/>`).join('')) : '';
    const inside = (r, i) => (type === 'bar' ? `${old && r.old != null ? `<i class="ghost" ${shape('h', [h(r.old)], `${key}-ghost`)}></i>` : ''}<i class="fillbar" ${shape('h', [h(r.v)], `${key}-bar`)}></i>`
        : type === 'stack' ? piles[i].map(([a, b], c) => `<i class="slab s${c}" data-s="${c}" ${shape('slab', [h(a), h(b - a)], `${key}-slab${c}`)}></i>`).join('') : `<i class="dot" ${shape('at', [h(r.v)], `${key}-dot`)}></i>`);
    return `<div class="plot as-${type} ${tall}" tabindex="0" role="img" data-chart data-plot="${id}" aria-label="${esc(`${name}. ${L('Highest', 'ខ្ពស់បំផុត')}: ${best.long ?? best.label}, ${fmt(best.v)}`)}">
        <div class="scale" aria-hidden="true">${[1, 0.5, 0].map((p) => `<span>${fmt(top * p)}</span>`).join('')}</div>
        <div class="area">${drawing}${rows.map((r, i) => `<div class="tick" data-i="${i}">${inside(r, i)}</div>`).join('')}${goal ? `<i class="goal" style="bottom:${h(goal)}%"></i>` : ''}</div>
        <div class="labels ${step > 1 ? '' : n > 8 ? 'many' : 'few'}" aria-hidden="true">${rows.map((r, i) => `<span>${(n - 1 - i) % step === 0 ? esc(r.label) : ''}</span>`).join('')}</div></div>`;
}
const plotTable = (rows, name, fmt = money) => `<div class="scroll-x"><table class="data plain"><thead><tr><th>${L('Date', 'កាលបរិច្ឆេទ')}</th>${rows[0].cats ? D.T.cats.map((c) => `<th class="r">${t(c)}</th>`).join('') : ''}<th class="r">${name}</th><th class="r">${L('Before', 'មុននេះ')}</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${esc(r.long ?? r.label)}</td>${(r.cats ?? []).map((v) => `<td class="r">${fmt(v)}</td>`).join('')}<td class="r"><b>${fmt(r.v)}</b></td><td class="r muted">${fmt(r.old)}</td></tr>`).join('')}</tbody></table></div>`;
function spark(list) {
    const max = Math.max(...list), min = Math.min(...list), pts = list.map((v, i) => `${((i / (list.length - 1)) * 96 + 2).toFixed(1)} ${(26 - ((v - min) / (max - min || 1)) * 22).toFixed(1)}`);
    return `<svg class="spark" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M${pts.join('L')}"/></svg>`;
}
// One small chart per category, all on the same scale.
function minis(rows, sums, before) {
    const top = niceTop(Math.max(...rows.flatMap((r) => r.cats)));
    return `<div class="minis">${D.T.cats.map((c, i) => `<div><p><span>${t(c)}</span><b>${money(sums[i])}</b>${delta(change(sums[i], before[i]))}</p>${plot(rows.map((r) => ({ label: r.label, long: r.long, v: r.cats[i] })), { type: 'line', name: t(c), tall: 'mini', old: false, top, key: `mini${i}` })}</div>`).join('')}</div>`;
}

/* ---------- Share of the whole: donut, pie, tiles, bars ---------- */
const shareTip = (list, sum, fmt) => keep(list.map((p) => `<b>${fmt(p.v)}</b><span>${esc(p.label)} · ${pct(p.v / sum)}</span>`));
const keyList = (list, sum, fmt) => `<ul class="key">${list.map((p, i) => `<li data-s="${i}"><i class="s${i}"></i><span>${esc(p.label)}</span><b>${fmt(p.v)}</b><em>${pct(p.v / sum)}</em></li>`).join('')}</ul>`;
const saying = (list, sum) => esc(list.map((p) => `${p.label} ${pct(p.v / sum)}`).join(', '));
function round(list, { hole = 0, fmt = money, key = 'share' } = {}) {
    const sum = list.reduce((a, p) => a + p.v, 0) || 1, id = shareTip(list, sum, fmt);
    let at = 0;
    const cut = list.map((p, i) => { const a = at, b = (at += p.v / sum), mid = (a + b) / 2 * 2 * Math.PI; return { p, i, a, b, x: two(Math.sin(mid)), y: two(-Math.cos(mid)) }; });
    return `<div class="round" data-chart><svg viewBox="0 0 120 120" role="img" tabindex="0" data-plot="${id}" aria-label="${saying(list, sum)}">${cut.map(({ i, a, b, x, y }) => `<g style="--x:${x};--y:${y}"><path class="slice s${i}" data-i="${i}" data-s="${i}" ${shape('arc', [a, b, hole, 54], `${key}-arc`)}/></g>`).join('')}
        ${hole ? `<text class="late" x="60" y="65" text-anchor="middle" style="font-size:${Math.min(13, 86 / fmt(sum).length)}px">${fmt(sum)}</text>` : cut.filter(({ a, b }) => b - a > 0.09).map(({ p, x, y }) => `<text class="late on-colour" x="${two(60 + x * 34)}" y="${two(63 + y * 34)}" text-anchor="middle">${pct(p.v / sum)}</text>`).join('')}</svg>${keyList(list, sum, fmt)}</div>`;
}
function tiles(list, { fmt = money } = {}) {
    const sum = list.reduce((a, p) => a + p.v, 0) || 1, order = list.map((p, i) => ({ ...p, i, s: (p.v / sum) * 100 })).sort((a, b) => b.v - a.v), [a, b, c = { s: 0 }, d = { s: 0 }] = order;
    const right = 100 - a.s || 1, high = order.length < 3 ? 100 : (b.s / right) * 100, low = c.s + d.s || 1, wide = (c.s / low) * right;
    const box = [[0, 0, a.s, 100], [a.s, 0, right, high], [a.s, high, wide, 100 - high], [a.s + wide, high, right - wide, 100 - high]];
    return `<div class="tree-wrap" data-chart><div class="tree" role="img" tabindex="0" data-plot="${shareTip(list, sum, fmt)}" aria-label="${saying(list, sum)}">${order.map((p, k) => `<div class="s${p.i}" data-i="${p.i}" data-s="${p.i}" ${shape('box', box[k], `tile${p.i}`)}><p class="late"><b>${pct(p.v / sum)}</b><span>${esc(p.label)}</span></p></div>`).join('')}</div>${keyList(list, sum, fmt)}</div>`;
}
function ranks(list, old) {
    const top = Math.max(...list.map((c) => c.v)) || 1;
    return `<ul class="ranks" data-chart>${list.map((c, i) => ({ ...c, i })).sort((a, b) => b.v - a.v).map((c) => `<li><span>${esc(c.label)}</span><b>${money(c.v)}</b><div><i ${shape('w', [(c.v / top) * 100], `rank${c.i}`)}></i></div>${delta(change(c.v, old[c.i])) || '<span></span>'}</li>`).join('')}</ul>`;
}
const SHARE = [(list) => round(list, { hole: 33 }), (list) => round(list), (list) => tiles(list), ranks];
function statusBar() {
    const T = D.T, list = T.status.map((s, i) => ({ label: t(s), tone: s[2], v: D.rows.filter((r) => r.status === i).length })), sum = D.rows.length || 1;
    return `<div class="whole" data-chart><div class="strip" role="img" tabindex="0" data-plot="${shareTip(list, sum, num)}" aria-label="${saying(list, sum)}">${list.map((p, i) => (p.v ? `<i class="tone-${p.tone}" data-i="${i}" ${shape('w', [(p.v / sum) * 100], 'whole')}></i>` : '')).join('')}</div>
        <ul class="key">${list.map((p) => `<li><i class="tone-${p.tone}"></i><span>${esc(p.label)}</span><b>${p.v}</b><em>${pct(p.v / sum)}</em></li>`).join('')}</ul></div>`;
}

/* ---------- Compare and goals ---------- */
// Up and down from the middle: what changed since the period before.
function changes(list, old) {
    const diff = list.map((c, i) => c.v - old[i]), top = Math.max(...diff.map(Math.abs)) || 1;
    const id = keep(list.map((c, i) => `<b>${diff[i] > 0 ? '+' : ''}${money(diff[i])}</b><span>${esc(c.label)}</span><span class="was">${money(old[i])} → ${money(c.v)}</span>`));
    return `<div class="diverge" data-chart data-plot="${id}" tabindex="0" role="img" aria-label="${esc(list.map((c, i) => `${c.label} ${diff[i] > 0 ? '+' : ''}${money(diff[i])}`).join(', '))}">${list.map((c, i) => `<div data-i="${i}"><span>${esc(c.label)}</span><div><i class="${diff[i] < 0 ? 'low' : 'good'}" ${shape('off', diff[i] < 0 ? [50 - (-diff[i] / top) * 50, (-diff[i] / top) * 50] : [50, (diff[i] / top) * 50], `diff${i}`)}></i></div><b>${diff[i] > 0 ? '+' : ''}${money(diff[i])}</b></div>`).join('')}</div>`;
}
const goalOf = (old) => Math.max(10, Math.round((old * 1.1) / 10) * 10);
function gauge(v, goal) {
    const p = v / goal, end = -0.25 + Math.min(1, p) * 0.5;
    return `<div class="gauge" data-chart><svg viewBox="0 0 120 66" role="img" tabindex="0" data-plot="${keep([`<b>${pct(p)}</b><span>${money(v)} / ${money(goal)}</span>`])}" aria-label="${pct(p)}"><path class="track" d="${arc(-0.25, 0.25, 43, 55)}"/><path class="value ${p >= 1 ? 'done' : ''}" data-i="0" ${shape('arc', [-0.25, end, 43, 55], 'gauge', true)}/><text x="60" y="57" text-anchor="middle" data-count="${two(p * 100)}" data-fmt="pct">${pct(p)}</text></svg>
        <p>${p >= 1 ? `<span class="delta good">${icon('check', 16)} ${L('Goal reached', 'ដល់គោលដៅហើយ')}</span>` : L(`<b>${money(goal - v)}</b> to go`, `នៅសល់ <b>${money(goal - v)}</b>`)}<small>${money(v)} / ${money(goal)}</small></p></div>`;
}
function rings(list, old) {
    const part = list.map((c, i) => c.v / goalOf(old[i])), id = keep(list.map((c, i) => `<b>${pct(part[i])}</b><span>${esc(c.label)}</span><span class="was">${money(c.v)} / ${money(goalOf(old[i]))}</span>`));
    return `<div class="round" data-chart><svg viewBox="0 0 120 120" role="img" tabindex="0" data-plot="${id}" aria-label="${esc(list.map((c, i) => `${c.label} ${pct(part[i])}`).join(', '))}">${part.map((p, i) => { const r = 56 - i * 11.5; return `<g><path class="track" d="${arc(0, 1, r - 8.5, r)}"/><path class="ring s${i}" data-i="${i}" data-s="${i}" ${shape('arc', [0, Math.min(1, p), r - 8.5, r], 'ring')}/></g>`; }).join('')}</svg>
        <ul class="key">${list.map((c, i) => `<li data-s="${i}"><i class="s${i}"></i><span>${esc(c.label)}</span><b>${pct(part[i])}</b><em></em></li>`).join('')}</ul></div>`;
}

/* ---------- Patterns: by weekday, by day, one dot per day ---------- */
const SPAN = { '7d': 7, '28d': 28, '12w': 84, '12m': 364 };
const byWeekday = (span, skip = 0) => { const s = Array.from({ length: 7 }, () => [0, 0]); D.days.slice(skip, skip + span).forEach((d) => { const x = s[weekday(d.date)]; x[0] += d.sum; x[1]++; }); return s.map(([a, n]) => (n ? a / n : 0)); };
const fullDay = (i) => L(WEEK[i][0], `ថ្ងៃ${WEEK[i][1]}`);
function strip(now) {
    const hi = Math.max(...now) || 1;
    return `<div class="heat" data-chart>${now.map((v, i) => `<div class="cell" style="--p:${Math.round((v / hi) ** 2 * 35)}%;--i:${i * 5}"><span>${dayName(i)}</span><b>${money(v)}</b></div>`).join('')}</div>`;
}
function radar(now, old) {
    const top = Math.max(...now, ...old) * 1.06 || 1, id = keep(now.map((v, i) => `<b>${money(v)}</b><span>${fullDay(i)}</span><span class="was">${L('Before', 'មុននេះ')} ${money(old[i])}</span>`));
    const place = (i, r) => spin(i / 7, r, WEB.x, WEB.y).split(' ').map(Number);
    return `<div class="radar" data-chart><svg viewBox="0 0 300 226" role="img" tabindex="0" data-plot="${id}" aria-label="${esc(now.map((v, i) => `${fullDay(i)} ${money(v)}`).join(', '))}">${[1, 0.667, 0.333].map((p) => `<polygon class="net" points="${SHAPE.web(now.map(() => p))[1]}"/>`).join('')}${now.map((_, i) => `<path class="net" d="M${WEB.x} ${WEB.y}L${place(i, WEB.r).join(' ')}"/>`).join('')}
        <polygon class="web before" ${shape('web', old.map((v) => v / top), 'web-old')}/><polygon class="web" ${shape('web', now.map((v) => v / top), 'web')}/>
        ${now.map((v, i) => { const [x, y] = place(i, (v / top) * WEB.r), [a, b] = place(i, WEB.r + 13); return `<g data-i="${i}"><circle class="touch" cx="${x}" cy="${y}" r="15"/><circle class="point late" cx="${x}" cy="${y}" r="4"/></g><text x="${a}" y="${b + 4}" text-anchor="${a > WEB.x + 8 ? 'start' : a < WEB.x - 8 ? 'end' : 'middle'}">${dayName(i)}</text>`; }).join('')}</svg>${legend('line')}</div>`;
}
function calendar() {
    const from = addDays(TODAY, -weekday(TODAY) - 77), last = 77 + weekday(TODAY), cells = Array.from({ length: 84 }, (_, i) => D.days[last - i]), hi = Math.max(...cells.map((c) => c?.sum ?? 0)) || 1;
    const id = keep(cells.map((c) => (c ? `<b>${money(c.sum)}</b><span>${longDay(c.date)}</span>` : '')));
    let month = -1;
    const top = Array.from({ length: 12 }, (_, w) => { const d = addDays(from, w * 7), m = d.getMonth(), text = m !== month && (w || addDays(from, 14).getMonth() === m) ? t(MONTHS[m]) : ''; month = m; return `<span style="grid-area:1 / ${w + 2}">${text}</span>`; }).join('');
    return `<div class="cal" data-chart><div class="cal-grid" role="img" tabindex="0" data-plot="${id}" aria-label="${L('Each day of the last 12 weeks. Darker is more.', 'ថ្ងៃនីមួយៗក្នុង 12 សប្ដាហ៍ចុងក្រោយ។ ពណ៌កាន់តែដិត គឺកាន់តែច្រើន។')}">${top}${WEEK.map((_, i) => `<em style="grid-area:${i + 2} / 1">${dayName(i)}</em>`).join('')}${cells.map((c, i) => `<i ${c ? `class="cell" data-i="${i}"` : 'class="none"'} style="grid-area:${(i % 7) + 2} / ${Math.floor(i / 7) + 2};--i:${Math.floor(i / 7) * 2 + (i % 7)};${c ? `--p:${Math.round(8 + (c.sum / hi) ** 1.6 * 92)}%` : ''}"></i>`).join('')}</div>
        <p class="less" aria-hidden="true">${L('Less', 'តិច')}${[8, 31, 54, 77, 100].map((p) => `<i style="--p:${p}%"></i>`).join('')}${L('More', 'ច្រើន')}</p></div>`;
}
const DAYS = [(span) => strip(byWeekday(span)), (span) => radar(byWeekday(span), byWeekday(span, span)), calendar];
const DAYS_NOTE = () => [L('Average for one day', 'មធ្យមក្នុងមួយថ្ងៃ'), L('Average for one day', 'មធ្យមក្នុងមួយថ្ងៃ'), L('Last 12 weeks, one box is one day', '12 សប្ដាហ៍ចុងក្រោយ ប្រអប់មួយគឺមួយថ្ងៃ')][S.days - 1];
// One dot is one day: how two numbers go together, and which days stand out.
function dots(span) {
    const list = D.days.slice(0, span).filter((d) => d.n), T = D.T;
    const range = (v) => { const lo = Math.min(...v), hi = Math.max(...v), step = niceTop((hi - lo) / 2 || 1); let a = Math.floor(lo / step) * step; let b = Math.max(a + 2 * step, Math.ceil(hi / step) * step); if (b - hi < step * 0.1) b += step; if (Math.round((b - a) / step) % 2) b += step; return [a, b]; };
    const [x0, x1] = range(list.map((d) => d.n)), [y0, y1] = range(list.map((d) => d.sum));
    const id = keep(list.map((d) => `<b>${money(d.sum)}</b><span>${longDay(d.date)}</span><span class="was">${t(T.count)}: ${num(d.n)}</span>`));
    return `<div class="dots-chart" data-chart><p class="axis">↑ ${t(T.income)}</p><div class="plot as-dots" role="img" tabindex="0" data-plot="${id}" aria-label="${esc(L(`${T.count[0]} and ${T.income[0].toLowerCase()} of each day`, `${T.count[1]} និង${T.income[1]}ក្នុងថ្ងៃនីមួយៗ`))}"><div class="scale" aria-hidden="true">${[y1, (y0 + y1) / 2, y0].map((v) => `<span>${money(v)}</span>`).join('')}</div>
        <div class="area">${list.map((d, i) => `<i class="spot cell s${weekday(d.date) > 4 ? 1 : 0}" data-i="${i}" data-s="${weekday(d.date) > 4 ? 1 : 0}" style="left:${two(((d.n - x0) / (x1 - x0)) * 100)}%;bottom:${two(((d.sum - y0) / (y1 - y0)) * 100)}%;--i:${i % 28}"></i>`).join('')}</div><div class="ends" aria-hidden="true">${[x0, (x0 + x1) / 2, x1].map((v) => `<span>${num(v)}</span>`).join('')}</div></div><p class="axis end">${t(T.count)} →</p>
        <p class="legend">${swatches([L('Monday to Friday', 'ចន្ទ ដល់ សុក្រ'), L('Weekend', 'ចុងសប្ដាហ៍')])}</p></div>`;
}

/* ---------- Live: a line that keeps moving. Sample numbers; a real page asks its server instead. ---------- */
let LIVE = [], paused = null;
const LIVE_N = 32, livePath = () => { const top = 12, xs = LIVE.map((_, i) => ((i - 1) / LIVE_N) * 100); return curve(LIVE.map((v) => 96 - (v / top) * 88), xs); };
const nextLive = () => Math.max(0.4, Math.min(11.5, (LIVE.at(-1) ?? 5) * 0.72 + Math.random() * 3.6));
const liveOff = () => paused ?? still();
function live12() {
    if (!LIVE.length) for (let i = 0; i < LIVE_N + 3; i++) LIVE.push(nextLive());
    const d = livePath();
    return `<div class="stream" id="live-chart" data-chart><p class="stream-head"><i class="ping ${liveOff() ? 'off' : ''}"></i><strong>${num(LIVE.at(-2))}</strong><span>${L('in the last minute', 'ក្នុងមួយនាទីចុងក្រោយ')}</span>${btn('pause', liveOff() ? L('Start', 'បន្ត') : L('Pause', 'ផ្អាក'), { icon: liveOff() ? 'play' : 'pause', kind: 'small' })}</p><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${L('Moving line, sample numbers', 'បន្ទាត់រត់ ទិន្នន័យគំរូ')}"><g><path class="under" d="${d}V100H${-100 / LIVE_N}Z"/><path class="stroke" d="${d}"/></g></svg></div>`;
}
setInterval(() => {
    const box = $('#live-chart');
    if (!box || document.hidden || liveOff()) return;
    LIVE.push(nextLive()); LIVE.shift();
    const d = livePath(), g = $('g', box);
    $('.under', box).setAttribute('d', `${d}V100H${-100 / LIVE_N}Z`); $('.stroke', box).setAttribute('d', d); $('strong', box).textContent = num(LIVE.at(-2));
    if (!still()) g.animate({ transform: [`translateX(${100 / LIVE_N}px)`, 'none'] }, { duration: 1400, easing: 'linear' });
}, 1400);

/* ---------- Every type on one page ---------- */
function chartWall() {
    const p = period(A.period), rows = chartRows(p), cats = byCat(p), old = p.old.cats, T = D.T, span = SPAN[A.period], name = t(T.income), goal = goalOf(p.old.sum), n = rows.length;
    const one = (title, use, body, wide = '') => `<section class="card ${wide}"><header class="card-head"><div><h3>${title}</h3><p class="muted">${use}</p></div>${btn('replay', L('Play again', 'ចាក់ម្ដងទៀត'), { icon: 'refresh', only: true, kind: 'quiet' })}</header>${body}</section>`;
    const type = (k, extra = {}) => plot(rows, { type: k, name, key: k, ...extra });
    return [
        [L('Over time', 'តាមពេលវេលា'), [
            one(L('Bars', 'សសរ'), L('Compare each day with the time before', 'ប្រៀបធៀបថ្ងៃនីមួយៗ ជាមួយមុននេះ'), type('bar') + legend('bar')),
            one(L('Line', 'បន្ទាត់'), L('See the direction: rising or falling', 'មើលទិសដៅ៖ ឡើង ឬចុះ'), type('line') + legend('line')),
            one(L('Stacked area', 'ផ្ទៃត្រួតគ្នា'), L('The total, and what it is made of', 'សរុប និងអ្វីដែលបង្កើតវា'), type('area') + legend('area')),
            one(L('Stacked bars', 'សសរត្រួតគ្នា'), L('The same, for reading one day', 'ដូចគ្នា តែងាយអានម្ដងមួយថ្ងៃ'), type('stack') + legend('stack')),
            one(L('Bars with a goal', 'សសរ និងគោលដៅ'), L('Which days passed the goal line', 'ថ្ងៃណាលើសបន្ទាត់គោលដៅ'), type('bar', { old: false, goal: Math.round(goal / n), key: 'aim' }) + `<p class="legend"><span><i class="goal-key"></i>${L('Goal', 'គោលដៅ')} ${money(Math.round(goal / n))}</span></p>`),
            ...(API ? [] : [one(L('Live line', 'បន្ទាត់ផ្ទាល់'), L(`${T.count[0]} each minute, sample`, `${T.count[1]}ក្នុងមួយនាទី (គំរូ)`), live12())]), // invented numbers: never shown next to real ones
            one(L('Small charts', 'ក្រាហ្វតូចៗ'), L(`One for each ${T.cat[0].toLowerCase()}, same scale`, `មួយសម្រាប់${T.cat[1]}នីមួយៗ កម្រិតដូចគ្នា`), minis(rows, p.now.cats, old), 'full'),
        ]],
        [L('Share of the whole', 'ចំណែកក្នុងសរុប'), [
            one(L('Pie', 'នំ (Pie)'), L('Few parts, one is clearly bigger', 'ផ្នែកតិច ហើយមួយធំជាងគេច្បាស់'), round(cats, { key: 'pie' })),
            one(L('Donut', 'ដូណាត់'), L('Like the pie, with the total inside', 'ដូច Pie តែមានសរុបនៅកណ្ដាល'), round(cats, { hole: 33, key: 'donut' })),
            one(L('Ranked bars', 'របារតាមលំដាប់'), L('Easiest to compare exactly', 'ងាយប្រៀបធៀបជាងគេ'), ranks(cats, old)),
            one(L('Tiles', 'ក្រឡា (Treemap)'), L('Size shows the amount', 'ទំហំបង្ហាញចំនួន'), tiles(cats), 'span'),
            one(L('One split bar', 'របារតែមួយ'), L(`Status of every ${T.one[0]} right now`, `ស្ថានភាព${T.many[1]}ទាំងអស់ពេលនេះ`), statusBar()),
        ]],
        [L('Goals and change', 'គោលដៅ និងការប្រែប្រួល'), [
            one(L('Gauge', 'នាឡិកាវាស់'), L('How close to one goal', 'ជិតដល់គោលដៅប៉ុនណា'), gauge(p.now.sum, goal)),
            one(L('Rings', 'រង្វង់គោលដៅ'), L(`One goal for each ${T.cat[0].toLowerCase()}`, `គោលដៅមួយសម្រាប់${T.cat[1]}នីមួយៗ`), rings(cats, old)),
            one(L('Up and down', 'ឡើង និងចុះ'), L('What changed since the time before', 'អ្វីដែលប្រែប្រួលពីមុន'), changes(cats, old)),
        ]],
        [L('Patterns', 'ទម្លាប់'), [
            one(L('Radar', 'រ៉ាដា'), L('The shape of a week, against before', 'រូបរាងនៃសប្ដាហ៍ ធៀបមុននេះ'), radar(byWeekday(span), byWeekday(span, span))),
            one(L('Calendar', 'ប្រតិទិន'), L('Last 12 weeks, one box is one day', '12 សប្ដាហ៍ចុងក្រោយ ប្រអប់មួយគឺមួយថ្ងៃ'), calendar()),
            one(L('Dots', 'ចំណុច'), L(`Last ${Math.min(84, span)} days, one dot is one day`, `${Math.min(84, span)} ថ្ងៃចុងក្រោយ ចំណុចមួយគឺមួយថ្ងៃ`), dots(Math.min(84, span))),
            one(L('Heat strip', 'បន្ទះកម្ដៅ'), L('Average for one day of the week', 'មធ្យមក្នុងថ្ងៃនីមួយៗនៃសប្ដាហ៍'), strip(byWeekday(span)), 'last'),
        ]],
    ].map(([title, list]) => `<section class="wall-group"><h2>${title}</h2><div class="wall">${list.join('')}</div></section>`).join('');
}
