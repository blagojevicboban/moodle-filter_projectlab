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
 * The editor of plans: a table of work packages or activities with their drawings under it. The viewer and
 * qtype_projectlab use it, also for the two exercises on a schedule:
 *
 * - task cpm: the activities are given, the student fills in the asked numbers of the network;
 * - task lock: only durations and delays can change, to meet a target.
 *
 * Everything works from the keyboard; the bars of the Gantt chart can also be dragged.
 *
 * @module     filter_projectlab/ui/plan/editor-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import {getString, getStrings} from 'core/str';
import {parsePlan, formatLinks} from '../../engine/plan/model-lazy';
import {durationOf, schedule, load, pert, pathDeviation, crashCost} from '../../engine/plan/cpm-lazy';
import {COLUMNS} from '../../engine/plan/check-lazy';
import {formatFixed} from '../../engine/fixed-lazy';
import {History} from '../history-lazy';
import {download, downloadJson, downloadDrawing, downloadDrawingPng} from '../exporter-lazy';
import {drawWbs, drawNetwork, drawGantt, drawLoad, DAY_WIDTH} from './draw-lazy';
import * as ops from './ops-lazy';

const component = 'filter_projectlab';

const KEYS = ['col_id', 'col_code', 'col_name', 'col_duration', 'col_after', 'col_who', 'col_delay', 'col_effort',
    'col_note', 'col_optimistic', 'col_likely', 'col_pessimistic', 'col_min', 'col_cost', 'col_es', 'col_ef', 'col_ls',
    'col_lf', 'col_float', 'col_critical', 'col_actions', 'plan_remove', 'plan_addchild', 'plan_up', 'plan_down',
    'plan_indent', 'plan_outdent', 'plan_newactivity', 'plan_newitem', 'plan_start', 'plan_holidays', 'plan_capacity',
    'plan_projectduration', 'plan_invalid', 'view_wbs', 'view_gantt', 'view_network', 'view_load', 'editor_error_png'];

let counter = 0;

const loadStrings = async() => {
    const values = await getStrings(KEYS.map((key) => ({key, component})));
    return Object.fromEntries(KEYS.map((key, i) => [key, values[i]]));
};

class PlanEditor {
    constructor(host, settings, names) {
        this.host = host;
        this.names = names;
        this.task = settings.task || null;
        this.onChange = settings.onChange || (() => null);
        this.fileName = settings.fileName || settings.model.kind;
        this.model = JSON.parse(JSON.stringify(settings.model));
        this.history = new History(this.model);
        this.answer = {...this.task?.answer, rows: {...this.task?.answer?.rows}};
        // Shortening exercises need the columns of the minimum and of the cost.
        this.details = this.task?.type === 'lock';
        this.turn = 0;
        this.drag = null;
        this.uniqid = `projectlab-plan-${++counter}`;
    }

    get locked() {
        return this.task?.type === 'lock';
    }

    get asked() {
        return this.task?.type === 'cpm' ? this.task.columns : null;
    }

    region(name) {
        return this.host.querySelector(`[data-region="${name}"]`);
    }

    start() {
        this.host.addEventListener('click', (e) => this.onClick(e));
        this.host.addEventListener('change', (e) => this.onField(e));
        this.host.addEventListener('keydown', (e) => this.onKey(e));
        const gantt = this.region('gantt');
        if (gantt) {
            gantt.addEventListener('pointerdown', (e) => this.onDown(e));
            gantt.addEventListener('pointermove', (e) => this.onMove(e));
            gantt.addEventListener('pointerup', () => this.onUp());
            gantt.addEventListener('pointercancel', () => this.onUp(true));
            // A finger on a bar drags it; elsewhere it scrolls the chart.
            gantt.addEventListener('touchstart', (e) => {
                if (e.target.closest('[data-bar]')) {
                    e.preventDefault();
                }
            }, {passive: false});
        }
        return this.render();
    }

    getModel() {
        return JSON.parse(JSON.stringify(this.model));
    }

