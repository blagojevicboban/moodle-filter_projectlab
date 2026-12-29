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
 * Lets Node resolve Moodle-style extension-less relative imports ('./model') and '-lazy' renames used by amd/src.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
const candidates = (specifier) => {
    if (!specifier.startsWith('.')) {
        return [];
    }
    if (/\.[cm]?js$/.test(specifier)) {
        return [specifier, specifier.replace(/\.js$/, '-lazy.js')];
    }
    return [`${specifier}.js`, `${specifier}-lazy.js`];
};

/**
 * Async resolve hook.
 *
 * @param {string} specifier
 * @param {object} context
 * @param {Function} nextResolve
 * @returns {Promise<object>}
 */
export async function resolve(specifier, context, nextResolve) {
    for (const candidate of candidates(specifier)) {
        try {
            return await nextResolve(candidate, context);
        } catch {
            // Try next candidate.
        }
    }
    return nextResolve(specifier, context);
}

/**
 * The same resolution for module.registerHooks(), which calls the hooks synchronously.
 *
 * @param {string} specifier
 * @param {object} context
 * @param {Function} nextResolve
 * @returns {object}
 */
export function resolveSync(specifier, context, nextResolve) {
    for (const candidate of candidates(specifier)) {
        try {
            return nextResolve(candidate, context);
        } catch {
            // Try next candidate.
        }
    }
    return nextResolve(specifier, context);
}
