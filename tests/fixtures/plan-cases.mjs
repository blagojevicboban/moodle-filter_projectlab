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
 * The vectors of plans: validation, critical paths and marking, also of many generated networks.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {createPrng} from '../../amd/src/engine/prng.js';
import {parsePlan, parseLinks, formatLinks, LINKS} from '../../amd/src/engine/plan/model.js';
import {schedule, load, crashCost, pert, pathDeviation} from '../../amd/src/engine/plan/cpm.js';
import {gradeWbs, gradeCpm, gradeGantt, COLUMNS} from '../../amd/src/engine/plan/check.js';
import {PRESETS} from '../../amd/src/presets.js';

const copy = (value) => JSON.parse(JSON.stringify(value));
const plan = (kind, more) => ({schema: 'projectlab-plan-v1', kind, ...more});

export const models = () => {
    const activity = {id: 'A', name: 'a', duration: 1};
    const one = (over) => plan('schedule', {activities: [{...activity, ...over}]});
    const two = (a, b) => plan('schedule', {activities: [{...activity, ...a}, {...activity, id: 'B', ...b}]});
    const item = {id: 'a', name: 'a'};
    const wbs = (...items) => plan('wbs', {items});
    const list = [
        PRESETS['wbs-library'], PRESETS['schedule-library'], PRESETS['wbs-blank'], PRESETS['schedule-blank'],
        plan('gantt', {}), plan('wbs', {}), plan('wbs', {items: {}}), plan('schedule', {}), wbs(1), wbs(item, item),
        wbs({...item, id: 'a b'}), wbs({...item, name: ' '}), wbs({...item, note: 'x'.repeat(501)}),
        wbs({...item, effort: -1}), wbs({...item, effort: 1.5}), wbs(item, {id: 'b', name: 'b'}),
        wbs(item, {id: 'b', name: 'b', parent: 'x'}), wbs(item, {id: 'b', name: 'b', parent: 'b'}),
        wbs(item, {id: 'b', name: 'b', parent: 'c'}, {id: 'c', name: 'c', parent: 'b'}),
        wbs({id: 'b', name: 'b', parent: 'a'}, item), {...wbs(item), meta: []}, {...wbs(item), meta: {accept: {a: 'b'}}},
        one({}), one({duration: -1}), one({duration: '1'}), one({duration: undefined}),
        one({duration: undefined, optimistic: 1, likely: 2, pessimistic: 9}), one({optimistic: 1}),
        one({optimistic: 3, likely: 2, pessimistic: 9}), one({name: ''}), one({id: 5}), one({delay: -1}),
        one({min: 1000}), one({cost: 2.5}), one({who: 'Ana'}), one({who: ['Ana', 'Ana']}), one({who: ['']}),
        one({after: {}}), one({after: [{id: 'A'}]}), one({after: [{id: 'Z'}]}),
        two({}, {after: [{id: 'A', type: 'XX'}]}), two({}, {after: [{id: 'A', lag: 1000}]}),
        two({}, {after: [{id: 'A'}, {id: 'A'}]}), two({after: [{id: 'B'}]}, {after: [{id: 'A'}]}),
        two({}, {id: 'A'}), plan('schedule', {activities: [null]}),
        plan('schedule', {activities: [], resources: [{name: 'Ana', capacity: 0}]}),
        plan('schedule', {activities: [], calendar: {start: '2.3.2026'}}),
        plan('schedule', {activities: [], calendar: {start: '2026-03-02', workdays: [0]}}),
        plan('schedule', {activities: [], calendar: {start: '2026-03-02', holidays: ['2026-03-03']}}),
    ];
    const raws = ['', 'null', '[]', '{', JSON.stringify('x'.repeat(262144))];
    return raws.concat(list.map((m) => JSON.stringify(m))).map((raw) => ({raw, errors: parsePlan(raw).errors}));
};

export const links = () => ['', 'A', 'A, B', 'A;B', 'A SS', 'A:FF-2', 'A ss + 3', 'A +2', 'A FS+0', 'AFS', 'A B',
    'A,, B', 'A SS+1000', 'A XX'].map((text) => [text, parseLinks(text)]);

// A random network: links only go to earlier activities, so there is no cycle; the list is then shuffled.
const network = (rng, numeric) => {
    const size = rng.int(1, 9);
    const names = Array.from({length: size}, (v, i) => (numeric ? String(i + 1) : String.fromCharCode(65 + i)));
    const activities = names.map((id, i) => {
        const activity = {id, name: `Task ${id}`, duration: rng.int(0, 8)};
        const after = names.slice(0, i).filter(() => rng.int(0, 2) === 0).map((other) => {
            const link = {id: other};
            const type = LINKS[rng.int(0, 5) % 4];
            const lag = rng.int(-2, 3);
            return Object.assign(link, type === 'FS' ? {} : {type}, lag ? {lag} : {});
        });
        if (after.length) {
            activity.after = after;
        }
        if (rng.int(0, 5) === 0) {
            activity.delay = rng.int(1, 4);
        }
        if (rng.int(0, 3) === 0) {
            delete activity.duration;
            activity.optimistic = rng.int(0, 3);
            activity.likely = activity.optimistic + rng.int(0, 4);
            activity.pessimistic = activity.likely + rng.int(0, 9);
        }
        if (rng.int(0, 1)) {
            activity.who = ['Ana', 'Boris'].filter(() => rng.int(0, 1));
        }
        if (rng.int(0, 1)) {
            activity.min = rng.int(0, 3);
            activity.cost = rng.int(1, 500);
        }
        return activity;
    });
    return plan('schedule', {resources: [{name: 'Ana', capacity: rng.int(1, 2)}], activities: rng.shuffle(activities)});
};

