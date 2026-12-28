// ─── Job text storage ──────────────────────────────────────────────────────────
//
// The ad's text is stored once. `DescriptionHtml` is what the job page shows, and the
// website makes the plain text from it (its utils/jobText.js). `Description` is saved
// only where the HTML does not hold the whole ad.
//
// extractPlainText and the two shares are the same as in the website's backend
// (core/feedHelpers.js and core/jobTextStorage.js). Change them in both places.
import { StripHtml } from './html.js';

// SanitizeHtml drops forms and pictures, so a few characters may be missing. More than that is a part of the ad.
const MIN_TEXT_SHARE = 0.97;
// It also drops <div>, and "<div>required</div><div>What" becomes one word. Then the plain text is the better copy.
const MIN_WORD_SHARE = 0.99;

const countLetters = (text) => text.replace(/\s+/g, '').length;
const countWords = (text) => text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;

/** StripHtml, but "<li>A</li><li>B</li>" becomes "A B" instead of "AB". */
export function extractPlainText(html) {
    return StripHtml(String(html || '')
        .replace(/<(style|script)\b[\s\S]*?<\/\1>/gi, '')
        .replace(/<(?=\/?(?:p|li|ul|ol|br|div|h[1-6]|tr|td)\b)/gi, ' <'));
}

/** True when the HTML alone gives the whole ad, so the plain text need not be stored. */
export function isTextInHtml(description, descriptionHtml) {
    if (!description?.trim() || !descriptionHtml) return false;
    const madeText = extractPlainText(descriptionHtml);
    return countLetters(madeText) >= countLetters(description) * MIN_TEXT_SHARE
        && countWords(madeText) >= countWords(description) * MIN_WORD_SHARE;
}
