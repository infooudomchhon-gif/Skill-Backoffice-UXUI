# Connecting a real server

With `"api": ""` the pages work with sample data in memory. With an address in `api`, the page asks that address for everything and sends every change to it. No other code changes. The page side is `dist/js/store.js`.

**The page is never trusted.** Hidden buttons are a courtesy. Everybody can send anything to the server with their own tools, so every rule below is checked there.

## A. The small PHP server

PHP 8.1 or newer with PDO, MySQL 8 or MariaDB 10.4 or newer, no packages.

```
node <skill>/scripts/make-backoffice.mjs php <folder>
```

adds `server/` (the code), `dist/api.php` (one line that calls it) and sets `"api": "api.php"`. Then:

1. Make an empty database and a user with rights on that database only.
2. Copy `server/config.sample.php` to `server/config.php` and fill it in.
3. `php server/setup.php owner <username> "<name>"` makes the tables and the first owner, and prints the password once. `php server/setup.php reset <username>` helps somebody who forgot it.
4. Point the web server at `dist/`, **and only at `dist/`**. On shared hosting: the content of `dist/` goes into `public_html`, and `server/` and `backoffice.json` one level above it; correct the path in `api.php` if needed. To try it: `php -S 127.0.0.1:8080 -t dist`.
5. Use HTTPS on the internet. The sign-in cookie is then sent only over HTTPS. Behind a proxy that ends HTTPS, make sure PHP sees `HTTPS=on`.

Other staff are added on the Staff page; their first password is shown once. Back up the database from the first day.

**Not in it:** emails and forgotten-password links, file uploads, messages, a till. Two tables wait for your own system: `bo_income` (one line for each day, branch and category: all charts and reports add up from it) and `bo_record_months` (the small chart on one record). Fill them where a sale is made, or every night:

```sql
INSERT INTO bo_income (day, branch, category, cents, count) VALUES (?, ?, ?, ?, 1)
ON DUPLICATE KEY UPDATE cents = cents + VALUES(cents), count = count + 1;
```

After a change to roles, categories, statuses or branches in `backoffice.json`: these are saved **by their place**. Add new ones at the end and never change the order once there is data.

## B. Any other server: the contract

JSON over the same site, with the session cookie. `{api}?do=…`; when `api` already has a `?`, `&do=…` is added.

| Request | Body | Answer |
|---|---|---|
| `GET do=data` | | Everything this person may see, see below. Not signed in: status 401 with `{token, info, faces}` |
| `POST do=signin` | `{user, pass}` or `{who, pin}` | `{ok: true}` |
| `POST do=signout` | `{}` | `{ok: true}` |
| `POST do=save` | `{key, changes}` | `{saved, show?}` |
| `POST do=password` | `{old, new}` | `{ok: true}` |
| `POST do=reset` | `{id}` | `{show}` |

- Every `POST` carries `X-CSRF-TOKEN`. Send the token as `token` in any answer; the page keeps the newest.
- `faces` is only for the PIN page: `[{id, name, role, branch, on}]`. Otherwise an empty list.
- Refusing: a status from 400 and `{"say": ["English", "Khmer"]}`. The page shows the sentence, says "Not saved." and loads the truth again. 401 leads to the sign-in page. No answer at all: the page keeps the change, shows a red bar and tries again.
- `show` is shown once, for a first password: `{title: [en, km], text: [en, km], secret}`.

### What `data` holds

Leave out what the person has no right to. Dates are `YYYY-MM-DD`, moments ISO 8601 with the time zone, `branch` is a place counted from 0 or `null` for all.

```js
{ token, me: 7,                                   // id of who is signed in
  info: { name: [en, km], phone, address: [en, km], mail, start, end },
  can: [[1,1,0], …],                              // one line per right, one 0/1 per role with the owner, in this order:
                                                  // reports, records, remove, plan, settings, staff, approve, invoices
  team:   [{ id, name: [en, km], role, branch, on, seen, login? }],      // seen: minutes ago
  rows:   [{ id, code, name: [en, km], cat, amount, num, status, note, at, hist: [6 months, oldest first] }],
  tasks:  [{ id, text: [en, km], who, branch, due, col, note }],          // in order; col 0 new, 1 doing, 2 done
  bills:  [{ id, code, who: [en, km], branch, at, due, tax, paid, lines: [{ text: [en, km], n, price }] }], // price in hundredths, paid: date or null
  asks:   [{ id, who, branch, kind, v, why: [en, km], at, state, by, when, answer }], // kind leave (v: [from, to]), discount (percent), purchase (money); state 0 waiting, 1 yes, 2 no
  shifts: [{ id, who, date, from, to }],                                  // whole hours; last week to next week
  days:   [{ date, branch, cats: [money for each category], n }],         // up to 762 days back; days without income may be missing
  log:    [{ at, who, kind, what: [en, km] }] }                           // kind: add edit delete status import login settings schedule staff task invoice request
```

