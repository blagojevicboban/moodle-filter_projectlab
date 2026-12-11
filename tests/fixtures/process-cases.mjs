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
 * Cases of the process exercises, for the JavaScript engine and its PHP copy: invalid models, random Scrum sprints,
 * answers to card and Scrum exercises, and user stories.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {createPrng} from '../../amd/src/engine/prng.js';
import {parseProcess} from '../../amd/src/engine/process/model.js';
import {simulate} from '../../amd/src/engine/process/scrum.js';
import {normalize} from '../../amd/src/engine/process/lint.js';
import {gradeCards, gradeScrum, gradeDoc, gradeEvm, gradeRisk, startOf} from '../../amd/src/engine/process/check.js';
import {compute} from '../../amd/src/engine/process/evm.js';
import {EVM_KEYS, EVM_WORDS, RISK_KEYS, MC_KEYS, MAKEBUY_KEYS, VENDOR_KEYS, STAKEHOLDER_KEYS, CHANGE_KEYS}
    from '../../amd/src/engine/process/model.js';
import {grid, impact, QUADRANTS} from '../../amd/src/engine/process/govern.js';
import {assess, simulate as monteCarlo} from '../../amd/src/engine/process/risk.js';
import {makeBuy, rate} from '../../amd/src/engine/process/procure.js';
import {PRESETS} from '../../amd/src/presets.js';

const presets = Object.values(PRESETS).filter((m) => /cards|scrum|kanban|doc|evm|risk|procure|govern/.test(m.schema));

