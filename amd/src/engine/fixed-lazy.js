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
 * Integer and fixed-point helpers: every ProjectLab calculation gives the same result here and in PHP.
 *
 * All values are safe integers. Ratios and percentages are stored times 1000 (1000 = 1.000 = 100 %), money in the
 * smallest unit. Rounding is to the nearest integer, a half goes up (towards positive infinity). A result outside the
 * safe integer range throws a RangeError. The rules are in docs/SEMANTICS.md; the PHP copy is
 * qtype_projectlab\local\engine\fixed.
 *
 * @module     filter_projectlab/engine/fixed-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/** Fixed-point scale of ratios and percentages. */
export const SCALE = 1000;

/** The largest integer both sides work with (2^53 - 1). */
export const MAX_SAFE = 9007199254740991;

/**
 * Check that a value is a safe integer.
 *
 * @param {number} value
 * @returns {number} the value, with -0 turned into 0
 */
export const checkInt = (value) => {
    if (!Number.isSafeInteger(value)) {
        throw new RangeError('not_safe_integer');
    }
    return value + 0;
};

/**
 * Quotient rounded down and the remainder (0 <= rest < |den|).
 *
 * @param {number} num
 * @param {number} den not zero
 * @returns {{quotient: number, rest: number, divisor: number}}
 */
const split = (num, den) => {
    checkInt(num);
    checkInt(den);
    if (den === 0) {
        throw new RangeError('division_by_zero');
    }
    const top = den < 0 ? 0 - num : num;
    const divisor = Math.abs(den);
    let rest = top % divisor;
    let quotient = (top - rest) / divisor;
    if (rest < 0) {
        rest += divisor;
        quotient -= 1;
    }
    return {quotient: quotient + 0, rest: rest + 0, divisor};
};

/**
 * Division rounded down.
 *
 * @param {number} num
 * @param {number} den
 * @returns {number}
 */
export const divFloor = (num, den) => split(num, den).quotient;

/**
 * Division rounded up.
 *
 * @param {number} num
 * @param {number} den
 * @returns {number}
 */
export const divCeil = (num, den) => {
    const {quotient, rest} = split(num, den);
    return rest === 0 ? quotient : quotient + 1;
};

/**
 * Division rounded to the nearest integer, a half goes up.
 *
 * @param {number} num
 * @param {number} den
 * @returns {number}
 */
export const divRound = (num, den) => {
    const {quotient, rest, divisor} = split(num, den);
    return rest >= divisor - rest ? quotient + 1 : quotient;
};

/**
 * The product of a and b divided by den, rounded like divRound. The product must be a safe integer.
 *
 * @param {number} a
 * @param {number} b
 * @param {number} den
 * @returns {number}
 */
export const mulDivRound = (a, b, den) => divRound(checkInt(checkInt(a) * checkInt(b)), den);

/**
 * The ratio of num to den in fixed point (times 1000).
 *
 * @param {number} num
 * @param {number} den
 * @returns {number}
 */
export const ratio = (num, den) => mulDivRound(num, SCALE, den);

/**
 * A value times a fixed-point ratio.
 *
 * @param {number} value
 * @param {number} fixedRatio ratio times 1000
 * @returns {number}
 */
export const applyRatio = (value, fixedRatio) => mulDivRound(value, fixedRatio, SCALE);

/**
 * The sum of safe integers.
 *
 * @param {number[]} values
 * @returns {number}
 */
export const sum = (values) => values.reduce((total, value) => checkInt(total + checkInt(value)), 0);

/**
 * Read a decimal number typed with a point or a comma into an integer with a fixed number of decimals.
 *
 * @param {string} text such as "-12,5"
 * @param {number} decimals 0 to 6
 * @returns {number|null} null when the text is not such a number, has more decimals or is too large
 */
export const parseFixed = (text, decimals) => {
    const match = /^[ \t\r\n]*(-?)([0-9]{1,15})(?:[.,]([0-9]+))?[ \t\r\n]*$/.exec(String(text));
    if (!match || (match[3] || '').length > decimals) {
        return null;
    }
    const value = Number(match[2] + (match[3] || '').padEnd(decimals, '0'));
    if (!Number.isSafeInteger(value)) {
        return null;
    }
    return match[1] === '-' ? 0 - value : value;
};

/**
 * Write an integer with a fixed number of decimals.
 *
 * @param {number} value
 * @param {number} decimals 0 to 6
 * @param {string} separator decimal separator
 * @returns {string}
 */
export const formatFixed = (value, decimals, separator = '.') => {
    checkInt(value);
    const digits = String(Math.abs(value)).padStart(decimals + 1, '0');
    const whole = digits.slice(0, digits.length - decimals);
    const fraction = digits.slice(digits.length - decimals);
    return (value < 0 ? '-' : '') + whole + (decimals ? separator + fraction : '');
};
