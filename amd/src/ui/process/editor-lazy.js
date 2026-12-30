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
 * The process exercises: cards to order or sort, a Scrum sprint, a Kanban board, a user story, earned value, the
 * Pareto and control charts of quality, risks, a Monte Carlo run, procurement, stakeholders, change requests and forms of
 * sections. Four modes:
 *
 * - view: the model as it is, nothing to change;
 * - practice: the exercise is tried on the page and checks itself;
 * - answer: the response of a question, without any hint;
 * - author: the teacher writes the exercise as text.
 *
 * @module     filter_projectlab/ui/process/editor-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import {getString, getStrings} from 'core/str';
import {validate, EVM_KEYS, EVM_WORDS, LIMITS, ASK_OF_KIND, LEVELS, BEST_WORDS} from '../../engine/process/model-lazy';
import {toText, fromText} from '../../engine/process/text-lazy';
import {simulate} from '../../engine/process/scrum-lazy';
import {run} from '../../engine/process/kanban-lazy';
import {lint, lintForm} from '../../engine/process/lint-lazy';
import {compute, statusOf, curves, RATIOS} from '../../engine/process/evm-lazy';
import {pareto, control, VITAL} from '../../engine/process/quality-lazy';
import {gradeCards, gradeScrum, gradeEvm, gradeRisk, startOf} from '../../engine/process/check-lazy';
import {assess, matrix, levelOf, simulate as monteCarlo} from '../../engine/process/risk-lazy';
import {makeBuy, rate} from '../../engine/process/procure-lazy';
import {grid, impact, QUADRANTS, ROUTES, SPLIT, TOLERANCE} from '../../engine/process/govern-lazy';
import {formatLinks} from '../../engine/plan/model-lazy';
import {formatFixed, parseFixed} from '../../engine/fixed-lazy';
import {drawBurndown, drawFlow, drawScurve, drawPareto, drawControl, drawHistogram} from './charts-lazy';

const component = 'filter_projectlab';

// The exercises of risk, procurement and governance: the prefix of the names of their values, and the lists in an answer.
const FAMILY = {risk: 'risk', montecarlo: 'mc', makebuy: 'mb', vendors: 'vendor', stakeholders: 'sh', change: 'chg'};
const LISTS = ['score', 'level', 'emv', 'totals', 'quadrant', 'route'];

const KEYS = ['proc_burndown', 'proc_flow', 'proc_check_role', 'proc_check_goal', 'proc_check_benefit',
    'proc_check_scenarios', 'proc_check_form', 'proc_check_terms', 'proc_met_capacity', 'proc_met_commitment',
    'proc_met_value', 'proc_met_must', 'proc_event_block', 'proc_event_absence', 'proc_event_add', 'proc_nocategory'].concat(
    EVM_KEYS.map((key) => `evm_${key}`),
    Object.entries(EVM_WORDS).flatMap(([key, words]) => words.map((word) => `evm_word_${key}_${word}`)),
    ['evm_pv', 'evm_ev', 'evm_ac', 'evm_bac', 'evm_scurve', 'evm_method_typical', 'evm_method_atypical',
        'evm_method_combined', 'quality_pareto_chart', 'quality_control_chart', 'quality_center', 'quality_sigma',
        'quality_ucl', 'quality_lcl', 'quality_limits', 'quality_runs'],
    Object.entries(ASK_OF_KIND).flatMap(([kind, keys]) => keys.map((key) => `${FAMILY[kind]}_${key}`)),
    LEVELS.map((word) => `risk_word_${word}`),
    BEST_WORDS.map((word) => `mb_word_${word}`),
    ['mc_chance_unit', 'sh_power', 'sh_interest', 'form_section', 'chg_base'],
    QUADRANTS.map((word) => `sh_word_${word}`),
    ROUTES.map((word) => `chg_word_${word}`),
);

// The values an earned value exercise asks for unless it says which.
const ASKED = ['cv', 'sv', 'cpi', 'spi', 'eac'];

// The values of a change that can be negative.
const CHANGE_SIGNED = ['newdays', 'newcost', 'dayspct', 'costpct'];

