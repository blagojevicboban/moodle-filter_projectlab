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
 * The formats of the process exercises: cards to order or sort (projectlab-cards-v1), a Scrum team and backlog
 * (projectlab-scrum-v1), a Kanban board (projectlab-kanban-v1), a user story (projectlab-doc-v1), earned value
 * (projectlab-evm-v1), the quality charts Pareto and control (projectlab-quality-v1), risks and the Monte Carlo
 * simulation of a schedule (projectlab-risk-v1), procurement (projectlab-procure-v1), and stakeholders and change
 * requests (projectlab-govern-v1). A form of sections (a charter, minutes) is a kind of projectlab-doc-v1.
 *
 * The rules are in docs/SEMANTICS.md; the PHP copy is qtype_projectlab\local\engine\process_model. Pure functions.
 *
 * @module     filter_projectlab/engine/process/model
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {validate as validatePlan, SCHEMA as PLAN_SCHEMA} from '../plan/model';
import {QUADRANTS, ROUTES} from './govern';

export const CARDS = 'projectlab-cards-v1';
export const SCRUM = 'projectlab-scrum-v1';
export const KANBAN = 'projectlab-kanban-v1';
export const DOC = 'projectlab-doc-v1';
export const EVM = 'projectlab-evm-v1';
export const QUALITY = 'projectlab-quality-v1';
export const RISK = 'projectlab-risk-v1';
export const PROCURE = 'projectlab-procure-v1';
export const GOVERN = 'projectlab-govern-v1';

/** Schema of every kind. */
export const SCHEMA_OF_KIND = {order: CARDS, sort: CARDS, scrum: SCRUM, kanban: KANBAN, story: DOC, evm: EVM,
    pareto: QUALITY, control: QUALITY, risk: RISK, montecarlo: RISK, makebuy: PROCURE, vendors: PROCURE,
    form: DOC, stakeholders: GOVERN, change: GOVERN};

/** The values the exercises of risk and procurement can ask for. */
export const RISK_KEYS = ['score', 'level', 'emv', 'total', 'top'];
export const MC_KEYS = ['chance', 'p50', 'p80', 'p90', 'base'];
export const MAKEBUY_KEYS = ['make', 'buy', 'best', 'breakeven'];
export const VENDOR_KEYS = ['totals', 'best'];
export const STAKEHOLDER_KEYS = ['quadrant', 'closely', 'top'];
export const CHANGE_KEYS = ['newdays', 'newcost', 'dayspct', 'costpct', 'route', 'boards'];
export const ASK_OF_KIND = {risk: RISK_KEYS, montecarlo: MC_KEYS, makebuy: MAKEBUY_KEYS, vendors: VENDOR_KEYS,
    stakeholders: STAKEHOLDER_KEYS, change: CHANGE_KEYS};
export const LEVELS = ['low', 'medium', 'high'];
export const BEST_WORDS = ['make', 'buy', 'equal'];

/** The values an earned value exercise can ask for; the last two are words. */
export const EVM_KEYS = ['cv', 'sv', 'cpi', 'spi', 'eac', 'etc', 'vac', 'tcpi', 'coststatus', 'timestatus'];
export const EVM_METHODS = ['typical', 'atypical', 'combined'];
export const EVM_WORDS = {coststatus: ['over', 'on', 'under'], timestatus: ['behind', 'on', 'ahead']};

export const EVENTS = ['block', 'absence', 'add'];

export const LIMITS = {bytes: 131072, cards: 60, card: 200, categories: 12, name: 100, text: 4000, members: 20,
    items: 100, events: 50, sprints: 10, days: 20, perday: 50, points: 100, value: 1000, capacity: 1000, spread: 20,
    columns: 8, wip: 50, workers: 20, work: 100, board: 200, scenarios: 10, terms: 20, seed: 4294967295,
    periods: 24, money: 1000000000, answer: 1000000000000, causes: 20, count: 1000000, samples: 60, sample: 1000000,
    decimals: 3, risks: 30, scale: 5, percent: 100, runs: 2000, deadline: 9999, mcactivities: 50, quantity: 1000000,
    unit: 1000000, criteria: 10, vendors: 10, weight: 100, rating: 10, sections: 20, words: 500, people: 30, grade: 10,
    requests: 20, change: 9999};

