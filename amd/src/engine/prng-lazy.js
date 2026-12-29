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
 * Seeded random numbers (xorshift32), the only source of randomness in ProjectLab.
 *
 * The PHP copy is qtype_projectlab\local\engine\prng; both give the same sequence for the same seed.
 *
 * @module     filter_projectlab/engine/prng-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/* eslint-disable no-bitwise */

/** The state used for seed 0, which xorshift cannot leave. */
const ZERO_SEED = 0x9E3779B9;

/** How many values next() can give: 1 .. 2^32 - 1. */
const SPAN = 4294967295;

/**
 * A generator for a seed.
 *
 * @param {number} seed an integer; its low 32 bits are used
 * @returns {{next: function(): number, int: function(number, number): number, shuffle: function(Array): Array}}
 */
export const createPrng = (seed) => {
    let state = (seed >>> 0) || ZERO_SEED;

    /** @returns {number} the next value, 1 .. 2^32 - 1 */
    const next = () => {
        state = (state ^ (state << 13)) >>> 0;
        state = (state ^ (state >>> 17)) >>> 0;
        state = (state ^ (state << 5)) >>> 0;
        return state;
    };

    /**
     * An integer from min to max, each with the same probability.
     *
     * @param {number} min
     * @param {number} max at most 2^32 - 2 above min
     * @returns {number}
     */
    const int = (min, max) => {
        const range = max - min + 1;
        if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max) || range < 1 || range > SPAN) {
            throw new RangeError('bad_range');
        }
        const limit = SPAN - (SPAN % range);
        let value = next() - 1;
        while (value >= limit) {
            value = next() - 1;
        }
        return min + (value % range);
    };

    /**
     * A shuffled copy (Fisher-Yates, from the end).
     *
     * @param {Array} items
     * @returns {Array}
     */
    const shuffle = (items) => {
        const copy = items.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = int(0, i);
            const item = copy[i];
            copy[i] = copy[j];
            copy[j] = item;
        }
        return copy;
    };

    return {next, int, shuffle};
};