let counter = 0;

const clone = (value) => JSON.parse(JSON.stringify(value));

const loadStrings = async() => {
    const values = await getStrings(KEYS.map((key) => ({key, component})));
    return Object.fromEntries(KEYS.map((key, i) => [key, values[i]]));
};

class ProcessEditor {
    constructor(host, settings, names) {
        this.host = host;
        this.names = names;
        this.mode = settings.task?.type || 'practice';
        this.onChange = settings.onChange || (() => null);
        this.label = settings.label || '';
        this.uniqid = `projectlab-process-${++counter}`;
        this.setModel(clone(settings.model));
    }

    // The model of the exercise and what is being done with it.
    setModel(model) {
        this.model = model;
        this.state = this.mode === 'practice' ? startOf(model) : model;
        this.plan = (this.mode === 'practice' ? [] : model.plans?.[0] || []).slice();
        this.plans = [];
        this.days = 0;
        this.result = null;
        this.sim = null;
    }

    get kind() {
        return this.model.kind;
    }

    region(name) {
        return this.host.querySelector(`[data-region="${name}"]`);
    }

    async start() {
        this.host.addEventListener('click', (e) => this.onClick(e));
        this.host.addEventListener('change', (e) => this.onField(e));
        this.host.addEventListener('input', (e) => this.onInput(e));
        if (this.mode === 'author') {
            const source = this.region('source');
            source.value = this.kind === 'story' || this.kind === 'kanban' ? '' : toText(this.model);
        }
        await this.render();
    }

    emit() {
        this.onChange(JSON.stringify(this.state));
    }

    // Draw the body again; the focus stays on the control with the same key.
    async render() {
        const turn = this.turn = (this.turn || 0) + 1;
        const context = {uniqid: this.uniqid, ...this.context()};
        const {html, js} = await Templates.renderForPromise(`filter_projectlab/process_${this.template()}`, context);
        if (turn !== this.turn) {
            return;
        }
        const key = this.host.contains(document.activeElement) ? document.activeElement.dataset.key : undefined;
        const body = this.region('body');
        await Templates.replaceNodeContents(body, html, js);
        if (key !== undefined) {
            body.querySelector(`[data-key="${CSS.escape(key)}"]`)?.focus();
        }
        this.drawCharts();
        await this.report();
    }

    template() {
        return this.kind === 'order' || this.kind === 'sort' ? 'cards' : this.kind;
    }

    // The name of a value that a risk or procurement exercise asks for.
    valueName(key) {
        return this.names[`${FAMILY[this.kind]}_${key}`];
    }

    // The fields for the scalar values asked; a word or the place of one of the rows is chosen from a list.
    askedFields(keys, choices) {
        const given = this.state.answer || {};
        return keys.map((key) => ({key, label: this.valueName(key), isword: key in choices, value: given[key] ?? '',
            options: (choices[key] || []).map((option) => ({...option, selected: given[key] === option.value}))}));
    }

    context() {
        // The teacher sees the exercise as it was written, the student the state of the work.
        const mode = this.mode === 'author' ? 'view' : this.mode;
        const flags = {practice: mode === 'practice', answer: mode === 'answer', view: mode === 'view',
            active: mode !== 'view'};
        return {...flags, ...this[`${this.template()}Context`](mode)};
    }

    cardsContext(mode) {
        const {cards} = this.state;
        const order = this.kind === 'order';
        const list = cards.map((card, index) => ({index, text: card.text, first: index === 0,
            last: index === cards.length - 1,
            options: order ? [] : this.model.categories.map((name) => ({name, selected: card.category === name}))}));
        let groups = [];
        if (!order && mode === 'view') {
            const named = (name, own) => ({name, cards: list.filter((c) => own(cards[c.index]))});
            groups = this.model.categories.map((name) => named(name, (card) => card.category === name));
            const rest = named(this.names.proc_nocategory, (card) => !this.model.categories.includes(card.category));
            if (rest.cards.length) {
                groups.push(rest);
            }
        }
        return {order, sort: !order, cards: list, groups};
    }