const ID = /^[A-Za-z0-9_-]{1,32}$/;
const BLANK = /^[ \t\r\n]*$/;

const isObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const length = (text) => Array.from(text).length;
const isName = (value, max = LIMITS.name) => typeof value === 'string' && !BLANK.test(value) && length(value) <= max;
const isInt = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const isOptionalInt = (value, min, max) => value === undefined || isInt(value, min, max);
const isList = (value, max, test) => Array.isArray(value) && value.length <= max && value.every(test);
const unique = (list) => new Set(list).size === list.length;

const checkCards = (model, errors) => {
    const sort = model.kind === 'sort';
    if (sort && !(isList(model.categories, LIMITS.categories, (c) => isName(c)) && unique(model.categories))) {
        errors.add('categories');
    }
    const card = (c) => isObject(c) && isName(c.text, LIMITS.card) &&
        (c.category === undefined || (sort && isName(c.category)));
    if (!isList(model.cards, LIMITS.cards, card)) {
        errors.add('cards');
        return;
    }
    if (!unique(model.cards.map((c) => c.text))) {
        errors.add('card_twice');
    }
    if (sort && !errors.has('categories') &&
            model.cards.some((c) => c.category !== undefined && !model.categories.includes(c.category))) {
        errors.add('card_category');
    }
};

// Objects with unique ids and a name; returns the ids.
const checkIds = (list, max, code, errors, test) => {
    const ids = new Set();
    if (!isList(list, max, (i) => isObject(i) && typeof i.id === 'string' && ID.test(i.id) && isName(i.name))) {
        errors.add(code);
        return ids;
    }
    list.forEach((item) => {
        if (ids.has(item.id) || !test(item)) {
            errors.add(code);
        }
        ids.add(item.id);
    });
    return ids;
};

const checkScrum = (model, errors) => {
    if (!isInt(model.sprintDays, 1, LIMITS.days) || !isOptionalInt(model.sprints, 1, LIMITS.sprints) ||
            !isInt(model.capacity, 0, LIMITS.capacity) || !isOptionalInt(model.spread, 0, LIMITS.spread)) {
        errors.add('sprint');
    }
    const member = (m) => isObject(m) && isName(m.name) && isInt(m.perDay, 0, LIMITS.perday);
    const members = isList(model.members, LIMITS.members, member) ? model.members.map((m) => m.name) : null;
    if (!members || !unique(members)) {
        errors.add('members');
    }
    const ids = checkIds(model.items, LIMITS.items, 'backlog', errors,
        (i) => isInt(i.points, 1, LIMITS.points) && isOptionalInt(i.value, 0, LIMITS.value));
    const event = (e) => isObject(e) && EVENTS.includes(e.type) && isInt(e.sprint, 1, LIMITS.sprints) &&
        isInt(e.day, 1, LIMITS.days) && isOptionalInt(e.days, 1, LIMITS.days) &&
        (e.type === 'absence' ? (members || []).includes(e.member) : ids.has(e.item));
    if (model.events !== undefined && !isList(model.events, LIMITS.events, event)) {
        errors.add('events');
    }
    const refs = (list) => isList(list, LIMITS.items, (id) => ids.has(id)) && unique(list);
    if (model.plans !== undefined && !isList(model.plans, LIMITS.sprints, refs)) {
        errors.add('plan');
    }
    const goal = model.goal;
    if (goal !== undefined && !(isObject(goal) && isOptionalInt(goal.value, 0, 1000000) &&
            (goal.must === undefined || refs(goal.must)))) {
        errors.add('goal');
    }
};

const checkKanban = (model, errors) => {
    const columns = checkIds(model.columns, LIMITS.columns, 'columns', errors,
        (c) => isOptionalInt(c.wip, 0, LIMITS.wip) && isOptionalInt(c.workers, 0, LIMITS.workers));
    if (columns.size < 3) {
        errors.add('columns');
    }
    checkIds(model.items, LIMITS.board, 'board_items', errors, (i) => i.work === undefined || (isObject(i.work) &&
        Object.entries(i.work).every(([id, n]) => columns.has(id) && isInt(n, 0, LIMITS.work))));
};