const invalid = () => {
    const order = PRESETS['cards-waterfall'];
    const sort = PRESETS['cards-vmodel'];
    const scrum = PRESETS['scrum-library'];
    const kanban = PRESETS['kanban-library'];
    const story = PRESETS['story-library'];
    const evm = PRESETS['evm-library'];
    const risk = PRESETS['risk-library'];
    const mc = PRESETS['montecarlo-library'];
    const makebuy = PRESETS['makebuy-library'];
    const vendors = PRESETS['vendors-library'];
    const form = PRESETS['form-charter'];
    const people = PRESETS['stakeholders-library'];
    const change = PRESETS['change-library'];
    const item = {id: 'a', name: 'A', points: 1};
    const event = {type: 'block', sprint: 1, day: 1, item: 'US1'};
    return [
        {...order, schema: 'x'}, {...order, kind: 'pairs'}, {...order, kind: 'toString'}, {...order, meta: []},
        {...order, meta: {title: 5}}, {...order, seed: -1}, {...order, cards: {}}, {...order, cards: [{text: ' '}]},
        {...order, cards: [{text: 'A'}, {text: 'A'}]}, {...order, cards: [{text: 'A', category: 'B'}]},
        {...order, cards: [{text: 'ž'.repeat(200)}]}, {...order, cards: [{text: 'ž'.repeat(201)}]},
        {...sort, categories: ['A', 'A']}, {...sort, categories: 'A'}, {...sort, cards: [{text: 'A', category: 'Z'}]},
        {...sort, cards: [{text: 'A'}]}, {...scrum, sprintDays: 0}, {...scrum, capacity: 1.5}, {...scrum, spread: 21},
        {...scrum, members: [{name: 'A', perDay: 1}, {name: 'A', perDay: 1}]}, {...scrum, members: 'x'},
        {...scrum, items: [item, item]}, {...scrum, items: [{...item, points: 0}]}, {...scrum, items: [null]},
        {...scrum, events: [{...event, item: 'zz'}]}, {...scrum, events: [{...event, type: 'x'}]},
        {...scrum, events: [{type: 'absence', sprint: 1, day: 1, member: 'Nobody'}]}, {...scrum, events: {}},
        {...scrum, plans: [['zz']]}, {...scrum, plans: [['US1', 'US1']]}, {...scrum, plans: 'US1'},
        {...scrum, goal: []}, {...scrum, goal: {value: -1}}, {...scrum, goal: {must: ['zz']}},
        {...kanban, columns: kanban.columns.slice(0, 2)}, {...kanban, columns: [{id: 'a b', name: 'x'}]},
        {...kanban, items: [{id: 'a', name: 'A', work: {nowhere: 1}}]}, {...kanban, items: [{id: 'a', name: 'A', work: []}]},
        {...kanban, items: [{id: 'a', name: 'A', work: {}}]}, {...story, story: 5}, {...story, criteria: 'x'.repeat(4001)},
        {...story, rules: {scenarios: 0}}, {...story, rules: {terms: ['']}}, {...story, rules: []},
        {...evm, bac: 0}, {...evm, bac: 1.5}, {...evm, bac: 1000000001}, {...evm, periods: []}, {...evm, periods: {}},
        {...evm, periods: [{name: 'A', pv: 1}]}, {...evm, periods: [{name: 'A', pv: 1, ev: 1}]},
        {...evm, periods: [{name: 'A', pv: 1, ac: 1}]}, {...evm, periods: [{name: ' ', pv: 1, ev: 1, ac: 1}]},
        {...evm, periods: [{name: 'A', pv: -1, ev: 1, ac: 1}]},
        {...evm, periods: [{name: 'A', pv: 1, ev: 1, ac: 1}, {name: 'B', pv: 2}, {name: 'C', pv: 3, ev: 1, ac: 1}]},
        {...evm, periods: [{name: 'A', pv: 1}, {name: 'B', pv: 2, ev: 1, ac: 1}]},
        {...evm, periods: [{name: 'A', pv: 1, ev: null, ac: null}]},
        {...evm, periods: Array.from({length: 25}, (_, i) => ({name: `P${i}`, pv: i}))},
        {...evm, ask: ['cv', 'cv']}, {...evm, ask: ['nothing']}, {...evm, ask: 'cv'}, {...evm, ask: []},
        {...evm, method: 'other'}, {...evm, method: null}, {...evm, answer: []}, {...evm, answer: {nothing: 1}},
        {...evm, answer: {cv: 1.5}}, {...evm, answer: {cv: -5, cpi: 850, coststatus: 'over'}},
        {...evm, answer: {coststatus: 'late'}}, {...evm, answer: {cv: 1000000000001}}, {...evm, answer: {cpi: '1'}},
        {...risk, risks: []}, {...risk, risks: {}}, {...risk, risks: [{name: 'A', p: 0, i: 1}]},
        {...risk, risks: [{name: 'A', p: 1, i: 6}]}, {...risk, risks: [{name: 'A', p: 1.5, i: 1}]},
        {...risk, risks: [{name: 'A', p: 1, i: 1, prob: 101, cost: 1}]}, {...risk, risks: [{name: 'A', p: 1, i: 1, prob: 5}]},
        {...risk, risks: [{name: 'A', p: 1, i: 1, cost: 5}]}, {...risk, risks: [{name: ' ', p: 1, i: 1}]},
        {...risk, risks: [{name: 'A', p: 1, i: 1}, {name: 'A', p: 2, i: 2}]},
        {...risk, risks: Array.from({length: 31}, (_, i) => ({name: `R${i}`, p: 1, i: 1}))},
        {...risk, ask: ['score', 'score']}, {...risk, ask: ['chance']}, {...risk, ask: []},
        {...risk, answer: []}, {...risk, answer: {nothing: 1}}, {...risk, answer: {score: [1, 2, 3, 4, 5, 6, 7]}},
        {...risk, answer: {score: [26]}}, {...risk, answer: {level: ['low', 'huge']}}, {...risk, answer: {top: 0}},
        {...risk, answer: {score: [null, 12], level: [null, 'high'], emv: [null, -5], total: 3, top: 2}},
        {...mc, activities: []}, {...mc, activities: {}}, {...mc, activities: [{id: 'A', name: 'A', optimistic: 5, likely: 3,
            pessimistic: 9}]}, {...mc, activities: [{id: 'A', name: 'A', duration: 2, after: [{id: 'A'}]}]},
        {...mc, activities: Array.from({length: 51}, (_, i) => ({id: `A${i}`, name: 'A', duration: 1}))},
        {...mc, runs: 9}, {...mc, runs: 2001}, {...mc, runs: 1.5}, {...mc, deadline: 0}, {...mc, deadline: 10000},
        {...mc, ask: ['p50', 'p50']}, {...mc, ask: ['cv']}, {...mc, answer: {chance: -1}}, {...mc, answer: {p80: 1.5}},
        {...mc, answer: {nothing: 1}}, {...mc, answer: {chance: 30, p80: 25}},
        {...makebuy, quantity: 0}, {...makebuy, quantity: 1000001}, {...makebuy, make: {fixed: -1, unit: 1}},
        {...makebuy, make: {fixed: 1}}, {...makebuy, buy: null}, {...makebuy, buy: {fixed: 1, unit: 1000001}},
        {...makebuy, ask: ['best', 'best']}, {...makebuy, ask: ['eac']}, {...makebuy, answer: {best: 'cheap'}},
        {...makebuy, answer: {make: 1.5}}, {...makebuy, answer: {make: 5, best: 'equal', breakeven: 3}},
        {...vendors, criteria: [{name: 'A', weight: 1}]}, {...vendors, criteria: [{name: 'A', weight: 0}, {name: 'B', weight: 1}]},
        {...vendors, criteria: [{name: 'A', weight: 1}, {name: 'A', weight: 1}]}, {...vendors, vendors: vendors.vendors.slice(0, 1)},
        {...vendors, vendors: [{name: 'A', scores: [1]}, {name: 'B', scores: [1]}]},
        {...vendors, vendors: [{name: 'A', scores: [1, 2, 3, 11]}, {name: 'B', scores: [1, 2, 3, 4]}]},
        {...vendors, vendors: [{name: 'A', scores: [1, 2, 3, 4]}, {name: 'A', scores: [1, 2, 3, 4]}]},
        {...vendors, ask: ['totals', 'totals']}, {...vendors, ask: ['best', 'make']}, {...vendors, answer: {best: 0}},
        {...vendors, answer: {totals: [1, 2, 3, 4]}}, {...vendors, answer: {totals: [null, 40], best: 2}},
        {...form, sections: []}, {...form, sections: {}}, {...form, sections: [{title: ' '}]},
        {...form, sections: [{title: 'A'}, {title: 'A'}]}, {...form, sections: [{title: 'A', words: 0}]},
        {...form, sections: [{title: 'A', words: 501}]}, {...form, sections: [{title: 'A', text: 'x'.repeat(4001)}]},
        {...form, sections: [{title: 'A', text: 5}]}, {...form, sections: [null]}, {...form, rules: []},
        {...form, rules: {terms: ['']}}, {...form, rules: {terms: 'scope'}},
        {...form, sections: Array.from({length: 21}, (_, i) => ({title: `S${i}`}))},
        {...people, people: []}, {...people, people: {}}, {...people, people: [{name: 'A', power: 0, interest: 1}]},
        {...people, people: [{name: 'A', power: 1, interest: 11}]}, {...people, people: [{name: 'A', power: 1.5, interest: 1}]},
        {...people, people: [{name: 'A', power: 1, interest: 1}, {name: 'A', power: 2, interest: 2}]},
        {...people, people: [{name: ' ', power: 1, interest: 1}]},
        {...people, people: Array.from({length: 31}, (_, i) => ({name: `P${i}`, power: 1, interest: 1}))},
        {...people, split: 0}, {...people, split: 10}, {...people, split: 4.5}, {...people, ask: ['top', 'top']},
        {...people, ask: ['cv']}, {...people, ask: 'top'}, {...people, answer: []}, {...people, answer: {nothing: 1}},
        {...people, answer: {quadrant: ['far']}}, {...people, answer: {quadrant: 'closely'}},
        {...people, answer: {quadrant: [null, 'closely', 'monitor', 'informed', 'satisfied', 'monitor', 'monitor', 'monitor', 'x']}},
        {...people, answer: {closely: -1}}, {...people, answer: {closely: 31}}, {...people, answer: {top: 0}},
        {...people, answer: {quadrant: [null, 'informed'], closely: 2, top: 1}},
        {...change, base: undefined}, {...change, base: []}, {...change, base: {days: 0, cost: 1}},
        {...change, base: {days: 10000, cost: 1}}, {...change, base: {days: 1, cost: -1}}, {...change, base: {days: 1}},
        {...change, tolerance: 101}, {...change, tolerance: -1}, {...change, tolerance: 2.5}, {...change, requests: []},
        {...change, requests: {}}, {...change, requests: [{name: 'A', days: 10000, cost: 0}]},
        {...change, requests: [{name: 'A', days: 1, cost: 1000000001}]}, {...change, requests: [{name: 'A', days: 1}]},
        {...change, requests: [{name: 'A', days: 1, cost: 1}, {name: 'A', days: 2, cost: 2}]},
        {...change, requests: [{name: ' ', days: 1, cost: 1}]}, {...change, ask: ['route', 'route']},
        {...change, ask: ['top']}, {...change, answer: []}, {...change, answer: {nothing: 1}}, {...change, answer: {route: ['far']}},
        {...change, answer: {route: 'board'}}, {...change, answer: {boards: 21}}, {...change, answer: {boards: -1}},
        {...change, answer: {newdays: 1.5}}, {...change, answer: {dayspct: -5, costpct: 5, route: [null, 'board'], boards: 2}},
    ];
};