    scrumContext(mode) {
        const model = this.model;
        const items = new Map(model.items.map((i) => [i.id, i]));
        const ran = this.plans.length ? simulate(model, this.plans) : null;
        const left = ran?.remaining || {};
        const done = (id) => left[id] === 0;
        const plan = mode === 'view' ? model.plans?.[0] || [] : this.plan;
        const item = (i) => ({...i, value: i.value || 0, left: left[i.id] ?? i.points});
        const subject = (e) => (e.type === 'absence' ? e.member : items.get(e.item)?.name);
        const events = (model.events || []).map((e) => ({text: `${this.names[`proc_event_${e.type}`]}: ${subject(e)}`,
            sprint: e.sprint, day: e.day, days: e.days || 1}));
        const results = (ran?.sprints || []).map((s, i) => ({index: i, number: i + 1, committed: s.committed,
            points: s.points, value: s.value, done: s.done.join(', ')}));
        const count = this.plans.length;
        return {
            days: model.sprintDays, capacity: model.capacity, spread: model.spread || 0, members: model.members,
            events, hasevents: events.length > 0, goalvalue: model.goal?.value ?? null,
            must: (model.goal?.must || []).join(', '),
            backlog: model.items.filter((i) => !plan.includes(i.id) && !done(i.id)).map(item),
            plan: plan.filter((id) => !done(id)).map((id, index, all) => ({...item(items.get(id)), first: index === 0,
                last: index === all.length - 1})),
            planned: plan.filter((id) => !done(id)).reduce((all, id) => all + items.get(id).points, 0),
            sprint: count + 1, more: count < (model.sprints || 1), results, hasresults: results.length > 0,
        };
    }

    kanbanContext() {
        const board = run(this.state, this.days);
        const columns = this.state.columns.map((column, i) => ({
            id: column.id, name: column.name, wip: column.wip || 0, count: board.columns[i].length,
            colour: i % 8, limited: i > 0 && i < this.state.columns.length - 1, workers: column.workers || 0,
            cards: board.columns[i],
        }));
        return {columns, day: this.days, done: board.done.length,
            cycle: board.cycle === null ? '-' : formatFixed(Math.round(board.cycle / 100), 1)};
    }

    // A number as it is typed and shown: indices with three decimals, money whole.
    evmText(key, value) {
        if (value === null || value === undefined) {
            return '';
        }
        return RATIOS.includes(key) ? formatFixed(value, 3) : String(value);
    }

    evmContext(mode) {
        const model = this.model;
        const result = compute(model);
        const status = statusOf(model);
        const given = this.state.answer || {};
        const periods = model.periods.map((p, i) => ({name: p.name, pv: p.pv, ev: p.ev ?? '', ac: p.ac ?? '',
            status: i === status}));
        const label = (key) => this.names[`evm_${key}`];
        const word = (key, value) => this.names[`evm_word_${key}_${value}`];
        const asked = (model.ask || ASKED).filter((key) => result[key] !== null).map((key) => ({
            key, label: label(key), isword: key in EVM_WORDS, value: this.evmText(key, given[key]),
            options: (EVM_WORDS[key] || []).map((value) => ({value, label: word(key, value), selected: given[key] === value})),
        }));
        const results = EVM_KEYS.filter((key) => result[key] !== null).map((key) => ({label: label(key),
            value: key in EVM_WORDS ? word(key, result[key]) : this.evmText(key, result[key])}));
        return {bac: model.bac, method: model.method ? this.names[`evm_method_${model.method}`] : '', periods, asked,
            results: mode === 'view' ? results : []};
    }

    paretoContext() {
        const data = pareto(this.model);
        const percent = (value) => `${formatFixed(value, 1)} %`;
        const rows = data.rows.map((row, i) => ({name: row.name, count: row.count, share: percent(row.share),
            cumulative: percent(row.cumulative), vital: i < data.vital}));
        const reached = data.vital ? data.rows[data.vital - 1].cumulative : 0;
        const summary = data.vital ? `: ${data.vital} / ${rows.length}, ${percent(reached)}` : '';
        return {rows, summary: this.names.quality_pareto_chart + summary};
    }

