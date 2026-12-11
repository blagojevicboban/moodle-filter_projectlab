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
 * Ready diagrams: two finished examples and two empty canvases to draw on.
 *
 * @module     filter_projectlab/presets
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const empty = (kind) => ({schema: 'projectlab-uml-v1', kind, elements: [], relations: []});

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
    'uml-usecase-library': {
        schema: 'projectlab-uml-v1',
        kind: 'usecase',
        elements: [
            {id: 'system', type: 'system', name: 'Library', x: 200, y: 0, w: 480, h: 380},
            {id: 'member', type: 'actor', name: 'Member', x: 40, y: 80},
            {id: 'librarian', type: 'actor', name: 'Librarian', x: 740, y: 160},
            {id: 'search', type: 'usecase', name: 'Search books', parent: 'system', x: 240, y: 60},
            {id: 'borrow', type: 'usecase', name: 'Borrow a book', parent: 'system', x: 240, y: 180},
            {id: 'check', type: 'usecase', name: 'Check membership', parent: 'system', x: 480, y: 180},
            {id: 'fine', type: 'usecase', name: 'Pay a fine', parent: 'system', x: 240, y: 300},
        ],
        relations: [
            {type: 'association', from: 'member', to: 'search'},
            {type: 'association', from: 'member', to: 'borrow'},
            {type: 'association', from: 'librarian', to: 'check'},
            {type: 'include', from: 'borrow', to: 'check'},
            {type: 'extend', from: 'fine', to: 'borrow'},
        ],
    },
    'uml-class-blank': empty('class'),
    'uml-usecase-blank': empty('usecase'),
};

/**
 * The diagram of a preset.
 *
 * @param {string} name
 * @returns {Object|null}
 */
export const getPreset = (name) => (Object.prototype.hasOwnProperty.call(PRESETS, name) ? PRESETS[name] : null);