const checkDoc = (model, errors) => {
    const text = (v) => v === undefined || (typeof v === 'string' && length(v) <= LIMITS.text);
    if (!text(model.story) || !text(model.criteria)) {
        errors.add('doc_text');
    }
    const rules = model.rules;
    if (rules !== undefined && !(isObject(rules) && isOptionalInt(rules.scenarios, 1, LIMITS.scenarios) &&
            (rules.terms === undefined || isList(rules.terms, LIMITS.terms, (t) => isName(t))))) {
        errors.add('doc_rules');
    }
};

const checkEvm = (model, errors) => {
    if (!isInt(model.bac, 1, LIMITS.money)) {
        errors.add('bac');
    }
    const period = (p) => isObject(p) && isName(p.name) && isInt(p.pv, 0, LIMITS.money) &&
        isOptionalInt(p.ev, 0, LIMITS.money) && isOptionalInt(p.ac, 0, LIMITS.money) &&
        (p.ev === undefined) === (p.ac === undefined);
    if (!isList(model.periods, LIMITS.periods, period) || !model.periods.length) {
        errors.add('periods');
    } else {
        // The actual values run from the first period to the status date without a gap.
        const known = model.periods.map((p) => p.ev !== undefined);
        if (!known[0] || known.some((value, i) => i > 0 && value && !known[i - 1])) {
            errors.add('status');
        }
    }
    if (model.ask !== undefined &&
            !(isList(model.ask, EVM_KEYS.length, (k) => EVM_KEYS.includes(k)) && unique(model.ask))) {
        errors.add('ask');
    }
    if (model.method !== undefined && !EVM_METHODS.includes(model.method)) {
        errors.add('method');
    }
    const answer = model.answer;
    const value = ([key, v]) => EVM_KEYS.includes(key) &&
        (key in EVM_WORDS ? EVM_WORDS[key].includes(v) : isInt(v, -LIMITS.answer, LIMITS.answer));
    if (answer !== undefined && !(isObject(answer) && Object.entries(answer).every(value))) {
        errors.add('answer');
    }
};

const checkQuality = (model, errors) => {
    if (model.kind === 'pareto') {
        const cause = (c) => isObject(c) && isName(c.name) && isInt(c.count, 0, LIMITS.count);
        if (!isList(model.causes, LIMITS.causes, cause) || model.causes.length < 2 ||
                !unique(model.causes.map((c) => c.name))) {
            errors.add('causes');
        }
        if (!isOptionalInt(model.vital, 1, 1000)) {
            errors.add('vital');
        }
        return;
    }
    if (!isList(model.samples, LIMITS.samples, (v) => isInt(v, -LIMITS.sample, LIMITS.sample)) ||
            model.samples.length < 5) {
        errors.add('samples');
    }
    if (!isOptionalInt(model.decimals, 0, LIMITS.decimals)) {
        errors.add('decimals');
    }
    const limits = model.limits;
    if (limits !== undefined && !(isObject(limits) && isInt(limits.center, -LIMITS.sample, LIMITS.sample) &&
            isInt(limits.sigma, 1, LIMITS.sample))) {
        errors.add('limits');
    }
};


// A list of ints, or nulls for what is not filled in yet.
const isFilled = (list, max, min, top) => isList(list, max, (v) => v === null || isInt(v, min, top));

