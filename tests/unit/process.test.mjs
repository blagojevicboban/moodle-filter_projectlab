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
import {toText, fromText} from '../../amd/src/engine/process/text-lazy.js';
import {simulate} from '../../amd/src/engine/process/scrum.js';
import {run} from '../../amd/src/engine/process/kanban-lazy.js';
import {lint, lintForm} from '../../amd/src/engine/process/lint.js';
import {grid, impact, quadrantOf} from '../../amd/src/engine/process/govern.js';
import {gradeCards, gradeScrum, gradeDoc, gradeEvm, gradeRisk, startOf} from '../../amd/src/engine/process/check.js';
import {compute, curves, statusOf} from '../../amd/src/engine/process/evm.js';
import {pareto, control} from '../../amd/src/engine/process/quality-lazy.js';
import {assess, matrix, levelOf, simulate as monteCarlo} from '../../amd/src/engine/process/risk.js';
import {makeBuy, rate} from '../../amd/src/engine/process/procure.js';
import {PRESETS} from '../../amd/src/presets.js';
import {processVectors} from '../fixtures/process-cases.mjs';

const process_ = Object.entries(PRESETS).filter(([name]) => /^(cards|scrum|kanban|story|evm|pareto|control|risk|montecarlo|makebuy|vendors|stakeholders|change|form)-/.test(name));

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

test('risks: score, level, expected value, total and the highest risk', () => {
    const result = assess(PRESETS['risk-library']);
    assert.deepEqual(result.rows.map((r) => r.score), [12, 12, 4, 10, 6, 6]);
    assert.deepEqual(result.rows.map((r) => r.level), ['medium', 'medium', 'low', 'medium', 'medium', 'medium']);
    assert.deepEqual(result.rows.map((r) => r.emv), [6000, 7500, 800, 6000, 1200, -3000]);
    assert.equal(result.total, 18500);
    // The same score: the greater value wins.
    assert.equal(result.top, 2);
    assert.deepEqual([4, 5, 12, 13, 25].map(levelOf), ['low', 'medium', 'medium', 'high', 'high']);
    assert.equal(matrix(PRESETS['risk-library'])[3][2].join(), '1');
    const bare = assess({risks: [{name: 'A', p: 1, i: 1}, {name: 'B', p: 1, i: 1}]});
    assert.equal(bare.total, null);
    assert.equal(bare.top, 1);
    // A half of the money goes up: 15 % of 10 is 1.5.
    assert.equal(assess({risks: [{name: 'A', p: 1, i: 1, prob: 15, cost: 10}]}).rows[0].emv, 2);
});

test('the Monte Carlo run is the same every time and ordered', () => {
    const model = PRESETS['montecarlo-library'];
    const one = monteCarlo(model);
    assert.deepEqual(monteCarlo(model), one);
    assert.equal(one.base, 23);
    assert.ok(one.p50 <= one.p80 && one.p80 <= one.p90);
    assert.equal(one.histogram.reduce((all, h) => all + h.count, 0), one.runs);
    assert.ok(one.histogram.every((h, i, all) => !i || all[i - 1].duration < h.duration));
    assert.ok(monteCarlo({...model, seed: 8}).p50 > 0);
    assert.equal(monteCarlo({...model, deadline: 1000}).chance, 100);
    assert.equal(monteCarlo({...model, deadline: 1}).chance, 0);
    assert.equal(monteCarlo({...model, deadline: undefined}).chance, null);
    // Without three estimates nothing is drawn and every run is the plan.
    const fixed = monteCarlo({runs: 20, activities: [{id: 'A', name: 'A', duration: 4}]});
    assert.deepEqual(fixed.histogram, [{duration: 4, count: 20}]);
});

test('make or buy and the weighted score of vendors', () => {
    const result = makeBuy(PRESETS['makebuy-library']);
    assert.deepEqual(result, {make: 40000, buy: 38000, best: 'buy', breakeven: 431});
    assert.equal(makeBuy({...PRESETS['makebuy-library'], quantity: 500}).best, 'make');
    assert.equal(makeBuy({quantity: 1, make: {fixed: 1, unit: 1}, buy: {fixed: 1, unit: 1}}).best, 'equal');
    assert.equal(makeBuy({quantity: 1, make: {fixed: 5, unit: 1}, buy: {fixed: 1, unit: 1}}).breakeven, null);
    assert.equal(makeBuy({quantity: 1, make: {fixed: 0, unit: 9}, buy: {fixed: 10, unit: 1}}).breakeven, 2);
    assert.deepEqual(rate(PRESETS['vendors-library']), {totals: [93, 94, 89], best: 2, tied: [2]});
    const tie = rate({criteria: [{name: 'A', weight: 1}, {name: 'B', weight: 1}],
        vendors: [{name: 'X', scores: [1, 2]}, {name: 'Y', scores: [2, 1]}]});
    assert.deepEqual([tie.best, tie.tied], [1, [1, 2]]);
});

