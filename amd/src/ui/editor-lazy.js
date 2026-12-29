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
 * The diagram editor of UML diagrams: choose a type and tap where it goes, tap two elements to join
 * them, drag to move, pinch or Ctrl and the wheel to zoom; everything works from the keyboard too. The viewer and
 * qtype_projectlab use it.
 *
 * The canvas (pan, pinch, dragging, keyboard) follows the ER diagram of tiny_codelab/erdiagram.
 *
 * @module     filter_projectlab/ui/editor-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import Templates from 'core/templates';
import {getStrings} from 'core/str';
import {TYPES, AREAS, FRAGMENTS, UNCONNECTABLE, parseModel} from '../engine/uml/model-lazy';
import {isPlan, isProcess} from '../engine/parse-lazy';
import {createProcessEditor} from './process/editor-lazy';
import {createPlanEditor} from './plan/editor-lazy';
import {LANGUAGES, generate} from '../engine/uml/codegen-lazy';
import {box, layout} from './layout-lazy';
import {drawScene, markers, node} from './diagram-lazy';
import {History} from './history-lazy';
import * as ops from './ops-lazy';
import {download, downloadJson, downloadPng, downloadSvg} from './exporter-lazy';

const component = 'filter_projectlab';
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 2.5;
// A pointer that moves less than this many pixels is a tap.
const TAP = 6;

const MESSAGES = ['editor_hint_place', 'editor_hint_from', 'editor_hint_to', 'editor_error_name', 'editor_error_mult',
    'editor_error_full', 'editor_error_system', 'editor_error_import', 'editor_error_kind', 'editor_error_png',
    'editor_error_else', 'editor_label', 'editor_message', 'editor_guard'];

// Element types that one can be changed into one another.
const FAMILIES = [['system'], ['lane'], ['node'], ['loop', 'opt', 'alt'], ['else']];

const family = (types, type) => {
    const grouped = FAMILIES.find((list) => list.includes(type));
    return types.filter((other) => (grouped ? grouped.includes(other) : !FAMILIES.some((list) => list.includes(other))));
};

let counter = 0;

const loadStrings = async(kind) => {
    const keys = TYPES[kind].elements.map((t) => `type_${t}`)
        .concat(TYPES[kind].relations.map((t) => `relation_${t}`), MESSAGES);
    const values = await getStrings(keys.map((key) => ({key, component})));
    return Object.fromEntries(keys.map((key, i) => [key, values[i]]));
};

const options = (types, names, prefix, current) => types.map((value) => ({value, name: names[`${prefix}_${value}`],
    selected: value === current}));

class Editor {
    constructor(host, settings, names) {
        this.host = host;
        this.names = names;
        this.onChange = settings.onChange || (() => null);
        this.fileName = settings.fileName || `uml-${settings.model.kind}`;
        this.model = ops.prepare(settings.model);
        this.history = new History(this.model);
        this.selected = new Set();
        this.relation = null;
        // What the next tap does: {add: type} or {connect: type, from: id|null}.
        this.tool = null;
        this.zoom = 1;
        this.pan = {x: 20, y: 20};
        this.pointers = new Map();
        this.gesture = null;
        this.panels = 0;
        this.uniqid = `projectlab-editor-${++counter}`;
    }

    // Build the canvas inside the rendered template and listen.
    start() {
        this.canvas = this.host.querySelector('[data-region="canvas"]');
        this.properties = this.host.querySelector('[data-region="properties"]');
        this.status = this.host.querySelector('[data-region="status"]');
        const {defs, prefix} = markers();
        this.prefix = prefix;
        this.svg = node('svg', {'class': 'filter-projectlab-diagram filter-projectlab-drawing'});
        this.viewport = node('g');
        this.svg.append(defs, this.viewport);
        this.canvas.appendChild(this.svg);

        this.host.addEventListener('click', (e) => this.onClick(e));
        this.host.addEventListener('change', (e) => this.onField(e));
        this.host.addEventListener('keydown', (e) => this.onKey(e));
        this.svg.addEventListener('pointerdown', (e) => this.onDown(e));
        this.svg.addEventListener('pointermove', (e) => this.onMove(e));
        this.svg.addEventListener('pointerup', (e) => this.onUp(e));
        this.svg.addEventListener('pointercancel', (e) => this.onUp(e, true));
        this.svg.addEventListener('wheel', (e) => {
            if (e.ctrlKey || e.metaKey) {
                e.preventDefault();
                this.zoomBy(e.deltaY < 0 ? 1.1 : 1 / 1.1, this.local(e));
            }
        }, {passive: false});

        this.render();
        this.fit();
        this.renderPanel();
    }

