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
 * Risks: the score and level of each risk, the expected monetary value, and a Monte Carlo simulation of the duration of
 * a schedule with three-point estimates. Whole numbers only; the PHP copy is qtype_projectlab\local\engine\process_risk.
 * The rules are in docs/SEMANTICS.md.
 *
 * @module     filter_projectlab/engine/process/risk-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {mulDivRound, divRound, divCeil, sum} from '../fixed-lazy';
import {createPrng} from '../prng-lazy';
import {schedule} from '../plan/cpm-lazy';

/**
 * @param {number} score probability times impact, 1 .. 25
 * @returns {string} low up to 4, medium up to 12, high above
 */
export const levelOf = (score) => {
    if (score <= 4) {
        return 'low';
    }
    return score <= 12 ? 'medium' : 'high';
};

/**
 * The numbers of a risk register.
 *
 * @param {Object} model a valid risk model
 * @returns {{rows: Object[], total: number|null, top: number}} rows: score, level, emv (null without probability and
 *      cost); total: the sum of the values (null without any); top: the place, from 1, of the highest score, a tie going
 *      to the greater value and then to the earlier risk
 */
export const assess = (model) => {
    const rows = model.risks.map((r) => ({score: r.p * r.i, level: levelOf(r.p * r.i),
        emv: r.prob === undefined ? null : mulDivRound(r.cost, r.prob, 100)}));
    const known = rows.filter((r) => r.emv !== null);
    const worth = (row) => (row.emv === null ? -Infinity : row.emv);
    let top = 0;
    rows.forEach((row, i) => {
        if (row.score > rows[top].score || (row.score === rows[top].score && worth(row) > worth(rows[top]))) {
            top = i;
        }
    });
    return {rows, total: known.length ? sum(known.map((r) => r.emv)) : null, top: top + 1};
};

/**
 * The risks in the cells of the matrix.
 *
 * @param {Object} model a valid risk model
 * @returns {number[][][]} cells[impact - 1][probability - 1] lists the places, from 1, of the risks
 */
export const matrix = (model) => {
    const cells = Array.from({length: 5}, () => Array.from({length: 5}, () => []));
    model.risks.forEach((r, i) => cells[r.i - 1][r.p - 1].push(i + 1));
    return cells;
};

// A duration from a to b with the most likely c: the weights go up from a to c and down from c to b.
const sample = (rng, a, c, b) => {
    if (a === b) {
        return a;
    }
    const weight = (v) => (v <= c ? (v - a + 1) * (b - c + 1) : (b - v + 1) * (c - a + 1));
    let left = rng.int(0, sum(Array.from({length: b - a + 1}, (_, k) => weight(a + k))) - 1);
    for (let v = a; v < b; v++) {
        left -= weight(v);
        if (left < 0) {
            return v;
        }
    }
    return b;
};

/**
 * Run the schedule many times, each activity with three estimates getting a duration of its own.
 *
 * @param {Object} model a valid montecarlo model (runs 1000 and seed 1 unless given)
 * @returns {{runs: number, base: number, p50: number, p80: number, p90: number, chance: number|null,
 *      histogram: {duration: number, count: number}[]}} base: the duration of the schedule with the expected
 *      durations; pNN: the least duration that NN % of the runs do not exceed; chance: the percent of the runs
 *      that end by the deadline
 */
export const simulate = (model) => {
    const runs = model.runs ?? 1000;
    const rng = createPrng(model.seed ?? 1);
    const durations = [];
    for (let run = 0; run < runs; run++) {
        const activities = model.activities.map((a) => (a.optimistic === undefined ? a
            : {...a, duration: sample(rng, a.optimistic, a.likely, a.pessimistic)}));
        durations.push(schedule(activities).duration);
    }
    durations.sort((a, b) => a - b);
    const counts = new Map();
    durations.forEach((d) => counts.set(d, (counts.get(d) || 0) + 1));
    const at = (percent) => durations[divCeil(percent * runs, 100) - 1];
    const within = model.deadline === undefined ? null : durations.filter((d) => d <= model.deadline).length;
    return {runs, base: schedule(model.activities).duration, p50: at(50), p80: at(80), p90: at(90),
        chance: within === null ? null : divRound(100 * within, runs),
        histogram: Array.from(counts, ([duration, count]) => ({duration, count}))};
};
