---
name: cudev-uxui-backoffice
description: Plan and build a modern back office (admin panel, dashboard, management screens) with the client - talk first, let them choose styles from a one-file live preview, then build a working app in plain HTML, CSS and JavaScript. Has 4 looks in light and dark, 6 colours or the brand colour, 5 menus, 19 animated chart types, 12 parts (dashboard, records with table, cards or side by side, task board, staff schedule, invoices with A4 print or PDF, requests to approve, reports, charts, CSV import, staff and permissions, activity log, settings), branches and roles, English and Khmer, sample data for a restaurant, shop, clinic, school and service business, a small tested PHP and MySQL server, a written contract for Laravel or any other server, and a page checker. Use it whenever someone wants a back office, admin panel, dashboard, management system, CRUD screens, reports or charts for a business, an invoice or staff schedule screen, or a better design for an existing admin, even if they do not name this skill. Not for public websites and not for the screen where a cashier sells.
---

# CuDev UX/UI back office

A back office people like to work in all day: calm, quick, clear on a phone. The work has two halves: **agree with the client first**, then build from parts that are already tested.

## 1. Talk first

Do not write code yet. Look at what is already known (messages, files, an existing system) and never ask for that again. Ask the rest **one or two questions at a time**, in the client's language, with choices they can answer in a word:

1. What is the business, and what is the **main thing they keep a list of**: products, patients, students, jobs, rooms?
2. Who will use it (owner, manager, staff), on a computer or a phone, and in how many branches?
3. **Which parts do they need?** Always ask this if it was not said. Dashboard, records and settings are always there. The others: tasks, staff schedule, invoices, requests and approvals, reports, all charts, CSV import, staff and permissions, activity log. Few parts are better than many; more can be switched on later.
4. English, Khmer or both? Which money (USD, KHR)? Is there a tax?
5. Is it a design to look at, or must it **really save data**? If it must: which server do they have (PHP, Laravel, something else, nothing yet)? Is there an existing database?

**Then the style.** Give the client `assets/preview.html`: one file, works offline. They pick a ready set or their own mix, press **Copy my choices** and send the text back. When you cannot show a file, offer two of the six ready sets in words (`references/choices.md`) and say why each fits.

Play back in a few lines what you will build: parts, languages, style, who may do what, where the data lives. **Wait for a yes.** If the client says "you decide", choose, say what you chose, and go on.

## 2. Build

```
node <skill>/scripts/make-backoffice.mjs new <folder> --choices "<the copied text>" --name "Riverside Store" --langs en,km --pages board,invoices,reports,staff --branches 1
```

Without copied text use `--set 1-6` and `--trade restaurant|shop|clinic|school|service` (the nearest one; every word can be changed). It writes `backoffice.json` and a working app in `dist/`. Open `dist/index.html`: everything already works with sample data.

Then make it theirs. **Work in `backoffice.json`, not in `dist/`**, and build again after a change:

```
node <skill>/scripts/make-backoffice.mjs build <folder>
```

- `words`, `categories`, `statuses`, `roles`, `rights`, `branches`, `invoiceLines`, `info`: the client's own words, always as `["English", "Khmer"]`. Every field is in `references/data.md`.
- `choices.tone` may be the brand colour, such as `"#1a5fb4"`. The build makes shades of it that stay readable in light and dark. `logo` is a picture file beside `backoffice.json`.
- The build prints what is **still sample**. Work until only the things are left that the client has not told you, and name those to them. Do not invent phone numbers, prices or people.
- A page the skill does not have goes in `dist/js/custom.js`, own styles in `dist/css/custom.css`. The build never touches these two. Read `references/edit.md` first; it has the helpers and an example.

## 3. Connect it, when it must save

A page alone saves nothing, and hiding a button protects nothing. Read `references/connect.md` before you start. Three ways:

- **No server yet, or PHP hosting:** `node <skill>/scripts/make-backoffice.mjs php <folder>` adds a small tested server (PHP 8.1+, MySQL or MariaDB, no packages) with sign-in, rights, branches, invoice numbers and a log.
- **Laravel, Node, .NET or anything else:** write the seven answers described in `references/connect.md` with the framework's own sign-in and validation, and set `"api"` to their address. Take the checks from `assets/connect/php/api.php` one by one.
- **An existing database:** keep its tables. Write only the translation between them and the contract.

Income, visits and similar figures come from the client's real system. Until they do, the charts are empty, and that is right: never fill a real back office with invented figures.

## 4. Check

```
node <skill>/scripts/check.mjs <folder> --out shots
```

Needs Chrome or Edge. In about a quarter of a minute it opens every page as every role, in every language, light and dark, from 320 to 1920 px, on a copy with sample data. It reports things outside the screen, text that is hard to read, buttons that do nothing, script errors and requests to other sites. Then **look at the pictures yourself**: the script cannot judge taste. With a server, also sign in as every role and try to do what that role may not; `references/connect.md` has the list.

## Rules that keep it good

- **The next step is always visible.** One filled button per page. What needs attention is first on the dashboard.
- **Nothing is lost.** Unsaved work asks before leaving, deleting can be undone, a lost connection keeps the change.
- **The server decides.** Rights, prices of sent invoices, invoice numbers and dates are checked there, never only in the page.
- **Charts answer a question.** Choose the kind by the question (`references/choices.md`), start bars at zero, never more than four colours, always with the figures in reach.
- **Motion explains.** It shows where something came from, takes less than half a second, and is off with reduced motion.
- **Plain words.** "Not saved. Try again." instead of error codes. Buttons say what they do.
- **Khmer needs its own space:** taller lines, no letter-spacing. All font sets have it. Say so when no Khmer reader has checked the wording.
- **No decoration without work:** no glass, glowing blobs, purple gradients or icons that mean nothing.

## Other skills

If they are installed: `cudev-uxui-website` for the public website of the same business, `brainstorming` for an unclear idea, `database-design` and `security-best-practices` for the server. This skill works without them.

## Files

- `assets/preview.html`: every style in one file, to send to a client.
- `assets/app/`: the source of the app: `css/`, `js/`, `fonts/`, `shell.html` (the panel of the preview).
- `assets/connect/php/`: the small server.
- `scripts/`: `make-backoffice.mjs` and `check.mjs` for a back office; `build-preview.mjs`, `test.mjs` and `test-server.mjs` after a change to the skill itself.
- `references/`: `choices.md` (styles and charts), `data.md` (`backoffice.json`), `connect.md` (servers and security), `edit.md` (own pages, changing the skill).
- `README.md`: installing, licences and credits.