### What `save` gets

```js
{ key: "a random text", changes: [
  { in: "rows", do: "add",    id: -3, data: { name, cat, amount, num, status, note } },
  { in: "rows", do: "change", id: 12, data: { status: 1 } },     // only what changed
  { in: "rows", do: "remove", id: 12 } ] }
```

`in` is `rows`, `tasks`, `bills`, `asks`, `shifts`, `team`, or `info` and `can`, which come whole with id 0. Answer every `add` with `{in, was: -3, id: 57, code?}`.

1. **All or nothing**: one transaction for the whole package.
2. **The key**: after a lost connection the same package comes again. Keep the key with your answer for two days and give the same answer, without saving twice.
3. **Undo of deleting** comes as `add` with the old positive id. So hide deleted records instead of removing them, and bring that one back.
4. Moving a task sends a new `pos` for others too.
5. Two people saving at once can end in a database deadlock. Try the whole package again, up to five times.

### What the server must check

| | Rule |
|---|---|
| Everybody | Known fields only, right types, lengths, category and status within the list. Parameters in SQL, never text put together |
| Branch | Somebody with a branch sees and changes that branch, and what belongs to all (`null`) |
| Records | `records` to add and change, `remove` to delete |
| Tasks | `plan` for everything. Others only move their own (`col`, `pos`) |
| Invoices | The number is given on the server while a counter is locked. Date and tax come from the server. Once sent: only `paid` changes, nothing is deleted |
| Requests | Always in the name of who is signed in, always waiting. `approve` to answer, never your own, once, a reason for "no" |
| Shifts | `plan`; the end is after the start; no two at one time for one person |
| Staff | `staff`, and only people **below** you, in your branch. Nobody raises themselves. Rights (`can`) are changed by the owner alone |
| Accounts | Passwords only as hashes. Wrong tries are slowed down per name and per device. A new session id after signing in. A new password or a switched-off account ends old sessions at once |

`assets/connect/php/api.php` does each of these in a few lines and can be read as a model.

## C. Laravel

- Put `dist/` in `public/backoffice/` and serve `index.html` from there, set `"api": "/backoffice/api"`. With routes in `routes/web.php` the session, cookies and `X-CSRF-TOKEN` work as they are; send `csrf_token()` as `token`.
- One route each for `GET` and `POST`, a small controller that looks at `do`, one class for each list. Answer 401 yourself for `do=data`, since the `auth` middleware would redirect:

```php
Route::get('/backoffice/api', [BackOfficeController::class, 'data']);
Route::post('/backoffice/api', [BackOfficeController::class, 'write'])->middleware('throttle:120,1');
```

- `DB::transaction($work, 5)` gives "all or nothing" and the new tries after a deadlock. `lockForUpdate()` on the counter row gives invoice numbers. Use `Auth::attempt` with `RateLimiter`, `session()->regenerate()`, policies or gates for the rights, and `Validator` with a list of allowed fields.
- Turn exceptions into `{"say": [...]}` with the fitting status for these routes.
- Keep the client's own tables and models. The controller only translates.

These lines are a guide; unlike the PHP server they were not run as part of this skill. Test them with the list below.

## D. Before it goes live

1. Sign in as each role and try, with the browser's own tools, what it may not do: change the owner, raise yourself, another branch's invoice, answer your own request.
2. Two people make an invoice at the same moment: two numbers, no gap.
3. Pull out the network, change something, plug it in: saved once.
4. Switch an account off while that person is signed in: the next click leads to the sign-in page.
5. No sample left: no invented people, phone numbers or figures.
6. A backup exists, and somebody has tried to restore it.