    commit() {
        if (this.history.push(this.model)) {
            this.onChange(JSON.stringify(this.model));
        }
        return this.render();
    }

    restore(model) {
        if (model) {
            this.model = model;
            this.onChange(JSON.stringify(model));
            this.say('');
            this.render();
        }
    }

    input(row, field, value, label, more = {}) {
        return {input: true, row, field, value: value ?? '', label: `${label}: ${row}`, type: 'text', ...more};
    }

    wbsTable() {
        const n = this.names;
        const rows = ops.tree(this.model.items).map(({item, depth, code}) => ({
            id: item.id,
            cells: [
                {text: code},
                this.input(item.id, 'name', item.name, n.col_name, {wide: true, indent: Math.min(depth, 3)}),
                this.input(item.id, 'effort', item.effort, n.col_effort, {type: 'number'}),
                this.input(item.id, 'note', item.note, n.col_note, {wide: true}),
            ],
            actions: [['addchild', '+'], ['up', '↑'], ['down', '↓'], ['outdent', '←'], ['indent', '→'], ['remove', '×']]
                .filter(([action]) => item.parent !== undefined || action === 'addchild' || action === 'remove')
                .map(([action, symbol]) => ({action, symbol, id: item.id, title: `${n[`plan_${action}`]}: ${item.name}`})),
        }));
        return {head: [n.col_code, n.col_name, n.col_effort, n.col_note, n.col_actions], rows};
    }

    scheduleTable() {
        const n = this.names;
        const asked = this.asked;
        const result = asked ? null : schedule(this.model.activities);
        const columns = asked ? COLUMNS.filter((c) => asked.includes(c)) : COLUMNS;
        const details = this.details && !asked;
        const free = !this.locked && !asked;
        const rows = this.model.activities.map((a) => {
            const field = (key, value, more = {}, editable = free) => (editable
                ? this.input(a.id, key, value, n[`col_${key}`], more) : {text: value ?? ''});
            const number = {type: 'number'};
            const cells = [
                {text: a.id},
                field('name', a.name, {wide: true}),
                field('duration', durationOf(a), number, free || this.locked),
                field('after', formatLinks(a.after)),
                field('who', (a.who || []).join(', ')),
            ];
            if (!asked) {
                cells.push(field('delay', a.delay, number, free || this.locked));
            }
            if (details) {
                ['optimistic', 'likely', 'pessimistic', 'min', 'cost'].forEach((key) => {
                    cells.push(field(key, a[key], number));
                });
            }
            columns.forEach((column) => {
                if (asked) {
                    const given = this.answer.rows[a.id]?.[column];
                    const checkbox = column === 'critical';
                    cells.push(this.input(a.id, column, checkbox ? '' : given, n[`col_${column}`], {
                        answer: true, type: 'number', checkbox, checked: given === true, readonly: this.task.readonly,
                    }));
                } else {
                    const row = result.rows[a.id];
                    const mark = row.critical ? '●' : '';
                    cells.push({text: column === 'critical' ? mark : row[column], critical: row.critical});
                }
            });
            return {id: a.id, cells, actions: free ? [{action: 'removeactivity', symbol: '×', id: a.id,
                title: `${n.plan_remove}: ${a.id}`}] : []};
        });
        const head = [n.col_id, n.col_name, n.col_duration, n.col_after, n.col_who]
            .concat(asked ? [] : [n.col_delay],
                details ? [n.col_optimistic, n.col_likely, n.col_pessimistic, n.col_min, n.col_cost] : [],
                columns.map((c) => n[`col_${c}`]), free ? [n.col_actions] : []);
        return {head, rows};
    }

    table() {
        return this.model.kind === 'wbs' ? this.wbsTable() : this.scheduleTable();
    }

