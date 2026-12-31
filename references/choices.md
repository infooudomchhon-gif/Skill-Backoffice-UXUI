# Styles and charts

Everything here can be seen in `assets/preview.html`. In `backoffice.json` the names stand under `choices`.

## Ready sets (`--set`)

| | Set | Look | Good for |
|---|---|---|---|
| 1 | Restaurant | Workshop, clay, overview dashboard, table | Food and drink, a warm and busy place |
| 2 | Busy shop | Band, ocean, menu across the top, PIN sign-in | Many people at one computer |
| 3 | Calm clinic | Soft, teal, floating menu, list side by side | Looking after people, quiet work |
| 4 | School office | Ledger, leaf, headings in the menu, form on its own page | Much data, long reading |
| 5 | Service team | Workshop, ocean, "The day" dashboard, cards, PIN | Teams who go out to work, phones |
| 6 | Night desk | Soft, plum, dark, small icon menu | Evening work, screens in dark rooms |

## The choices

| Field | Values |
|---|---|
| `look` | `warm` Workshop: cream, soft corners · `ledger` Ledger: white, fine lines, dense · `soft` Soft: large corners, airy · `band` Band: a dark band behind the top |
| `tone` | `clay`, `leaf`, `ocean`, `teal`, `plum`, `graphite`, or a brand colour such as `"#1a5fb4"` |
| `mode` | `light`, `dark` (each person can switch) |
| `font` | `clear` Inter and Noto Sans Khmer · `friendly` Figtree and Kantumruy Pro · `paper` Source Sans 3 and Battambang |
| `motion` | `off`, `calm`, `lively` |
| `nav` | 1 dark, folds · 2 light with headings · 3 icons and a panel · 4 across the top (at most about seven pages) · 5 floating card |
| `phone` | 1 slides in · 2 bar at the bottom (best when it is used on phones every day) |
| `login` | 1 two halves · 2 one card · 3 faces and PIN (a shared computer inside the business; not on the open internet) |
| `dash` | 1 overview · 2 one big number · 3 the day: tasks, shifts and what needs attention |
| `list` | 1 table · 2 cards · 3 side by side (each person can switch) |
| `form` | 1 in the middle · 2 from the side · 3 its own page (long forms) |
| `chart` | 1 bars · 2 line · 3 stacked area · 4 stacked bars |
| `share` | 1 donut · 2 pie · 3 tiles · 4 ranked bars |
| `days` | 1 heat strip · 2 radar · 3 calendar |
| `board` | 1 columns · 2 grouped list |
| `invoice` | 1 classic · 2 colour band · 3 quiet |

## Which chart for which question

| Question | Chart |
|---|---|
| How did each day do, against the time before? | Bars |
| Is it going up or down? | Line |
| What is the total made of, over time? | Stacked area; stacked bars to read one day |
| Did we reach the goal each day? | Bars with a goal |
| What happens this minute? | Live line |
| How do the categories move, one by one? | Small charts |
| Which share is clearly the biggest? | Pie or donut, four parts at most |
| Which is bigger, exactly? | Ranked bars |
| How large is each part? | Tiles |
| How many records are in each status? | One split bar |
| How near is one goal? Several goals? | Gauge; rings |
| What changed since last time? | Up and down |
| Which weekday is strong? | Radar for the shape, heat strip for the figures |
| Which days in the last weeks were strong? | Calendar |
| Do busy days also bring more money? | Dots |

A chart plays once when it comes into view, and moves from the old figures to the new ones when the period changes. With reduced motion it is simply there. The four chart colours stay the same in every look, so a category keeps its colour everywhere.