// A random team, backlog and events.
const randomScrum = (rng, seed) => {
    const items = Array.from({length: rng.int(1, 7)}, (_, i) => ({id: `I${i}`, name: `Item ${i}`,
        points: rng.int(1, 13), value: rng.int(0, 90)}));
    const members = Array.from({length: rng.int(1, 3)}, (_, i) => ({name: `M${i}`, perDay: rng.int(0, 5)}));
    const pick = (list) => list[rng.int(0, list.length - 1)];
    const events = Array.from({length: rng.int(0, 5)}, () => {
        const type = pick(['block', 'absence', 'add']);
        const event = {type, sprint: rng.int(1, 3), day: rng.int(1, 6), days: rng.int(1, 3)};
        if (type === 'absence') {
            event.member = pick(members).name;
        } else {
            event.item = pick(items).id;
        }
        return event;
    });
    const ids = items.map((i) => i.id);
    const plan = () => rng.shuffle(ids).slice(0, rng.int(1, ids.length));
    return {schema: 'projectlab-scrum-v1', kind: 'scrum', seed, sprintDays: rng.int(1, 8), sprints: 3,
        capacity: rng.int(0, 40), spread: rng.int(0, 3), members, items, events,
        goal: {value: rng.int(0, 200), must: rng.int(0, 1) ? [pick(ids)] : []}, plans: [plan(), plan(), plan()]};
};

