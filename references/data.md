# backoffice.json

One file holds everything about the business. Text that people read is always `["English", "Khmer"]`. With one language, write the same text twice. `build` says in plain words what is wrong.

| Field | What it is |
|---|---|
| `choices` | The style. See `choices.md` |
| `langs` | `["en", "km"]`, `["en"]` or `["km"]`. The first is shown first |
| `pages` | `dashboard`, `list`, `settings` always. Then any of `board`, `schedule`, `invoices`, `requests`, `reports`, `charts`, `import`, `staff`, `activity`. `charts` shows all 19 kinds and needs `reports`; most clients do not need it |
| `api` | Empty: sample data, nothing is saved. Otherwise the address of the server, see `connect.md` |
| `logo` | A picture beside this file, such as `"logo.svg"`. Empty: the icon of the business |
| `currency` | `{ "code": "USD", "sign": "$", "decimals": 2, "after": false }`; for riel `{ "code": "KHR", "sign": "៛", "decimals": 0, "after": true }` |
| `tax` | Percent on new invoices, `0` for none. Ask the client, it is not a guess |
| `bill` | Letters before an invoice number: `INV-` |
| `notices` | `true` shows switches for messages in the settings. Only when your server really sends them |
| `info` | `name`, `address` as pairs; `phone`, `mail`, `start`, `end` (hours). Printed on invoices |
| `branches` | 1 to 12 names. With one, nothing about branches is shown |
| `roles` | 2 to 6 names. The first is the owner and may do everything |
| `rights` | For each right a 0 or 1 for every role **after** the owner: `reports`, `records` (add and change), `remove`, `plan` (schedule and tasks), `settings`, `staff`, `approve`, `invoices` |
| `words` | See below |
| `categories` | 2 to 4: `["Name", "ឈ្មោះ", "icon"]`. More than four: put the smallest together |
| `statuses` | 2 to 5: `["Name", "ឈ្មោះ", "ok"]`, ending with `ok` green, `warn` yellow, `bad` red, `info` blue or `off` grey |
| `invoiceLines` | What is often sold: `["Name", "ឈ្មោះ", 25]`. Offered while writing an invoice |
| `sample` | Invented data while `api` is empty: `records` as `[["English", "Khmer"], category, amount, number, status]` (category and status counted from 0), `team` as `["English", "Khmer", role, branch or null]`, `customers`, `tasks`, `income` for the charts. `more` is used by the sample CSV |

## words: any business fits

The main list has a name, a category, an amount of money, a number and a status. Decide what these are for this client:

| `words.` | Shop | Clinic | Garage | Hotel |
|---|---|---|---|---|
| `many` / `one` | Products / product | Patients / patient | Cars / car | Rooms / room |
| `category` | Group | Department | Kind of repair | Floor |
| `amount` | Price | Balance due | Bill so far | Price for a night |
| `number` | In stock | Visits | Days here | Guests |
| `statuses` | In stock, Low, Hidden | Finished, In treatment, Booked | Ready, In work, Waiting | Free, Taken, Cleaning |
| `watch` | 1 (Low) | 1 (In treatment) | 2 (Waiting) | 2 (Cleaning) |

- `watch` is the place of the status that needs attention, counted from 0. It is counted in the menu and on the dashboard. `watchText` is the sentence: `[["product is running low", "products are running low"], "ទំនិញ # មុខជិតអស់"]` (one, many, Khmer with `#` for the number).
- `icon` is the drawing of the business, `people: true` shows initials instead of icons, `code` is the letters before a record number, `unit` stands after the number (`%` also limits it to 100).
- `income`, `count`, `average`, `history` name the figures: Sales, Receipts, Average receipt, Sold each month.

Something with more fields than these (a patient file, a car's papers) is a page of its own: see `edit.md`.

## Icons

grid list chart line area stack pie donut tiles ranks radar cells strip board bill upload print pin percent cart file play pause calendar users clock settings search plus minus x check bell down right left back up fall panel menu more edit trash download logout lock sun moon globe sliders table alert inbox eye utensils soup cup cake lamp pot pencil bag pulse tooth baby cap phone refresh home

A new one is one line in `assets/app/js/icons.js` (24 × 24, drawn with lines), then build again.

## CSV import

People bring their list from Excel or another program: columns are recognised by name in English and Khmer and can be corrected, mistakes are shown per row, doubles are found, and the whole import can be undone. Up to 1,000 rows at a time, read in the browser.
