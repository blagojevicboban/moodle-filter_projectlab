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
 * Tests of the comparison of diagrams, the changes made by the editor and the routing of relations.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {canonName, parseMember, compare, gradeMatch, gradeErrors} from '../../amd/src/engine/uml/canon.js';
import {validate} from '../../amd/src/engine/uml/model.js';
import {PRESETS} from '../../amd/src/presets.js';
import * as ops from '../../amd/src/ui/ops.js';
import {layout} from '../../amd/src/ui/layout.js';
import {History} from '../../amd/src/ui/history.js';

const copy = (value) => JSON.parse(JSON.stringify(value));
const library = PRESETS['uml-class-library'];
const usecases = PRESETS['uml-usecase-library'];
const empty = {schema: 'projectlab-uml-v1', kind: 'class', elements: [], relations: []};

test('names ignore case, spaces and underscores but not diacritics', () => {
    assert.equal(canonName('Library_ Member'), canonName('librarymember'));
    assert.notEqual(canonName('Član'), canonName('Clan'));
    assert.deepEqual(parseMember('+ borrow(c: Copy, n: int): void'),
        {kind: 'operation', visibility: '+', name: 'borrow', type: '', params: ['copy', 'int']});
});

test('the diagram itself gets the full mark, wherever it is drawn', () => {
    [library, usecases].forEach((model) => {
        const moved = copy(model);
        moved.elements.reverse();
        moved.elements.forEach((e, i) => {
            e.x = i * 7;
            e.y = i * 3;
        });
        assert.equal(compare(model, moved).fraction, 1000);
    });
    assert.equal(compare(library, empty).fraction, 0);
});

test('synonyms count and forbidden names cost', () => {
    const answer = copy(library);
    answer.elements[0].name = 'Reader';
    assert.ok(compare(library, answer).fraction < 1000);
    assert.equal(compare(library, answer, {accept: {Member: ['Reader']}}).fraction, 1000);
    answer.elements.push({id: 'x', type: 'class', name: 'Database'});
    assert.ok(compare(library, answer, {accept: {Member: ['Reader']}, forbidden: ['database']}).fraction < 900);
});

test('direction and multiplicity belong to the ends', () => {
    const answer = copy(library);
    // The same association drawn from the other end.
    answer.relations[0] = {type: 'association', from: 'loan', to: 'member', multFrom: '0..*', multTo: '1'};
    assert.equal(compare(library, answer).fraction, 1000);
    // A composition the wrong way round.
    answer.relations[2] = {type: 'composition', from: 'copy', to: 'book', multFrom: '1..*', multTo: '1'};
    const wrong = compare(library, answer).items.filter((i) => i.wrong.length);
    assert.deepEqual(wrong.map((i) => i.wrong), [['direction']]);
});

test('completing a diagram earns only what was missing', () => {
    const start = copy(library);
    start.relations = [];
    assert.equal(gradeMatch(library, start, start).fraction, 0);
    assert.equal(gradeMatch(library, library, start).fraction, 1000);
    const one = copy(start);
    one.relations.push(library.relations[0]);
    assert.equal(gradeMatch(library, one, start).fraction, 333);
});

test('finding errors: deleting a wrong relation does not fix it', () => {
    const faulty = copy(library);
    faulty.relations[2].type = 'aggregation';
    delete faulty.relations[0].multTo;
    faulty.elements.push({id: 'x', type: 'class', name: 'Database'});
    assert.deepEqual([gradeErrors(library, faulty, faulty).fraction, gradeErrors(library, faulty, faulty).defects], [0, 3]);
    assert.equal(gradeErrors(library, faulty, library).fraction, 1000);
    const deleted = copy(faulty);
    deleted.relations.splice(2, 1);
    const result = gradeErrors(library, faulty, deleted);
    assert.deepEqual([result.fixed, result.added], [0, 0]);
});

test('the editor changes keep the diagram valid', () => {
    const model = ops.prepare(PRESETS['uml-usecase-blank']);
    const system = ops.addElement(model, 'system', 100, 0, 'System');
    const actor = ops.addElement(model, 'actor', 0, 40, 'Actor');
    const use = ops.addElement(model, 'usecase', 160, 40, 'Use case');
    assert.equal(model.elements[2].parent, system);
    assert.equal(ops.addRelation(model, 'association', actor, system), -1);
    assert.equal(ops.addRelation(model, 'association', actor, use), 0);
    // The boundary takes what is inside it along, and stops at the border.
    ops.move(model, [system], -500, 20);
    assert.deepEqual([model.elements[0].x, model.elements[2].x], [0, 60]);
    assert.equal(ops.setElement(model, use, 'name', '   '), false);
    assert.equal(ops.setRelation(model, 0, 'multTo', '5..2'), false);
    assert.equal(ops.setRelation(model, 0, 'multTo', ' 0..* '), true);
    ops.swap(model, 0);
    assert.deepEqual(model.relations[0], {type: 'association', from: use, to: actor, multFrom: '0..*'});
    assert.equal(validate(model).ok, true);
    ops.remove(model, [actor]);
    assert.deepEqual([model.elements.length, model.relations.length], [2, 0]);
});

test('a fragment can be saved and added again below the diagram', () => {
    const model = ops.prepare(library);
    const part = ops.fragment(model, ['loan', 'copy']);
    assert.deepEqual([part.elements.length, part.relations.length], [2, 1]);
    const ids = ops.merge(model, part);
    assert.equal(ids.length, 2);
    assert.equal(validate(model).ok, true);
    assert.ok(model.elements[4].y > Math.max(...library.elements.map((e) => e.y)));
    assert.equal(ops.merge(model, usecases), null);
});

test('relations go around the boxes, at right angles', () => {
    const model = {schema: 'projectlab-uml-v1', kind: 'class', elements: ['a', 'b', 'c'].map((id, i) => (
        {id, type: 'class', name: id, x: i * 300, y: 0})), relations: [
        {type: 'association', from: 'a', to: 'c'}, {type: 'association', from: 'a', to: 'c'},
        {type: 'dependency', from: 'b', to: 'b'},
    ]};
    const {boxes, lines} = layout(model);
    lines.forEach(({points}) => points.slice(1).forEach((p, i) => {
        const q = points[i];
        assert.ok(p.x === q.x || p.y === q.y);
        const middle = boxes[1];
        const through = Math.max(p.x, q.x) > middle.x && Math.min(p.x, q.x) < middle.x + middle.width &&
            Math.max(p.y, q.y) > middle.y && Math.min(p.y, q.y) < middle.y + middle.height;
        assert.ok(!through, JSON.stringify(points));
    }));
    assert.notDeepEqual(lines[0].points, lines[1].points);
});

test('undo and redo', () => {
    const history = new History({n: 0});
    history.push({n: 1});
    assert.equal(history.push({n: 1}), false);
    history.push({n: 2});
    assert.deepEqual(history.undo(), {n: 1});
    assert.deepEqual(history.redo(), {n: 2});
    history.undo();
    history.push({n: 3});
    assert.equal(history.redo(), null);
});
