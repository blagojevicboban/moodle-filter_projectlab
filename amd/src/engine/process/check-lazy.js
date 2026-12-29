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
 * Marking of the process exercises order_sort, scrum_sim, doc_lint, evm and risk, and what a student gets of an exercise.
 *
 * The rules are in docs/SEMANTICS.md; the PHP copy is qtype_projectlab\local\engine\process_check. Pure functions.
 *
 * @module     filter_projectlab/engine/process/check-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {ratio, divRound} from '../fixed-lazy';
import {createPrng} from '../prng-lazy';
import {simulate} from './scrum-lazy';
import {lint, lintForm} from './lint-lazy';
import {compute, RATIOS} from './evm-lazy';
import {EVM_WORDS, ASK_OF_KIND} from './model-lazy';
import {assess, simulate as simulateRisk} from './risk-lazy';
import {makeBuy, rate} from './procure-lazy';
import {grid, impact} from './govern-lazy';

// Length of the longest run, not necessarily side by side, that goes up.
const rising = (numbers) => {
    const tails = [];
    numbers.forEach((n) => {
        const at = tails.findIndex((t) => t > n);
        if (at < 0) {
            tails.push(n);
        } else {
            tails[at] = n;
        }
    });
    return tails.length;
};

/**
 * Mark the order or the categories of cards.
 *
 * @param {Object} reference
 * @param {Object} answer a cards model of the same kind
 * @returns {{fraction: number, right: number, total: number, wrong: string[], changed: boolean}}
 */
export const gradeCards = (reference, answer) => {
    const index = new Map(reference.cards.map((c, i) => [c.text, i]));
    const total = reference.cards.length;
    const changed = answer.cards.length !== total || answer.cards.some((c) => !index.has(c.text));
    if (changed || !total) {
        return {fraction: 0, right: 0, total, wrong: [], changed};
    }
    if (reference.kind === 'order') {
        const right = rising(answer.cards.map((c) => index.get(c.text)));
        const wrong = answer.cards.filter((c, i) => index.get(c.text) !== i).map((c) => c.text);
        return {fraction: total > 1 ? ratio(right - 1, total - 1) : 1000, right, total, wrong, changed};
    }
    const wrong = answer.cards.filter((c) => reference.cards[index.get(c.text)].category !== c.category)
        .map((c) => c.text);
    return {fraction: ratio(total - wrong.length, total), right: total - wrong.length, total, wrong, changed};
};

/**
 * Mark the content of a sprint: the goals count, and each broken rule (over the capacity, something unfinished) takes
 * away from them.
 *
 * @param {Object} reference
 * @param {Object} answer a scrum model; only its first plan counts
 * @returns {{fraction: number, met: Object, committed: number, points: number, value: number}|null} null without a plan
 */
export const gradeScrum = (reference, answer) => {
    const known = new Set(reference.items.map((i) => i.id));
    const plan = (answer.plans?.[0] || []).filter((id) => known.has(id));
    if (!plan.length) {
        return null;
    }
    const sprint = simulate(reference, [plan]).sprints[0];
    const goal = reference.goal || {};
    const met = {capacity: sprint.committed <= reference.capacity,
        commitment: plan.every((id) => sprint.done.includes(id)), value: sprint.value >= (goal.value || 0)};
    if (goal.must?.length) {
        met.must = goal.must.every((id) => sprint.done.includes(id));
    }
    const goals = ['value', 'must'].filter((key) => key in met);
    const reached = goals.filter((key) => met[key]).length;
    const broken = ['capacity', 'commitment'].filter((key) => !met[key]).length;
    const fraction = broken > 1 ? 0 : ratio(reached, goals.length * (broken + 1));
    return {fraction, met, committed: sprint.committed, points: sprint.points, value: sprint.value};
};

/**
 * Mark a user story with its acceptance criteria, or the sections of a form.
 *
 * @param {Object} reference its rules; for a form (kind form) also its sections
 * @param {Object} answer a story model, or a form with the texts of its sections
 * @returns {Object} the result of lint() or lintForm() with fraction
 */
export const gradeDoc = (reference, answer) => {
    const result = reference.kind === 'form' ? lintForm(reference, answer) : lint(answer, reference.rules || {});
    const values = Object.values(result.checks);
    return {fraction: ratio(values.filter(Boolean).length, values.length), ...result};
};

// The forecasts of an earned value exercise; the others that are numbers are ratios or variances.
const FORECASTS = ['eac', 'etc', 'vac'];

/**
 * Mark the numbers a student worked out from the status of a project. Ratios are right within 0.005, a forecast of
 * the cost within 1 % of the budget, the variances exactly, and the words must be the same.
 *
 * @param {Object} reference an evm model with `ask` (cv, sv, cpi, spi, eac by default)
 * @param {Object} answer an evm model with `answer`
 * @returns {{fraction: number, right: number, total: number, wrong: string[]}} wrong: the keys
 */
export const gradeEvm = (reference, answer) => {
    const result = compute(reference);
    const asked = (reference.ask || ['cv', 'sv', 'cpi', 'spi', 'eac']).filter((key) => result[key] !== null);
    const given = answer.answer || {};
    const near = (key, value) => {
        if (key in EVM_WORDS) {
            return value === result[key];
        }
        if (!Number.isInteger(value)) {
            return false;
        }
        let limit = FORECASTS.includes(key) ? divRound(reference.bac, 100) : 0;
        if (RATIOS.includes(key)) {
            limit = 5;
        }
        return Math.abs(value - result[key]) <= limit;
    };
    const wrong = asked.filter((key) => !near(key, given[key]));
    const right = asked.length - wrong.length;
    return {fraction: asked.length ? ratio(right, asked.length) : 0, right, total: asked.length, wrong};
};