    controlContext() {
        const data = control(this.model);
        const decimals = this.model.decimals || 0;
        const show = (value) => formatFixed(value, decimals);
        const facts = ['center', 'sigma', 'ucl', 'lcl']
            .map((key) => ({label: this.names[`quality_${key}`], value: show(data[key])}));
        const list = data.flags.filter((f) => f.limit).map((f) => ({
            text: this.names.quality_limits.replace('{$a}', f.index + 1)}));
        // A run is told once, from its first to its last sample.
        let start = null;
        const closeRun = (end) => {
            if (start !== null && end - start >= 1) {
                list.push({text: this.names.quality_runs.replace('{$a->from}', start + 1).replace('{$a->to}', end + 1)});
            }
            start = null;
        };
        data.flags.forEach((f, i) => {
            if (f.run && start === null) {
                start = i;
            } else if (!f.run) {
                closeRun(i - 1);
            }
        });
        closeRun(data.flags.length - 1);
        return {facts, signals: list.length > 0, list};
    }


    riskContext(mode) {
        const model = this.model;
        const result = assess(model);
        const keys = (model.ask || ASK_OF_KIND.risk).filter((key) => (key !== 'emv' && key !== 'total') || result.total !== null);
        const view = mode === 'view';
        const given = this.state.answer || {};
        const rows = model.risks.map((r, index) => ({index, number: index + 1, name: r.name, p: r.p, i: r.i, prob: r.prob ?? '',
            cost: r.cost ?? '', score: result.rows[index].score, level: result.rows[index].level,
            levelname: this.names[`risk_word_${result.rows[index].level}`], emv: result.rows[index].emv ?? '',
            givenscore: given.score?.[index] ?? '', givenemv: given.emv?.[index] ?? '',
            options: LEVELS.map((value) => ({value, label: this.names[`risk_word_${value}`],
                selected: given.level?.[index] === value}))}));
        const cells = matrix(model);
        const grid = [5, 4, 3, 2, 1].map((impact) => ({impact, cells: [1, 2, 3, 4, 5].map((p) => ({
            level: levelOf(p * impact),
            risks: cells[impact - 1][p - 1].join(', ')}))}));
        const scalar = keys.filter((key) => key === 'total' || key === 'top');
        const choices = {top: model.risks.map((r, i) => ({value: i + 1, label: `${i + 1}. ${r.name}`}))};
        const money = result.total !== null;
        return {rows, grid, columns: [1, 2, 3, 4, 5], money,
            askscore: keys.includes('score'), asklevel: keys.includes('level'), askemv: money && keys.includes('emv'),
            showscore: view || keys.includes('score'), showlevel: view || keys.includes('level'),
            showemv: money && (view || keys.includes('emv')),
            total: result.total === null ? '' : String(result.total),
            top: `${result.top}. ${model.risks[result.top - 1].name}`,
            asked: this.askedFields(scalar, choices)};
    }

    montecarloContext(mode) {
        const model = this.model;
        this.sim = this.sim || monteCarlo(model);
        const sim = this.sim;
        const view = mode === 'view';
        const activities = model.activities.map((a) => ({id: a.id, name: a.name,
            estimate: a.duration === undefined ? `${a.optimistic} / ${a.likely} / ${a.pessimistic}` : String(a.duration),
            after: formatLinks(a.after)}));
        let sofar = 0;
        const counts = sim.histogram.map((h) => {
            sofar += h.count;
            return {duration: h.duration, count: h.count, cumulative: `${formatFixed(Math.round(sofar * 1000 / sim.runs), 1)} %`};
        });
        const keys = (model.ask || ASK_OF_KIND.montecarlo).filter((key) => sim[key] !== null);
        const results = ASK_OF_KIND.montecarlo.filter((key) => sim[key] !== null).map((key) => ({label: this.valueName(key),
            value: key === 'chance' ? `${sim[key]} ${this.names.mc_chance_unit}` : String(sim[key])}));
        return {runs: sim.runs, deadline: model.deadline ?? '', activities, counts, results: view ? results : [],
            asked: this.askedFields(keys, {})};
    }