const checkRisk = (model, errors) => {
    const risk = (r) => isObject(r) && isName(r.name) && isInt(r.p, 1, LIMITS.scale) && isInt(r.i, 1, LIMITS.scale) &&
        isOptionalInt(r.prob, 0, LIMITS.percent) && isOptionalInt(r.cost, -LIMITS.money, LIMITS.money) &&
        (r.prob === undefined) === (r.cost === undefined);
    if (!isList(model.risks, LIMITS.risks, risk) || !model.risks.length || !unique(model.risks.map((r) => r.name))) {
        errors.add('risks');
    }
    const count = Array.isArray(model.risks) ? model.risks.length : 0;
    if (model.ask !== undefined &&
            !(isList(model.ask, RISK_KEYS.length, (k) => RISK_KEYS.includes(k)) && unique(model.ask))) {
        errors.add('ask');
    }
    const answer = model.answer;
    const good = isObject(answer) && Object.keys(answer).every((key) => RISK_KEYS.includes(key)) &&
        (answer.score === undefined || isFilled(answer.score, count, 0, 25)) &&
        (answer.level === undefined || isList(answer.level, count, (v) => v === null || LEVELS.includes(v))) &&
        (answer.emv === undefined || isFilled(answer.emv, count, -LIMITS.answer, LIMITS.answer)) &&
        isOptionalInt(answer.total, -LIMITS.answer, LIMITS.answer) && isOptionalInt(answer.top, 1, LIMITS.risks);
    if (answer !== undefined && !good) {
        errors.add('answer');
    }
};

const checkMonteCarlo = (model, errors) => {
    const activities = Array.isArray(model.activities) ? model.activities : [];
    const plan = validatePlan({schema: PLAN_SCHEMA, kind: 'schedule', activities, resources: []});
    if (!plan.ok || !activities.length || activities.length > LIMITS.mcactivities) {
        errors.add('activities');
    }
    if (!isOptionalInt(model.runs, 10, LIMITS.runs)) {
        errors.add('runs');
    }
    if (!isOptionalInt(model.deadline, 1, LIMITS.deadline)) {
        errors.add('deadline');
    }
    if (model.ask !== undefined && !(isList(model.ask, MC_KEYS.length, (k) => MC_KEYS.includes(k)) && unique(model.ask))) {
        errors.add('ask');
    }
    const answer = model.answer;
    if (answer !== undefined && !(isObject(answer) && Object.entries(answer)
        .every(([key, v]) => MC_KEYS.includes(key) && isInt(v, 0, LIMITS.answer)))) {
        errors.add('answer');
    }
};

const checkMakeBuy = (model, errors) => {
    const side = (s) => isObject(s) && isInt(s.fixed, 0, LIMITS.money) && isInt(s.unit, 0, LIMITS.unit);
    if (!side(model.make) || !side(model.buy) || !isInt(model.quantity, 1, LIMITS.quantity)) {
        errors.add('makebuy');
    }
    if (model.ask !== undefined &&
            !(isList(model.ask, MAKEBUY_KEYS.length, (k) => MAKEBUY_KEYS.includes(k)) && unique(model.ask))) {
        errors.add('ask');
    }
    const answer = model.answer;
    const value = ([key, v]) => MAKEBUY_KEYS.includes(key) &&
        (key === 'best' ? BEST_WORDS.includes(v) : isInt(v, 0, LIMITS.answer));
    if (answer !== undefined && !(isObject(answer) && Object.entries(answer).every(value))) {
        errors.add('answer');
    }
};

const checkVendors = (model, errors) => {
    const criterion = (c) => isObject(c) && isName(c.name) && isInt(c.weight, 1, LIMITS.weight);
    const criteria = isList(model.criteria, LIMITS.criteria, criterion) && model.criteria.length >= 2 &&
        unique(model.criteria.map((c) => c.name));
    if (!criteria) {
        errors.add('criteria');
    }
    const width = criteria ? model.criteria.length : 0;
    const vendor = (v) => isObject(v) && isName(v.name) && isList(v.scores, width, (n) => isInt(n, 0, LIMITS.rating)) &&
        v.scores.length === width;
    if (!isList(model.vendors, LIMITS.vendors, vendor) || model.vendors.length < 2 ||
            !unique(model.vendors.map((v) => v.name))) {
        errors.add('vendors');
    }
    if (model.ask !== undefined &&
            !(isList(model.ask, VENDOR_KEYS.length, (k) => VENDOR_KEYS.includes(k)) && unique(model.ask))) {
        errors.add('ask');
    }
    const answer = model.answer;
    const count = Array.isArray(model.vendors) ? model.vendors.length : 0;
    if (answer !== undefined && !(isObject(answer) && Object.keys(answer).every((key) => VENDOR_KEYS.includes(key)) &&
            (answer.totals === undefined || isFilled(answer.totals, count, 0, LIMITS.answer)) &&
            isOptionalInt(answer.best, 1, LIMITS.vendors))) {
        errors.add('answer');
    }
};