// The marking of a list of single checks: [key, right] pairs; the keys that were wrong are named once each.
const tally = (checks) => {
    const wrong = [];
    checks.forEach(([key, right]) => {
        if (!right && !wrong.includes(key)) {
            wrong.push(key);
        }
    });
    const right = checks.filter(([, ok]) => ok).length;
    return {fraction: checks.length ? ratio(right, checks.length) : 0, right, total: checks.length, wrong,
        keys: Array.from(new Set(checks.map(([key]) => key)))};
};

// A whole number within a distance of the right one.
const within = (value, right, limit = 0) => Number.isInteger(value) && Math.abs(value - right) <= limit;

const riskChecks = (reference, given) => {
    const result = assess(reference);
    const keys = (reference.ask || ASK_OF_KIND.risk).filter((key) => (key !== 'emv' && key !== 'total') ||
        result.total !== null);
    const checks = [];
    keys.forEach((key) => {
        if (key === 'total') {
            checks.push([key, within(given.total, result.total, result.rows.filter((r) => r.emv !== null).length)]);
        } else if (key === 'top') {
            checks.push([key, given.top === result.top]);
        } else {
            // The value of each risk; a rounded money value may be one off.
            result.rows.forEach((row, i) => {
                if (row[key] !== null) {
                    checks.push([key, key === 'level' ? given.level?.[i] === row.level
                        : within(given[key]?.[i], row[key], key === 'emv' ? 1 : 0)]);
                }
            });
        }
    });
    return checks;
};

const monteCarloChecks = (reference, given) => {
    const result = simulateRisk(reference);
    const keys = (reference.ask || ASK_OF_KIND.montecarlo).filter((key) => result[key] !== null);
    return keys.map((key) => [key, within(given[key], result[key], key === 'chance' ? 1 : 0)]);
};

const makeBuyChecks = (reference, given) => {
    const result = makeBuy(reference);
    const keys = (reference.ask || ASK_OF_KIND.makebuy).filter((key) => result[key] !== null);
    return keys.map((key) => [key, key === 'best' ? given.best === result.best : within(given[key], result[key])]);
};

const vendorChecks = (reference, given) => {
    const result = rate(reference);
    const checks = [];
    (reference.ask || ASK_OF_KIND.vendors).forEach((key) => {
        if (key === 'best') {
            checks.push([key, result.tied.includes(given.best)]);
        } else {
            result.totals.forEach((total, i) => checks.push([key, within(given.totals?.[i], total)]));
        }
    });
    return checks;
};

const stakeholderChecks = (reference, given) => {
    const result = grid(reference);
    const checks = [];
    (reference.ask || ASK_OF_KIND.stakeholders).forEach((key) => {
        if (key === 'quadrant') {
            result.rows.forEach((row, i) => checks.push([key, given.quadrant?.[i] === row.quadrant]));
        } else {
            checks.push([key, given[key] === result[key]]);
        }
    });
    return checks;
};

const changeChecks = (reference, given) => {
    const result = impact(reference);
    const checks = [];
    (reference.ask || ASK_OF_KIND.change).filter((key) => result[key] !== null).forEach((key) => {
        if (key === 'route') {
            result.route.forEach((route, i) => checks.push([key, given.route?.[i] === route]));
        } else {
            checks.push([key, within(given[key], result[key], key.endsWith('pct') ? 1 : 0)]);
        }
    });
    return checks;
};

const RISK_CHECKS = {risk: riskChecks, montecarlo: monteCarloChecks, makebuy: makeBuyChecks, vendors: vendorChecks,
    stakeholders: stakeholderChecks, change: changeChecks};

/**
 * Mark the numbers a student worked out in an exercise of risk or procurement: a risk register (scores, levels,
 * expected values, the highest risk), a Monte Carlo run (chance of meeting the deadline, percentiles), make or buy and
 * the weighted score of vendors, the grid of stakeholders and the effect of change requests. Each asked number counts
 * the same; the money of a risk may be one off, the total as many off as there are values, the chance and the percents of
 * a change one percent.
 *
 * @param {Object} reference a risk, montecarlo, makebuy, vendors, stakeholders or change model with `ask`
 * @param {Object} answer a model of the same kind with `answer`
 * @returns {{fraction: number, right: number, total: number, wrong: string[], keys: string[]}} wrong: the keys that
 *      were not right; keys: all the keys that were asked
 */
export const gradeRisk = (reference, answer) => tally(RISK_CHECKS[reference.kind](reference, answer.answer || {}));

/**
 * What a student starts an exercise with: shuffled cards without categories, a sprint without a plan, an empty story.
 *
 * @param {Object} model
 * @returns {Object}
 */
export const startOf = (model) => {
    const start = JSON.parse(JSON.stringify(model));
    if (model.kind === 'order' || model.kind === 'sort') {
        const texts = model.cards.map((c) => c.text);
        let shuffled = createPrng(model.seed ?? 1).shuffle(texts);
        // A shuffle that happens to give the solution is turned by one place.
        if (texts.length > 1 && shuffled.every((text, i) => text === texts[i])) {
            shuffled = shuffled.slice(1).concat(shuffled[0]);
        }
        start.cards = shuffled.map((text) => ({text}));
    } else if (model.kind === 'scrum') {
        delete start.plans;
    } else if (model.kind in RISK_CHECKS || model.kind === 'evm') {
        delete start.answer;
    } else if (model.kind === 'form') {
        start.sections = start.sections.map((s) => ({title: s.title, ...(s.words ? {words: s.words} : {})}));
        delete start.rules;
    } else if (model.kind === 'story') {
        start.story = '';
        start.criteria = '';
        if (start.rules) {
            delete start.rules.terms;
        }
    }
    return start;
};
