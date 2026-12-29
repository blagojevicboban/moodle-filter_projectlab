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
 * @module     filter_projectlab/presets-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const empty = (kind) => ({schema: 'projectlab-uml-v1', kind, elements: [], relations: []});

const plan = (kind, more) => ({schema: 'projectlab-plan-v1', kind, ...more});

const work = (id, name, parent, effort) => (parent === null ? {id, name, effort} : {id, name, parent, effort});

const cards = (kind, more) => ({schema: 'projectlab-cards-v1', kind, ...more});

const order = (texts) => cards('order', {cards: texts.map((text) => ({text}))});

const sorted = (groups) => cards('sort', {categories: Object.keys(groups),
    cards: Object.entries(groups).flatMap(([category, texts]) => texts.map((text) => ({text, category})))});

const backlog = (id, name, points, value) => ({id, name, points, value});

const column = (id, name, wip, workers) => ({id, name, wip, workers});

const task = (id, name, analysis, development, testing) => ({id, name, work: {analysis, development, testing}});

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
    'cards-waterfall': order(['Requirements analysis', 'System design', 'Implementation', 'Testing', 'Deployment',
        'Maintenance']),
    'cards-vmodel': sorted({
        'Unit testing': ['Detailed design of a module'],
        'Integration testing': ['Architecture design: how the modules work together'],
        'System testing': ['System specification: what the whole system does'],
        'Acceptance testing': ['User requirements: what the customer needs'],
    }),
    'cards-models': sorted({
        'Waterfall': ['Requirements are fixed and known, every phase is signed off before the next one'],
        'V-model': ['A medical device: every development phase needs its own planned test level'],
        'Spiral': ['A large, risky project: each round starts by analysing the risks'],
        'Iterative': ['The system is rebuilt and refined in several passes over the same features'],
        'Agile': ['Requirements change often and the customer wants working software every two weeks'],
    }),
    'cards-roles': sorted({
        'Product owner': ['Orders the backlog by value', 'Decides what the product should do'],
        'Scrum master': ['Removes obstacles of the team', 'Takes care that the process is followed'],
        'Developers': ['Estimate the effort of the items', 'Build and test the increment'],
    }),
    'cards-quality': sorted({
        'Reliability': ['The system works for a month without a failure'],
        'Usability': ['A new user borrows a book without instructions'],
        'Performance': ['A search answers in under two seconds'],
        'Security': ['Only a librarian can delete a member'],
        'Maintainability': ['A new rule of fines is added without changing other modules'],
    }),
    'cards-devops': order(['Plan', 'Code', 'Build', 'Test', 'Release', 'Deploy', 'Operate', 'Monitor']),
    'cards-retro': sorted({
        'Keep doing': ['Short daily meetings helped us find blockers early'],
        'Stop doing': ['Adding work to the sprint without removing anything'],
        'Start doing': ['Review each other\'s code before it is merged'],
    }),
    'scrum-library': {
        schema: 'projectlab-scrum-v1',
        kind: 'scrum',
        sprintDays: 5,
        sprints: 3,
        capacity: 30,
        seed: 7,
        members: [{name: 'Ana', perDay: 3}, {name: 'Boris', perDay: 3}, {name: 'Vesna', perDay: 2}],
        items: [
            backlog('US1', 'Borrow a book', 8, 80),
            backlog('US2', 'Search the catalog', 5, 50),
            backlog('US3', 'Online reservations', 13, 90),
            backlog('US4', 'Fines for late returns', 8, 40),
            backlog('US5', 'E-mail reminders', 3, 30),
            backlog('US6', 'Return a book', 5, 60),
            backlog('US7', 'Reading statistics', 8, 20),
        ],
        events: [
            {type: 'absence', sprint: 1, day: 2, days: 2, member: 'Boris'},
            {type: 'block', sprint: 1, day: 1, days: 2, item: 'US3'},
            {type: 'add', sprint: 2, day: 3, item: 'US5'},
        ],
        goal: {value: 200, must: ['US1']},
        plans: [['US1', 'US6', 'US2', 'US5']],
    },
    'kanban-library': {
        schema: 'projectlab-kanban-v1',
        kind: 'kanban',
        columns: [column('backlog', 'Backlog', 0, 0), column('analysis', 'Analysis', 2, 1),
            column('development', 'Development', 3, 2), column('testing', 'Testing', 2, 1), column('done', 'Done', 0, 0)],
        items: [
            task('T1', 'Login', 1, 3, 1),
            task('T2', 'Catalog search', 2, 5, 2),
            task('T3', 'Borrowing', 2, 6, 3),
            task('T4', 'Returning', 1, 3, 2),
            task('T5', 'Reservations', 3, 6, 3),
            task('T6', 'Reminders', 1, 2, 1),
            task('T7', 'Reports', 2, 4, 2),
            task('T8', 'Fines', 1, 4, 2),
        ],
    },
    'story-library': {
        schema: 'projectlab-doc-v1',
        kind: 'story',
        story: 'As a member of the library, I want to reserve a book online, so that I do not come for nothing.',
        criteria: 'Given a book that is on loan\nWhen the member reserves it\nThen the member is first in the queue\n' +
            'And an e-mail is sent when the book returns',
        rules: {scenarios: 1},
    },
    'story-blank': {schema: 'projectlab-doc-v1', kind: 'story', story: '', criteria: '', rules: {scenarios: 2}},
    'cards-estimating': sorted({
        'Analogous': ['The last library system took 300 hours, this one is about the same size'],
        'Parametric': ['40 screens at 12 hours a screen, the cost is the number times the rate'],
        'Bottom-up': ['Every work package is estimated by its owner and the estimates are added up'],
    }),
    'cards-quality-work': sorted({
        'Quality assurance': ['Define the review process before the project starts',
            'Audit whether the team follows the agreed process'],
        'Quality control': ['Run the tests on the finished module', 'Inspect the delivered documents for defects'],
    }),
    'cards-fishbone': sorted({
        'People': ['Nobody knows the payment service'],
        'Methods': ['There is no checklist for a release'],
        'Machines': ['The build server is slow'],
        'Materials': ['Requirements arrive as e-mails'],
        'Measurement': ['Defects are not counted'],
        'Environment': ['The test server is shared with another team'],
    }),
    'evm-library': {
        schema: 'projectlab-evm-v1',
        kind: 'evm',
        bac: 120000,
        method: 'typical',
        ask: ['cv', 'sv', 'cpi', 'spi', 'eac'],
        periods: [
            {name: 'January', pv: 20000, ev: 18000, ac: 21000},
            {name: 'February', pv: 45000, ev: 40000, ac: 52000},
            {name: 'March', pv: 75000, ev: 68000, ac: 80000},
            {name: 'April', pv: 100000},
            {name: 'May', pv: 120000},
        ],
    },
    'evm-blank': {
        schema: 'projectlab-evm-v1',
        kind: 'evm',
        bac: 100000,
        ask: ['cv', 'sv', 'cpi', 'spi', 'eac'],
        periods: [{name: 'Month 1', pv: 30000, ev: 25000, ac: 30000}, {name: 'Month 2', pv: 60000}],
    },
    'pareto-library': {
        schema: 'projectlab-quality-v1',
        kind: 'pareto',
        causes: [
            {name: 'Unclear acceptance criteria', count: 27},
            {name: 'Late requirements', count: 42},
            {name: 'Rework after review', count: 12},
            {name: 'Tool failures', count: 8},
            {name: 'Absence', count: 6},
            {name: 'Other', count: 5},
        ],
    },
    'control-library': {
        schema: 'projectlab-quality-v1',
        kind: 'control',
        samples: [12, 13, 11, 14, 12, 13, 12, 11, 13, 22, 12, 13, 14, 15, 16, 15, 16, 17, 16, 15, 13, 12],
    },
    'cards-risk-response': sorted({
        'Avoid': ['Drop the plan to build our own payment module'],
        'Mitigate': ['Pair the key developer with a second one who learns the code'],
        'Transfer': ['Buy insurance against the loss of the server room'],
        'Accept': ['A small delay of the printed manual: set aside a reserve and go on'],
    }),
    'cards-contracts': sorted({
        'Fixed price': ['The requirements are complete and stable: a copy of an existing web site'],
        'Time and materials': ['The scope is not clear and will be found out while working'],
        'Cost plus': ['Research with an unknown cost, the buyer wants to follow every expense'],
    }),
    'risk-library': {
        schema: 'projectlab-risk-v1',
        kind: 'risk',
        risks: [
            {name: 'Key developer leaves', p: 3, i: 4, prob: 30, cost: 20000},
            {name: 'Requirements change late', p: 4, i: 3, prob: 50, cost: 15000},
            {name: 'Server delivered late', p: 2, i: 2, prob: 20, cost: 4000},
            {name: 'Data migration fails', p: 2, i: 5, prob: 15, cost: 40000},
            {name: 'Test environment unavailable', p: 3, i: 2, prob: 40, cost: 3000},
            {name: 'Reader app becomes popular', p: 2, i: 3, prob: 25, cost: -12000},
        ],
    },
    'risk-blank': {
        schema: 'projectlab-risk-v1',
        kind: 'risk',
        risks: [{name: 'Risk 1', p: 3, i: 3, prob: 20, cost: 10000}, {name: 'Risk 2', p: 2, i: 4, prob: 10, cost: 30000}],
    },
    'montecarlo-library': {
        schema: 'projectlab-risk-v1',
        kind: 'montecarlo',
        runs: 1000,
        seed: 7,
        deadline: 24,
        ask: ['chance', 'p80', 'p90'],
        activities: [
            {id: 'A', name: 'Requirements', optimistic: 2, likely: 3, pessimistic: 6},
            {id: 'B', name: 'Design', optimistic: 3, likely: 4, pessimistic: 8, after: [{id: 'A'}]},
            {id: 'C', name: 'Database', optimistic: 3, likely: 5, pessimistic: 9, after: [{id: 'B'}]},
            {id: 'D', name: 'User interface', optimistic: 4, likely: 6, pessimistic: 12, after: [{id: 'B'}]},
            {id: 'E', name: 'Integration', optimistic: 2, likely: 3, pessimistic: 6, after: [{id: 'C'}, {id: 'D'}]},
            {id: 'F', name: 'Testing', optimistic: 3, likely: 4, pessimistic: 8, after: [{id: 'E'}]},
            {id: 'G', name: 'User manual', duration: 3, after: [{id: 'D'}]},
        ],
    },
    'makebuy-library': {
        schema: 'projectlab-procure-v1',
        kind: 'makebuy',
        quantity: 400,
        make: {fixed: 30000, unit: 25},
        buy: {fixed: 2000, unit: 90},
    },
    'vendors-library': {
        schema: 'projectlab-procure-v1',
        kind: 'vendors',
        criteria: [{name: 'Price', weight: 5}, {name: 'Quality', weight: 4}, {name: 'Support', weight: 3},
            {name: 'Delivery time', weight: 2}],
        vendors: [
            {name: 'Alfa', scores: [8, 6, 5, 7]},
            {name: 'Beta', scores: [5, 9, 7, 6]},
            {name: 'Gama', scores: [7, 7, 6, 4]},
        ],
    },
    'vendors-models': {
        schema: 'projectlab-procure-v1',
        kind: 'vendors',
        criteria: [{name: 'Requirements change often', weight: 5}, {name: 'Failure is dangerous', weight: 4},
            {name: 'Customer wants early releases', weight: 3}],
        vendors: [
            {name: 'Waterfall', scores: [1, 6, 1]},
            {name: 'V-model', scores: [2, 10, 1]},
            {name: 'Scrum', scores: [10, 4, 10]},
            {name: 'Spiral', scores: [7, 9, 4]},
        ],
    },
    'stakeholders-library': {
        schema: 'projectlab-govern-v1',
        kind: 'stakeholders',
        ask: ['quadrant', 'closely', 'top'],
        people: [
            {name: 'Head librarian', power: 9, interest: 8},
            {name: 'School director', power: 10, interest: 4},
            {name: 'Readers', power: 3, interest: 9},
            {name: 'IT administrator', power: 6, interest: 6},
            {name: 'Book publisher', power: 2, interest: 3},
            {name: 'Local newspaper', power: 2, interest: 5},
            {name: 'Parents association', power: 4, interest: 7},
            {name: 'Ministry inspector', power: 8, interest: 2},
        ],
    },
    'stakeholders-blank': {
        schema: 'projectlab-govern-v1',
        kind: 'stakeholders',
        people: [{name: 'Sponsor', power: 9, interest: 7}, {name: 'Users', power: 3, interest: 8}],
    },
    'change-library': {
        schema: 'projectlab-govern-v1',
        kind: 'change',
        base: {days: 120, cost: 240000},
        tolerance: 5,
        ask: ['newdays', 'newcost', 'dayspct', 'route', 'boards'],
        requests: [
            {name: 'Add a reading list page', days: 4, cost: 5000},
            {name: 'Replace the search engine', days: 15, cost: 30000},
            {name: 'Drop the mobile layout', days: -10, cost: -20000},
            {name: 'Change the logo', days: 0, cost: 1200},
        ],
    },
    'form-charter': {
        schema: 'projectlab-doc-v1',
        kind: 'form',
        rules: {terms: ['scope', 'budget', 'sponsor']},
        sections: [
            {title: 'Purpose and justification', words: 10, text: 'The school library lends books on paper cards, and the\n' +
                'lists of loans are lost every year. A web catalogue saves the time of the librarians and of the readers.'},
            {title: 'Measurable objectives', words: 10, text: 'By 30 June the catalogue lists all 6000 books.\n' +
                'By 30 September every loan is recorded in the catalogue and a reader can reserve a book online.'},
            {title: 'Scope', words: 8, text: 'The scope is the catalogue, the loans, the reservations and the user manual.'},
            {title: 'Out of scope', words: 5, text: 'Buying new books and the school web site are not part of the project.'},
            {title: 'Deliverables', words: 8, text: 'The catalogue web application, the imported list of books, the manual for\n' +
                'librarians and the training of two employees.'},
            {title: 'Milestones', words: 8, text: 'Requirements on 15 March, design on 15 April, first release on 30 June,\n' +
                'final release on 30 September.'},
            {title: 'Budget', words: 5, text: 'The budget is 240000, with a reserve of 10 percent for the risks.'},
            {title: 'Assumptions and risks', words: 8, text: 'We assume that the school provides a server.\n' +
                'The main risk is that the old lists of loans are incomplete.'},
            {title: 'Stakeholders', words: 5, text: 'The librarians, the readers, the school director and the IT administrator.'},
            {title: 'Sponsor and project manager', words: 4, text: 'The sponsor is the school director, the project\n' +
                'manager is the head librarian.'},
        ],
    },
    'form-minutes': {
        schema: 'projectlab-doc-v1',
        kind: 'form',
        rules: {terms: ['decision', 'deadline']},
        sections: [
            {title: 'Date, place and attendees', words: 6, text: 'Monday 3 March, school library. Ana, Marko and Jovana.'},
            {title: 'Agenda', words: 5, text: 'Status of the catalogue, the problem with the import and the next steps.'},
            {title: 'Decisions', words: 6, text: 'Decision: the import of the old lists is moved to the second release.'},
            {title: 'Actions with owner and deadline', words: 8, text: 'Marko writes the import script, the deadline is\n' +
                'Friday 14 March. Ana asks the director for the server.'},
            {title: 'Next meeting', words: 3, text: 'Monday 10 March at the same place.'},
        ],
    },
    'form-changerequest': {
        schema: 'projectlab-doc-v1',
        kind: 'form',
        rules: {terms: ['scope', 'schedule', 'cost']},
        sections: [
            {title: 'Description of the change', words: 8, text: 'Replace the search of the catalogue with a search engine\n' +
                'that finds the words of any form.'},
            {title: 'Reason', words: 6, text: 'The librarians could not find books when the title was typed in a different case.'},
            {title: 'Effect on the scope', words: 5, text: 'The scope grows by one module and a test of the search.'},
            {title: 'Effect on the schedule and the cost', words: 8, text: 'The schedule grows by 15 days and the cost by 30000.'},
            {title: 'Risks of the change', words: 5, text: 'The new engine may need a stronger server.'},
            {title: 'Decision and signature', words: 4},
        ],
    },
    'form-closure': {
        schema: 'projectlab-doc-v1',
        kind: 'form',
        sections: [
            {title: 'Deliverables accepted by the customer', words: 8},
            {title: 'Goals reached and not reached', words: 8},
            {title: 'Planned and real schedule and cost', words: 8},
            {title: 'Open issues and who takes them over', words: 6},
            {title: 'Lessons learned', words: 10},
            {title: 'Release of the team and the resources', words: 5},
        ],
    },
    'form-spec': {
        schema: 'projectlab-doc-v1',
        kind: 'form',
        sections: [
            {title: 'Purpose of the system', words: 8},
            {title: 'Users and their roles', words: 8},
            {title: 'Functional requirements', words: 15},
            {title: 'Non-functional requirements', words: 10},
            {title: 'Constraints and assumptions', words: 8},
            {title: 'Acceptance criteria', words: 10},
        ],
    },
    'form-testplan': {
        schema: 'projectlab-doc-v1',
        kind: 'form',
        sections: [
            {title: 'What is tested', words: 8},
            {title: 'What is not tested', words: 5},
            {title: 'Kinds of tests and who runs them', words: 10},
            {title: 'Test environment and data', words: 8},
            {title: 'Entry and exit criteria', words: 8},
            {title: 'Schedule of the tests', words: 5},
        ],
    },
    'form-testreport': {
        schema: 'projectlab-doc-v1',
        kind: 'form',
        sections: [
            {title: 'Tests run, passed and failed', words: 8},
            {title: 'Defects found and their severity', words: 8},
            {title: 'Defects still open', words: 5},
            {title: 'Does the system meet the exit criteria', words: 8},
            {title: 'Recommendation', words: 5},
        ],
    },
    'form-projectbrief': {
        schema: 'projectlab-doc-v1',
        kind: 'form',
        rules: {terms: ['requirements', 'testing', 'priority']},
        sections: [
            {title: 'Introduction', words: 6},
            {title: 'Problem description', words: 8},
            {title: 'User categories', words: 6},
            {title: 'Product description', words: 8},
            {title: 'Functional requirements', words: 12},
            {title: 'Assumptions and constraints', words: 8},
            {title: 'Quality and testing', words: 8},
            {title: 'Non-functional requirements and technology', words: 8},
            {title: 'Additional documentation', words: 6},
            {title: 'Work plan and priorities', words: 8},
        ],
    },
    'form-pmp': {
        schema: 'projectlab-doc-v1',
        kind: 'form',
        rules: {terms: ['baseline', 'change', 'risk']},
        sections: [
            {title: 'Scope baseline', words: 8},
            {title: 'Schedule and cost baseline', words: 8},
            {title: 'Quality management plan', words: 8},
            {title: 'Risk and communication plan', words: 8},
            {title: 'Change control procedure', words: 8},
        ],
    },
    'form-procurement': {
        schema: 'projectlab-doc-v1',
        kind: 'form',
        rules: {terms: ['contract', 'vendor', 'criteria']},
        sections: [
            {title: 'Items to procure', words: 8},
            {title: 'Make or buy rationale', words: 8},
            {title: 'Contract type and payment terms', words: 8},
            {title: 'Vendor selection criteria', words: 8},
            {title: 'Delivery schedule and acceptance', words: 8},
        ],
    },
    'form-qualityplan': {
        schema: 'projectlab-doc-v1',
        kind: 'form',
        rules: {terms: ['prevention', 'defect', 'checklist']},
        sections: [
            {title: 'Quality standards and metrics', words: 8},
            {title: 'Cost of quality: prevention and appraisal', words: 8},
            {title: 'Cost of quality: internal and external failures', words: 8},
            {title: 'Quality checklist and inspections', words: 8},
        ],
    },
    'cards-iso-constraints': sorted({
        'Quality standards': [
            'ISO/IEC 25010 defines reliability, security and maintainability',
            'ISO 9001 specifies a quality management system',
        ],
        'Project constraints': [
            'Shortening the deadline raises cost or reduces scope',
            'Available budget, people and equipment limit the solution',
        ],
        'Versioning and inspection': [
            'Semantic versioning uses MAJOR.MINOR.PATCH numbers',
            'Formal inspection catches defects in design before coding',
            'Release lifecycle moves from alpha and beta to RC and release',
        ],
    }),
    'cards-project-ops': sorted({
        'Project': [
            'Developing a new school e-library web application',
            'Migrating the student database to a new server before September',
            'Temporary effort with a clear end date and unique deliverable',
        ],
        'Operation': [
            'Daily backup of the production database every midnight',
            'Issuing library cards to students every workday',
            'Ongoing repetitive work that keeps the service running',
        ],
    }),
    'cards-org-types': sorted({
        'Functional': [
            'Staff report to department heads and the project manager has low authority',
            'Specialists are grouped by discipline such as backend or testing',
        ],
        'Matrix': [
            'Team members report to both a functional manager and a project manager',
            'Authority is shared between department and project leads',
        ],
        'Projectized': [
            'The team works full time for one project under the project manager',
            'The project manager controls the budget and resources directly',
        ],
    }),
    'cards-raci': sorted({
        'Responsible': ['Writes the module code and unit tests'],
        'Accountable': ['Signs off the final release and owns the outcome'],
        'Consulted': ['Reviews the database schema and gives expert advice'],
        'Informed': ['Receives the weekly status report on progress'],
    }),
    'cards-itto': sorted({
        'Inputs': [
            'Project charter and business case',
            'Stakeholder register and approved scope baseline',
        ],
        'Tools and techniques': [
            'Decomposition into a work breakdown structure',
            'Expert judgment and facilitated workshops',
        ],
        'Outputs': [
            'Project management plan and WBS dictionary',
            'Approved change requests and final closure report',
        ],
    }),
    'uml-class-solid': {
        schema: 'projectlab-uml-v1',
        kind: 'class',
        elements: [
            {id: 'repo', type: 'interface', name: 'IBookRepository', x: 0, y: 0,
                ops: ['+ findById(id: int): Book', '+ save(b: Book): void']},
            {id: 'sqlrepo', type: 'class', name: 'SqlBookRepository', x: 0, y: 220,
                attrs: ['- connStr: String'], ops: ['+ findById(id: int): Book', '+ save(b: Book): void']},
            {id: 'service', type: 'class', name: 'BookService', x: 360, y: 0,
                attrs: ['- repo: IBookRepository'], ops: ['+ borrow(id: int): void']},
            {id: 'book', type: 'class', name: 'Book', x: 360, y: 220,
                attrs: ['- id: int', '- title: String']},
        ],
        relations: [
            {type: 'realization', from: 'sqlrepo', to: 'repo'},
            {type: 'association', from: 'service', to: 'repo', multFrom: '1', multTo: '1'},
            {type: 'dependency', from: 'service', to: 'book'},
        ],
    },
    'uml-class-patterns': {
        schema: 'projectlab-uml-v1',
        kind: 'class',
        elements: [
            {id: 'cfg', type: 'class', name: 'AppConfig', x: 0, y: 0,
                attrs: ['- instance: AppConfig'], ops: ['+ getInstance(): AppConfig']},
            {id: 'factory', type: 'class', name: 'PaymentFactory', x: 340, y: 0,
                ops: ['+ create(kind: String): IPayment']},
            {id: 'pay', type: 'interface', name: 'IPayment', x: 340, y: 220,
                ops: ['+ charge(amount: int): boolean']},
            {id: 'card', type: 'class', name: 'CardPayment', x: 0, y: 220,
                ops: ['+ charge(amount: int): boolean']},
        ],
        relations: [
            {type: 'dependency', from: 'factory', to: 'pay'},
            {type: 'realization', from: 'card', to: 'pay'},
            {type: 'dependency', from: 'factory', to: 'cfg'},
        ],
    },
    'uml-component-microservices': {
        schema: 'projectlab-uml-v1',
        kind: 'component',
        elements: [
            {id: 'web', type: 'component', name: 'WebClient', x: 0, y: 0},
            {id: 'gw', type: 'component', name: 'ApiGateway', x: 260, y: 0},
            {id: 'orders', type: 'component', name: 'OrderService', x: 540, y: 0},
            {id: 'menu', type: 'component', name: 'MenuService', x: 540, y: 200},
            {id: 'broker', type: 'component', name: 'MessageBroker', x: 260, y: 200},
            {id: 'odb', type: 'component', name: 'OrderDB', x: 820, y: 0},
            {id: 'mdb', type: 'component', name: 'MenuDB', x: 820, y: 200},
        ],
        relations: [
            {type: 'dependency', from: 'web', to: 'gw', name: 'HTTPS'},
            {type: 'dependency', from: 'gw', to: 'orders', name: 'REST'},
            {type: 'dependency', from: 'gw', to: 'menu', name: 'REST'},
            {type: 'dependency', from: 'orders', to: 'broker', name: 'AMQP'},
            {type: 'dependency', from: 'orders', to: 'odb', name: 'SQL'},
            {type: 'dependency', from: 'menu', to: 'mdb', name: 'SQL'},
        ],
    },
    'uml-deployment-microservices': {
        schema: 'projectlab-uml-v1',
        kind: 'deployment',
        elements: [
            {id: 'proxy', type: 'node', name: 'Proxy container', x: 0, y: 0, w: 220, h: 160},
            {id: 'nginx', type: 'artifact', name: 'nginx.conf', parent: 'proxy', x: 20, y: 60},
            {id: 'app', type: 'node', name: 'API container', x: 280, y: 0, w: 220, h: 160},
            {id: 'nodeapp', type: 'artifact', name: 'server.js', parent: 'app', x: 300, y: 60},
            {id: 'db', type: 'node', name: 'Database container', x: 560, y: 0, w: 220, h: 160},
            {id: 'sqldb', type: 'artifact', name: 'orders.db', parent: 'db', x: 580, y: 60},
        ],
        relations: [
            {type: 'association', from: 'proxy', to: 'app', name: 'HTTP'},
            {type: 'association', from: 'app', to: 'db', name: 'TCP'},
        ],
    },
    'uml-activity-userflow': {
        schema: 'projectlab-uml-v1',
        kind: 'activity',
        elements: [
            {id: 'user', type: 'lane', name: 'User', x: 0, y: 0, w: 260, h: 520},
            {id: 'app', type: 'lane', name: 'FitApp', x: 260, y: 0, w: 520, h: 520},
            {id: 'start', type: 'start', name: '', parent: 'user', x: 116, y: 40},
            {id: 'enter', type: 'action', name: 'Enter workout', parent: 'user', x: 60, y: 100},
            {id: 'validate', type: 'action', name: 'Validate input', parent: 'app', x: 320, y: 100},
            {id: 'ok', type: 'decision', name: '', parent: 'app', x: 368, y: 190},
            {id: 'save', type: 'action', name: 'Save and update chart', parent: 'app', x: 300, y: 300},
            {id: 'err', type: 'action', name: 'Show error message', parent: 'app', x: 560, y: 200},
            {id: 'merge', type: 'decision', name: '', parent: 'app', x: 368, y: 390},
            {id: 'end', type: 'end', name: '', parent: 'app', x: 376, y: 470},
        ],
        relations: [
            {type: 'flow', from: 'start', to: 'enter'},
            {type: 'flow', from: 'enter', to: 'validate'},
            {type: 'flow', from: 'validate', to: 'ok'},
            {type: 'flow', from: 'ok', to: 'save', name: 'valid'},
            {type: 'flow', from: 'ok', to: 'err', name: 'invalid'},
            {type: 'flow', from: 'save', to: 'merge'},
            {type: 'flow', from: 'err', to: 'merge'},
            {type: 'flow', from: 'merge', to: 'end'},
        ],
    },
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
