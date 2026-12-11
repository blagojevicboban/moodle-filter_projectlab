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
 * Cases of the comparison of diagrams: names, members, and many damaged copies of a few diagrams.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import * as canon from '../../amd/src/engine/uml/canon.js';
import {validate} from '../../amd/src/engine/uml/model.js';
import {createPrng} from '../../amd/src/engine/prng.js';
import {PRESETS} from '../../amd/src/presets.js';

const copy = (value) => JSON.parse(JSON.stringify(value));

export const NAMES = ['', 'Member', ' library_MEMBER ', 'Library Member', 'Član', 'ЧЛАН', 'İzdanje', 'Café',
    'ΟΔΟΣ', 'ẞ Straße', '😀 A', 'ǅ', 'a\tb\r\nc'];

export const MEMBERS = ['', 'name', '- name: String', '+name :  String = "x"', '# count : int=0', '~ id', 'RED',
    '+ borrow(c: Copy): Loan', 'borrow(Copy):Loan', '+ borrow(c: Copy, days: int) : void', 'f()', 'f( )', 'f(', 'f)(',
    'put(m: Map<String, int>, k: String): boolean', 'x(a, b)', ': int', '+ (int)', 'get(): List<Book>', '  \t- a:b:c'];

export const MULTIPLICITIES = ['', '*', '0..*', '1', '01', '1..1', '2..005', '0..1', '1..*'];

// A diagram with everything that is compared.
const SHAPES = {
    schema: 'projectlab-uml-v1',
    kind: 'class',
    meta: {accept: {Shape: ['Figure'], area: ['surface'], double: ['float']}, forbidden: ['Manager']},
    elements: [
        {id: 'shape', type: 'abstract', name: 'Shape', attrs: ['# name: String'], ops: ['+ area(): double']},
        {id: 'circle', type: 'class', name: 'Circle', attrs: ['- radius: double'], ops: ['+ area(): double']},
        {id: 'square', type: 'class', name: 'Square', attrs: ['- side: double']},
        {id: 'drawing', type: 'class', name: 'Drawing', ops: ['+ add(s: Shape, at: int)']},
        {id: 'printable', type: 'interface', name: 'Printable', ops: ['+ print()']},
        {id: 'colour', type: 'enum', name: 'Colour', attrs: ['RED', 'GREEN']},
    ],
    relations: [
        {type: 'generalization', from: 'circle', to: 'shape'},
        {type: 'generalization', from: 'square', to: 'shape'},
        {type: 'aggregation', from: 'drawing', to: 'shape', multFrom: '1', multTo: '*'},
        {type: 'realization', from: 'drawing', to: 'printable'},
        {type: 'dependency', from: 'shape', to: 'colour'},
        {type: 'association', from: 'shape', to: 'shape', multFrom: '0..1', multTo: '*'},
        {type: 'association', from: 'circle', to: 'square', multFrom: '1', multTo: '2'},
        {type: 'composition', from: 'circle', to: 'square', multTo: '1'},
    ],
};

const OLD = [PRESETS['uml-class-library'], PRESETS['uml-usecase-library'], SHAPES];

const NEWER = ['sequence', 'activity', 'component', 'deployment'].map((kind) => PRESETS[`uml-${kind}-library`]);

export const BASES = OLD.concat(NEWER);

const WORDS = ['Member', 'Reader', 'Figure', 'Manager', 'Loan', 'LOAN', 'Borrow a book', 'borrow_a_book', 'Other', 'Shape'];

const LINES = ['- name: String', '+ name: String', 'name', '- name: Text', '- surface: float', '+ area(): float',
    '+ area(): double', 'area(x: int)', '+ add(s: Figure, at: int)', 'add(Shape)', 'RED', 'BLUE', '- isbn: String'];

const TYPES = {
    'class': {elements: ['class', 'abstract', 'interface', 'enum'],
        relations: ['association', 'aggregation', 'composition', 'generalization', 'realization', 'dependency']},
    'usecase': {elements: ['actor', 'usecase'], relations: ['association', 'include', 'extend', 'generalization']},
    'sequence': {elements: ['lifeline', 'actor', 'loop', 'opt', 'alt'], relations: ['sync', 'async', 'reply', 'create']},
    'activity': {elements: ['start', 'end', 'action', 'decision', 'fork'], relations: ['flow']},
    'component': {elements: ['component', 'interface'], relations: ['association', 'realization', 'dependency']},
    'deployment': {elements: ['node', 'artifact'], relations: ['association', 'dependency']},
};

const LABELS = ['', 'borrow(isbn)', 'findCopy()', 'copy', '[valid]', 'expired', 'new', 'refusal', 'due_date'];

