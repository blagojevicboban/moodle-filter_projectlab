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
 * The process exercises: cards to order or sort, a Scrum sprint, a Kanban board, a user story, earned value and the
 * Pareto and control charts of quality. Four modes:
 *
 * - view: the model as it is, nothing to change;
 * - practice: the exercise is tried on the page and checks itself;
 * - answer: the response of a question, without any hint;
 * - author: the teacher writes the exercise as text.
 *
 * @module     filter_projectlab/ui/process/editor
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import {getString, getStrings} from 'core/str';
import {validate, EVM_KEYS, EVM_WORDS, LIMITS} from '../../engine/process/model';
import {toText, fromText} from '../../engine/process/text';
import {simulate} from '../../engine/process/scrum';
import {run} from '../../engine/process/kanban';
import {lint} from '../../engine/process/lint';
import {compute, statusOf, curves, RATIOS} from '../../engine/process/evm';
import {pareto, control, VITAL} from '../../engine/process/quality';
import {gradeCards, gradeScrum, gradeEvm, startOf} from '../../engine/process/check';
import {formatFixed, parseFixed} from '../../engine/fixed';
import {drawBurndown, drawFlow, drawScurve, drawPareto, drawControl} from './charts';

const component = 'filter_projectlab';

const KEYS = ['proc_burndown', 'proc_flow', 'proc_check_role', 'proc_check_goal', 'proc_check_benefit',
    'proc_check_scenarios', 'proc_check_form', 'proc_check_terms', 'proc_met_capacity', 'proc_met_commitment',
    'proc_met_value', 'proc_met_must', 'proc_event_block', 'proc_event_absence', 'proc_event_add', 'proc_nocategory'].concat(
    EVM_KEYS.map((key) => `evm_${key}`),
    Object.entries(EVM_WORDS).flatMap(([key, words]) => words.map((word) => `evm_word_${key}_${word}`)),
    ['evm_pv', 'evm_ev', 'evm_ac', 'evm_bac', 'evm_scurve', 'evm_method_typical', 'evm_method_atypical',
        'evm_method_combined', 'quality_pareto_chart', 'quality_control_chart', 'quality_center', 'quality_sigma',
        'quality_ucl', 'quality_lcl', 'quality_limits', 'quality_runs'],
);

// The values an earned value exercise asks for unless it says which.
const ASKED = ['cv', 'sv', 'cpi', 'spi', 'eac'];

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
        if (this.kind === 'story') {
            const result = lint(this.state, this.model.rules || {});
            Object.entries(result.checks).forEach(([key, ok]) => line(ok, this.names[`proc_check_${key}`]));
            if (result.vague.length) {
                line(false, await getString('proc_vague', component, result.vague.join(', ')));
            }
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
            this.result = this.kind === 'evm' ? gradeEvm(this.model, this.state) : gradeCards(this.model, this.state);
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
        } else if (name === 'evm') {
            this.setAnswer(field.dataset.id, field.value);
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
        const value = word ? (EVM_WORDS[key].includes(text) ? text : null)
            : parseFixed(text, RATIOS.includes(key) ? 3 : 0);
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

    // The texts of a story are not drawn again while they are typed.
    onInput(e) {
        const name = e.target.dataset?.field;
        if (name === 'story' || name === 'criteria') {
            this.state[name] = e.target.value;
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
