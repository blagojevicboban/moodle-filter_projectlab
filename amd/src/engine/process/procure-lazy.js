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
 * Procurement: the cost of making or buying, and the weighted score of vendors. Whole numbers only; the PHP copy is
 * qtype_projectlab\local\engine\process_procure. The rules are in docs/SEMANTICS.md.
 *
 * @module     filter_projectlab/engine/process/procure-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {divCeil, sum} from '../fixed-lazy';

/**
 * The cost of both ways at the quantity, the cheaper one and the quantity from which the one with the higher fixed
 * cost is the cheaper.
 *
 * @param {Object} model a valid makebuy model
 * @returns {{make: number, buy: number, best: string, breakeven: number|null}} best is make, buy or equal; breakeven is
 *      null when the lines do not meet at a quantity of zero or more
 */
export const makeBuy = (model) => {
    const cheaper = (a, b) => {
        if (a === b) {
            return 'equal';
        }
        return a < b ? 'make' : 'buy';
    };
    const make = model.make.fixed + model.make.unit * model.quantity;
    const buy = model.buy.fixed + model.buy.unit * model.quantity;
    let num = model.make.fixed - model.buy.fixed;
    let den = model.buy.unit - model.make.unit;
    if (den < 0) {
        num = -num;
        den = -den;
    }
    return {make, buy, best: cheaper(make, buy),
        breakeven: den === 0 || num < 0 ? null : divCeil(num, den)};
};

/**
 * The weighted score of each vendor: the sum of weight times rating.
 *
 * @param {Object} model a valid vendors model
 * @returns {{totals: number[], best: number, tied: number[]}} best is the place, from 1, of the first vendor with the
 *      most points; tied lists the places of all that have that many
 */
export const rate = (model) => {
    const totals = model.vendors.map((v) => sum(model.criteria.map((c, i) => c.weight * v.scores[i])));
    const most = Math.max(...totals);
    const tied = totals.map((t, i) => (t === most ? i + 1 : 0)).filter(Boolean);
    return {totals, best: tied[0], tied};
};
