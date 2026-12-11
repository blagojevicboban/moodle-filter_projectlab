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
 * Tests of plans: the critical path, resources, estimates, the calendar and the three checks.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseLinks, formatLinks, validate} from '../../amd/src/engine/plan/model.js';
import {schedule, load, pert, pathDeviation, workDates} from '../../amd/src/engine/plan/cpm.js';
import {gradeWbs, gradeCpm, gradeGantt, COLUMNS} from '../../amd/src/engine/plan/check.js';
import {PRESETS} from '../../amd/src/presets.js';
import {planVectors, crashable} from '../fixtures/plan-cases.mjs';

const copy = (value) => JSON.parse(JSON.stringify(value));
const library = PRESETS['schedule-library'];

test('the critical path of the library project', () => {
    const {duration, rows, critical} = schedule(library.activities);
    assert.equal(duration, 20);
    assert.deepEqual(critical, ['A', 'B', 'D', 'E', 'F']);
    assert.deepEqual([rows.C.es, rows.C.ef, rows.C.ls, rows.C.lf, rows.C.float, rows.C.free], [7, 12, 8, 13, 1, 1]);
    assert.equal(rows.G.float, 4);
});

test('all four dependencies and lags', () => {
    const at = (type, lag) => {
        const {rows} = schedule([{id: 'A', duration: 4}, {id: 'B', duration: 2, after: [{id: 'A', type, lag}]}]);
        return rows.B.es;
    };
    assert.deepEqual([at('FS', 1), at('SS', 1), at('FF', 1), at('SF', 5)], [5, 1, 3, 3]);
    assert.equal(at('FS', -10), 0);
    assert.throws(() => schedule([{id: 'A', duration: 1, after: [{id: 'A'}]}]), /cycle/);
});

test('predecessors as text', () => {
    const links = parseLinks('A, B ss+2; C:FF-1');
    assert.deepEqual(links, [{id: 'A'}, {id: 'B', type: 'SS', lag: 2}, {id: 'C', type: 'FF', lag: -1}]);
    assert.equal(formatLinks(links), 'A, B SS+2, C FF-1');
    assert.equal(parseLinks('A B'), null);
});

test('overloaded resources, estimates and the calendar', () => {
    const over = load(crashable()).find((r) => r.name === 'Boris');
    assert.deepEqual(over.over, [13, 14, 15]);
    assert.deepEqual(pert({optimistic: 2, likely: 4, pessimistic: 12}), {expected: 5000, deviation: 1667});
    assert.equal(pathDeviation([{id: 'A', optimistic: 0, likely: 1, pessimistic: 6},
        {id: 'B', optimistic: 0, likely: 1, pessimistic: 8}], ['A', 'B']), 1666);
    assert.deepEqual(workDates({start: '2026-03-06', holidays: ['2026-03-09']}, 3),
        ['2026-03-06', '2026-03-10', '2026-03-11']);
});

test('the correct answers get the full mark', () => {
    const wbs = PRESETS['wbs-library'];
    assert.deepEqual(validate(wbs).errors, []);
    assert.equal(gradeWbs(wbs, copy(wbs), null).fraction, 1000);
    assert.equal(gradeWbs(wbs, PRESETS['wbs-blank'], null).fraction, 0);
    const result = schedule(library.activities);
    const answer = {duration: result.duration, rows: result.rows};
    assert.equal(gradeCpm(library, answer, COLUMNS).fraction, 1000);
    assert.equal(gradeCpm(library, {}, COLUMNS).fraction, 0);
});

test('a target is met by shortening and delaying only', () => {
    const start = crashable();
    const options = {target: 18, budget: 600};
    assert.equal(gradeGantt(start, start, options).fraction, 0);
    const answer = copy(start);
    const set = (id, more) => Object.assign(answer.activities.find((a) => a.id === id), more);
    set('C', {duration: 3});
    set('D', {duration: 4});
    // After Boris has finished the integration.
    set('G', {delay: 14});
    assert.equal(gradeGantt(start, answer, options).fraction, 1000);
    answer.activities.find((a) => a.id === 'A').duration = 1;
    assert.deepEqual([gradeGantt(start, answer, options).fraction, gradeGantt(start, answer, options).changed], [0, true]);
});

test('the committed vectors are those of the engine', () => {
    const stored = JSON.parse(fs.readFileSync(new URL('../fixtures/plan-vectors.json', import.meta.url), 'utf8'));
    assert.deepEqual(stored, copy(planVectors()));
});
