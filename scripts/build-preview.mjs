// Puts the app and its panel into one page: assets/preview.html      node build-preview.mjs [other-file.html]
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { CSS, JS, SKILL, fonts, inline, read } from './lib/app.mjs';

export const stage = () => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Back office</title><style>/*FONTS*/</style><style>${CSS.map((f) => read(`css/${f}.css`)).join('\n')}</style></head><body><script>'use strict';${['samples', ...JS].map((f) => read(`js/${f}.js`)).join('\n')}</script></body></html>`;
export const faces = () => fonts({ url: inline }).css;
export const alone = () => stage().replace('/*FONTS*/', faces);

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
    const page = read('shell.html').replace('/*FONTS*/', faces).replace('/*STAGE*/', () => JSON.stringify(stage()).replaceAll('<', '\\u003c'));
    const out = process.argv[2] ?? join(SKILL, 'assets', 'preview.html');
    writeFileSync(out, page);
    console.log(`${out}: ${(page.length / 1e6).toFixed(2)} MB`);
}