    makebuyContext(mode) {
        const model = this.model;
        const result = makeBuy(model);
        const keys = (model.ask || ASK_OF_KIND.makebuy).filter((key) => result[key] !== null);
        const word = (value) => this.names[`mb_word_${value}`];
        const results = ASK_OF_KIND.makebuy.filter((key) => result[key] !== null).map((key) => ({label: this.valueName(key),
            value: key === 'best' ? word(result.best) : String(result[key])}));
        const choices = {best: BEST_WORDS.map((value) => ({value, label: word(value)}))};
        return {quantity: model.quantity, results: mode === 'view' ? results : [],
            ways: [{name: this.names.mb_word_make, ...model.make}, {name: this.names.mb_word_buy, ...model.buy}],
            asked: this.askedFields(keys, choices)};
    }

    vendorsContext(mode) {
        const model = this.model;
        const result = rate(model);
        const keys = model.ask || ASK_OF_KIND.vendors;
        const given = this.state.answer || {};
        const vendors = model.vendors.map((v, index) => ({index, name: v.name, scores: v.scores.map((score) => ({score})),
            total: result.totals[index], given: given.totals?.[index] ?? ''}));
        const choices = {best: model.vendors.map((v, i) => ({value: i + 1, label: v.name}))};
        return {criteria: model.criteria, vendors, asktotals: keys.includes('totals') && mode !== 'view',
            best: result.tied.map((i) => model.vendors[i - 1].name).join(', '),
            asked: this.askedFields(keys.filter((key) => key === 'best'), choices)};
    }

    stakeholdersContext(mode) {
        const model = this.model;
        const result = grid(model);
        const split = model.split ?? SPLIT;
        const keys = model.ask || ASK_OF_KIND.stakeholders;
        const given = this.state.answer || {};
        const word = (quadrant) => this.names[`sh_word_${quadrant}`];
        const people = model.people.map((p, index) => ({index, name: p.name, power: p.power, interest: p.interest,
            quadrantname: word(result.rows[index].quadrant),
            options: QUADRANTS.map((value) => ({value, label: word(value), selected: given.quadrant?.[index] === value}))}));
        const cell = (quadrant) => ({name: word(quadrant), people: model.people
            .filter((p, i) => result.rows[i].quadrant === quadrant).map((p) => p.name).join(', ')});
        const power = this.names.sh_power;
        const interest = this.names.sh_interest;
        const choices = {top: model.people.map((p, i) => ({value: i + 1, label: `${i + 1}. ${p.name}`}))};
        return {people, split, askquadrant: keys.includes('quadrant') && mode !== 'view',
            heads: [`${interest} ≤ ${split}`, `${interest} > ${split}`],
            grid: [{label: `${power} > ${split}`, cells: [cell('satisfied'), cell('closely')]},
                {label: `${power} ≤ ${split}`, cells: [cell('monitor'), cell('informed')]}],
            closely: String(result.closely), top: `${result.top}. ${model.people[result.top - 1].name}`,
            asked: this.askedFields(keys.filter((key) => key !== 'quadrant'), choices)};
    }

    changeContext(mode) {
        const model = this.model;
        const result = impact(model);
        const keys = (model.ask || ASK_OF_KIND.change).filter((key) => result[key] !== null);
        const given = this.state.answer || {};
        const word = (route) => this.names[`chg_word_${route}`];
        const requests = model.requests.map((r, index) => ({index, name: r.name, days: r.days, cost: r.cost,
            routename: word(result.route[index]),
            options: ROUTES.map((value) => ({value, label: word(value), selected: given.route?.[index] === value}))}));
        const results = ASK_OF_KIND.change.filter((key) => key !== 'route' && result[key] !== null)
            .map((key) => ({label: this.valueName(key), value: String(result[key])}));
        const basetext = this.names.chg_base.replace('{$a->days}', model.base.days).replace('{$a->cost}', model.base.cost);
        return {basetext, tolerance: model.tolerance ?? TOLERANCE, requests,
            askroute: keys.includes('route') && mode !== 'view', results: mode === 'view' ? results : [],
            asked: this.askedFields(keys.filter((key) => key !== 'route'), {})};
    }