const analyse = (model) => {
    const result = schedule(model.activities);
    return {raw: JSON.stringify(model), result, load: load(model, result),
        pert: model.activities.filter((a) => a.pessimistic !== undefined).map((a) => pert(a)),
        deviation: pathDeviation(model.activities, result.critical)};
};

export const schedules = () => {
    const rng = createPrng(2026);
    const numbered = plan('schedule', {activities: [{id: '1', name: 'a', duration: 2},
        {id: '2', name: 'b', duration: 3, after: [{id: '1'}]}]});
    return [PRESETS['schedule-library'], PRESETS['schedule-blank'], numbered]
        .concat(Array.from({length: 60}, (v, i) => network(rng, i % 5 === 0))).map(analyse);
};

// A student who gets some numbers right and some wrong.
const cpmAnswer = (rng, model) => {
    const result = schedule(model.activities);
    const near = (value) => (rng.int(0, 4) ? value : value + 1);
    const rows = {};
    model.activities.forEach((a) => {
        const row = result.rows[a.id];
        if (rng.int(0, 5)) {
            rows[a.id] = {es: near(row.es), ef: near(row.ef), ls: near(row.ls), lf: near(row.lf), float: near(row.float),
                critical: rng.int(0, 4) ? row.critical : !row.critical};
        }
    });
    return {duration: near(result.duration), rows};
};

export const cpmCases = () => {
    const rng = createPrng(7);
    const library = PRESETS['schedule-library'];
    const fixed = [null, {}, {duration: 20}, {rows: 5}].map((answer) => [library, answer, ['es', 'critical']]);
    const random = Array.from({length: 30}, (v, i) => {
        const model = i % 3 ? network(rng, i % 4 === 0) : library;
        const columns = COLUMNS.filter(() => rng.int(0, 1));
        return [model, cpmAnswer(rng, model), columns.length ? columns : COLUMNS];
    });
    return fixed.concat(random).map(([model, answer, columns]) => ({reference: JSON.stringify(model),
        answer: JSON.stringify(answer), columns, result: gradeCpm(model, answer, columns)}));
};

// The library with a student and a limit on the budget: shortening is allowed on some activities.
export const crashable = () => {
    const model = copy(PRESETS['schedule-library']);
    const set = (id, more) => Object.assign(model.activities.find((a) => a.id === id), more);
    set('C', {min: 3, cost: 100});
    set('D', {min: 4, cost: 200});
    set('F', {min: 2, cost: 300});
    set('G', {who: ['Boris']});
    return model;
};

export const ganttCases = () => {
    const rng = createPrng(11);
    const start = crashable();
    const options = {target: 18, budget: 700};
    const change = (edit) => {
        const model = copy(start);
        edit(model, (id) => model.activities.find((a) => a.id === id));
        return model;
    };
    const answers = [start,
        change((m, a) => Object.assign(a('F'), {duration: 2})),
        change((m, a) => Object.assign(a('D'), {duration: 4})),
        change((m, a) => Object.assign(a('F'), {duration: 1})),
        change((m, a) => Object.assign(a('A'), {duration: 2})),
        change((m, a) => Object.assign(a('G'), {delay: 16})),
        change((m, a) => Object.assign(a('C'), {after: []})),
        change((m, a) => Object.assign(a('G'), {who: ['Vesna']})),
        change((m) => m.activities.reverse()),
        change((m) => m.activities.pop()),
    ].concat(Array.from({length: 30}, () => change((m, a) => {
        Object.assign(a('C'), {duration: rng.int(3, 5)});
        Object.assign(a('D'), {duration: rng.int(4, 6)});
        Object.assign(a('F'), {duration: rng.int(2, 4)});
        Object.assign(a('G'), {delay: rng.int(0, 17)});
    })));
    return answers.map((answer) => ({start: JSON.stringify(start), answer: JSON.stringify(answer), options,
        cost: crashCost(start.activities, answer.activities), result: gradeGantt(start, answer, options)}));
};

export const wbsCases = () => {
    const rng = createPrng(13);
    const reference = PRESETS['wbs-library'];
    const start = plan('wbs', {items: reference.items.filter((i) => i.parent === undefined || i.parent === 'p')});
    const damage = () => {
        const model = copy(reference);
        for (let n = rng.int(1, 5); n > 0; n--) {
            const i = rng.int(1, model.items.length - 1);
            const item = model.items[i];
            [
                () => model.items.splice(i, 1),
                () => Object.assign(item, {name: `Not ${item.name}`}),
                () => Object.assign(item, {name: item.name === 'Testing' ? 'Quality' : item.name.toUpperCase()}),
                () => Object.assign(item, {parent: 'p'}),
                () => Object.assign(item, {effort: (item.effort || 0) + 1}),
                () => model.items.push({id: `x${n}`, name: `Extra ${n}`, parent: item.id}),
            ][rng.int(0, 5)]();
        }
        const ids = new Set(model.items.map((i) => i.id));
        model.items.forEach((i) => {
            if (i.parent !== undefined && !ids.has(i.parent)) {
                i.parent = 'p';
            }
        });
        return model;
    };
    const options = {weight: 2, penalty: 500, accept: {Testing: ['Quality']}};
    const answers = [reference, start, plan('wbs', {items: []})].concat(Array.from({length: 40}, damage));
    return answers.map((answer, i) => {
        const from = i % 2 ? start : null;
        return {reference: JSON.stringify(reference), answer: JSON.stringify(answer),
            start: from ? JSON.stringify(from) : null, options, result: gradeWbs(reference, answer, from, options)};
    });
};

export const planVectors = () => ({models: models(), links: links(),
    formats: links().filter((v) => v[1]).map(([, list]) => [list, formatLinks(list)]),
    schedules: schedules(), cpm: cpmCases(), gantt: ganttCases(), wbs: wbsCases()});