    getModel() {
        return JSON.parse(JSON.stringify(this.model));
    }

    // Draw the diagram again, keeping the focus on the same item.
    render() {
        const focused = document.activeElement;
        const key = focused && this.viewport.contains(focused)
            ? ['data-element', 'data-relation'].map((a) => [a, focused.getAttribute(a)]).find((pair) => pair[1] !== null)
            : null;
        this.viewport.replaceChildren();
        drawScene(this.viewport, this.model, this.prefix,
            {names: this.names, selected: this.selected, relation: this.relation, source: this.tool?.from});
        if (key) {
            this.focusItem(key[0], key[1]);
        }
        this.transform();
        this.buttons();
    }

    focusItem(attribute, value) {
        this.viewport.querySelector(`[${attribute}="${value}"]`)?.focus({preventScroll: true});
    }

    transform() {
        this.viewport.setAttribute('transform', `translate(${this.pan.x} ${this.pan.y}) scale(${this.zoom})`);
    }

    buttons() {
        const disable = (action, value) => {
            this.host.querySelector(`[data-action="${action}"]`).disabled = value;
        };
        disable('undo', !this.history.canUndo());
        disable('redo', !this.history.canRedo());
        disable('delete', !this.selected.size && this.relation === null);
        this.host.querySelectorAll('[data-add], [data-connect]').forEach((button) => {
            const on = !!this.tool && (button.dataset.add ? button.dataset.add === this.tool.add
                : button.dataset.connect === this.tool.connect);
            button.setAttribute('aria-pressed', String(on));
            button.classList.toggle('active', on);
        });
    }

    say(key) {
        this.status.textContent = key ? this.names[key] : '';
    }

    // Take the change into the history and tell the host.
    commit(panel = true) {
        if (this.history.push(this.model)) {
            this.onChange(JSON.stringify(this.model));
        }
        this.showCode();
        this.render();
        if (panel) {
            this.renderPanel();
        }
    }

    // Show a state of the history.
    restore(model) {
        if (!model) {
            return;
        }
        this.model = model;
        const ids = new Set(model.elements.map((e) => e.id));
        this.selected = new Set(Array.from(this.selected).filter((id) => ids.has(id)));
        this.relation = null;
        this.tool = null;
        this.say(null);
        this.onChange(JSON.stringify(model));
        this.showCode();
        this.render();
        this.renderPanel();
    }

    // The code skeleton of a class diagram, while its panel is open.
    showCode() {
        const panel = this.host.querySelector('[data-region="code"]');
        if (panel && !panel.hidden) {
            panel.querySelector('[data-region="source"]').value =
                generate(this.model, panel.querySelector('[data-region="language"]').value);
        }
    }

    toggleCode() {
        const panel = this.host.querySelector('[data-region="code"]');
        panel.hidden = !panel.hidden;
        this.host.querySelector('[data-action="code"]').setAttribute('aria-expanded', String(!panel.hidden));
        this.showCode();
    }

    downloadCode() {
        const language = this.host.querySelector('[data-region="language"]').value;
        download(new Blob([generate(this.model, language)], {type: 'text/plain;charset=utf-8'}),
            `${this.fileName}.${LANGUAGES[language]}`);
    }

    select(id, add = false) {
        this.relation = null;
        if (id === null) {
            this.selected.clear();
        } else if (add) {
            if (!this.selected.delete(id)) {
                this.selected.add(id);
            }
        } else if (!this.selected.has(id)) {
            this.selected = new Set([id]);
        }
        this.render();
        this.renderPanel();
    }

    selectRelation(index) {
        this.selected.clear();
        this.relation = index;
        this.render();
        this.renderPanel();
    }

