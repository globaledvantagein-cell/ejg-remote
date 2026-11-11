// ─── Copy the German pipeline's company lists into shared-companies.json ───────
//
// Usage:
//   node src/scripts/sync-main-companies.js [path/to/EnglishJobsGermany/packages/backend]
//
// Default path: ../EnglishJobsGermany/packages/backend next to this repo (the
// layout on the dev PC; on the server pass ~/ejg/packages/backend).
// Reads the config files as text, so nothing from the other project is executed
// and its .env is never loaded.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const MAIN = path.resolve(process.argv[2] || path.join(ROOT, '..', 'EnglishJobsGermany', 'packages', 'backend'));
const CONFIG_DIR = path.join(MAIN, 'src', 'company-configs');
const OUT = path.join(ROOT, 'src', 'ats', 'shared-companies.json');

// platform → [config file, array name, entry kind]
const SOURCES = {
    greenhouse: ['greenhouseConfig.js', 'companyBoardTokens', 'string'],
    ashby: ['ashbyConfig.js', 'companyBoardNames', 'string'],
    lever: ['leverConfig.js', 'companySiteNames', 'string'],
    recruitee: ['recruiteeConfig.js', 'companySubdomains', 'string'],
    teamtailor: ['teamtailorConfig.js', 'companyBoardNames', 'string'],
    smartrecruiters: ['smartRecruitersConfig.js', 'companyIdentifiers', 'string'],
    personio: ['personioConfig.js', 'companyTargets', 'object'],
    workday: ['workdayConfig.js', 'companyBoards', 'object'],
};

/** Text of the array literal that follows `name: [` or `name = [`, comments removed. */
function arrayText(source, name) {
    const start = source.search(new RegExp(`\\b${name}\\s*[:=]\\s*\\[`));
    if (start === -1) return null;
    let i = source.indexOf('[', start);
    let depth = 0;
    let inString = null;
    for (let j = i; j < source.length; j++) {
        const ch = source[j];
        if (inString) {
            if (ch === '\\') { j++; continue; }
            if (ch === inString) inString = null;
            continue;
        }
        if (ch === '/' && source[j + 1] === '/') { j = source.indexOf('\n', j); if (j === -1) break; continue; }
        if (ch === '/' && source[j + 1] === '*') { j = source.indexOf('*/', j) + 1; continue; }
        if (ch === '"' || ch === "'" || ch === '`') { inString = ch; continue; }
        if (ch === '[') depth++;
        if (ch === ']' && --depth === 0) return source.slice(i, j + 1);
    }
    return null;
}

/** Removes // and block comments outside strings, so commented-out boards stay off. */
function stripComments(text) {
    let out = '';
    let inString = null;
    for (let j = 0; j < text.length; j++) {
        const ch = text[j];
        if (inString) {
            out += ch;
            if (ch === '\\') { out += text[++j] ?? ''; continue; }
            if (ch === inString) inString = null;
            continue;
        }
        if (ch === '/' && text[j + 1] === '/') { const nl = text.indexOf('\n', j); j = nl === -1 ? text.length : nl - 1; continue; }
        if (ch === '/' && text[j + 1] === '*') { j = text.indexOf('*/', j) + 1; continue; }
        if (ch === '"' || ch === "'" || ch === '`') inString = ch;
        out += ch;
    }
    return out;
}

function parseStrings(text) {
    return [...stripComments(text).matchAll(/(['"`])((?:\\.|(?!\1).)*)\1/g)].map(m => m[2]).filter(Boolean);
}

/** Object entries like { subdomain: 'x', tld: 'de' } → plain objects (string values only). */
function parseObjects(text) {
    const body = stripComments(text);
    const objects = [];
    for (const m of body.matchAll(/\{([^{}]*)\}/g)) {
        const obj = {};
        for (const kv of m[1].matchAll(/([A-Za-z_]\w*)\s*:\s*(['"`])((?:\\.|(?!\2).)*)\2/g)) obj[kv[1]] = kv[3];
        if (Object.keys(obj).length) objects.push(obj);
    }
    return objects;
}

const result = { syncedAt: new Date().toISOString() };
for (const [platform, [file, name, kind]] of Object.entries(SOURCES)) {
    const full = path.join(CONFIG_DIR, file);
    if (!fs.existsSync(full)) { console.warn(`[sync] ${file} not found — skipped`); continue; }
    const text = arrayText(fs.readFileSync(full, 'utf8'), name);
    if (!text) { console.warn(`[sync] ${name} not found in ${file} — skipped`); continue; }
    const entries = kind === 'string' ? parseStrings(text) : parseObjects(text);
    result[platform] = entries;
    console.log(`[sync] ${platform}: ${entries.length} boards`);
}
fs.writeFileSync(OUT, JSON.stringify(result, null, 1) + '\n');
console.log(`[sync] wrote ${path.relative(ROOT, OUT)}`);
