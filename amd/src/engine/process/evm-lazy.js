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
 * Earned value: the indices and forecasts at the status date of a project. Whole numbers only; the PHP copy is
 * qtype_projectlab\local\engine\process_evm. The rules are in docs/SEMANTICS.md.
 *
 * @module     filter_projectlab/engine/process/evm-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {ratio, mulDivRound} from '../fixed-lazy';

/** Values that are ratios, times 1000. */
export const RATIOS = ['cpi', 'spi', 'tcpi'];

/**
 * The status date is the last period with actual values.
 *
 * @param {Object} model a valid evm model
 * @returns {number} its index
 */
export const statusOf = (model) => model.periods.filter((p) => p.ev !== undefined).length - 1;

/**
 * The numbers at the status date. A value that cannot be told (a division by zero) is null.
 *
 * @param {Object} model a valid evm model
 * @returns {Object} bac, pv, ev, ac, cv, sv, cpi, spi, eac, etc, vac, tcpi, coststatus, timestatus; the indices
 *      times 1000
 */
export const compute = (model) => {
    const {bac} = model;
    const {pv, ev, ac} = model.periods[statusOf(model)];
    const cv = ev - ac;
    const sv = ev - pv;
    let eac = null;
    if (model.method === 'atypical') {
        eac = ac + bac - ev;
    } else if (model.method === 'combined') {
        eac = ev > 0 && ac > 0 && pv > 0 ? ac + mulDivRound(mulDivRound(bac - ev, ac, ev), pv, ev) : null;
    } else {
        eac = ev > 0 ? mulDivRound(bac, ac, ev) : null;
    }
    const sign = (value, less, more) => {
        if (value === 0) {
            return 'on';
        }
        return value < 0 ? less : more;
    };
    return {
        bac, pv, ev, ac, cv, sv,
        cpi: ac > 0 ? ratio(ev, ac) : null,
        spi: pv > 0 ? ratio(ev, pv) : null,
        eac,
        etc: eac === null ? null : eac - ac,
        vac: eac === null ? null : bac - eac,
        tcpi: bac !== ac ? ratio(bac - ev, bac - ac) : null,
        coststatus: sign(cv, 'over', 'under'),
        timestatus: sign(sv, 'behind', 'ahead'),
    };
};

/**
 * The cumulative curves for a chart: planned value for every period, earned value and actual cost up to the status.
 *
 * @param {Object} model
 * @returns {{names: string[], pv: number[], ev: number[], ac: number[]}}
 */
export const curves = (model) => {
    const status = statusOf(model);
    return {
        names: model.periods.map((p) => p.name),
        pv: model.periods.map((p) => p.pv),
        ev: model.periods.slice(0, status + 1).map((p) => p.ev),
        ac: model.periods.slice(0, status + 1).map((p) => p.ac),
    };
};