// A random project with a status date and a worked-out answer, right and then slightly and badly wrong.
const randomEvm = (rng) => {
    const count = rng.int(1, 6);
    const known = rng.int(1, count);
    let pv = 0;
    let ev = 0;
    let ac = 0;
    const periods = Array.from({length: count}, (_, i) => {
        pv += rng.int(0, 30000);
        const period = {name: `P${i + 1}`, pv};
        if (i < known) {
            ev += rng.int(0, 28000);
            ac += rng.int(0, 33000);
            Object.assign(period, {ev, ac});
        }
        return period;
    });
    const pick = (list) => list[rng.int(0, list.length - 1)];
    const model = {schema: 'projectlab-evm-v1', kind: 'evm', bac: rng.int(1, 300000), method: pick(['typical', 'atypical', 'combined']),
        ask: rng.shuffle(EVM_KEYS).slice(0, rng.int(1, EVM_KEYS.length)), periods};
    const result = compute(model);
    const right = Object.fromEntries(EVM_KEYS.filter((key) => result[key] !== null).map((key) => [key, result[key]]));
    const near = Object.fromEntries(Object.entries(right).map(([key, value]) => [key,
        key in EVM_WORDS ? value : value + rng.int(-6, 6) * (key === 'cpi' || key === 'spi' || key === 'tcpi' ? 1 : 100)]));
    const far = Object.fromEntries(Object.entries(right).map(([key, value]) => [key,
        key in EVM_WORDS ? pick(EVM_WORDS[key]) : value + rng.int(-5000, 5000)]));
    return {model, result, answers: [right, near, far, {}].map((answer) => ({answer,
        grade: gradeEvm(model, {...model, answer})}))};
};

