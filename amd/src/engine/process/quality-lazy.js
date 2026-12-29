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
 * The quality charts: a Pareto chart of causes and a control chart of samples. Whole numbers only. They are shown and
 * written, not marked, so there is no PHP copy. The rules are in docs/SEMANTICS.md.
 *
 * @module     filter_projectlab/engine/process/quality-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {ratio, divRound, sum} from '../fixed-lazy';

/** Share of the total, times 1000, that the vital few causes make up unless the model says otherwise. */
export const VITAL = 800;

/** The length of a run on one side of the centre that is a signal. */
export const RUN = 7;

/**
 * Causes from the largest, with the cumulative share.
 *
 * @param {Object} model a valid pareto model
 * @returns {{rows: Object[], total: number, vital: number}} rows: {name, count, share, cumulative} with the shares
 *      times 1000; vital: how many of the first rows reach the threshold (0 without any count)
 */
export const pareto = (model) => {
    const order = model.causes.map((cause, index) => ({...cause, index}))
        .sort((a, b) => b.count - a.count || a.index - b.index);
    const total = sum(order.map((c) => c.count));
    let running = 0;
    const rows = order.map((cause) => {
        running += cause.count;
        return {name: cause.name, count: cause.count, share: total ? ratio(cause.count, total) : 0,
            cumulative: total ? ratio(running, total) : 0};
    });
    const threshold = model.vital ?? VITAL;
    const at = rows.findIndex((row) => row.cumulative >= threshold);
    return {rows, total, vital: total && at >= 0 ? at + 1 : 0};
};

// The square root of a whole number, rounded down.
const root = (value) => {
    let r = Math.floor(Math.sqrt(value));
    while (r * r > value) {
        r--;
    }
    while ((r + 1) * (r + 1) <= value) {
        r++;
    }
    return r;
};

/**
 * Limits and signals of a control chart.
 *
 * @param {Object} model a valid control model
 * @returns {{center: number, sigma: number, ucl: number, lcl: number, flags: Object[], limits: number, runs: number}}
 *      flags: {index, limit, run} for each sample; limits and runs count the samples that signal
 */
export const control = (model) => {
    const {samples} = model;
    const center = model.limits?.center ?? divRound(sum(samples), samples.length);
    const sigma = model.limits?.sigma ??
        root(divRound(sum(samples.map((x) => (x - center) * (x - center))), samples.length));
    const ucl = center + 3 * sigma;
    const lcl = center - 3 * sigma;
    const flags = samples.map((x, index) => ({index, limit: x > ucl || x < lcl, run: false}));
    const side = (x) => Math.sign(x - center);
    let start = 0;
    for (let i = 1; i <= samples.length; i++) {
        if (i === samples.length || side(samples[i]) !== side(samples[start])) {
            if (side(samples[start]) !== 0 && i - start >= RUN) {
                for (let j = start; j < i; j++) {
                    flags[j].run = true;
                }
            }
            start = i;
        }
    }
    return {center, sigma, ucl, lcl, flags, limits: flags.filter((f) => f.limit).length,
        runs: flags.filter((f) => f.run).length};
};