const checkForm = (model, errors) => {
    const section = (s) => isObject(s) && isName(s.title) && isOptionalInt(s.words, 1, LIMITS.words) &&
        (s.text === undefined || (typeof s.text === 'string' && length(s.text) <= LIMITS.text));
    if (!isList(model.sections, LIMITS.sections, section) || !model.sections.length ||
            !unique(model.sections.map((s) => s.title))) {
        errors.add('sections');
    }
    const rules = model.rules;
    if (rules !== undefined && !(isObject(rules) &&
            (rules.terms === undefined || isList(rules.terms, LIMITS.terms, (t) => isName(t))))) {
        errors.add('doc_rules');
    }
};

const checkStakeholders = (model, errors) => {
    const person = (p) => isObject(p) && isName(p.name) && isInt(p.power, 1, LIMITS.grade) &&
        isInt(p.interest, 1, LIMITS.grade);
    if (!isList(model.people, LIMITS.people, person) || !model.people.length || !unique(model.people.map((p) => p.name))) {
        errors.add('people');
    }
    if (!isOptionalInt(model.split, 1, LIMITS.grade - 1)) {
        errors.add('split');
    }
    if (model.ask !== undefined &&
            !(isList(model.ask, STAKEHOLDER_KEYS.length, (k) => STAKEHOLDER_KEYS.includes(k)) && unique(model.ask))) {
        errors.add('ask');
    }
    const answer = model.answer;
    const count = Array.isArray(model.people) ? model.people.length : 0;
    if (answer !== undefined && !(isObject(answer) && Object.keys(answer).every((key) => STAKEHOLDER_KEYS.includes(key)) &&
            (answer.quadrant === undefined || isList(answer.quadrant, count, (v) => v === null || QUADRANTS.includes(v))) &&
            isOptionalInt(answer.closely, 0, LIMITS.people) && isOptionalInt(answer.top, 1, LIMITS.people))) {
        errors.add('answer');
    }
};

const checkChange = (model, errors) => {
    const base = model.base;
    if (!(isObject(base) && isInt(base.days, 1, LIMITS.deadline) && isInt(base.cost, 0, LIMITS.money))) {
        errors.add('base');
    }
    if (!isOptionalInt(model.tolerance, 0, LIMITS.percent)) {
        errors.add('tolerance');
    }
    const request = (r) => isObject(r) && isName(r.name) && isInt(r.days, -LIMITS.change, LIMITS.change) &&
        isInt(r.cost, -LIMITS.money, LIMITS.money);
    if (!isList(model.requests, LIMITS.requests, request) || !model.requests.length ||
            !unique(model.requests.map((r) => r.name))) {
        errors.add('requests');
    }
    if (model.ask !== undefined &&
            !(isList(model.ask, CHANGE_KEYS.length, (k) => CHANGE_KEYS.includes(k)) && unique(model.ask))) {
        errors.add('ask');
    }
    const answer = model.answer;
    const count = Array.isArray(model.requests) ? model.requests.length : 0;
    const money = LIMITS.answer;
    if (answer !== undefined && !(isObject(answer) && Object.keys(answer).every((key) => CHANGE_KEYS.includes(key)) &&
            isOptionalInt(answer.newdays, -money, money) && isOptionalInt(answer.newcost, -money, money) &&
            isOptionalInt(answer.dayspct, -money, money) && isOptionalInt(answer.costpct, -money, money) &&
            (answer.route === undefined || isList(answer.route, count, (v) => v === null || ROUTES.includes(v))) &&
            isOptionalInt(answer.boards, 0, LIMITS.requests))) {
        errors.add('answer');
    }
};

const CHECKS = {order: checkCards, sort: checkCards, scrum: checkScrum, kanban: checkKanban, story: checkDoc,
    evm: checkEvm, pareto: checkQuality, control: checkQuality, risk: checkRisk, montecarlo: checkMonteCarlo,
    makebuy: checkMakeBuy, vendors: checkVendors, form: checkForm, stakeholders: checkStakeholders, change: checkChange};