const pick = (rng, list) => list[rng.int(0, list.length - 1)];
const subset = (rng, keys) => rng.shuffle(keys).slice(0, rng.int(1, keys.length));

// The answers to try: the right one, one that is a little off, one that is far off and none.
const graded = (model, right, near, far) => [right, near, far, {}].map((answer) => ({answer,
    grade: gradeRisk(model, {...model, answer})}));

const randomRisk = (rng) => {
    const risks = Array.from({length: rng.int(1, 7)}, (_, i) => {
        const risk = {name: `R${i}`, p: rng.int(1, 5), i: rng.int(1, 5)};
        return rng.int(0, 3) ? {...risk, prob: rng.int(0, 100), cost: rng.int(-20000, 200000)} : risk;
    });
    const model = {schema: 'projectlab-risk-v1', kind: 'risk', risks, ask: subset(rng, RISK_KEYS)};
    const result = assess(model);
    const right = {score: result.rows.map((r) => r.score), level: result.rows.map((r) => r.level),
        emv: result.rows.map((r) => r.emv), top: result.top};
    if (result.total !== null) {
        right.total = result.total;
    }
    const near = {...right, emv: right.emv.map((v) => (v === null ? v : v + rng.int(-1, 1))),
        total: result.total === null ? undefined : result.total + rng.int(-2, 2), top: result.top};
    const far = {score: right.score.map((v) => v + rng.int(-1, 1)), level: right.level.map(() => pick(rng, ['low', 'medium', 'high'])),
        emv: right.emv.map((v) => (v === null ? v : v + rng.int(-500, 500))), total: rng.int(-100, 100),
        top: rng.int(1, risks.length)};
    return {model, result, answers: graded(model, right, near, far)};
};

const randomMonteCarlo = (rng) => {
    const ids = [];
    const activities = Array.from({length: rng.int(1, 6)}, (_, i) => {
        const a = rng.int(0, 6);
        const c = a + rng.int(0, 6);
        const b = c + rng.int(0, 8);
        const after = ids.filter(() => rng.int(0, 2) === 0).map((id) => ({id}));
        ids.push(`A${i}`);
        return {id: `A${i}`, name: `Activity ${i}`, ...(rng.int(0, 4) ? {optimistic: a, likely: c, pessimistic: b}
            : {duration: c}), ...(after.length ? {after} : {})};
    });
    const model = {schema: 'projectlab-risk-v1', kind: 'montecarlo', seed: rng.int(0, 99999), runs: rng.int(10, 300),
        activities, ask: subset(rng, MC_KEYS)};
    if (rng.int(0, 3)) {
        model.deadline = rng.int(1, 40);
    }
    const result = monteCarlo(model);
    const right = Object.fromEntries(MC_KEYS.filter((key) => result[key] !== null).map((key) => [key, result[key]]));
    const near = {...right, chance: (right.chance ?? 0) + rng.int(-1, 1)};
    const far = Object.fromEntries(MC_KEYS.map((key) => [key, rng.int(0, 60)]));
    return {model, result, answers: graded(model, right, near, far)};
};

const randomMakeBuy = (rng) => {
    const model = {schema: 'projectlab-procure-v1', kind: 'makebuy', quantity: rng.int(1, 5000),
        make: {fixed: rng.int(0, 50000), unit: rng.int(0, 200)}, buy: {fixed: rng.int(0, 50000), unit: rng.int(0, 200)},
        ask: subset(rng, MAKEBUY_KEYS)};
    const result = makeBuy(model);
    const right = Object.fromEntries(MAKEBUY_KEYS.filter((key) => result[key] !== null).map((key) => [key, result[key]]));
    const near = Object.fromEntries(Object.entries(right).map(([key, v]) => [key, key === 'best' ? v : v + rng.int(-1, 1)]));
    const far = Object.fromEntries(MAKEBUY_KEYS.map((key) => [key, key === 'best' ? pick(rng, ['make', 'buy', 'equal'])
        : rng.int(0, 90000)]));
    return {model, result, answers: graded(model, right, near, far)};
};

