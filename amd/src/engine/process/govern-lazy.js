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
 * Project governance: the power and interest grid of stakeholders and the effect of change requests. Whole numbers
 * only; the PHP copy is qtype_projectlab\local\engine\process_govern. The rules are in docs/SEMANTICS.md.
 *
 * @module     filter_projectlab/engine/process/govern-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {divRound, sum} from '../fixed-lazy';

/** The part of the grid a stakeholder is in, by power (high or low) and interest. */
export const QUADRANTS = ['closely', 'satisfied', 'informed', 'monitor'];

/** Who decides about a change request. */
export const ROUTES = ['manager', 'board'];

/** The share of the baseline of the schedule and of the cost that the project manager may approve alone, unless given. */
export const TOLERANCE = 5;

/** A value above this on the scale of 1 to 10 is high, unless the exercise gives another limit. */
export const SPLIT = 5;

/**
 * @param {number} power
 * @param {number} interest
 * @param {number} [split]
 * @returns {string} one of QUADRANTS
 */
export const quadrantOf = (power, interest, split = SPLIT) => {
    if (power > split) {
        return interest > split ? 'closely' : 'satisfied';
    }
    return interest > split ? 'informed' : 'monitor';
};

/**
 * The grid of stakeholders.
 *
 * @param {Object} model a valid stakeholders model
 * @returns {{rows: {quadrant: string, product: number}[], closely: number, top: number}} closely: how many are to be managed
 *      closely; top: the place, from 1, of the greatest power times interest, a tie going to the greater power and then
 *      to the earlier stakeholder
 */
export const grid = (model) => {
    const split = model.split ?? SPLIT;
    const rows = model.people.map((p) => ({quadrant: quadrantOf(p.power, p.interest, split), product: p.power * p.interest}));
    let top = 0;
    rows.forEach((row, i) => {
        const better = row.product > rows[top].product ||
            (row.product === rows[top].product && model.people[i].power > model.people[top].power);
        if (better) {
            top = i;
        }
    });
    return {rows, closely: rows.filter((r) => r.quadrant === 'closely').length, top: top + 1};
};

/**
 * The effect of the change requests on the baseline and who decides about each.
 *
 * @param {Object} model a valid change model
 * @returns {{newdays: number, newcost: number, dayspct: number, costpct: number|null, route: string[], boards: number}}
 *      the percents are of the baseline (costpct is null for a baseline of no cost); a request is the manager's when
 *      neither its days nor its cost is above the tolerance, in percent of the baseline, else the board's
 */
export const impact = (model) => {
    const tolerance = model.tolerance ?? TOLERANCE;
    const days = sum(model.requests.map((r) => r.days));
    const cost = sum(model.requests.map((r) => r.cost));
    const route = model.requests.map((r) => (Math.abs(r.days) * 100 <= tolerance * model.base.days &&
        Math.abs(r.cost) * 100 <= tolerance * model.base.cost ? 'manager' : 'board'));
    return {newdays: model.base.days + days, newcost: model.base.cost + cost, dayspct: divRound(100 * days, model.base.days),
        costpct: model.base.cost > 0 ? divRound(100 * cost, model.base.cost) : null, route,
        boards: route.filter((r) => r === 'board').length};
};
