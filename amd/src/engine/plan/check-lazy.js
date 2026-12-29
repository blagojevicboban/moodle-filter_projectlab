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
 * Marking of the plan exercises: wbs (a work breakdown structure against a correct one), cpm (the numbers of a network)
 * and gantt_target (a schedule changed to meet a target).
 *
 * The rules are in docs/SEMANTICS.md; the PHP copy is qtype_projectlab\local\engine\plan_check. Pure functions.
 *
 * @module     filter_projectlab/engine/plan/check-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {mulDivRound, ratio, sum} from '../fixed-lazy';
import {canonName} from '../uml/canon-lazy';
import {durationOf, schedule, load, crashCost} from './cpm-lazy';
import {formatLinks} from './model-lazy';

/** Columns of a network that a cpm exercise can ask for, besides the duration of the project. */
export const COLUMNS = ['es', 'ef', 'ls', 'lf', 'float', 'critical'];

// Accepted canonical names by canonical name, from the reference and the question.
const synonyms = (reference, accept) => {
    const map = new Map();
    [reference.meta?.accept || {}, accept || {}].forEach((list) => Object.entries(list).forEach(([name, others]) => {
        const key = canonName(name);
        map.set(key, (map.get(key) || []).concat(others.map(canonName)));
    }));
    return map;
};

// Pair the items of a reference with those of an answer: same name first, then a synonym; roots are always paired.
const pair = (reference, answer, accept) => {
    const names = synonyms(reference, accept);
    const pairs = new Map();
    const taken = new Set();
    const take = (item, found) => {
        if (found) {
            pairs.set(item.id, found);
            taken.add(found.id);
        }
    };
    take(reference.items.find((i) => i.parent === undefined), answer.items.find((i) => i.parent === undefined));
    [(item, other) => canonName(other.name) === canonName(item.name),
        (item, other) => (names.get(canonName(item.name)) || []).includes(canonName(other.name))].forEach((fits) => {
        reference.items.forEach((item) => {
            if (!pairs.has(item.id)) {
                take(item, answer.items.find((other) => !taken.has(other.id) && fits(item, other)));
            }
        });
    });
    return {pairs, taken};
};

// The parents of a structure whose effort is not the sum of the efforts of their parts.
const broken = (items) => items.filter((item) => {
    const children = items.filter((child) => child.parent === item.id);
    return item.effort !== undefined && children.length > 0 && children.every((c) => c.effort !== undefined) &&
        sum(children.map((c) => c.effort)) !== item.effort;
});

// What an answer earns and what its extra and wrong items cost.
const measure = (reference, answer, options) => {
    const weight = options.weight ?? 2;
    const penalty = options.penalty ?? 500;
    const {pairs, taken} = pair(reference, answer, options.accept);
    const hasChildren = (model, id) => model.items.some((i) => i.parent === id);
    const items = reference.items.filter((item) => item.parent !== undefined).map((item) => {
        const other = pairs.get(item.id);
        if (!other) {
            return {label: item.name, present: false, wrong: [], score: 0};
        }
        const wrong = [];
        const parent = pairs.get(item.parent);
        if (!parent || other.parent !== parent.id) {
            wrong.push('parent');
        }
        const leaf = !hasChildren(reference, item.id);
        if (leaf && hasChildren(answer, other.id)) {
            wrong.push('level');
        }
        if (leaf && item.effort !== undefined && other.effort !== item.effort) {
            wrong.push('effort');
        }
        const cost = {parent: 500, level: 250, effort: 250};
        return {label: item.name, present: true, wrong, score: 1000 - sum(wrong.map((w) => cost[w]))};
    });
    const extras = answer.items.filter((i) => i.parent !== undefined && !taken.has(i.id)).map((i) => i.name);
    const rule = broken(answer.items).map((i) => i.name);
    const got = sum(items.map((i) => weight * i.score));
    const max = weight * 1000 * items.length;
    const cost = weight * penalty * (extras.length + rule.length);
    return {items, extras, rule, max, net: Math.max(0, got - cost)};
};

/**
 * Mark a work breakdown structure.
 *
 * @param {Object} reference the correct one
 * @param {Object} answer
 * @param {Object|null} start what the student was given, which earns nothing
 * @param {{weight: number=, penalty: number=, accept: Object=}} options
 * @returns {{fraction: number, items: Object[], extras: string[], rule: string[]}} fraction times 1000
 */
