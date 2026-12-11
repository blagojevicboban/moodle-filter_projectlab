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
import {gradeCards, gradeScrum, gradeDoc, gradeEvm, startOf} from '../../amd/src/engine/process/check.js';
import {compute, curves, statusOf} from '../../amd/src/engine/process/evm.js';
import {pareto, control} from '../../amd/src/engine/process/quality.js';
import {PRESETS} from '../../amd/src/presets.js';
import {processVectors} from '../fixtures/process-cases.mjs';

const process_ = Object.entries(PRESETS).filter(([name]) => /^(cards|scrum|kanban|story|evm|pareto|control)-/.test(name));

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

test('earned value of the library project at the end of March', () => {
    const model = PRESETS['evm-library'];
    assert.equal(statusOf(model), 2);
    assert.deepEqual(compute(model), {bac: 120000, pv: 75000, ev: 68000, ac: 80000, cv: -12000, sv: -7000, cpi: 850,
        spi: 907, eac: 141176, etc: 61176, vac: -21176, tcpi: 1300, coststatus: 'over', timestatus: 'behind'});
    assert.deepEqual(compute({...model, method: 'atypical'}).eac, 132000);
    assert.equal(compute({...model, method: 'combined'}).eac, 80000 + Math.round(52000 * 80000 / 68000 * 75000 / 68000));
    const curve = curves(model);
    assert.deepEqual([curve.pv.length, curve.ev.length, curve.ac.length], [5, 3, 3]);
});

test('a value that cannot be told is null, and a project on plan is on', () => {
    const start = {...PRESETS['evm-blank'], periods: [{name: 'A', pv: 0, ev: 0, ac: 0}]};
    const result = compute(start);
    assert.deepEqual([result.cpi, result.spi, result.eac, result.etc, result.vac], [null, null, null, null, null]);
    assert.deepEqual([result.coststatus, result.timestatus], ['on', 'on']);
    assert.equal(gradeEvm({...start, ask: ['cv', 'cpi']}, start).total, 1, 'only what can be told is asked');
});

test('earned value is marked by the numbers, with a small tolerance', () => {
    const model = PRESETS['evm-library'];
    const full = {cv: -12000, sv: -7000, cpi: 850, spi: 907, eac: 141176};
    const mark = (answer) => gradeEvm(model, {...model, answer});
    assert.equal(mark(full).fraction, 1000);
    assert.equal(mark({...full, cpi: 855, eac: 142300}).fraction, 1000, 'the index to 0.005, the forecast to 1 % of the budget');
    assert.deepEqual(mark({...full, cpi: 856, eac: 142500, cv: -12001}).wrong, ['cv', 'cpi', 'eac']);
    assert.equal(mark({}).fraction, 0);
    const words = {...model, ask: ['coststatus', 'timestatus']};
    assert.equal(gradeEvm(words, {...words, answer: {coststatus: 'over', timestatus: 'behind'}}).fraction, 1000);
    assert.equal(gradeEvm(words, {...words, answer: {coststatus: 'over', timestatus: 'ahead'}}).fraction, 500);
    assert.equal(startOf({...model, answer: {cv: 1}}).answer, undefined);
});

test('the text of earned value, Pareto and control exercises reads back as the same model', () => {
    process_.filter(([name]) => /^(evm|pareto|control)-/.test(name)).forEach(([name, model]) => {
        const back = fromText(toText(model), model);
        assert.equal(toText(back), toText(model), name);
        assert.deepEqual(validate(back).errors, [], name);
        assert.deepEqual(back, model, name);
    });
    assert.equal(fromText('bac x', PRESETS['evm-blank']), null);
    assert.equal(fromText('Jan; 1; 2', PRESETS['evm-blank']), null);
    assert.equal(fromText('no count', PRESETS['pareto-library']), null);
    assert.equal(fromText('samples 1 x', PRESETS['control-library']), null);
});

test('a Pareto chart finds the vital few', () => {
    const data = pareto(PRESETS['pareto-library']);
    assert.deepEqual(data.rows.map((r) => r.name).slice(0, 2), ['Late requirements', 'Unclear acceptance criteria']);
    assert.deepEqual(data.rows.map((r) => r.cumulative), [420, 690, 810, 890, 950, 1000]);
    assert.equal(data.vital, 3);
    assert.equal(pareto({...PRESETS['pareto-library'], vital: 400}).vital, 1);
    assert.equal(pareto({kind: 'pareto', causes: [{name: 'A', count: 0}, {name: 'B', count: 0}]}).vital, 0);
});

test('a control chart signals a point outside the limits and a run of seven on one side', () => {
    const data = control(PRESETS['control-library']);
    assert.deepEqual([data.center, data.sigma, data.ucl, data.lcl], [14, 2, 20, 8]);
    assert.deepEqual(data.flags.filter((f) => f.limit).map((f) => f.index), [9]);
    assert.deepEqual(data.flags.filter((f) => f.run).map((f) => f.index), [13, 14, 15, 16, 17, 18, 19]);
    const quiet = control({kind: 'control', samples: [10, 11, 9, 10, 11, 9, 10, 11, 9, 10]});
    assert.equal(quiet.limits + quiet.runs, 0);
    const given = control({kind: 'control', samples: [1, 2, 3, 4, 5], limits: {center: 3, sigma: 1}});
    assert.deepEqual([given.ucl, given.lcl, given.limits], [6, 0, 0]);
});

test('the vectors for PHP are up to date', () => {
    const stored = fs.readFileSync(new URL('../fixtures/process-vectors.json', import.meta.url), 'utf8');
    assert.deepEqual(JSON.parse(stored), JSON.parse(JSON.stringify(processVectors())));
});