test('risk and procurement exercises are marked by each asked number', () => {
    const risk = {...PRESETS['risk-library'], ask: ['score', 'emv', 'top']};
    const right = {score: [12, 12, 4, 10, 6, 6], emv: [6000, 7500, 800, 6000, 1200, -3000], top: 2};
    assert.deepEqual(gradeRisk(risk, {answer: right}),
        {fraction: 1000, right: 13, total: 13, wrong: [], keys: ['score', 'emv', 'top']});
    const off = gradeRisk(risk, {answer: {...right, emv: [6001, 7500, 802, 6000, 1200, null], top: 1}});
    assert.deepEqual([off.right, off.total, off.wrong], [10, 13, ['emv', 'top']]);
    assert.equal(gradeRisk(risk, {}).fraction, 0);
    const total = {...PRESETS['risk-library'], ask: ['total', 'level']};
    assert.equal(gradeRisk(total, {answer: {total: 18503, level: ['medium', 'medium', 'low', 'medium', 'medium', 'medium']}}).fraction,
        1000);
    assert.equal(gradeRisk(total, {answer: {total: 18507}}).right, 0);
    const mc = PRESETS['montecarlo-library'];
    const run = monteCarlo(mc);
    assert.equal(gradeRisk(mc, {answer: {chance: run.chance + 1, p80: run.p80, p90: run.p90}}).fraction, 1000);
    assert.deepEqual(gradeRisk(mc, {answer: {chance: run.chance + 2, p80: run.p80 + 1, p90: run.p90}}).wrong, ['chance', 'p80']);
    const buy = PRESETS['makebuy-library'];
    assert.equal(gradeRisk({...buy, ask: ['make', 'buy', 'best', 'breakeven']}, {answer: {make: 40000, buy: 38000, best: 'buy',
        breakeven: 431}}).fraction, 1000);
    assert.deepEqual(gradeRisk(buy, {answer: {make: 40001, best: 'make'}}).wrong, ['make', 'buy', 'best', 'breakeven']);
    const vendors = PRESETS['vendors-library'];
    assert.equal(gradeRisk(vendors, {answer: {totals: [93, 94, 89], best: 2}}).fraction, 1000);
    assert.deepEqual(gradeRisk(vendors, {answer: {totals: [93, 94], best: 1}}).wrong, ['totals', 'best']);
    // Without an answer the start has none and the full exercise is not given away.
    ['risk-library', 'montecarlo-library', 'makebuy-library', 'vendors-library'].forEach((name) => {
        const model = {...PRESETS[name], answer: {chance: 1}};
        assert.equal(startOf(model).answer, undefined, name);
        assert.ok(gradeRisk(PRESETS[name], startOf(model)).fraction < 1000, name);
    });
});

test('the grid of stakeholders: quadrants and the greatest power times interest', () => {
    assert.deepEqual(['closely', 'satisfied', 'informed', 'monitor'], [quadrantOf(9, 9), quadrantOf(9, 5), quadrantOf(5, 6), quadrantOf(5, 5)]);
    assert.equal(quadrantOf(4, 4, 3), 'closely');
    const result = grid(PRESETS['stakeholders-library']);
    assert.deepEqual(result.rows.map((r) => r.quadrant), ['closely', 'satisfied', 'informed', 'closely', 'monitor', 'monitor',
        'informed', 'satisfied']);
    assert.deepEqual([result.closely, result.top], [2, 1]);
    // The same product: the greater power wins, then the earlier one.
    const tie = grid({people: [{name: 'A', power: 2, interest: 6}, {name: 'B', power: 6, interest: 2}, {name: 'C', power: 6, interest: 2}]});
    assert.equal(tie.top, 2);
});

test('change requests: new baseline, percents and who decides', () => {
    const result = impact(PRESETS['change-library']);
    assert.deepEqual(result, {newdays: 129, newcost: 256200, dayspct: 8, costpct: 7,
        route: ['manager', 'board', 'board', 'manager'], boards: 2});
    // Exactly at the tolerance is the manager's; one more day is the board's.
    const edge = {base: {days: 100, cost: 0}, tolerance: 5, requests: [{name: 'A', days: 5, cost: 0}, {name: 'B', days: -6, cost: 0}]};
    assert.deepEqual(impact(edge).route, ['manager', 'board']);
    assert.equal(impact(edge).costpct, null);
    assert.equal(impact({...edge, tolerance: 0, requests: [{name: 'A', days: 0, cost: 0}]}).route[0], 'manager');
});

