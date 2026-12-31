# cudev-uxui-backoffice

A skill for AI coding agents (Claude Code, Codex, Gemini CLI and others that read `SKILL.md`). The agent talks with the client first, lets them choose styles from a live preview, and builds a back office in plain HTML, CSS and JavaScript: dashboard, records, tasks, staff schedule, invoices, requests, reports, 19 animated chart types, CSV import, permissions, activity log and settings. It works with sample data at once, and with a real database through the small PHP server or your own.

**See the styles first:** open `assets/preview.html` in a browser. It works offline.

## Install

With one command, from the folder that holds `cudev-uxui-backoffice.zip`. Claude Code is shown; for another agent use its folder from the table.

Windows (PowerShell):

```powershell
Expand-Archive .\cudev-uxui-backoffice.zip "$HOME\.claude\skills" -Force
```

macOS or Linux:

```bash
mkdir -p ~/.claude/skills && unzip -o cudev-uxui-backoffice.zip -d ~/.claude/skills
```

From GitHub:

```bash
git clone https://github.com/infooudomchhon-gif/Skill-Backoffice-UXUI.git ~/.claude/skills/cudev-uxui-backoffice
```

Or by hand: unzip, and put the whole `cudev-uxui-backoffice` folder in the skills folder of your agent:

| Agent | Folder |
|---|---|
| Claude Code | `~/.claude/skills/` |
| Codex | `~/.agents/skills/` |
| Gemini CLI | `~/.gemini/skills/` |
| One project only | `.claude/skills/` or `.agents/skills/` in the project |

On Windows `~` is `C:\Users\<your name>`. In the Claude app, add the zip itself under Settings, in the skills section. Start a new session afterwards.

Then say, for example: *"Make a back office for my phone shop"*. The agent asks a few short questions before it builds.

## Needs

- Node 18 or newer to build; Node 22 and Chrome or Edge for the checks. Nothing to install with npm.
- Only when it must save data: PHP 8.1 or newer with MySQL 8 or MariaDB 10.4, or a server of your own.
- The scripts read and write only on your computer. Read them before you run them, as with any skill you receive.

## Good to know

- Without a server nothing is saved, and the pages say so. Roles in the page alone are a demonstration: real protection is on the server. `references/connect.md` explains it.
- The sample businesses, their people, prices and figures are invented. Replace all of it; the build lists what is still sample.
- Checked in Chrome from 320 to 1920 px, light and dark, English and Khmer. The PHP server was tested with PHP 8.2 and MariaDB 10.4. Not tried in Safari and Firefox, on a real phone, or on a real printer.
- The Khmer text was not checked by a professional editor.
- It is not a till: selling, payments and stock movements belong to another system, which can send its figures here.

## Changing it

Read `references/edit.md`: own pages, own styles, and the tests to run after a change to the skill.

## Licences and credits

This skill is under the MIT licence, see `LICENSE`. These parts come from others and keep their own licence:

- Fonts: SIL Open Font License, with a licence file in each folder of `assets/app/fonts/`.
- Icons: most are from Lucide (ISC and MIT, the licence is in `assets/app/LICENSE-ICONS.txt` and goes with every finished back office), some were drawn for this skill.
- Everything else was made for this skill. Nothing is loaded from other sites.
