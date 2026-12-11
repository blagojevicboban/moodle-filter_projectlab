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
 * Tests of the process exercises.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validate, blank, SCHEMA_OF_KIND} from '../../amd/src/engine/process/model.js';
import {toText, fromText} from '../../amd/src/engine/process/text.js';
import {simulate} from '../../amd/src/engine/process/scrum.js';
import {run} from '../../amd/src/engine/process/kanban.js';
import {lint} from '../../amd/src/engine/process/lint.js';
import {gradeCards, gradeScrum, gradeDoc, startOf} from '../../amd/src/engine/process/check.js';
import {PRESETS} from '../../amd/src/presets.js';
import {processVectors} from '../fixtures/process-cases.mjs';

const process_ = Object.entries(PRESETS).filter(([name]) => /^(cards|scrum|kanban|story)-/.test(name));

test('every process preset and blank model is valid', () => {
    assert.ok(process_.length >= 11);
    process_.forEach(([name, model]) => assert.deepEqual(validate(model).errors, [], name));
    Object.keys(SCHEMA_OF_KIND).forEach((kind) => assert.deepEqual(validate(blank(kind)).errors, [], kind));
});

test('the text of cards and of a Scrum exercise reads back as the same model', () => {
    process_.filter(([name]) => /^(cards|scrum)-/.test(name)).forEach(([name, model]) => {
        const back = fromText(toText(model), model);
        assert.equal(toText(back), toText(model), name);
        assert.deepEqual(validate(back).errors, [], name);
        const full = model.kind === 'scrum' ? gradeScrum(model, back) : gradeCards(model, back);
        assert.equal(full.fraction, 1000, name);
    });
    assert.equal(fromText('days x', PRESETS['scrum-library']), null);
    assert.equal(fromText('no colon', PRESETS['cards-vmodel']), null);
});

test('a card exercise starts shuffled, without categories, and the start does not give the full mark', () => {
    process_.filter(([name]) => name.startsWith('cards-')).forEach(([name, model]) => {
        const start = startOf(model);
        assert.ok(start.cards.every((c) => c.category === undefined), name);
        assert.ok(gradeCards(model, start).fraction < 1000, name);
    });
});

test('order earns by the longest run in the right order', () => {
    const model = {schema: 'projectlab-cards-v1', kind: 'order', cards: ['a', 'b', 'c'].map((text) => ({text}))};
    const answer = (texts) => gradeCards(model, {...model, cards: texts.map((text) => ({text}))}).fraction;
    assert.equal(answer(['a', 'b', 'c']), 1000);
    assert.equal(answer(['b', 'c', 'a']), 500);
    assert.equal(answer(['c', 'b', 'a']), 0);
});

test('the sprint of the library: absence, blockage, goals and rules', () => {
    const model = PRESETS['scrum-library'];
    const [sprint] = simulate(model).sprints;
    assert.deepEqual(sprint.burndown, [21, 13, 8, 3, 0, 0]);
    assert.deepEqual(sprint.done, ['US1', 'US6', 'US2', 'US5']);
    assert.equal(sprint.value, 220);
    assert.equal(gradeScrum(model, model).fraction, 1000);
    // Everything planned: over the capacity and unfinished.
    const all = {plans: [model.items.map((i) => i.id)]};
    assert.equal(gradeScrum(model, all).fraction, 0);
    assert.equal(gradeScrum(model, {plans: [[]]}), null);
    // The goal is missed, but the sprint is sound.
    assert.equal(gradeScrum(model, {plans: [['US1']]}).fraction, 500);
});

test('the same seed gives the same sprint', () => {
    const model = {...PRESETS['scrum-library'], spread: 4};
    assert.deepEqual(simulate(model), simulate(model));
    assert.notDeepEqual(simulate(model).sprints[0].output, simulate({...model, seed: 8}).sprints[0].output);
});

test('a Kanban board keeps its limits, finishes everything and counts the cycle time', () => {
    const model = PRESETS['kanban-library'];
    for (let day = 1; day <= 60; day++) {
        run(model, day).flow.at(-1).forEach((count, i) => {
            const wip = model.columns[i].wip;
            assert.ok(!wip || count <= wip, `day ${day}, column ${i}`);
        });
    }
    const end = run(model, 60);
    assert.equal(end.done.length, model.items.length);
    assert.ok(end.cycle > 0);
    const slow = run({...model, columns: model.columns.map((c) => ({...c, wip: 0}))}, 60);
    assert.ok(slow.cycle > end.cycle, 'without limits the items wait longer');
});

test('a user story in English, Latin and Cyrillic', () => {
    assert.equal(gradeDoc(PRESETS['story-library'], PRESETS['story-library']).fraction, 1000);
    const latin = lint({story: 'Kao član želim knjigu kako bih učio.',
        criteria: 'Dato je da je knjiga slobodna\nKada je uzmem\nOnda je moja'});
    assert.ok(Object.values(latin.checks).every(Boolean));
    const cyrillic = lint({story: 'Као члан желим књигу да бих учио.', criteria: 'Дато стање\nКад кликнем\nОнда видим'});
    assert.ok(Object.values(cyrillic.checks).every(Boolean));
    const poor = lint({story: 'I want it fast', criteria: 'Then it works'}, {terms: ['book']});
    assert.deepEqual(poor.checks, {role: false, goal: true, benefit: false, scenarios: false, form: false, terms: false});
    assert.deepEqual(poor.vague, ['fast']);
});

test('the vectors for PHP are up to date', () => {
    const stored = fs.readFileSync(new URL('../fixtures/process-vectors.json', import.meta.url), 'utf8');
    assert.deepEqual(JSON.parse(stored), JSON.parse(JSON.stringify(processVectors())));
});