// One random change of a diagram, which stays valid.
const damage = (model, rng) => {
    const pick = (list) => list[rng.int(0, list.length - 1)];
    const element = model.elements.length ? pick(model.elements) : null;
    const relation = model.relations.length ? pick(model.relations) : null;
    const types = TYPES[model.kind];
    const members = () => {
        const field = pick(['attrs', 'ops']);
        element[field] = element[field] || [];
        return element[field];
    };
    const changes = [
        () => element && (element.name = pick(WORDS)),
        () => element && !['system', 'lane', 'node', 'else'].includes(element.type) && (element.type = pick(types.elements)),
        () => {
            if (element) {
                delete element.parent;
            }
        },
        () => {
            if (element && model.elements.length > 1) {
                model.elements = model.elements.filter((e) => e !== element);
                model.elements.forEach((e) => {
                    if (e.parent === element.id) {
                        delete e.parent;
                    }
                });
                model.relations = model.relations.filter((r) => r.from !== element.id && r.to !== element.id);
            }
        },
        () => model.elements.push({id: `n${model.elements.length}${rng.int(0, 999999)}`, type: pick(types.elements),
            name: pick(WORDS)}),
        () => element && model.kind === 'class' && members().push(pick(LINES)),
        () => element && model.kind === 'class' && members().splice(0, 1, pick(LINES)),
        () => element && model.kind === 'class' && members().splice(rng.int(0, 2), 1),
        () => relation && (relation.type = pick(types.relations)),
        () => relation && Object.assign(relation, {from: relation.to, to: relation.from}),
        () => relation && (relation[pick(['multFrom', 'multTo'])] = pick(MULTIPLICITIES.slice(1))),
        () => {
            if (relation) {
                delete relation[pick(['multFrom', 'multTo'])];
            }
        },
        () => relation && model.relations.splice(model.relations.indexOf(relation), 1),
        () => relation && model.relations.push(copy(relation)),
        () => element && model.relations.push({type: pick(types.relations), from: element.id, to: pick(model.elements).id}),
        () => model.elements.reverse(),
        () => model.relations.reverse(),
    ];
    // Kept apart, so that the cases of class and use case diagrams stay as they were.
    if (model.kind !== 'class' && model.kind !== 'usecase') {
        const fragments = model.elements.filter((e) => ['loop', 'opt', 'alt', 'else'].includes(e.type));
        changes.push(
            () => relation && (relation.name = pick(LABELS)),
            () => relation && fragments.length && (relation.fragment = pick(fragments).id),
            () => {
                if (relation) {
                    delete relation.fragment;
                }
            },
            () => {
                if (model.relations.length > 1) {
                    const i = rng.int(0, model.relations.length - 2);
                    [model.relations[i], model.relations[i + 1]] = [model.relations[i + 1], model.relations[i]];
                }
            }
        );
    }
    pick(changes)();
    model.elements.forEach((e) => {
        if (e.name === '' && ['action', 'lifeline', 'actor'].includes(e.type)) {
            e.name = 'Other';
        }
    });
    // A parent has to stay a container, a fragment of a message a fragment.
    const typeOf = new Map(model.elements.map((e) => [e.id, e.type]));
    const container = {usecase: 'system', activity: 'lane', deployment: 'node'}[model.kind];
    model.elements.forEach((e) => {
        const wanted = e.type === 'else' ? 'alt' : container;
        if (e.parent !== undefined && (e.type === wanted || typeOf.get(e.parent) !== wanted)) {
            delete e.parent;
        }
        if (e.w !== undefined && !['system', 'lane', 'node'].includes(e.type)) {
            delete e.w;
            delete e.h;
        }
    });
    model.relations.forEach((r) => {
        if (r.fragment !== undefined && !['loop', 'opt', 'alt', 'else'].includes(typeOf.get(r.fragment))) {
            delete r.fragment;
        }
    });
    model.relations = model.relations.filter((r) => model.elements.some((e) => e.id === r.from) &&
        model.elements.some((e) => e.id === r.to));
};

const damaged = (base, rng, count) => {
    const model = copy(base);
    delete model.meta;
    for (let i = 0; i < count; i++) {
        damage(model, rng);
    }
    if (!validate(model).ok) {
        throw new Error(`invalid case: ${JSON.stringify(model)}`);
    }
    return model;
};

// Few of these are interesting enough to keep the whole result of; the marks of the others are enough.
export const compareCases = () => {
    let rng = createPrng(20261211);
    const options = [
        {},
        {weights: {member: 0}},
        {weights: {element: 3, relation: 1, member: 2}, penalty: 1000},
        {weights: {element: 0, relation: 5}, penalty: 0},
        {accept: {Member: ['Reader'], 'Borrow a book': ['Loan'], String: ['Text']}, forbidden: ['Other']},
    ];
    const cases = [];
    for (let i = 0; i < 240 + 240; i++) {
        if (i === 240) {
            rng = createPrng(20261212);
        }
        const base = i < 240 ? i % OLD.length : OLD.length + i % NEWER.length;
        const reference = BASES[base];
        const answer = damaged(reference, rng, rng.int(0, 7));
        const start = rng.int(0, 2) ? damaged(reference, rng, rng.int(1, 5)) : null;
        const option = options[rng.int(0, options.length - 1)];
        const result = canon.compare(reference, answer, option);
        const match = canon.gradeMatch(reference, answer, start, option);
        const errors = start && canon.gradeErrors(reference, start, answer, option);
        cases.push({
            reference: base,
            answer: JSON.stringify(answer),
            start: start && JSON.stringify(start),
            options: option,
            ...(i % 12 === 0 ? {result} : {}),
            marks: [result.got, result.max, result.cost, result.net, result.fraction, match.fraction],
            keys: result.extras.map((e) => e.key),
            wrong: result.items.filter((item) => !item.present || item.wrong.length)
                .map((item) => `${item.key} ${item.present ? item.wrong.join(',') : 'absent'}`),
            errors: errors && [errors.fraction, errors.defects, errors.fixed, errors.added],
        });
    }
    return cases;
};

export const canonVectors = () => ({
    names: NAMES.map((name) => [name, canon.canonName(name)]),
    members: MEMBERS.map((line) => [line, canon.parseMember(line)]),
    multiplicities: MULTIPLICITIES.map((text) => [text, canon.canonMultiplicity(text)]),
    references: BASES.map((model) => JSON.stringify(model)),
    cases: compareCases(),
});
