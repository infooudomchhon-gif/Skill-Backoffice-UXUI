// Shared by the scripts: where the source is, the sample businesses, the fonts and the choices.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SKILL = join(dirname(fileURLToPath(import.meta.url)), '..', '..'), APP = join(SKILL, 'assets', 'app');
export const read = (file) => readFileSync(join(APP, file), 'utf8');
export const CSS = ['tokens', 'frame', 'parts', 'charts', 'work', 'motion'], JS = ['icons', 'data', 'ui', 'charts', 'pages', 'app', 'work', 'store'];

export const samples = () => new Function(`${read('js/samples.js')}; return { BO, PEOPLE, TEAM, BRANCHES, JOBS, CAN, TRADES };`)();
export const icons = () => Object.keys(new Function(`${read('js/icons.js')}; return ICONS;`)());
// The panel of the preview holds the words of every choice, so nothing is written down twice.
export function choices() {
    const page = read('shell.html'), from = page.indexOf('const T = {'), to = page.indexOf('let S = {', from);
    return new Function(`${page.slice(from, to)}; return { T, PARTS, WORDS, SETS };`)();
}

const FACES = { clear: ['Inter', 'Noto Sans Khmer'], friendly: ['Figtree', 'Kantumruy Pro'], paper: ['Source Sans 3', 'Battambang'] };
const KHMER = Object.values(FACES).map((x) => x[1]);
export function fonts({ name = null, langs = ['en', 'km'], url }) {
    const want = name ? FACES[name] : Object.values(FACES).flat();
    const list = JSON.parse(read('fonts/fonts.json')).filter((f) => want.includes(f.family) && (langs.includes('km') || !KHMER.includes(f.family)));
    return { files: list.map((f) => f.file), css: list.map((f) => `@font-face{font-family:'${f.family}';font-display:swap;font-weight:${f.weight};src:url(${url(f.file)}) format('woff2');unicode-range:${f.range}}`).join('\n') };
}
export const inline = (file) => `data:font/woff2;base64,${readFileSync(join(APP, 'fonts', file)).toString('base64')}`;

export function chrome() {
    const env = process.env, list = [env.CHROME_PATH, `${env.PROGRAMFILES}/Google/Chrome/Application/chrome.exe`, `${env['PROGRAMFILES(X86)']}/Google/Chrome/Application/chrome.exe`, `${env.LOCALAPPDATA}/Google/Chrome/Application/chrome.exe`, `${env['PROGRAMFILES(X86)']}/Microsoft/Edge/Application/msedge.exe`, `${env.PROGRAMFILES}/Microsoft/Edge/Application/msedge.exe`,
        '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium', '/usr/bin/microsoft-edge'];
    const found = list.find((p) => p && existsSync(p));
    if (!found) throw new Error('Chrome or Edge was not found. Set CHROME_PATH to its program file.');
    return found;
}
