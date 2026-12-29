// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * Checks of a user story and its acceptance criteria, in English and in Serbian (Latin or Cyrillic).
 *
 * The rules are in docs/SEMANTICS.md; the PHP copy is qtype_projectlab\local\engine\process_lint. Pure functions.
 *
 * @module     filter_projectlab/engine/process/lint-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const CYRILLIC = 'абвгдђежзијклљмнњопрстћуфхцчџш';
const LATIN = ['a', 'b', 'v', 'g', 'd', 'dj', 'e', 'z', 'z', 'i', 'j', 'k', 'l', 'lj', 'm', 'n', 'nj', 'o', 'p', 'r', 's',
    't', 'c', 'u', 'f', 'h', 'c', 'c', 'dz', 's'];
const MARKS = {'č': 'c', 'ć': 'c', 'š': 's', 'ž': 'z', 'đ': 'dj'};

/**
 * Lower case, Latin without diacritics, single spaces; lines stay.
 *
 * @param {string} text
 * @returns {string}
 */
export const normalize = (text) => Array.from(String(text).toLowerCase()).map((char) => {
    const at = CYRILLIC.indexOf(char);
    return at < 0 ? (MARKS[char] || char) : LATIN[at];
}).join('').replace(/[ \t\r\u00a0]+/g, ' ');

const PARTS = {
    role: /(?:^|[^a-z])(as an|as a|kao)(?![a-z])/,
    goal: /(?:^|[^a-z])(i want|i need|zelim|hocu|treba mi|potrebno mi je)(?![a-z])/,
    benefit: /(?:^|[^a-z])(so that|in order to|so i can|kako bih|kako bi|da bih|da bi)(?![a-z])/,
};

const KEYWORDS = {
    given: /^(given|dato je|dato|pod uslovom|pretpostavimo|neka je)(?![a-z])/,
    when: /^(when|kada|kad|ako)(?![a-z])/,
    then: /^(then|onda|tada)(?![a-z])/,
    and: /^(and|but|i|ali|a)(?![a-z])/,
    title: /^(scenario|scenarij|primer)(?![a-z])/,
};
const ORDER = ['given', 'when', 'then'];

/** Words that cannot be tested; they are pointed out and not marked. */
const VAGUE = ['fast', 'quickly', 'easy', 'easily', 'user friendly', 'nice', 'simple', 'brzo', 'lako', 'jednostavno',
    'lepo', 'pregledno', 'intuitivno'];

const hasWord = (text, word) => new RegExp(`(^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^a-z0-9])`)
    .test(text);

// Which of the three parts of a story are there, in this order and each with words of its own.
const story = (text) => {
    const flat = text.replace(/\n/g, ' ');
    const found = [];
    let from = 0;
    Object.entries(PARTS).forEach(([part, pattern]) => {
        const match = pattern.exec(flat.slice(from));
        if (match) {
            const start = from + match.index + match[0].indexOf(match[1]);
            from = start + match[1].length;
            found.push({part, start, end: from});
        }
    });
    const result = {role: false, goal: false, benefit: false};
    found.forEach((f, i) => {
        result[f.part] = /[a-z0-9]/.test(flat.slice(f.end, i + 1 < found.length ? found[i + 1].start : flat.length));
    });
    return result;
};

// The scenarios of the criteria: how many are complete and how many lines or scenarios are not.
const scenarios = (text) => {
    let complete = 0;
    let bad = 0;
    // The step of the open scenario: 0 given, 1 when, 2 then; -1 none.
    let at = -1;
    const close = () => {
        if (at === 2) {
            complete++;
        } else if (at >= 0) {
            bad++;
        }
        at = -1;
    };
    text.split('\n').map((line) => line.replace(/^[ *-]+/, '').trim()).filter((line) => line !== '').forEach((line) => {
        const key = Object.keys(KEYWORDS).find((k) => KEYWORDS[k].test(line));
        if (key === 'title') {
            close();
        } else if (!key || !/[a-z0-9]/.test(line.replace(KEYWORDS[key], ''))) {
            bad++;
        } else if (key === 'and') {
            bad += at < 0 ? 1 : 0;
        } else if (key === 'given') {
            // A second "given" in a row adds to the first one; after a later step it opens a new scenario.
            if (at !== 0) {
                close();
                at = 0;
            }
        } else if (ORDER.indexOf(key) === at + 1 && at >= 0) {
            at++;
        } else if (ORDER.indexOf(key) !== at) {
            bad++;
        }
    });
    close();
    return {complete, bad};
};

/**
 * @param {{story: string=, criteria: string=}} doc
 * @param {{scenarios: number=, terms: string[]=}} [rules]
 * @returns {{checks: Object, complete: number, bad: number, missing: string[], vague: string[]}} checks: role, goal,
 *      benefit, scenarios, form and, with terms, terms
 */
export const lint = (doc, rules = {}) => {
    const text = normalize(doc.story || '');
    const criteria = normalize(doc.criteria || '');
    const all = `${text}\n${criteria}`;
    const {complete, bad} = scenarios(criteria);
    const checks = {...story(text), scenarios: complete >= (rules.scenarios || 1), form: complete > 0 && bad === 0};
    const missing = (rules.terms || []).filter((term) => !hasWord(all, normalize(term).trim()));
    if (rules.terms?.length) {
        checks.terms = missing.length === 0;
    }
    return {checks, complete, bad, missing, vague: VAGUE.filter((word) => hasWord(all, word))};
};

// The words of a text: the pieces between spaces and line ends that have a letter or a digit.
const countWords = (text) => normalize(text).split(/[ \n]+/).filter((piece) => /[a-z0-9]/.test(piece)).length;

/**
 * Check a form of sections (a charter, minutes, a closing report): every section needs enough words, the required terms
 * must be used somewhere, and the words that cannot be tested are pointed out.
 *
 * @param {{sections: {title: string, words: number=}[], rules: {terms: string[]=}=}} reference the sections and the rules
 * @param {{sections: {text: string=}[]}} answer the texts, in the order of the sections
 * @returns {{checks: Object, words: number[], titles: string[], missing: string[], vague: string[]}} checks: section_1 and
 *      so on and, with terms, terms
 */
export const lintForm = (reference, answer) => {
    const texts = reference.sections.map((s, i) => (typeof answer.sections?.[i]?.text === 'string' ? answer.sections[i].text : ''));
    const words = texts.map(countWords);
    const checks = {};
    reference.sections.forEach((s, i) => {
        checks[`section_${i + 1}`] = words[i] >= (s.words || 1);
    });
    const all = normalize(texts.join('\n'));
    const terms = reference.rules?.terms || [];
    const missing = terms.filter((term) => !hasWord(all, normalize(term).trim()));
    if (terms.length) {
        checks.terms = missing.length === 0;
    }
    return {checks, words, titles: reference.sections.map((s) => s.title), missing,
        vague: VAGUE.filter((word) => hasWord(all, word))};
};
