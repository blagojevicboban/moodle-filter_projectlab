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
import {gradeCards, gradeScrum, gradeDoc, gradeEvm, startOf} from '../../amd/src/engine/process/check.js';
import {compute} from '../../amd/src/engine/process/evm.js';
import {EVM_KEYS, EVM_WORDS} from '../../amd/src/engine/process/model.js';
import {PRESETS} from '../../amd/src/presets.js';

const presets = Object.values(PRESETS).filter((m) => /cards|scrum|kanban|doc|evm/.test(m.schema));

const invalid = () => {
    const order = PRESETS['cards-waterfall'];
    const sort = PRESETS['cards-vmodel'];
    const scrum = PRESETS['scrum-library'];
    const kanban = PRESETS['kanban-library'];
    const story = PRESETS['story-library'];
    const evm = PRESETS['evm-library'];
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
    const stories = STORIES.flatMap(([story, criteria]) => RULES.map((rules) => ({story, criteria, rules,
        grade: gradeDoc({rules}, {story, criteria})})));
    return {
        models: raws.map((raw) => ({raw, errors: parseProcess(raw).errors})),
        normalize: STORIES.flat().map((text) => [text, normalize(text)]),
        starts: presets.map((model) => ({model, start: startOf(model)})),
        scrum, cards, stories, evm,
    };
};