    formContext() {
        const texts = this.state.sections || [];
        return {sections: this.model.sections.map((s, index) => ({index, number: index + 1, title: s.title,
            words: s.words || 1, text: texts[index]?.text || ''}))};
    }

    storyContext() {
        const rules = this.model.rules || {};
        return {story: this.state.story || '', criteria: this.state.criteria || '', scenarios: rules.scenarios || 1};
    }

    drawCharts() {
        const scurve = this.region('scurve');
        if (scurve) {
            const {names} = this;
            scurve.replaceChildren(drawScurve(curves(this.model), [names.evm_pv, names.evm_ev, names.evm_ac],
                names.evm_scurve));
        }
        const histogram = this.region('histogram');
        if (histogram) {
            const sim = this.sim || monteCarlo(this.model);
            histogram.replaceChildren(drawHistogram(sim.histogram, this.model.deadline, this.names.mc_histogram));
        }
        const chart = this.region('chart');
        if (chart && this.kind === 'pareto') {
            chart.replaceChildren(drawPareto(pareto(this.model), this.model.vital ?? VITAL, this.names.quality_pareto_chart));
        } else if (chart) {
            chart.replaceChildren(drawControl(control(this.model), this.model.samples, this.names.quality_control_chart));
        }
        this.host.querySelectorAll('[data-burndown]').forEach((box) => {
            const sprint = simulate(this.model, this.plans).sprints[Number(box.dataset.burndown)];
            box.replaceChildren(drawBurndown(sprint.burndown, this.names.proc_burndown));
        });
        const flow = this.region('flow');
        if (flow) {
            const board = run(this.state, this.days);
            flow.replaceChildren(drawFlow(board.flow, this.state.columns.map((c) => c.name), this.names.proc_flow));
        }
    }

    // What the exercise says about the work: after "check" for cards, as it is typed for a story.
    async report() {
        const box = this.region('report');
        if (!box || this.mode !== 'practice') {
            return;
        }
        const lines = [];
        const line = (ok, text) => lines.push({ok, text});
        if (this.kind === 'form') {
            const result = lintForm(this.model, this.state);
            Object.entries(result.checks).forEach(([key, ok]) => line(ok, key === 'terms' ? this.names.proc_check_terms
                : this.names.form_section.replace('{$a}', result.titles[Number(key.slice(8)) - 1])));
            if (result.vague.length) {
                line(false, await getString('proc_vague', component, result.vague.join(', ')));
            }
        } else if (this.kind === 'story') {
            const result = lint(this.state, this.model.rules || {});
            Object.entries(result.checks).forEach(([key, ok]) => line(ok, this.names[`proc_check_${key}`]));
            if (result.vague.length) {
                line(false, await getString('proc_vague', component, result.vague.join(', ')));
            }
        } else if (this.kind in FAMILY && this.result) {
            this.result.keys.forEach((key) => line(!this.result.wrong.includes(key), this.valueName(key)));
        } else if (this.kind === 'evm' && this.result) {
            const values = compute(this.model);
            (this.model.ask || ASKED).filter((key) => values[key] !== null)
                .forEach((key) => line(!this.result.wrong.includes(key), this.names[`evm_${key}`]));
        } else if (this.result?.met) {
            Object.entries(this.result.met).forEach(([key, ok]) => line(ok, this.names[`proc_met_${key}`]));
        } else if (this.result) {
            line(this.result.fraction === 1000, await getString('proc_score', component,
                {right: this.result.right, total: this.result.total}));
        }
        const list = document.createElement('ul');
        list.className = 'filter-projectlab-report';
        lines.forEach(({ok, text}) => {
            const item = document.createElement('li');
            item.className = ok ? 'projectlab-ok' : 'projectlab-no';
            item.textContent = `${ok ? '✓' : '✗'} ${text}`;
            list.append(item);
        });
        box.replaceChildren(list);
    }

