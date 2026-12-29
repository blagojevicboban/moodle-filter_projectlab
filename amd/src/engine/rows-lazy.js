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
 * The rows of a plan or process exercise for the task "find the errors": every object of every list of the exercise.
 * The rule of the row id is the same as in qtype_projectlab\local\engine\find_rows (PHP): `property:id`, or
 * `property:#index` when the object has no id or the id is not unique.
 *
 * @module     filter_projectlab/engine/rows-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const SKIP = ['schema', 'kind', 'meta'];

// Properties that name an object best, in this order.
const NAMES = ['name', 'title', 'label', 'text', 'summary', 'id'];

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * A short text that tells the student which object a row is.
 *
 * @param {Object} item
 * @param {number} index
 * @return {string}
 */
const describe = (item, index) => {
    for (const name of NAMES) {
        const value = item[name];
        if (typeof value === 'string' && value.trim() !== '' || typeof value === 'number') {
            return String(value).trim().slice(0, 80);
        }
    }
    return '#' + (index + 1);
};

/**
 * The rows of an exercise.
 *
 * @param {Object} model the exercise
 * @return {{id: string, property: string, label: string, item: Object}[]}
 */
export const rows = (model) => {
    const result = [];
    for (const [property, list] of Object.entries(model ?? {})) {
        if (SKIP.includes(property) || !Array.isArray(list) || list.length === 0) {
            continue;
        }
        const ids = list.map((item) => isObject(item) && item.id !== undefined && item.id !== null
            && ['string', 'number', 'boolean'].includes(typeof item.id) ? String(item.id) : null);
        list.forEach((item, index) => {
            if (!isObject(item)) {
                return;
            }
            const id = ids[index];
            const unique = id !== null && ids.filter((other) => other === id).length === 1;
            result.push({id: `${property}:${unique ? id : '#' + index}`, property, label: describe(item, index), item});
        });
    }
    return result;
};