/**
 * Validate a process model.
 *
 * @param {*} model
 * @returns {{ok: boolean, errors: string[]}} error codes in the order found, each once
 */
export const validate = (model) => {
    const errors = new Set();
    const result = () => ({ok: errors.size === 0, errors: Array.from(errors)});
    if (!isObject(model)) {
        errors.add('not_object');
        return result();
    }
    if (typeof model.kind !== 'string' || !Object.prototype.hasOwnProperty.call(SCHEMA_OF_KIND, model.kind)) {
        errors.add('kind');
        return result();
    }
    if (model.schema !== SCHEMA_OF_KIND[model.kind]) {
        errors.add('schema');
    }
    const meta = model.meta;
    if (meta !== undefined && !(isObject(meta) && (meta.title === undefined ||
            (typeof meta.title === 'string' && length(meta.title) <= 200)))) {
        errors.add('meta');
    }
    if (!isOptionalInt(model.seed, 0, LIMITS.seed)) {
        errors.add('seed');
    }
    CHECKS[model.kind](model, errors);
    return result();
};

/**
 * Parse and validate the JSON text of a process model.
 *
 * @param {string} raw
 * @returns {{model: Object|null, errors: string[]}} model is null when there are errors
 */
export const parseProcess = (raw) => {
    if (typeof raw !== 'string') {
        return {model: null, errors: ['not_json']};
    }
    if (new TextEncoder().encode(raw).length > LIMITS.bytes) {
        return {model: null, errors: ['too_large']};
    }
    let model;
    try {
        model = JSON.parse(raw);
    } catch (e) {
        return {model: null, errors: ['not_json']};
    }
    const {ok, errors} = validate(model);
    return {model: ok ? model : null, errors};
};

/**
 * An empty model of a kind.
 *
 * @param {string} kind
 * @returns {Object}
 */
export const blank = (kind) => {
    const head = {schema: SCHEMA_OF_KIND[kind], kind};
    if (kind === 'order') {
        return {...head, cards: []};
    }
    if (kind === 'sort') {
        return {...head, categories: [], cards: []};
    }
    if (kind === 'scrum') {
        return {...head, sprintDays: 10, capacity: 20, members: [], items: []};
    }
    if (kind === 'kanban') {
        return {...head, columns: [{id: 'todo', name: 'To do'}, {id: 'doing', name: 'Doing', wip: 2, workers: 2},
            {id: 'done', name: 'Done'}], items: []};
    }
    if (kind === 'evm') {
        return {...head, bac: 100000, periods: [{name: 'P1', pv: 0, ev: 0, ac: 0}]};
    }
    if (kind === 'pareto') {
        return {...head, causes: [{name: 'A', count: 1}, {name: 'B', count: 1}]};
    }
    if (kind === 'control') {
        return {...head, samples: [0, 0, 0, 0, 0]};
    }
    if (kind === 'risk') {
        return {...head, risks: [{name: 'Risk 1', p: 3, i: 3}]};
    }
    if (kind === 'montecarlo') {
        return {...head, activities: [{id: 'A', name: 'Activity', optimistic: 2, likely: 4, pessimistic: 8}]};
    }
    if (kind === 'makebuy') {
        return {...head, quantity: 100, make: {fixed: 10000, unit: 20}, buy: {fixed: 0, unit: 60}};
    }
    if (kind === 'vendors') {
        return {...head, criteria: [{name: 'Price', weight: 5}, {name: 'Quality', weight: 3}],
            vendors: [{name: 'Vendor A', scores: [3, 3]}, {name: 'Vendor B', scores: [3, 3]}]};
    }
    if (kind === 'form') {
        return {...head, sections: [{title: 'Section 1', words: 5}]};
    }
    if (kind === 'stakeholders') {
        return {...head, people: [{name: 'Stakeholder 1', power: 5, interest: 5}]};
    }
    if (kind === 'change') {
        return {...head, base: {days: 100, cost: 100000}, requests: [{name: 'Request 1', days: 2, cost: 1000}]};
    }
    return {...head, story: '', criteria: ''};
};
