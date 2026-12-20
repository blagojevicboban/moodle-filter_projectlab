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
 * Tests of the engine: rounding, random numbers, diagram validation, the layout and the shared vectors.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {divRound, divFloor, divCeil, ratio, parseFixed, formatFixed, mulDivRound, MAX_SAFE} from '../../amd/src/engine/fixed.js';
import {createPrng} from '../../amd/src/engine/prng.js';
import {validate} from '../../amd/src/engine/uml/model.js';
import {PRESETS, getPreset} from '../../amd/src/presets.js';
import {isPlan, isProcess, parseAny} from '../../amd/src/engine/parse.js';
import {layout, edgePoint} from '../../amd/src/ui/layout-lazy.js';
import {fixedVectors, prngVectors, umlVectors} from '../fixtures/make-vectors.mjs';
import {canonVectors} from '../fixtures/canon-cases.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../fixtures');
const load = (name) => JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));

test('a half rounds up, also for negative numbers', () => {
    assert.equal(divRound(5, 2), 3);
    assert.equal(divRound(-5, 2), -2);
    assert.equal(divRound(5, -2), -2);
    assert.equal(divRound(-7, 3), -2);
    assert.equal(divFloor(-7, 2), -4);
    assert.equal(divCeil(-7, 2), -3);
    assert.ok(Object.is(divRound(-1, 3), 0));
    assert.equal(ratio(2, 3), 667);
});

test('large values stay exact and overflow is refused', () => {
    assert.equal(divFloor(MAX_SAFE - 1, MAX_SAFE), 0);
    assert.equal(divRound(MAX_SAFE, 2), 4503599627370496);
    assert.throws(() => mulDivRound(MAX_SAFE, 2, 3), /not_safe_integer/);
    assert.throws(() => divRound(1, 0), /division_by_zero/);
    assert.throws(() => divRound(1.5, 1), /not_safe_integer/);
});

test('typed numbers', () => {
    assert.equal(parseFixed('12,5', 2), 1250);
    assert.equal(parseFixed('1.234', 2), null);
    assert.equal(formatFixed(-5, 2, ','), '-0,05');
});

test('the random numbers are xorshift32 and stay in range', () => {
    // The first values of xorshift32 (13, 17, 5) for seed 1.
    const rng = createPrng(1);
    assert.deepEqual([rng.next(), rng.next()], [270369, 67634689]);
    const dice = createPrng(7);
    const seen = new Set(Array.from({length: 200}, () => dice.int(1, 6)));
    assert.deepEqual([...seen].sort(), [1, 2, 3, 4, 5, 6]);
    assert.throws(() => dice.int(2, 1), /bad_range/);
});

test('every preset can be read back', () => {
    Object.entries(PRESETS).forEach(([name, preset]) => assert.deepEqual(parseAny(JSON.stringify(preset)).errors, [], name));
});

test('every preset is a valid diagram with boxes that do not overlap', () => {
    Object.values(PRESETS).filter((preset) => !isPlan(preset) && !isProcess(preset)).forEach((preset) => {
        assert.deepEqual(validate(preset), {ok: true, errors: []});
        // A boundary, a lane, a node or a fragment lies around other things by design.
        const boxes = layout(preset).boxes.filter((b) => !['system', 'lane', 'node', 'alt', 'else'].includes(b.type));
        boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
            const apart = a.x + a.width < b.x || b.x + b.width < a.x || a.y + a.height < b.y || b.y + b.height < a.y;
            assert.ok(apart, `${a.id} and ${b.id}`);
        }));
    });
    assert.equal(getPreset('constructor'), null);
});

test('a line ends on the border of its box', () => {
    const b = {x: 0, y: 0, width: 100, height: 50};
    assert.deepEqual(edgePoint(b, 500, 25), {x: 100, y: 25});
    assert.deepEqual(edgePoint(b, 50, -100), {x: 50, y: 0});
});

test('the shared vectors are up to date', () => {
    const json = (data) => JSON.parse(JSON.stringify(data));
    assert.deepEqual(json(fixedVectors()), load('fixed-vectors.json'));
    assert.deepEqual(json(prngVectors()), load('prng-vectors.json'));
    assert.deepEqual(json(umlVectors()), load('uml-vectors.json'));
    assert.deepEqual(json(canonVectors()), load('canon-vectors.json'));
});

test('rows of a find-the-errors exercise follow the rule of the PHP engine', async() => {
    const {rows} = await import('../../amd/src/engine/rows.js');
    const model = {schema: 's', kind: 'schedule', activities: [{id: 'A', name: 'Design'}, {id: 'B', name: 'Build'}],
        risks: [{id: 'R1', name: 'Cost'}, {name: 'Delay'}, {id: 'R1', name: 'Dup'}]};
    assert.deepEqual(rows(model).map((r) => r.id), ['activities:A', 'activities:B', 'risks:#0', 'risks:#1', 'risks:#2']);
    assert.equal(rows(model)[1].label, 'Build');
    assert.deepEqual(rows(null), []);
});