    move(list, index, step) {
        const other = index + step;
        if (index >= 0 && other >= 0 && other < list.length) {
            [list[index], list[other]] = [list[other], list[index]];
        }
    }

    planChanged() {
        if (this.mode === 'answer') {
            this.state.plans = this.plan.length ? [this.plan.slice()] : [];
            this.emit();
        }
        this.result = null;
    }

    onClick(e) {
        const button = e.target.closest('button[data-action]');
        if (!button) {
            return;
        }
        const {action, id} = button.dataset;
        const index = Number(button.dataset.index);
        const step = action === 'up' ? -1 : 1;
        if ((action === 'up' || action === 'down') && this.kind === 'order') {
            this.move(this.state.cards, index, step);
            this.result = null;
            this.emit();
        } else if (action === 'up' || action === 'down') {
            this.move(this.plan, this.plan.indexOf(id), step);
            this.planChanged();
        } else if (action === 'add') {
            this.plan.push(id);
            this.planChanged();
        } else if (action === 'drop') {
            this.plan = this.plan.filter((other) => other !== id);
            this.planChanged();
        } else if (action === 'check') {
            this.result = this.grade();
        } else if (action === 'runsprint') {
            this.plans.push(this.plan.slice());
            // The goal belongs to the first sprint.
            this.result = this.plans.length === 1 ? gradeScrum(this.model, {plans: this.plans}) : null;
            const {remaining} = simulate(this.model, this.plans);
            this.plan = this.plan.filter((other) => remaining[other] > 0);
        } else if (action === 'day' || action === 'week') {
            this.days = Math.min(200, this.days + (action === 'day' ? 1 : 5));
        } else if (action === 'reset') {
            this.setModel(this.model);
        } else {
            return;
        }
        this.render();
    }

    onField(e) {
        const field = e.target.closest('[data-field]');
        if (!field) {
            return;
        }
        const name = field.dataset.field;
        if (name === 'category') {
            this.state.cards[Number(field.dataset.index)].category = field.value || undefined;
            this.result = null;
            this.emit();
        } else if (name === 'wip') {
            const column = this.state.columns.find((c) => c.id === field.dataset.id);
            column.wip = Math.max(0, Math.min(50, Math.trunc(Number(field.value)) || 0));
            this.emit();
        } else if (name === 'evm') {
            this.setAnswer(field.dataset.id, field.value);
        } else if (name === 'ans') {
            this.setValue(field.dataset.id, Number(field.dataset.index), field.value);
        } else if (name === 'source') {
            this.readSource(field.value);
            return;
        } else {
            return;
        }
        this.render();
    }

    // What a student typed for an asked value; a text that is not a number takes the value away.
    setAnswer(key, text) {
        const word = key in EVM_WORDS;
        let value;
        if (word) {
            value = EVM_WORDS[key].includes(text) ? text : null;
        } else {
            value = parseFixed(text, RATIOS.includes(key) ? 3 : 0);
        }
        const answer = {...this.state.answer};
        if (value === null || (!word && Math.abs(value) > LIMITS.answer)) {
            delete answer[key];
        } else {
            answer[key] = value;
        }
        this.state.answer = answer;
        this.result = null;
        this.emit();
    }


    // Mark the work of the student with the rule of the kind of exercise.
    grade() {
        if (this.kind in FAMILY) {
            return gradeRisk(this.model, this.state);
        }
        return this.kind === 'evm' ? gradeEvm(this.model, this.state) : gradeCards(this.model, this.state);
    }

    // The most rows a list of the exercise can have, for the answer that names one of them.
    listLimit(key) {
        if (key === 'best') {
            return LIMITS.vendors;
        }
        return this.kind === 'stakeholders' ? LIMITS.people : LIMITS.risks;
    }

    // The answers that can be negative.
    signedKeys() {
        if (this.kind === 'risk') {
            return ['emv', 'total'];
        }
        return this.kind === 'change' ? CHANGE_SIGNED : [];
    }