    selectAll() {
        this.relation = null;
        this.selected = new Set(this.model.elements.map((e) => e.id));
        this.render();
        this.renderPanel();
    }

    async renderPanel() {
        const element = this.selected.size === 1
            ? this.model.elements.find((e) => this.selected.has(e.id)) : undefined;
        const relation = this.relation === null ? undefined : this.model.relations[this.relation];
        const kind = this.model.kind;
        const types = TYPES[kind];
        const nameOf = (id) => {
            const found = this.model.elements.find((e) => e.id === id);
            return found.name || this.names[`type_${found.type}`];
        };
        const area = element && AREAS.includes(element.type);
        const sequence = kind === 'sequence';
        const context = {
            uniqid: this.uniqid,
            element: element ? {
                id: element.id,
                name: element.name,
                types: options(family(types.elements, element.type), this.names, 'type', element.type),
                members: kind === 'class' ? {attrs: (element.attrs || []).join('\n'),
                    ops: (element.ops || []).join('\n')} : false,
                area: area ? {w: element.w, h: element.h} : false,
            } : false,
            relation: relation ? {
                index: this.relation,
                ends: `${nameOf(relation.from)} → ${nameOf(relation.to)}`,
                types: options(types.relations, this.names, 'relation', relation.type),
                name: relation.name || '',
                caption: this.names[{sequence: 'editor_message', activity: 'editor_guard'}[kind] || 'editor_label'],
                ends2: !sequence && kind !== 'activity',
                message: sequence ? {
                    fragments: this.model.elements.filter((el) => FRAGMENTS.includes(el.type)).map((el) => ({
                        value: el.id,
                        name: `${this.names[`type_${el.type}`]}${el.name ? ` [${el.name}]` : ''}`,
                        selected: el.id === relation.fragment,
                    })),
                    first: this.relation === 0,
                    last: this.relation === this.model.relations.length - 1,
                } : false,
                multfrom: relation.multFrom || '',
                multto: relation.multTo || '',
                rolefrom: relation.roleFrom || '',
                roleto: relation.roleTo || '',
            } : false,
        };
        // Only the last of several quick changes is shown.
        const turn = ++this.panels;
        const {html, js} = await Templates.renderForPromise('filter_projectlab/properties', context);
        if (turn === this.panels) {
            Templates.replaceNodeContents(this.properties, html, js);
        }
    }

    // A point of the pointer event in pixels of the canvas.
    local(e) {
        const rect = this.svg.getBoundingClientRect();
        return {x: e.clientX - rect.left, y: e.clientY - rect.top};
    }

    // The same point in the coordinates of the diagram.
    point(local) {
        return {x: (local.x - this.pan.x) / this.zoom, y: (local.y - this.pan.y) / this.zoom};
    }

    centre() {
        const rect = this.svg.getBoundingClientRect();
        return {x: rect.width / 2, y: rect.height / 2};
    }

