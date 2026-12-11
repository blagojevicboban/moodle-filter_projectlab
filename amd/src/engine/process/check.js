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
 * Marking of the process exercises order_sort, scrum_sim and doc_lint, and what a student gets of an exercise.
 *
 * The rules are in docs/SEMANTICS.md; the PHP copy is qtype_projectlab\local\engine\process_check. Pure functions.
 *
 * @module     filter_projectlab/engine/process/check
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {ratio} from '../fixed';
import {createPrng} from '../prng';
import {simulate} from './scrum';
import {lint} from './lint';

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
 * Mark a user story with its acceptance criteria.
 *
 * @param {Object} reference its rules
 * @param {Object} answer a story model
 * @returns {Object} the result of lint() with fraction
 */
export const gradeDoc = (reference, answer) => {
    const result = lint(answer, reference.rules || {});
    const values = Object.values(result.checks);
    return {fraction: ratio(values.filter(Boolean).length, values.length), ...result};
};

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
    } else if (model.kind === 'story') {
        start.story = '';
        start.criteria = '';
        if (start.rules) {
            delete start.rules.terms;
        }
    }
    return start;
};