test('stakeholder and change exercises are marked by each asked value', () => {
    const people = PRESETS['stakeholders-library'];
    const right = {quadrant: ['closely', 'satisfied', 'informed', 'closely', 'monitor', 'monitor', 'informed', 'satisfied'],
        closely: 2, top: 1};
    assert.equal(gradeRisk(people, {answer: right}).fraction, 1000);
    const off = gradeRisk(people, {answer: {...right, quadrant: [...right.quadrant.slice(0, 7), 'closely'], top: 2}});
    assert.deepEqual([off.right, off.total, off.wrong], [8, 10, ['quadrant', 'top']]);
    const change = PRESETS['change-library'];
    const given = {newdays: 129, newcost: 256200, dayspct: 9, route: ['manager', 'board', 'board', 'manager'], boards: 2};
    assert.equal(gradeRisk(change, {answer: given}).fraction, 1000);
    assert.deepEqual(gradeRisk(change, {answer: {...given, dayspct: 10, newdays: 130, route: ['board', 'board', 'board', 'manager']}}).wrong,
        ['newdays', 'dayspct', 'route']);
    // A percent of a baseline without cost cannot be asked.
    assert.deepEqual(gradeRisk({...change, base: {days: 120, cost: 0}, ask: ['costpct', 'boards']}, {answer: {boards: 4}}).keys, ['boards']);
    ['stakeholders-library', 'change-library'].forEach((name) => {
        const model = {...PRESETS[name], answer: {boards: 1, closely: 1}};
        assert.equal(startOf(model).answer, undefined, name);
        assert.ok(gradeRisk(PRESETS[name], startOf(model)).fraction < 1000, name);
    });
});

test('a form needs enough words in every section and the required terms', () => {
    const charter = PRESETS['form-charter'];
    assert.equal(gradeDoc(charter, charter).fraction, 1000);
    const start = startOf(charter);
    assert.ok(start.sections.every((s) => s.text === undefined) && start.rules === undefined);
    const empty = lintForm(charter, start);
    assert.equal(Object.values(empty.checks).filter(Boolean).length, 0);
    assert.deepEqual(empty.missing, ['scope', 'budget', 'sponsor']);
    const short = {sections: charter.sections.map((s, i) => ({text: i === 2 ? 'The scope is wide' : s.text}))};
    const result = gradeDoc(charter, short);
    assert.equal(result.checks.section_3, false);
    assert.equal(result.checks.terms, true);
    assert.deepEqual(result.words.slice(0, 3), [30, 27, 4]);
    assert.equal(result.titles[2], 'Scope');
    // Cyrillic is counted like Latin, a vague word is pointed out and a missing text is an empty section.
    const form = {kind: 'form', sections: [{title: 'A', words: 2}, {title: 'B'}], rules: {terms: ['Rok']}};
    const written = lintForm(form, {sections: [{text: 'Брзо и лако'}]});
    assert.deepEqual([written.checks.section_1, written.checks.section_2, written.checks.terms], [true, false, false]);
    assert.deepEqual(written.vague, ['brzo', 'lako']);
    assert.equal(lintForm(form, {sections: [{text: 5}, {text: '--'}]}).words.join(), '0,0');
});

test('the text of governance exercises and forms reads back as the same model', () => {
    ['stakeholders-library', 'stakeholders-blank', 'change-library', 'form-charter', 'form-minutes', 'form-closure',
        'form-changerequest'].forEach((name) => {
        const model = PRESETS[name];
        const back = fromText(toText(model), model);
        assert.deepEqual(back, model, name);
        assert.deepEqual(validate(back).errors, [], name);
    });
    assert.equal(fromText('Anna; 3', PRESETS['stakeholders-library']), null);
    assert.equal(fromText('Anna; 11; 2', PRESETS['stakeholders-library']) && validate(fromText('Anna; 11; 2',
        PRESETS['stakeholders-library'])).ok, false);
    assert.equal(fromText('base 10', PRESETS['change-library']), null);
    assert.equal(fromText('text before a section', PRESETS['form-charter']), null);
    assert.deepEqual(fromText('== A; 3\none\ntwo\n== B', PRESETS['form-charter']).sections,
        [{title: 'A', words: 3, text: 'one\ntwo'}, {title: 'B'}]);
});

test('the text of risk and procurement exercises reads back as the same model', () => {
    ['risk-library', 'risk-blank', 'montecarlo-library', 'makebuy-library', 'vendors-library', 'vendors-models'].forEach((name) => {
        const model = PRESETS[name];
        const back = fromText(toText(model), model);
        assert.deepEqual(back, model, name);
        assert.deepEqual(validate(back).errors, [], name);
    });
    assert.equal(fromText('Risk; 3', PRESETS['risk-library']), null);
    assert.equal(fromText('A | B', PRESETS['montecarlo-library']), null);
    assert.equal(fromText('make 5', PRESETS['makebuy-library']), null);
    assert.equal(fromText('vendor X; a b', PRESETS['vendors-library']), null);
    assert.deepEqual(validate(fromText('A | One | 2 4 8\nB | Two | 3 | A SS+1', PRESETS['montecarlo-library'])).errors, []);
});