    zoomBy(factor, around = this.centre()) {
        const zoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, this.zoom * factor));
        this.pan = {
            x: around.x - (around.x - this.pan.x) * zoom / this.zoom,
            y: around.y - (around.y - this.pan.y) * zoom / this.zoom,
        };
        this.zoom = zoom;
        this.transform();
    }

    // Show the whole diagram, at most at its natural size.
    fit() {
        const {width, height} = layout(this.model);
        const rect = this.svg.getBoundingClientRect();
        const space = {w: (rect.width || 640) - 40, h: (rect.height || 400) - 40};
        this.zoom = width && height ? Math.max(MIN_ZOOM, Math.min(1, space.w / width, space.h / height)) : 1;
        this.pan = {x: 20, y: 20};
        this.transform();
    }

    // A new element centred on a point of the diagram; free: moved off the other elements.
    place(type, x, y, free = false) {
        const kind = this.model.kind;
        const size = box({type, name: this.names[`type_${type}`]}, 0, kind);
        let left = ops.snap(x - size.width / 2);
        let top = ops.snap(y - size.height / 2);
        if (free && kind === 'sequence') {
            // A new lifeline stands to the right of the others.
            left = ops.snap(Math.max(0, ...layout(this.model).boxes.map((b) => b.x + b.width)) + 2 * ops.GRID);
        } else if (free && !AREAS.includes(type)) {
            const boxes = this.model.elements.map((el, i) => box(el, i, kind)).filter((b) => !AREAS.includes(b.type));
            const taken = () => boxes.some((b) => left < b.x + b.width && b.x < left + size.width &&
                top < b.y + b.height && b.y < top + size.height);
            for (let i = 0; i < 200 && taken(); i++) {
                top += 2 * ops.GRID;
                if (i % 10 === 9) {
                    top -= 20 * ops.GRID;
                    left += 8 * ops.GRID;
                }
            }
        }
        const id = ops.addElement(this.model, type, left, top, this.names[`type_${type}`]);
        this.tool = null;
        if (!id) {
            this.say(type === 'else' && !this.model.elements.some((el) => el.type === 'alt')
                ? 'editor_error_else' : 'editor_error_full');
            this.render();
            return;
        }
        this.say(null);
        this.selected = new Set([id]);
        this.relation = null;
        this.commit();
        if (free) {
            this.focusItem('data-element', id);
        }
    }

    // An element chosen while the connect tool is on.
    join(id) {
        const element = this.model.elements.find((e) => e.id === id);
        if (UNCONNECTABLE.includes(element.type)) {
            this.say('editor_error_system');
            return;
        }
        if (!this.tool.from) {
            this.tool.from = id;
            this.say('editor_hint_to');
            this.render();
            return;
        }
        const index = ops.addRelation(this.model, this.tool.connect, this.tool.from, id);
        this.tool = null;
        if (index < 0) {
            this.say('editor_error_full');
            this.render();
            return;
        }
        this.say(null);
        this.selected.clear();
        this.relation = index;
        this.commit();
        this.focusItem('data-relation', index);
    }

    onDown(e) {
        if (e.button > 0) {
            return;
        }
        // Finish an edit in the properties before the diagram changes.
        if (this.properties.contains(document.activeElement)) {
            document.activeElement.blur();
        }
        const at = this.local(e);
        this.pointers.set(e.pointerId, at);
        this.svg.setPointerCapture?.(e.pointerId);
        if (this.pointers.size === 2) {
            this.cancelDrag();
            const [a, b] = Array.from(this.pointers.values());
            this.gesture = {pinch: true, distance: Math.hypot(a.x - b.x, a.y - b.y),
                middle: {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}};
            return;
        }
        const resize = e.target.closest('[data-resize]');
        const element = e.target.closest('[data-element]');
        const link = e.target.closest('[data-relation]');
        this.gesture = {
            start: at,
            pan: {...this.pan},
            model: JSON.stringify(this.model),
            resize: resize?.getAttribute('data-resize') || null,
            element: element?.getAttribute('data-element') || null,
            relation: link ? Number(link.getAttribute('data-relation')) : null,
            moved: false,
        };
        // Without a tool, pressing an element selects it, ready to be dragged.
        if (this.gesture.element && !this.gesture.resize && !this.tool && !e.shiftKey) {
            this.select(this.gesture.element);
        }
    }

    // Does the gesture change the diagram (rather than move the view)?
    drags(g) {
        return !!g.resize || (!!g.element && !this.tool);
    }

    onMove(e) {
        if (!this.pointers.has(e.pointerId) || !this.gesture) {
            return;
        }
        this.pointers.set(e.pointerId, this.local(e));
        const g = this.gesture;
        if (g.pinch) {
            this.pinch(g);
            return;
        }
        const at = this.local(e);
        const dx = at.x - g.start.x;
        const dy = at.y - g.start.y;
        g.moved = g.moved || Math.hypot(dx, dy) > TAP;
        if (!g.moved) {
            return;
        }
        if (!this.drags(g)) {
            this.pan = {x: g.pan.x + dx, y: g.pan.y + dy};
            this.transform();
            return;
        }
        // From the diagram as it was, so that the snapping to the grid does not add up.
        this.model = JSON.parse(g.model);
        if (g.resize) {
            const system = this.model.elements.find((el) => el.id === g.resize);
            ops.resize(this.model, g.resize, system.w + dx / this.zoom, system.h + dy / this.zoom);
        } else {
            if (!this.selected.has(g.element)) {
                this.selected = new Set([g.element]);
            }
            ops.move(this.model, this.selected, dx / this.zoom, dy / this.zoom);
        }
        if (!this.frame) {
            this.frame = requestAnimationFrame(() => {
                this.frame = null;
                this.render();
            });
        }
    }

    // Two fingers move and zoom the view.
    pinch(g) {
        if (this.pointers.size < 2) {
            return;
        }
        const [a, b] = Array.from(this.pointers.values());
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        const middle = {x: (a.x + b.x) / 2, y: (a.y + b.y) / 2};
        this.pan = {x: this.pan.x + middle.x - g.middle.x, y: this.pan.y + middle.y - g.middle.y};
        if (g.distance > 0 && distance > 0) {
            this.zoomBy(distance / g.distance, middle);
        }
        g.distance = distance;
        g.middle = middle;
        this.transform();
    }

    cancelDrag() {
        const g = this.gesture;
        if (g && g.moved && this.drags(g)) {
            this.model = JSON.parse(g.model);
            this.render();
        }
    }

    onUp(e, cancelled = false) {
        if (!this.pointers.delete(e.pointerId) || !this.gesture) {
            return;
        }
        const g = this.gesture;
        if (g.pinch) {
            if (!this.pointers.size) {
                this.gesture = null;
            }
            return;
        }
        if (cancelled) {
            this.cancelDrag();
        } else if (!g.moved) {
            this.tap(g, e.shiftKey);
        } else if (this.drags(g)) {
            this.commit();
        }
        this.gesture = null;
    }

    tap(g, shift) {
        const target = g.element && this.model.elements.find((el) => el.id === g.element);
        // A new element goes on an empty place or into an area.
        if (this.tool?.add && (!target || (AREAS.includes(target.type) && !AREAS.includes(this.tool.add)))) {
            const p = this.point(g.start);
            this.place(this.tool.add, p.x, p.y);
        } else if (this.tool?.connect && target) {
            this.join(target.id);
        } else if (target) {
            if (!shift) {
                // A tap on one of several chosen elements chooses just it.
                this.selected.clear();
            }
            this.select(target.id, shift);
            this.focusItem('data-element', target.id);
        } else if (g.relation !== null) {
            this.selectRelation(g.relation);
            this.focusItem('data-relation', g.relation);
        } else {
            this.tool = null;
            this.say(null);
            this.select(null);
        }
    }

    setTool(tool, keyboard) {
        if (tool.add && keyboard) {
            const p = this.point(this.centre());
            this.place(tool.add, p.x, p.y, true);
            return;
        }
        const same = this.tool && this.tool.add === tool.add && this.tool.connect === tool.connect;
        this.tool = same ? null : tool;
        // Connecting starts from the chosen element, when there is one.
        if (this.tool?.connect && this.selected.size === 1) {
            const [from] = this.selected;
            if (!UNCONNECTABLE.includes(this.model.elements.find((e) => e.id === from).type)) {
                this.tool.from = from;
            }
        }
        let hint = null;
        if (this.tool) {
            const join = this.tool.from ? 'editor_hint_to' : 'editor_hint_from';
            hint = this.tool.add ? 'editor_hint_place' : join;
        }
        this.say(hint);
        this.render();
    }

    deleteSelection() {
        if (!this.selected.size && this.relation === null) {
            return;
        }
        const focus = this.viewport.contains(document.activeElement);
        ops.remove(this.model, this.selected, this.relation);
        this.selected.clear();
        this.relation = null;
        this.commit();
        if (focus) {
            this.canvas.focus({preventScroll: true});
        }
    }

    importText(text) {
        const {model} = parseModel(text);
        if (!model) {
            this.say('editor_error_import');
            return;
        }
        const wasEmpty = !this.model.elements.length;
        const ids = ops.merge(this.model, model);
        if (!ids) {
            this.say(model.kind === this.model.kind ? 'editor_error_full' : 'editor_error_kind');
            return;
        }
        this.say(null);
        this.selected = new Set(wasEmpty ? [] : ids);
        this.relation = null;
        this.toggleImport(false);
        this.commit();
        if (wasEmpty) {
            this.fit();
        }
    }

    toggleImport(open) {
        const panel = this.host.querySelector('[data-region="import"]');
        const button = this.host.querySelector('[data-action="import"]');
        panel.hidden = open === undefined ? !panel.hidden : !open;
        button.setAttribute('aria-expanded', String(!panel.hidden));
        if (panel.hidden) {
            panel.querySelector('[data-region="text"]').value = '';
            panel.querySelector('[data-region="file"]').value = '';
        }
    }

    onClick(e) {
        const button = e.target.closest('button');
        if (!button || !this.host.contains(button)) {
            return;
        }
        e.preventDefault();
        if (button.dataset.add) {
            // A click made by the keyboard has no pointer count.
            this.setTool({add: button.dataset.add}, e.detail === 0);
            return;
        }
        if (button.dataset.connect) {
            this.setTool({connect: button.dataset.connect, from: null}, false);
            return;
        }
        const actions = {
            undo: () => this.restore(this.history.undo()),
            redo: () => this.restore(this.history.redo()),
            'delete': () => this.deleteSelection(),
            selectall: () => this.selectAll(),
            zoomin: () => this.zoomBy(1.2),
            zoomout: () => this.zoomBy(1 / 1.2),
            fit: () => this.fit(),
            'import': () => this.toggleImport(),
            importtext: () => this.importText(this.host.querySelector('[data-region="text"]').value),
            swap: () => {
                ops.swap(this.model, this.relation);
                this.commit();
            },
            earlier: () => {
                this.relation = ops.shift(this.model, this.relation, -1);
                this.commit();
            },
            later: () => {
                this.relation = ops.shift(this.model, this.relation, 1);
                this.commit();
            },
            code: () => this.toggleCode(),
            codedownload: () => this.downloadCode(),
            json: () => downloadJson(ops.fragment(this.model, this.selected), this.fileName),
            svg: () => downloadSvg(this.model, this.fileName),
            png: () => downloadPng(this.model, this.fileName).catch(() => this.say('editor_error_png')),
        };
        actions[button.dataset.action]?.();
    }

    // A field of the properties panel, or the file to import.
    onField(e) {
        const target = e.target;
        // The editor can stand inside a form: its own fields are not for the form.
        e.stopPropagation();
        if (target.dataset.region === 'language') {
            this.showCode();
            return;
        }
        if (target.dataset.region === 'file') {
            const file = target.files[0];
            if (file) {
                file.text().then((text) => this.importText(text)).catch(() => this.say('editor_error_import'));
            }
            return;
        }
        const field = target.dataset.field;
        if (!field) {
            return;
        }
        const elementForm = target.closest('[data-element-form]');
        const relationForm = target.closest('[data-relation-form]');
        let ok = true;
        if (elementForm) {
            const id = elementForm.getAttribute('data-element-form');
            if (field === 'w' || field === 'h') {
                const element = this.model.elements.find((el) => el.id === id);
                if (element) {
                    ops.resize(this.model, id, field === 'w' ? target.valueAsNumber : element.w,
                        field === 'h' ? target.valueAsNumber : element.h);
                }
            } else {
                ok = ops.setElement(this.model, id, field, target.value);
            }
        } else if (relationForm) {
            ok = ops.setRelation(this.model, Number(relationForm.getAttribute('data-relation-form')), field, target.value);
        }
        const error = field === 'name' ? 'editor_error_name' : 'editor_error_mult';
        this.say(ok ? null : error);
        // The panel stays as it is, so that the focus does too.
        this.commit(false);
        if (!ok) {
            this.renderPanel();
        }
    }

    onKey(e) {
        if (e.target.matches('input, textarea, select')) {
            // Enter in a field must not send the form around the editor; the value is taken when the field is left.
            if (e.key === 'Enter' && e.target.matches('input')) {
                e.preventDefault();
                this.onField(e);
            }
            return;
        }
        const control = e.ctrlKey || e.metaKey;
        const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
        const used = () => {
            e.preventDefault();
            e.stopPropagation();
        };
        if (control && (key === 'z' || key === 'y')) {
            used();
            this.restore(key === 'y' || e.shiftKey ? this.history.redo() : this.history.undo());
        } else if (key === 'Escape' && (this.tool || this.selected.size || this.relation !== null)) {
            used();
            this.tool = null;
            this.say(null);
            this.select(null);
        } else if (this.canvas.contains(e.target) && this.onCanvasKey(e, key, control)) {
            // The other keys belong to the diagram, not to the buttons around it.
            used();
        }
    }

    // Arrows move what is selected, or the view when nothing is.
    onArrow([x, y], element, fast) {
        if (element !== null && !this.selected.has(element)) {
            this.select(element);
        }
        if (this.selected.size) {
            const step = ops.GRID * (fast ? 5 : 1);
            ops.move(this.model, this.selected, x * step, y * step);
            this.commit();
        } else {
            this.pan = {x: this.pan.x - x * 40, y: this.pan.y - y * 40};
            this.transform();
        }
    }

    // A key pressed on the diagram; true when it did something.
    onCanvasKey(e, key, control) {
        const element = e.target.closest('[data-element]')?.getAttribute('data-element') ?? null;
        const link = e.target.closest('[data-relation]')?.getAttribute('data-relation') ?? null;
        const arrows = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]};
        if (control) {
            if (key !== 'a') {
                return false;
            }
            this.selectAll();
        } else if (key === 'Enter' || key === ' ') {
            this.activate(element, link, key, e.shiftKey);
        } else if (key === 'Delete' || key === 'Backspace') {
            if (element !== null && !this.selected.has(element)) {
                this.selected = new Set([element]);
                this.relation = null;
            } else if (link !== null) {
                this.selected.clear();
                this.relation = Number(link);
            }
            this.deleteSelection();
        } else if (arrows[key]) {
            this.onArrow(arrows[key], element, e.shiftKey);
        } else if (key === '+' || key === '=') {
            this.zoomBy(1.2);
        } else if (key === '-') {
            this.zoomBy(1 / 1.2);
        } else if (key === '0') {
            this.fit();
        } else {
            return false;
        }
        return true;
    }

    // Enter or space on an item: join, place, select, or on a selected one go to its properties.
    activate(element, link, key, shift) {
        const toPanel = () => this.properties.querySelector('[data-field]')?.focus();
        if (this.tool?.add) {
            const p = this.point(this.centre());
            this.place(this.tool.add, p.x, p.y, true);
        } else if (element !== null) {
            if (this.tool?.connect) {
                this.join(element);
            } else if (key === 'Enter' && this.selected.size === 1 && this.selected.has(element)) {
                toPanel();
            } else {
                this.select(element, shift);
            }
        } else if (link !== null) {
            if (key === 'Enter' && this.relation === Number(link)) {
                toPanel();
            } else {
                this.selectRelation(Number(link));
            }
        }
    }
}

/**
 * Put an editor into an element.
 *
 * @param {HTMLElement} host emptied and filled with the editor
 * @param {{model: Object, label: string, onChange: Function=, fileName: string=}} settings a valid diagram; onChange gets
 *      the JSON text of the diagram after every change
 * @returns {Promise<Object>} the editor; for a plan the one of filter_projectlab/ui/plan/editor
 */
export const createEditor = async(host, settings) => {
    if (isProcess(settings.model)) {
        return createProcessEditor(host, settings);
    }
    if (isPlan(settings.model)) {
        return createPlanEditor(host, settings);
    }
    const {kind} = settings.model;
    const names = await loadStrings(kind);
    const editor = new Editor(host, settings, names);
    const {html, js} = await Templates.renderForPromise('filter_projectlab/editor', {
        uniqid: editor.uniqid,
        label: settings.label,
        elements: TYPES[kind].elements.map((type) => ({type, name: names[`type_${type}`]})),
        relations: TYPES[kind].relations.map((type) => ({type, name: names[`relation_${type}`]})),
        code: kind === 'class',
    });
    await Templates.replaceNodeContents(host, html, js);
    editor.start();
    return editor;
};
