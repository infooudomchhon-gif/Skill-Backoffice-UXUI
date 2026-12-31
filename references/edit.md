# Own pages, own styles, and changing the skill

## Where to change what

| You want | Change |
|---|---|
| Words, categories, roles, pages, style | `backoffice.json`, then `build` |
| A page or button of your own | `dist/js/custom.js` (loaded last, never touched by the build) |
| Spacing, a colour of one part | `dist/css/custom.css` (the same) |
| How a page of the skill works, for one client | The file in `dist/js/`. The build sees your change and leaves that file alone from then on; it says so. Such a file gets no more improvements from the skill |
| The same for every client | `assets/app/` in the skill, then the tests below |

## A page of your own

```js
// dist/js/custom.js
const suppliers = [{ name: ['Mekong Goods', 'ទំនិញមេគង្គ'], phone: '012 000 111' }];

addPage({
    route: 'suppliers', name: ['Suppliers', 'អ្នកផ្គត់ផ្គង់'], icon: 'cart',
    group: 1,            // place in the menu: 0 Today, 1 Business, 2 Team, 3 System
    right: 'records',    // who may open it; leave it out for everybody
    draw: () => `${head(L('Suppliers', 'អ្នកផ្គត់ផ្គង់'), L('Who we buy from', 'អ្នកដែលយើងទិញពី'), btn('addsupplier', L('Add supplier', 'បន្ថែមអ្នកផ្គត់ផ្គង់'), { icon: 'plus', kind: 'primary' }))}
        ${card(L('All', 'ទាំងអស់'), `<ul class="prefs">${suppliers.map((s) => `<li><div><b>${esc(t(s.name))}</b><p class="muted">${esc(s.phone)}</p></div></li>`).join('')}</ul>`)}`,
});
Object.assign(ACTS, {
    addsupplier: () => { suppliers.push({ name: ['New supplier', 'អ្នកផ្គត់ផ្គង់ថ្មី'], phone: '' }); render(); toast(L('Added', 'បានបន្ថែម')); },
});
```

The page gets its place in the menu, an address (`#/suppliers`), the search and the check of the right. `check.mjs` opens it too.

How it works: a page is a function that returns HTML. `render()` draws it again. A button carries `data-act`, and `ACTS` holds what happens; `data-arg` is given to it. There is no framework and no build step in the browser.

| Helper | Does |
|---|---|
| `L('English', 'ខ្មែរ')`, `t(pair)` | Text in the language of the person |
| `esc(text)` | **Always** around anything a person typed or a server sent |
| `head(title, note, buttons)` | Top of a page |
| `card(title, body, { note, side })` | A card |
| `btn(act, label, { icon, kind, arg, only })` | A button. `kind`: `primary`, `quiet`, `small`, `danger`. `only`: just the icon |
| `badge(['Paid', 'បានបង់', 'ok'])` | A coloured word |
| `tabs`, `toggle`, `empty`, `icon(name, size)` | As they sound |
| `money(v)`, `cents(v)`, `num(v)`, `day(date)`, `ago(minutes)` | Figures and dates as text |
| `plot(rows, { type, name, fmt })` | A chart over time; `rows` are `{ label, long, v, old }`, `type` is `bar`, `line`, `area` or `stack` |
| `round(list, { hole })` | Pie, or donut with `hole: 33`; `list` as `{ label, v }`, four at most |
| `dialog(html)`, `sheet(title, body, buttons, form)`, `shut()` | A window, one with a form, closing it |
| `ask(title, text, yes, work)` | "Are you sure?" |
| `toast(text, undo)` | A short message, with an Undo button when you give a function |
| `go('list')`, `may('records')`, `me()` | Open a page, ask for a right, who is signed in |

With a server, get your own data with `const [answer] = await call('suppliers')` and send it with `await call('supplier-save', { … })`. They arrive as `?do=suppliers` and `?do=supplier-save`, with the session and the token. In the PHP server add them to the list at the end of `api.php`, and check the right there first: `need('records');`.

Styles: use the names from `css/tokens.css` (`--sf` surface, `--bd` border, `--tx` text, `--mu` quiet text, `--brand`, `--ink`, `--soft`, `--r` corner, `--pad`, `--ok`, `--warn`, `--bad`, `--c0` to `--c3` charts). Then dark mode, every look and the brand colour follow by themselves.

## Changing the skill itself

`assets/app/js/`: `samples.js` (the invented businesses, for the preview), `icons.js`, `data.js` (makes the sample data), `ui.js` (helpers, rights, sums), `charts.js`, `pages.js` (dashboard, list, record, form, reports, schedule, staff, settings, sign-in), `app.js` (frame, actions, search, addresses), `work.js` (tasks, invoices, requests, import), `store.js` (the server). They share one space, so every name exists only once. `assets/app/css/`: `tokens`, `frame`, `parts`, `charts`, `work`, `motion`.

- **A new business for the preview:** a block in `TRADES` in `samples.js` and its line in `T.trade` in `shell.html`. Usually `backoffice.json` is enough.
- **A new style of a part:** the function that draws it looks at `S.<part>`; add a number there, its CSS, and its name in `PARTS` and `WORDS` in `shell.html`.

Afterwards:

```
node scripts/test.mjs             # choices, builder, every business: a few seconds
node scripts/test.mjs --use       # the same, and uses every page in Chrome or Edge
node scripts/test.mjs --look      # every look and colour, light and dark, six screen sizes: a few minutes
node scripts/test-server.mjs --php <php> --user root --password ""     # the PHP server with a real database
node scripts/build-preview.mjs    # makes assets/preview.html again
```

`test-server.mjs` makes a database with a random name (`backoffice_test_…`) and removes only that one.
