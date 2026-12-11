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
 * Ready diagrams and plans: a finished example and an empty one of every kind.
 *
 * @module     filter_projectlab/presets
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const empty = (kind) => ({schema: 'projectlab-uml-v1', kind, elements: [], relations: []});

const plan = (kind, more) => ({schema: 'projectlab-plan-v1', kind, ...more});

const work = (id, name, parent, effort) => (parent === null ? {id, name, effort} : {id, name, parent, effort});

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
    'uml-sequence-library': {
        schema: 'projectlab-uml-v1',
        kind: 'sequence',
        elements: [
            {id: 'member', type: 'actor', name: 'Member', x: 0, y: 0},
            {id: 'desk', type: 'lifeline', name: 'Desk', x: 200, y: 0},
            {id: 'catalog', type: 'lifeline', name: 'Catalog', x: 420, y: 0},
            {id: 'loan', type: 'lifeline', name: 'Loan', x: 640, y: 0},
            {id: 'alt', type: 'alt', name: 'available'},
            {id: 'else', type: 'else', name: 'not available', parent: 'alt'},
        ],
        relations: [
            {type: 'sync', from: 'member', to: 'desk', name: 'borrow(isbn)'},
            {type: 'sync', from: 'desk', to: 'catalog', name: 'findCopy(isbn)'},
            {type: 'reply', from: 'catalog', to: 'desk', name: 'copy'},
            {type: 'create', from: 'desk', to: 'loan', name: 'new', fragment: 'alt'},
            {type: 'reply', from: 'desk', to: 'member', name: 'due date', fragment: 'alt'},
            {type: 'reply', from: 'desk', to: 'member', name: 'refusal', fragment: 'else'},
        ],
    },
    'uml-activity-library': {
        schema: 'projectlab-uml-v1',
        kind: 'activity',
        elements: [
            {id: 'member', type: 'lane', name: 'Member', x: 0, y: 0, w: 260, h: 520},
            {id: 'librarian', type: 'lane', name: 'Librarian', x: 260, y: 0, w: 520, h: 520},
            {id: 'start', type: 'start', name: '', parent: 'member', x: 116, y: 40},
            {id: 'bring', type: 'action', name: 'Bring the book', parent: 'member', x: 60, y: 100},
            {id: 'check', type: 'action', name: 'Check the card', parent: 'librarian', x: 320, y: 100},
            {id: 'valid', type: 'decision', name: '', parent: 'librarian', x: 368, y: 190},
            {id: 'record', type: 'action', name: 'Record the loan', parent: 'librarian', x: 320, y: 300},
            {id: 'refuse', type: 'action', name: 'Refuse the loan', parent: 'librarian', x: 580, y: 200},
            {id: 'merge', type: 'decision', name: '', parent: 'librarian', x: 368, y: 380},
            {id: 'end', type: 'end', name: '', parent: 'librarian', x: 376, y: 470},
        ],
        relations: [
            {type: 'flow', from: 'start', to: 'bring'},
            {type: 'flow', from: 'bring', to: 'check'},
            {type: 'flow', from: 'check', to: 'valid'},
            {type: 'flow', from: 'valid', to: 'record', name: 'valid'},
            {type: 'flow', from: 'valid', to: 'refuse', name: 'expired'},
            {type: 'flow', from: 'record', to: 'merge'},
            {type: 'flow', from: 'refuse', to: 'merge'},
            {type: 'flow', from: 'merge', to: 'end'},
        ],
    },
    'uml-component-library': {
        schema: 'projectlab-uml-v1',
        kind: 'component',
        elements: [
            {id: 'web', type: 'component', name: 'Web client', x: 0, y: 40},
            {id: 'loans', type: 'interface', name: 'Loans', x: 280, y: 40},
            {id: 'service', type: 'component', name: 'Library service', x: 480, y: 40},
            {id: 'database', type: 'component', name: 'Database', x: 480, y: 220},
        ],
        relations: [
            {type: 'dependency', from: 'web', to: 'loans'},
            {type: 'realization', from: 'service', to: 'loans'},
            {type: 'dependency', from: 'service', to: 'database'},
        ],
    },
    'uml-deployment-library': {
        schema: 'projectlab-uml-v1',
        kind: 'deployment',
        elements: [
            {id: 'pc', type: 'node', name: 'Student PC', x: 0, y: 0, w: 220, h: 160},
            {id: 'server', type: 'node', name: 'Web server', x: 320, y: 0, w: 220, h: 160},
            {id: 'data', type: 'node', name: 'Database server', x: 640, y: 0, w: 220, h: 160},
            {id: 'browser', type: 'artifact', name: 'Browser', parent: 'pc', x: 40, y: 60},
            {id: 'war', type: 'artifact', name: 'library.war', parent: 'server', x: 360, y: 60},
            {id: 'db', type: 'artifact', name: 'library.db', parent: 'data', x: 680, y: 60},
        ],
        relations: [
            {type: 'association', from: 'pc', to: 'server', name: 'HTTPS'},
            {type: 'association', from: 'server', to: 'data', name: 'TCP'},
        ],
    },
    'wbs-library': plan('wbs', {
        items: [
            work('p', 'Library system', null, 44),
            work('analysis', 'Analysis', 'p', 8),
            work('interviews', 'Interviews', 'analysis', 3),
            work('spec', 'Specification', 'analysis', 5),
            work('design', 'Design', 'p', 10),
            work('database', 'Database model', 'design', 4),
            work('screens', 'Screens', 'design', 6),
            work('build', 'Development', 'p', 18),
            work('catalog', 'Catalog', 'build', 8),
            work('loans', 'Loans', 'build', 10),
            work('testing', 'Testing', 'p', 8),
            work('testplan', 'Test plan', 'testing', 2),
            work('tests', 'Tests', 'testing', 6),
        ],
    }),
    'schedule-library': plan('schedule', {
        calendar: {start: '2026-03-02', workdays: [1, 2, 3, 4, 5]},
        activities: [
            {id: 'A', name: 'Requirements', duration: 3, who: ['Ana']},
            {id: 'B', name: 'Design', duration: 4, after: [{id: 'A'}], who: ['Ana']},
            {id: 'C', name: 'Database', duration: 5, after: [{id: 'B'}], who: ['Boris']},
            {id: 'D', name: 'User interface', duration: 6, after: [{id: 'B'}], who: ['Vesna']},
            {id: 'E', name: 'Integration', duration: 3, after: [{id: 'C'}, {id: 'D'}], who: ['Boris']},
            {id: 'F', name: 'Testing', duration: 4, after: [{id: 'E'}], who: ['Ana']},
            {id: 'G', name: 'User manual', duration: 3, after: [{id: 'D'}], who: ['Vesna']},
        ],
    }),
    'wbs-blank': plan('wbs', {items: []}),
    'schedule-blank': plan('schedule', {activities: []}),
    'uml-class-blank': empty('class'),
    'uml-usecase-blank': empty('usecase'),
    'uml-sequence-blank': empty('sequence'),
    'uml-activity-blank': empty('activity'),
    'uml-component-blank': empty('component'),
    'uml-deployment-blank': empty('deployment'),
};

/**
 * The diagram of a preset.
 *
 * @param {string} name
 * @returns {Object|null}
 */
export const getPreset = (name) => (Object.prototype.hasOwnProperty.call(PRESETS, name) ? PRESETS[name] : null);