    // The fields under the table.
    fields() {
        const n = this.names;
        if (this.asked) {
            return [{field: 'projectduration', row: '', label: n.plan_projectduration, type: 'number', answer: true,
                value: this.answer.duration ?? '', readonly: this.task.readonly}];
        }
        if (this.model.kind !== 'schedule' || this.locked) {
            return [];
        }
        const calendar = this.model.calendar || {};
        return [{field: 'start', row: '', label: n.plan_start, value: calendar.start || '', type: 'date'},
            {field: 'holidays', row: '', label: n.plan_holidays, value: (calendar.holidays || []).join(' '), type: 'text'}]
            .concat(load(this.model).map((r) => ({field: 'capacity', row: r.name, value: r.capacity,
                label: `${n.plan_capacity}: ${r.name}`, type: 'number'})));
    }

    // Project duration, spread of the estimates, shortening cost and overloaded resources.
    async summary() {
        if (this.model.kind !== 'schedule' || this.asked || !this.model.activities.length) {
            return '';
        }
        const result = schedule(this.model.activities);
        const parts = [await getString('plan_summary', component, {duration: result.duration,
            critical: result.critical.join(', ')})];
        const deviation = pathDeviation(this.model.activities, result.critical);
        if (deviation !== null) {
            parts.push(await getString('plan_pert', component, formatFixed(deviation, 3)));
        }
        const start = this.task?.start;
        const cost = start ? crashCost(start.activities, this.model.activities) : 0;
        if (cost) {
            parts.push(await getString('plan_cost', component, cost));
        }
        const spreads = this.model.activities.filter((a) => a.pessimistic !== undefined);
        for (const a of spreads) {
            const {expected, deviation: own} = pert(a);
            parts.push(await getString('plan_estimate', component, {id: a.id, expected: formatFixed(expected, 3),
                deviation: formatFixed(own, 3)}));
        }
        for (const resource of load(this.model, result).filter((r) => r.over.length)) {
            parts.push(await getString('plan_overload', component, {name: resource.name,
                days: resource.over.map((d) => d + 1).join(', ')}));
        }
        return parts.join(' ');
    }

    say(message) {
        this.region('message').textContent = message;
    }

    async render() {
        const turn = ++this.turn;
        const table = this.table();
        const [{html, js}, summary] = await Promise.all([
            Templates.renderForPromise('filter_projectlab/plan_sheet', {head: table.head, rows: table.rows,
                fields: this.fields(), empty: !table.rows.length}),
            this.summary(),
        ]);
        // Only the last of several quick changes is shown.
        if (turn !== this.turn) {
            return;
        }
        const sheet = this.region('sheet');
        const focused = sheet.contains(document.activeElement) ? document.activeElement.dataset.key : null;
        const left = sheet.querySelector('.filter-projectlab-scroll')?.scrollLeft;
        await Templates.replaceNodeContents(sheet, html, js);
        if (left) {
            sheet.querySelector('.filter-projectlab-scroll').scrollLeft = left;
        }
        if (focused) {
            sheet.querySelector(`[data-key="${CSS.escape(focused)}"]`)?.focus({preventScroll: true});
        }
        this.region('summary').textContent = summary;
        this.draw(this.model);
        this.buttons();
    }

    draw(model) {
        const n = this.names;
        const empty = !(model.items || model.activities).length;
        const put = (name, make) => {
            const region = this.region(name);
            if (region) {
                const left = region.scrollLeft;
                region.replaceChildren(...(empty ? [] : [make()]));
                region.scrollLeft = left;
            }
        };
        put('wbs', () => drawWbs(model, n.view_wbs));
        put('gantt', () => drawGantt(model, n.view_gantt, {drag: true}));
        put('network', () => drawNetwork(model, n.view_network, {numbers: !this.asked}));
        put('load', () => drawLoad(model, n.view_load));
    }

    buttons() {
        const set = (action, name, value) => {
            const button = this.host.querySelector(`[data-action="${action}"]`);
            if (button) {
                button[name] = value;
            }
        };
        set('undo', 'disabled', !this.history.canUndo());
        set('redo', 'disabled', !this.history.canRedo());
        // A structure has one root.
        set('add', 'disabled', this.model.kind === 'wbs' && this.model.items.length > 0);
        this.host.querySelector('[data-action="details"]')?.setAttribute('aria-pressed', String(this.details));
    }

