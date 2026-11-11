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

const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ats');
// shared-companies.json: the German pipeline's boards (sync-main-companies.js).
// extra-companies.json: public directories, e.g. the LastRound AI ATS Company
// Directory (CC BY 4.0, datahub.io/lastroundai-hiring-data), added 11 Nov 2026.
const FILES = ['shared-companies.json', 'extra-companies.json'];

let shared = null;
function load() {
    if (shared) return shared;
    shared = {};
    for (const file of FILES) {
        try {
            const data = JSON.parse(fs.readFileSync(path.join(DIR, file), 'utf8'));
            for (const [platform, list] of Object.entries(data)) {
                if (Array.isArray(list)) shared[platform] = [...(shared[platform] || []), ...list];
            }
        } catch {
            // missing or unreadable file: that source simply adds nothing
        }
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