    // The range of a number a student can give for a value of risk or procurement.
    rangeOf(key) {
        const money = LIMITS.answer;
        if (key === 'score') {
            return [0, 25];
        }
        if (key === 'top' || (key === 'best' && this.kind === 'vendors')) {
            return [1, this.listLimit(key)];
        }
        if (key === 'closely') {
            return [0, LIMITS.people];
        }
        if (key === 'boards') {
            return [0, LIMITS.requests];
        }
        const signed = this.signedKeys();
        return signed.includes(key) ? [-money, money] : [0, money];
    }

    // What a student typed or chose for a value of risk or procurement; what is not a number or a word is taken away.
    setValue(key, index, text) {
        const words = {level: LEVELS, quadrant: QUADRANTS, route: ROUTES,
            best: this.kind === 'makebuy' ? BEST_WORDS : null}[key];
        let value = null;
        if (words) {
            value = words.includes(text) ? text : null;
        } else {
            const [low, high] = this.rangeOf(key);
            const number = parseFixed(text, 0);
            value = number !== null && number >= low && number <= high ? number : null;
        }
        const answer = {...this.state.answer};
        if (LISTS.includes(key)) {
            const list = (answer[key] || []).slice();
            while (list.length <= index) {
                list.push(null);
            }
            list[index] = value;
            if (list.every((v) => v === null)) {
                delete answer[key];
            } else {
                answer[key] = list;
            }
        } else if (value === null) {
            delete answer[key];
        } else {
            answer[key] = value;
        }
        this.state.answer = answer;
        this.result = null;
        this.emit();
    }

    // The texts of a story are not drawn again while they are typed.
    onInput(e) {
        const name = e.target.dataset?.field;
        if (name === 'story' || name === 'criteria') {
            this.state[name] = e.target.value;
            this.emit();
            this.report();
        } else if (name === 'section') {
            this.state.sections[Number(e.target.dataset.index)].text = e.target.value;
            this.emit();
            this.report();
        }
    }

    // The exercise as the teacher writes it.
    async readSource(text) {
        const model = fromText(text, this.model);
        const checked = model && validate(model);
        const error = this.region('error');
        error.hidden = !!checked?.ok;
        error.textContent = checked?.ok ? ''
            : await getString('proc_badsource', component, checked ? checked.errors.join(', ') : '');
        if (checked?.ok) {
            this.setModel(model);
            this.emit();
            await this.render();
        }
    }
}

/**
 * Show a process exercise.
 *
 * @param {HTMLElement} host emptied and filled
 * @param {Object} settings model (valid), label, onChange(json), task {type: view|practice|answer|author}
 * @returns {Promise<ProcessEditor>}
 */
export const createProcessEditor = async(host, settings) => {
    const names = await loadStrings();
    const editor = new ProcessEditor(host, settings, names);
    const {kind} = editor.model;
    // A Kanban board is not marked and has no text form; a story is its own text.
    const source = editor.mode === 'author' && kind !== 'story' && kind !== 'kanban';
    const rules = editor.mode === 'author' && kind === 'story';
    const {html, js} = await Templates.renderForPromise('filter_projectlab/process', {
        uniqid: editor.uniqid, label: editor.label, source, rules,
        scenarios: editor.model.rules?.scenarios || 1, terms: (editor.model.rules?.terms || []).join(', '),
        sourcehelp: source ? await getString(`proc_help_${kind}`, component) : '',
    });
    await Templates.replaceNodeContents(host, html, js);
    if (rules) {
        // The rules of a story are two fields; its texts are the example answer.
        host.addEventListener('change', (e) => {
            const name = e.target.dataset?.rule;
            if (!name) {
                return;
            }
            const next = {...editor.model.rules};
            if (name === 'scenarios') {
                next.scenarios = Math.max(1, Math.min(10, Math.trunc(Number(e.target.value)) || 1));
            } else {
                next.terms = e.target.value.split(',').map((t) => t.trim()).filter((t) => t !== '').slice(0, 20);
            }
            editor.model.rules = next;
            editor.emit();
        });
        editor.mode = 'answer';
        editor.setModel(editor.model);
    }
    await editor.start();
    return editor;
};
