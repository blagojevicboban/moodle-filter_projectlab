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
 * Thin entrypoint for the ProjectLab viewer: loads the full viewer lazily only on pages that use ProjectLab.
 *
 * @module     filter_projectlab/viewer
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/**
 * Draw a diagram, read only, as an embed does.
 *
 * @param {HTMLElement} host emptied and filled
 * @param {Object} model a valid diagram
 * @param {string} label accessible name
 * @returns {Promise<void>}
 */
export const draw = async(host, model, label) => {
    const mod = await import('filter_projectlab/viewer-lazy');
    return mod.draw(host, model, label);
};

/**
 * Show every embed of the page that is not shown yet.
 *
 * @param {Object|null} team contextid, groups, userid, canwork, canview for the team projects of the page
 * @param {Object|null} work contextid, share, view, broadcast, follow for the class view and follow the teacher
 * @param {Object|null} [tutor] Lab Tutor config (local_labtutor), null when off
 * @returns {Promise<void>}
 */
export const init = async(team = null, work = null, tutor = null) => {
    if (!document.querySelector('[data-projectlab]:not([data-projectlab-ready])')) {
        return;
    }
    const mod = await import('filter_projectlab/viewer-lazy');
    mod.init(team, work, tutor);
};
