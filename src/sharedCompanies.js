// ─── Shared company lists ──────────────────────────────────────────────────────
//
// The German pipeline (EnglishJobsGermany backend) and this scraper read the
// same ATS platforms but grew separate company lists (8 Nov 2026: the German side
// had 1,541 Personio and 595 Workday boards, this one 172 and 75). Any board with
// a remote role open to Europe is worth checking here, so each platform's list is
// this file's own list plus the German pipeline's, refreshed by
// `node src/scripts/sync-main-companies.js`.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ats', 'shared-companies.json');

let shared = null;
function load() {
    if (shared) return shared;
    try {
        shared = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    } catch {
        shared = {};
    }
    return shared;
}

/**
 * Own entries first (they may carry extra fields), then shared ones not already
 * present. Duplicates are matched case-insensitively on the slug.
 *
 * @param {string} atsName - e.g. 'greenhouse'
 * @param {Array} own - the platform's COMPANY_SLUGS
 * @param {(entry: unknown) => string} slugOf
 */
export function mergeSharedCompanies(atsName, own, slugOf) {
    const extra = load()[atsName];
    if (!Array.isArray(extra) || extra.length === 0) return own;
    const seen = new Set(own.map(entry => String(slugOf(entry)).toLowerCase()));
    const merged = [...own];
    for (const entry of extra) {
        const key = String(slugOf(entry)).toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        merged.push(entry);
    }
    return merged;
}