const randomVendors = (rng) => {
    const criteria = Array.from({length: rng.int(2, 5)}, (_, i) => ({name: `C${i}`, weight: rng.int(1, 10)}));
    const vendors = Array.from({length: rng.int(2, 5)}, (_, i) => ({name: `V${i}`,
        scores: criteria.map(() => rng.int(0, rng.int(0, 1) ? 10 : 2))}));
    const model = {schema: 'projectlab-procure-v1', kind: 'vendors', criteria, vendors, ask: subset(rng, VENDOR_KEYS)};
    const result = rate(model);
    const right = {totals: result.totals, best: result.best};
    const second = result.tied[result.tied.length - 1];
    const near = {totals: result.totals.map((t) => t + rng.int(-1, 1)), best: second};
    const far = {totals: result.totals.map(() => rng.int(0, 300)), best: rng.int(1, vendors.length)};
    return {model, result, answers: graded(model, right, near, far)};
};

const randomStakeholders = (rng) => {
    const people = Array.from({length: rng.int(1, 9)}, (_, i) => ({name: `S${i}`, power: rng.int(1, 10), interest: rng.int(1, 10)}));
    const model = {schema: 'projectlab-govern-v1', kind: 'stakeholders', people, ask: subset(rng, STAKEHOLDER_KEYS),
        ...(rng.int(0, 2) ? {split: rng.int(1, 9)} : {})};
    const result = grid(model);
    const right = {quadrant: result.rows.map((r) => r.quadrant), closely: result.closely, top: result.top};
    const near = {...right, quadrant: right.quadrant.map((q) => (rng.int(0, 3) ? q : pick(rng, QUADRANTS)))};
    const far = {quadrant: right.quadrant.map(() => pick(rng, QUADRANTS)), closely: rng.int(0, 9), top: rng.int(1, people.length)};
    return {model, result, answers: graded(model, right, near, far)};
};

const randomChange = (rng) => {
    const requests = Array.from({length: rng.int(1, 6)}, (_, i) => ({name: `R${i}`, days: rng.int(-30, 30),
        cost: rng.int(-50000, 50000)}));
    const model = {schema: 'projectlab-govern-v1', kind: 'change', base: {days: rng.int(1, 300), cost: rng.int(0, 3) ? rng.int(1, 500000) : 0},
        requests, ask: subset(rng, CHANGE_KEYS), ...(rng.int(0, 2) ? {tolerance: rng.int(0, 25)} : {})};
    const result = impact(model);
    const right = Object.fromEntries(CHANGE_KEYS.filter((key) => result[key] !== null).map((key) => [key, result[key]]));
    const near = Object.fromEntries(Object.entries(right).map(([key, v]) => [key, key === 'route' ? v
        : (key === 'boards' || key.startsWith('new') ? v : v + rng.int(-1, 1))]));
    const far = {newdays: rng.int(0, 400), newcost: rng.int(0, 600000), dayspct: rng.int(-50, 50), costpct: rng.int(-50, 50),
        route: requests.map(() => pick(rng, ['manager', 'board'])), boards: rng.int(0, 6)};
    return {model, result, answers: graded(model, right, near, far)};
};

const WORDS = ['scope', 'budget', 'the', 'plan', 'brzo', 'lako', 'projekat', 'cilj', 'рок', 'буџет', 'a', 'x1', '--', 'sponsor', 'Scope',
    'fast', 'obim', 'rok.'];

// A random form and answers: the right texts, shorter ones and none.
const randomForm = (rng) => {
    const sections = Array.from({length: rng.int(1, 6)}, (_, i) => ({title: `Section ${i}`, ...(rng.int(0, 3) ? {words: rng.int(1, 8)} : {})}));
    const reference = {schema: 'projectlab-doc-v1', kind: 'form', sections,
        ...(rng.int(0, 1) ? {rules: {terms: rng.shuffle(['scope', 'budžet', 'rok', 'sponsor', 'x1']).slice(0, rng.int(0, 3))}} : {})};
    const text = () => Array.from({length: rng.int(0, 12)}, () => pick(rng, WORDS)).join(rng.int(0, 3) ? ' ' : '\n');
    const answers = Array.from({length: 6}, () => ({sections: sections.map(() => ({text: text()}))}));
    answers.push({}, {sections: [{text: 5}]}, {sections: sections.map((s) => ({text: Array(s.words || 1).fill('word').join(' ')}))});
    return {reference, answers: answers.map((answer) => ({answer, grade: gradeDoc(reference, answer)}))};
};