export const gradeWbs = (reference, answer, start, options = {}) => {
    const result = measure(reference, answer, options);
    const base = start && start.items.length ? measure(reference, start, options).net : 0;
    const open = result.max - base;
    const fraction = open > 0 ? ratio(Math.max(0, result.net - base), open) : 0;
    return {fraction, items: result.items, extras: result.extras, rule: result.rule};
};

/**
 * Mark the numbers a student filled into a network.
 *
 * @param {Object} reference the schedule of the exercise
 * @param {*} answer {duration: number, rows: {id: {es, ef, ls, lf, float, critical}}}
 * @param {string[]} columns the asked ones, of COLUMNS
 * @returns {{fraction: number, right: number, total: number, wrong: string[]}} wrong: "id column"
 */
export const gradeCpm = (reference, answer, columns) => {
    const result = schedule(reference.activities);
    const given = answer && typeof answer === 'object' ? answer : {};
    const rows = given.rows && typeof given.rows === 'object' ? given.rows : {};
    const row = (id) => (Object.prototype.hasOwnProperty.call(rows, id) && rows[id]) || {};
    const wrong = given.duration === result.duration ? [] : ['duration'];
    let right = wrong.length ? 0 : 1;
    // Without a single mark, an unmarked activity does not count as "not critical".
    const marked = reference.activities.some((a) => row(a.id).critical === true);
    COLUMNS.filter((column) => columns.includes(column)).forEach((column) => {
        reference.activities.forEach((a) => {
            const value = row(a.id)[column];
            const ok = column === 'critical' ? marked && (value === true) === result.rows[a.id].critical
                : value === result.rows[a.id][column];
            if (ok) {
                right++;
            } else {
                wrong.push(`${a.id} ${column}`);
            }
        });
    });
    const total = right + wrong.length;
    return {fraction: ratio(right, total), right, total, wrong};
};

// What a student must not change when meeting a target.
const fixedPart = (model) => model.activities.map((a) => [a.id,
    formatLinks((a.after || []).slice().sort((x, y) => (x.id < y.id ? -1 : 1))),
    (a.who || []).slice().sort()]).sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .concat([(model.resources || []).map((r) => [r.name, r.capacity || 1])]);

/**
 * Is the answer the same project, only shortened where that is allowed and delayed?
 *
 * @param {Object} start
 * @param {Object} answer
 * @returns {boolean}
 */
const sameProject = (start, answer) => {
    if (JSON.stringify(fixedPart(start)) !== JSON.stringify(fixedPart(answer))) {
        return false;
    }
    const given = new Map(answer.activities.map((a) => [a.id, durationOf(a)]));
    return start.activities.every((a) => {
        const full = durationOf(a);
        const duration = given.get(a.id);
        return duration <= full && duration >= Math.min(full, a.min ?? full);
    });
};

/**
 * Mark a schedule that has to meet a target: the duration, no overloaded resource and a budget for shortening.
 *
 * @param {Object} start the schedule the student was given
 * @param {Object} answer
 * @param {{target: number, budget: number}} options budget -1 for none
 * @returns {{fraction: number, changed: boolean, duration: number, overload: number, cost: number, met: Object,
 *      before: Object}}
 */
export const gradeGantt = (start, answer, {target, budget = -1}) => {
    const state = (model) => {
        const result = schedule(model.activities);
        const overload = sum(load(model, result).map((r) => r.over.length));
        const cost = crashCost(start.activities, model.activities);
        return {duration: result.duration, overload, cost,
            met: {duration: result.duration <= target, overload: overload === 0, budget: budget < 0 || cost <= budget}};
    };
    const before = state(start);
    if (!sameProject(start, answer)) {
        return {fraction: 0, changed: true, ...before, before: before.met};
    }
    const now = state(answer);
    const keys = Object.keys(now.met);
    const open = keys.filter((k) => !before.met[k]);
    const fixed = open.filter((k) => now.met[k]).length;
    const spoiled = keys.filter((k) => before.met[k] && !now.met[k]).length;
    const fraction = open.length ? mulDivRound(Math.max(0, fixed - spoiled), 1000, open.length) : 0;
    return {fraction, changed: false, ...now, before: before.met};
};