    // A number or a mark of a cpm exercise.
    setAnswer(target) {
        const {field, row} = target.dataset;
        let value = target.value.trim() === '' ? undefined : Number(target.value);
        if (target.type === 'checkbox') {
            value = target.checked;
        }
        if (field === 'projectduration') {
            this.answer.duration = value;
        } else {
            this.answer.rows[row] = {...this.answer.rows[row], [field]: value};
        }
        this.onChange(JSON.stringify(this.answer));
    }

    onField(e) {
        const target = e.target;
        // The editor can stand inside a form: its own fields are not for the form.
        e.stopPropagation();
        if (target.dataset.region === 'file') {
            target.files[0]?.text().then((text) => this.importText(text)).catch(() => this.say(this.names.plan_invalid));
            return;
        }
        const {field, row} = target.dataset;
        if (!field) {
            return;
        }
        if (target.dataset.answer !== undefined) {
            this.setAnswer(target);
            return;
        }
        let ok;
        if (field === 'capacity') {
            ok = ops.setCapacity(this.model, row, target.value);
        } else if (field === 'start' || field === 'holidays') {
            ok = ops.setCalendar(this.model, field, target.value);
        } else if (this.model.kind === 'wbs') {
            ok = ops.setItem(this.model, row, field, target.value);
        } else {
            ok = ops.setActivity(this.model, row, field, target.value);
        }
        // A value that cannot be used goes back to what it was.
        this.say(ok ? '' : this.names.plan_invalid);
        this.commit();
    }

    importText(text) {
        const {model} = parsePlan(text);
        if (!model || model.kind !== this.model.kind) {
            this.say(this.names.plan_invalid);
            return;
        }
        this.model = model;
        this.say('');
        this.togglePanel(false);
        this.commit();
    }

    togglePanel(open) {
        const panel = this.region('import');
        const button = this.host.querySelector('[data-action="import"]');
        panel.hidden = open === undefined ? !panel.hidden : !open;
        button.setAttribute('aria-expanded', String(!panel.hidden));
        if (panel.hidden) {
            this.region('text').value = '';
            this.region('file').value = '';
        }
    }

    // The drawing that the picture buttons save.
    picture() {
        return this.model.kind === 'wbs' ? drawWbs(this.model, this.names.view_wbs)
            : drawGantt(this.model, this.names.view_gantt);
    }

    downloadCsv() {
        const {head, rows} = this.table();
        const cell = (value) => {
            // A leading sign would make a spreadsheet read a name as a formula.
            const text = String(value ?? '').replace(/^([=+\-@])/, '\'$1');
            return `"${text.replace(/"/g, '""')}"`;
        };
        // Without the column of the buttons.
        const lines = [head.slice(0, rows[0]?.cells.length ?? head.length)]
            .concat(rows.map((r) => r.cells.map((c) => (c.input ? c.value : c.text))));
        const csv = lines.map((line) => line.map(cell).join(',')).join('\r\n');
        download(new Blob([`\uFEFF${csv}\r\n`], {type: 'text/csv;charset=utf-8'}), `${this.fileName}.csv`);
    }

    onClick(e) {
        const button = e.target.closest('button');
        if (!button || !this.host.contains(button)) {
            return;
        }
        e.preventDefault();
        const {action, id} = button.dataset;
        const changed = (ok) => {
            this.say(ok ? '' : this.names.plan_invalid);
            if (ok) {
                this.commit();
            }
        };
        const actions = {
            undo: () => this.restore(this.history.undo()),
            redo: () => this.restore(this.history.redo()),
            add: () => changed(this.model.kind === 'wbs' ? ops.addItem(this.model, null, this.names.plan_newitem)
                : ops.addActivity(this.model, this.names.plan_newactivity)),
            addchild: () => changed(ops.addItem(this.model, id, this.names.plan_newitem)),
            remove: () => changed(ops.removeItem(this.model, id)),
            removeactivity: () => changed(ops.removeActivity(this.model, id)),
            up: () => changed(ops.moveItem(this.model, id, 'up')),
            down: () => changed(ops.moveItem(this.model, id, 'down')),
            indent: () => changed(ops.moveItem(this.model, id, 'indent')),
            outdent: () => changed(ops.moveItem(this.model, id, 'outdent')),
            baseline: () => changed(ops.setBaseline(this.model)),
            details: () => {
                this.details = !this.details;
                this.render();
            },
            'import': () => this.togglePanel(),
            importtext: () => this.importText(this.region('text').value),
            activities: () => downloadJson(ops.toSchedule(this.model), 'activities'),
            json: () => downloadJson(this.model, this.fileName),
            csv: () => this.downloadCsv(),
            svg: () => downloadDrawing(this.picture(), this.fileName),
            png: () => downloadDrawingPng(this.picture(), this.fileName)
                .catch(() => this.say(this.names.editor_error_png)),
        };
        actions[action]?.();
    }