const STORIES = [
    ['', ''],
    ['As a member, I want to reserve a book, so that it waits for me.', 'Given a book\nWhen I reserve it\nThen I am queued'],
    ['Kao član biblioteke želim da rezervišem knjigu kako bih je sigurno dobio.',
        'Scenarij: rezervacija\nDato je da je knjiga izdata\nKada je rezervišem\nOnda sam prvi u redu\nI stiže poruka'],
    ['Као члан желим да резервишем књигу да бих је добио.', 'Дато: књига\nАко кликнем\nТада се чува брзо и лако'],
    ['I want to read so that I as a member', 'When x\nThen y'],
    ['As a, I want, so that', 'Given\nWhen\nThen'],
    ['As a member I need books in order to learn.', '- Given a\n- Given b\n- When c\n- Then d\n- Then e\n- Given f'],
    ['As an admin I want access', 'And first\nGiven a\nThen b\nWhen c'],
    ['Kao korisnik hoću pregled da bi bilo lepo', 'a line without a keyword\nPretpostavimo prijavu\nKad kliknem\nOnda vidim'],
    ['Kakao i ulaz', 'Givenness\nWhenever\nThenar'],
];
const RULES = [{}, {scenarios: 2}, {terms: ['book', 'član', 'e-mail', 'a book']}, {scenarios: 1, terms: []}];

export const processVectors = () => {
    const raws = ['', 'null', '[]', '{', '"x"', JSON.stringify('x'.repeat(131072))]
        .concat(presets.concat(invalid()).map((model) => JSON.stringify(model)));
    const rng = createPrng(2026);
    const scrum = Array.from({length: 150}, (_, i) => {
        const model = randomScrum(rng, i);
        return {model, result: simulate(model), grade: gradeScrum(model, model),
            unplanned: gradeScrum(model, {plans: []})};
    });
    const cards = presets.filter((m) => m.kind === 'order' || m.kind === 'sort').flatMap((reference) => {
        const start = startOf(reference);
        const answers = [reference, start];
        for (let i = 0; i < 6; i++) {
            answers.push({...reference, cards: rng.shuffle(reference.cards).map((c) => (reference.kind === 'sort'
                ? {text: c.text, category: rng.int(0, 2) ? c.category : reference.categories[0]} : c))});
        }
        answers.push({...reference, cards: reference.cards.slice(1)}, {...reference, cards: [{text: 'Other'}]});
        return answers.map((answer) => ({reference, answer, grade: gradeCards(reference, answer)}));
    });
    const evm = Array.from({length: 120}, () => randomEvm(rng));
    const risk = Array.from({length: 60}, () => randomRisk(rng));
    const montecarlo = Array.from({length: 40}, () => randomMonteCarlo(rng));
    const makebuy = Array.from({length: 60}, () => randomMakeBuy(rng));
    const vendors = Array.from({length: 60}, () => randomVendors(rng));
    const stakeholders = Array.from({length: 60}, () => randomStakeholders(rng));
    const change = Array.from({length: 80}, () => randomChange(rng));
    const forms = Array.from({length: 40}, () => randomForm(rng));
    const stories = STORIES.flatMap(([story, criteria]) => RULES.map((rules) => ({story, criteria, rules,
        grade: gradeDoc({rules}, {story, criteria})})));
    return {
        models: raws.map((raw) => ({raw, errors: parseProcess(raw).errors})),
        normalize: STORIES.flat().map((text) => [text, normalize(text)]),
        starts: presets.map((model) => ({model, start: startOf(model)})),
        scrum, cards, stories, evm, risk, montecarlo, makebuy, vendors, stakeholders, change, forms,
    };
};
