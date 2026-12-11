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
 * Ready diagrams. Version 0.1 has one, to show the format.
 *
 * @module     filter_projectlab/presets
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/** Diagrams by preset name; the title of a preset is the string preset_<name with underscores>. */
export const PRESETS = {
    'uml-class-library': {
        schema: 'projectlab-uml-v1',
        kind: 'class',
        elements: [
            {id: 'member', type: 'class', name: 'Member', x: 0, y: 0,
                attrs: ['- name: String', '- cardNumber: int'], ops: ['+ borrow(c: Copy): Loan']},
            {id: 'loan', type: 'class', name: 'Loan', x: 320, y: 0,
                attrs: ['- borrowed: Date', '- returned: Date'], ops: ['+ isOverdue(): boolean']},
            {id: 'copy', type: 'class', name: 'Copy', x: 320, y: 220, attrs: ['- inventoryNumber: int']},
            {id: 'book', type: 'class', name: 'Book', x: 0, y: 220, attrs: ['- isbn: String', '- title: String']},
        ],
        relations: [
            {type: 'association', from: 'member', to: 'loan', multFrom: '1', multTo: '0..*'},
            {type: 'association', from: 'loan', to: 'copy', multFrom: '0..*', multTo: '1'},
            {type: 'composition', from: 'book', to: 'copy', multFrom: '1', multTo: '1..*'},
        ],
    },
};

/**
 * The diagram of a preset.
 *
 * @param {string} name
 * @returns {Object|null}
 */
export const getPreset = (name) => (Object.prototype.hasOwnProperty.call(PRESETS, name) ? PRESETS[name] : null);