    onKey(e) {
        if (e.target.matches('input, textarea')) {
            // Enter in a field must not send the form around the editor.
            if (e.key === 'Enter' && e.target.matches('input')) {
                e.preventDefault();
                this.onField(e);
            }
            return;
        }
        const key = e.key.toLowerCase();
        if ((e.ctrlKey || e.metaKey) && (key === 'z' || key === 'y') && !this.asked) {
            e.preventDefault();
            e.stopPropagation();
            this.restore(key === 'y' || e.shiftKey ? this.history.redo() : this.history.undo());
        }
    }

    onDown(e) {
        const bar = e.target.closest('[data-bar]');
        if (!bar || e.button > 0) {
            return;
        }
        const id = bar.getAttribute('data-bar');
        const row = schedule(this.model.activities).rows[id];
        this.drag = {id, x: e.clientX, grip: !!e.target.closest('[data-grip]'), es: row.es, duration: row.duration,
            days: 0, result: null};
        this.region('gantt').setPointerCapture?.(e.pointerId);
    }

    onMove(e) {
        const drag = this.drag;
        if (!drag) {
            return;
        }
        const days = Math.round((e.clientX - drag.x) / DAY_WIDTH);
        if (days === drag.days) {
            return;
        }
        drag.days = days;
        // Always from the plan as it was when the drag began.
        const trial = this.getModel();
        const value = drag.grip ? Math.max(1, drag.duration + days) : Math.max(0, drag.es + days);
        const ok = ops.setActivity(trial, drag.id, drag.grip ? 'duration' : 'delay', String(value));
        drag.result = ok ? trial : null;
        this.draw(ok ? trial : this.model);
    }

    onUp(cancelled = false) {
        const drag = this.drag;
        this.drag = null;
        if (!drag) {
            return;
        }
        if (!cancelled && drag.days && drag.result) {
            this.model = drag.result;
            this.say('');
            this.commit();
        } else {
            this.draw(this.model);
        }
    }
}

/**
 * Put a plan editor into an element.
 *
 * @param {HTMLElement} host emptied and filled with the editor
 * @param {{model: Object, label: string, onChange: Function=, fileName: string=, task: Object=}} settings a valid plan;
 *      onChange gets the JSON text of the plan, or of the answers of a cpm task, after every change; task is
 *      {type: 'cpm', columns, answer, readonly} or {type: 'lock', start}
 * @returns {Promise<PlanEditor>}
 */
export const createPlanEditor = async(host, settings) => {
    const names = await loadStrings();
    const editor = new PlanEditor(host, settings, names);
    const wbs = settings.model.kind === 'wbs';
    const task = settings.task?.type;
    let views = ['gantt', 'network', 'load'];
    if (wbs) {
        views = ['wbs'];
    } else if (task === 'cpm') {
        views = ['network'];
    }
    const {html, js} = await Templates.renderForPromise('filter_projectlab/plan_editor', {
        uniqid: editor.uniqid,
        label: settings.label,
        toolbar: task !== 'cpm',
        free: !task,
        wbs,
        schedule: !wbs,
        views: views.map((region) => ({region, title: names[`view_${region}`]})),
    });
    await Templates.replaceNodeContents(host, html, js);
    await editor.start();
    return editor;
};
