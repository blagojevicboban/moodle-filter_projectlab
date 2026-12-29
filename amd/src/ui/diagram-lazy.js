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
 * Draws UML diagrams as SVG: the shapes for the editor and the read-only view, which has the same
 * content as a hidden text list for screen readers.
 *
 * @module     filter_projectlab/ui/diagram-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {AREAS, FRAGMENTS} from '../engine/uml/model-lazy';
import {layout, sections, LINE, PADDING} from './layout-lazy';

const NS = 'http://www.w3.org/2000/svg';
const MARGIN = 12;
let counter = 0;

/**
 * An SVG element.
 *
 * @param {string} name
 * @param {Object} [attributes]
 * @param {string|null} [text]
 * @returns {SVGElement}
 */
export const node = (name, attributes = {}, text = null) => {
    const element = document.createElementNS(NS, name);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    if (text !== null) {
        element.textContent = text;
    }
    return element;
};

const marker = (id, path, filled, refX) => {
    const m = node('marker', {id, viewBox: '0 0 20 12', refX, refY: 6, markerWidth: 20, markerHeight: 12,
        markerUnits: 'userSpaceOnUse', orient: 'auto'});
    m.appendChild(node('path', {d: path, 'class': filled ? 'projectlab-filled' : 'projectlab-hollow'}));
    return m;
};

/**
 * The arrow heads of one drawing.
 *
 * @returns {{defs: SVGElement, prefix: string}}
 */
export const markers = () => {
    const prefix = `projectlab-${++counter}`;
    const defs = node('defs');
    defs.appendChild(marker(`${prefix}-diamond`, 'M1 6 L10 1 L19 6 L10 11 Z', false, 1));
    defs.appendChild(marker(`${prefix}-solid`, 'M1 6 L10 1 L19 6 L10 11 Z', true, 1));
    defs.appendChild(marker(`${prefix}-triangle`, 'M7 1 L19 6 L7 11 Z', false, 19));
    const arrow = node('marker', {id: `${prefix}-arrow`, viewBox: '0 0 20 12', refX: 19, refY: 6, markerWidth: 20,
        markerHeight: 12, markerUnits: 'userSpaceOnUse', orient: 'auto'});
    arrow.appendChild(node('path', {d: 'M9 1 L19 6 L9 11', 'class': 'projectlab-open'}));
    defs.appendChild(arrow);
    defs.appendChild(marker(`${prefix}-head`, 'M7 1 L19 6 L7 11 Z', true, 19));
    return {defs, prefix};
};

// Which marker goes on which end of a relation.
const ENDS = {
    aggregation: {'marker-start': 'diamond'},
    composition: {'marker-start': 'solid'},
    generalization: {'marker-end': 'triangle'},
    realization: {'marker-end': 'triangle'},
    dependency: {'marker-end': 'arrow'},
    include: {'marker-end': 'arrow'},
    extend: {'marker-end': 'arrow'},
    sync: {'marker-end': 'head'},
    async: {'marker-end': 'arrow'},
    reply: {'marker-end': 'arrow'},
    create: {'marker-end': 'arrow'},
    flow: {'marker-end': 'arrow'},
};

const DASHED = ['dependency', 'realization', 'include', 'extend', 'reply', 'create'];
const MESSAGES = ['sync', 'async', 'reply', 'create'];

// A text beside the line, some way from the point "from" towards "to"; side 1 is above or right, -1 the other side.
const labelAt = (from, to, distance, side) => {
    const length = Math.hypot(to.x - from.x, to.y - from.y) || 1;
    const at = Math.min(distance, length / 2);
    const x = from.x + (to.x - from.x) / length * at;
    const y = from.y + (to.y - from.y) / length * at;
    if (Math.abs(to.x - from.x) >= Math.abs(to.y - from.y)) {
        return {x, y: y + (side > 0 ? -6 : 15), 'text-anchor': to.x >= from.x ? 'start' : 'end'};
    }
    return {x: x + side * 6, y: y + 4, 'text-anchor': side > 0 ? 'start' : 'end'};
};

const middle = (points) => {
    const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
    let rest = lengths.reduce((a, b) => a + b, 0) / 2;
    let i = 0;
    while (i < lengths.length - 1 && rest > lengths[i]) {
        rest -= lengths[i++];
    }
    const part = lengths[i] ? rest / lengths[i] : 0;
    return {
        x: points[i].x + (points[i + 1].x - points[i].x) * part,
        y: points[i].y + (points[i + 1].y - points[i].y) * part - 6,
        'text-anchor': 'middle',
    };
};

const drawLine = (g, {relation, points}, prefix, interactive) => {
    const path = 'M' + points.map((p) => `${p.x},${p.y}`).join(' L');
    const line = node('path', {d: path, 'class': 'projectlab-relation', fill: 'none'});
    if (DASHED.includes(relation.type)) {
        line.setAttribute('stroke-dasharray', '6 4');
    }
    Object.entries(ENDS[relation.type] || {}).forEach(([end, id]) => line.setAttribute(end, `url(#${prefix}-${id})`));
    if (interactive) {
        g.appendChild(node('path', {d: path, 'class': 'projectlab-hit', fill: 'none'}));
    }
    g.appendChild(line);

    const label = (text, position) => {
        if (text) {
            g.appendChild(node('text', position, text));
        }
    };
    const last = points.length - 1;
    // Clear of the diamond or the arrow head.
    label(relation.multFrom, labelAt(points[0], points[1], 22, 1));
    label(relation.roleFrom, labelAt(points[0], points[1], 22, -1));
    label(relation.multTo, labelAt(points[last], points[last - 1], 24, 1));
    label(relation.roleTo, labelAt(points[last], points[last - 1], 24, -1));
    if (MESSAGES.includes(relation.type)) {
        // Above the message, or beside a message to itself.
        const self = points.length > 2;
        label([relation.type === 'create' ? '«create»' : '', relation.name].filter(Boolean).join(' '), {
            x: self ? points[1].x + 6 : (points[0].x + points[1].x) / 2,
            y: self ? points[1].y + 14 : points[0].y - 6,
            'text-anchor': self ? 'start' : 'middle',
        });
        return;
    }
    const stereotype = relation.type === 'include' || relation.type === 'extend' ? `«${relation.type}»` : '';
    const guard = relation.type === 'flow' && relation.name ? `[${relation.name.replace(/^\[|\]$/g, '')}]` : relation.name;
    label([stereotype, guard].filter(Boolean).join(' '), middle(points));
};

const centred = (b, y, text, more = {}) => node('text', {x: b.x + b.width / 2, y, 'text-anchor': 'middle', ...more}, text);

const drawClass = (g, b, element) => {
    g.appendChild(node('rect', {x: b.x, y: b.y, width: b.width, height: b.height, 'class': 'projectlab-box'}));
    let y = b.y;
    sections(element).forEach((rows, part) => {
        if (part > 0) {
            g.appendChild(node('line', {x1: b.x, y1: y, x2: b.x + b.width, y2: y, 'class': 'projectlab-relation'}));
        }
        rows.forEach((row, i) => {
            const at = y + (i + 1) * LINE;
            if (part === 0) {
                const style = {'font-weight': 'bold', ...(element.type === 'abstract' ? {'font-style': 'italic'} : {})};
                g.appendChild(centred(b, at, row, style));
            } else {
                g.appendChild(node('text', {x: b.x + PADDING, y: at}, row));
            }
        });
        y += Math.max(rows.length, 1) * LINE + PADDING;
    });
};

const rect = (b, more) => node('rect', {x: b.x, y: b.y, width: b.width, height: b.height, ...more});

// A box with a stereotype above the name: an artifact, or an interface of a component diagram.
const drawStereotype = (g, b, element) => {
    g.appendChild(rect(b, {'class': 'projectlab-box'}));
    g.appendChild(centred(b, b.y + LINE, `«${element.type}»`));
    g.appendChild(centred(b, b.y + 2 * LINE, element.name, {'font-weight': 'bold'}));
};

// The frame of a fragment of a sequence diagram: its operator and guard; an else is a dashed line inside an alt.
const drawFragment = (g, b, element) => {
    const guard = element.name ? `[${element.name.replace(/^\[|\]$/g, '')}]` : '';
    if (element.type === 'else') {
        g.appendChild(node('line', {x1: b.x, y1: b.y + 4, x2: b.x + b.width, y2: b.y + 4, 'stroke-dasharray': '8 4',
            'class': 'projectlab-frame'}));
        g.appendChild(node('rect', {x: b.x + 2, y: b.y + 6, width: 52, height: 16, 'class': 'projectlab-area'}));
        g.appendChild(node('text', {x: b.x + 6, y: b.y + 18}, `else ${guard}`.trim()));
        return;
    }
    g.appendChild(rect(b, {'class': 'projectlab-frame'}));
    g.appendChild(node('path', {'class': 'projectlab-box', d: `M${b.x} ${b.y} h44 v12 l-8 8 h-36 Z`}));
    g.appendChild(node('text', {x: b.x + 8, y: b.y + 15, 'font-weight': 'bold'}, element.type));
    if (guard) {
        g.appendChild(node('text', {x: b.x + 52, y: b.y + 15}, guard));
    }
};

// The shapes of component, deployment, sequence and activity diagrams.
const SHAPES = {
    lifeline: (g, b, element) => {
        g.appendChild(rect(b, {'class': 'projectlab-box'}));
        g.appendChild(centred(b, b.y + b.height / 2 + 5, element.name));
    },
    component: (g, b, element) => {
        g.appendChild(rect(b, {'class': 'projectlab-box'}));
        const x = b.x + b.width - 22;
        g.appendChild(node('path', {'class': 'projectlab-figure', fill: 'none',
            d: `M${x} ${b.y + 6} h14 v16 h-14 Z M${x - 4} ${b.y + 10} h8 v3 h-8 Z M${x - 4} ${b.y + 16} h8 v3 h-8 Z`}));
        g.appendChild(centred(b, b.y + b.height / 2 + 10, element.name));
    },
    artifact: drawStereotype,
    node: (g, b, element) => {
        g.appendChild(node('path', {'class': 'projectlab-box',
            d: `M${b.x} ${b.y} l10 -10 h${b.width} v${b.height} l-10 10 v${-b.height} Z`}));
        g.appendChild(node('path', {'class': 'projectlab-figure', fill: 'none', d: `M${b.x + b.width} ${b.y} l10 -10`}));
        g.appendChild(rect(b, {'class': 'projectlab-boundary'}));
        g.appendChild(centred(b, b.y + LINE, element.name, {'font-weight': 'bold'}));
    },
    lane: (g, b, element) => {
        g.appendChild(rect(b, {'class': 'projectlab-boundary'}));
        g.appendChild(centred(b, b.y + LINE, element.name, {'font-weight': 'bold'}));
        g.appendChild(node('line', {x1: b.x, y1: b.y + LINE + 8, x2: b.x + b.width, y2: b.y + LINE + 8,
            'class': 'projectlab-relation'}));
    },
    action: (g, b, element) => {
        g.appendChild(rect(b, {rx: 14, 'class': 'projectlab-box'}));
        g.appendChild(centred(b, b.y + b.height / 2 + 5, element.name));
    },
    decision: (g, b, element) => {
        const [cx, cy] = [b.x + b.width / 2, b.y + b.height / 2];
        g.appendChild(node('path', {'class': 'projectlab-box',
            d: `M${cx} ${b.y} L${b.x + b.width} ${cy} L${cx} ${b.y + b.height} L${b.x} ${cy} Z`}));
        if (element.name) {
            g.appendChild(node('text', {x: b.x + b.width + 4, y: b.y + 10}, element.name));
        }
    },
    fork: (g, b) => g.appendChild(rect(b, {rx: 2, 'class': 'projectlab-filled'})),
    start: (g, b) => g.appendChild(node('circle', {cx: b.x + 12, cy: b.y + 12, r: 12, 'class': 'projectlab-filled'})),
    end: (g, b) => {
        g.appendChild(node('circle', {cx: b.x + 14, cy: b.y + 14, r: 14, 'class': 'projectlab-box'}));
        g.appendChild(node('circle', {cx: b.x + 14, cy: b.y + 14, r: 8, 'class': 'projectlab-filled'}));
    },
};

const drawElement = (g, b, element, kind) => {
    const cx = b.x + b.width / 2;
    if (FRAGMENTS.includes(element.type)) {
        drawFragment(g, b, element);
        return;
    }
    if (kind === 'sequence') {
        // The lifeline, with a wide invisible strip so that it can be tapped.
        const top = b.y + b.height;
        g.appendChild(node('rect', {x: cx - 10, y: top, width: 20, height: b.bottom - top, 'class': 'projectlab-area'}));
        g.appendChild(node('line', {x1: cx, y1: top, x2: cx, y2: b.bottom, 'stroke-dasharray': '6 4',
            'class': 'projectlab-frame'}));
    }
    if (kind === 'component' && element.type === 'interface') {
        drawStereotype(g, b, element);
    } else if (SHAPES[element.type]) {
        SHAPES[element.type](g, b, element);
    } else if (element.type === 'actor') {
        g.appendChild(node('rect', {x: b.x, y: b.y, width: b.width, height: b.height, 'class': 'projectlab-area'}));
        g.appendChild(node('circle', {cx, cy: b.y + 14, r: 10, 'class': 'projectlab-box'}));
        g.appendChild(node('path', {'class': 'projectlab-figure', fill: 'none', d: `M${cx} ${b.y + 24} V${b.y + 48}` +
            ` M${cx - 18} ${b.y + 32} H${cx + 18} M${cx} ${b.y + 48} l-14 18 M${cx} ${b.y + 48} l14 18`}));
        g.appendChild(centred(b, b.y + b.height - 6, element.name));
    } else if (element.type === 'usecase') {
        g.appendChild(node('ellipse', {cx, cy: b.y + b.height / 2, rx: b.width / 2, ry: b.height / 2,
            'class': 'projectlab-box'}));
        g.appendChild(centred(b, b.y + b.height / 2 + 5, element.name));
    } else if (element.type === 'system') {
        g.appendChild(node('rect', {x: b.x, y: b.y, width: b.width, height: b.height, 'class': 'projectlab-boundary'}));
        g.appendChild(centred(b, b.y + LINE + 4, element.name, {'font-weight': 'bold'}));
    } else {
        drawClass(g, b, element);
    }
};

/**
 * Draw the elements and relations of a diagram into an SVG group: boundaries, then lines, then the other elements.
 *
 * @param {SVGElement} root group to fill
 * @param {Object} model a valid diagram
 * @param {string} prefix of markers()
 * @param {Object} [options] interactive: {names: Object, selected: Set, relation: number|null, source: string|null}
 * @returns {{boxes: Object[], lines: Object[], width: number, height: number}} the layout
 */
export const drawScene = (root, model, prefix, options = {}) => {
    const geometry = layout(model);
    const {names} = options;
    const nameOf = new Map(model.elements.map((e) => [e.id, e.name || names?.[`type_${e.type}`]]));
    const item = (attributes, label) => {
        const g = node('g', attributes);
        if (names) {
            g.setAttribute('tabindex', '0');
            g.setAttribute('role', 'button');
            g.setAttribute('aria-label', label);
        }
        root.appendChild(g);
        return g;
    };
    const element = (b, i) => {
        const e = model.elements[i];
        const chosen = options.selected?.has(e.id) || options.source === e.id;
        const g = item({'data-element': e.id, 'class': `projectlab-element${chosen ? ' projectlab-selected' : ''}`},
            names && `${names[`type_${e.type}`]}: ${e.name}`);
        if (names) {
            g.setAttribute('aria-pressed', String(!!chosen));
        }
        drawElement(g, b, e, model.kind);
        if (names && AREAS.includes(e.type)) {
            g.appendChild(node('rect', {x: b.x + b.width - 14, y: b.y + b.height - 14, width: 18, height: 18,
                'class': 'projectlab-handle', 'data-resize': e.id}));
        }
    };
    // Areas and frames first, so that the rest is drawn over them.
    const behind = (b) => AREAS.includes(b.type) || FRAGMENTS.includes(b.type);
    geometry.boxes.forEach((b, i) => behind(b) && element(b, i));
    geometry.lines.forEach((line) => {
        const r = line.relation;
        const chosen = options.relation === line.index;
        const g = item({'data-relation': line.index, 'class': `projectlab-link${chosen ? ' projectlab-selected' : ''}`},
            names && `${names[`relation_${r.type}`]}: ${nameOf.get(r.from)} - ${nameOf.get(r.to)}`);
        drawLine(g, line, prefix, !!names);
    });
    geometry.boxes.forEach((b, i) => !behind(b) && element(b, i));
    return geometry;
};

/**
 * Describe the diagram in text.
 *
 * @param {Object} model
 * @param {Object} names translated element and relation names, as type_x and relation_x
 * @returns {HTMLElement}
 */
const describe = (model, names) => {
    const list = document.createElement('ul');
    list.className = 'sr-only visually-hidden';
    const item = (text) => {
        const li = document.createElement('li');
        li.textContent = text;
        list.appendChild(li);
    };
    const byId = new Map(model.elements.map((e) => [e.id, e.name || names[`type_${e.type}`]]));
    model.elements.forEach((e) => {
        const parent = e.parent === undefined ? '' : ` (${byId.get(e.parent)})`;
        item(`${names[`type_${e.type}`]}: ${sections(e).flat().join('; ')}${parent}`);
    });
    model.relations.forEach((r) => item([
        `${names[`relation_${r.type}`]}: ${byId.get(r.from)} ${r.multFrom || ''} - ${byId.get(r.to)} ${r.multTo || ''}`,
        r.name || '',
        r.fragment === undefined ? '' : `(${byId.get(r.fragment)})`,
    ].join(' ').replace(/\s+/g, ' ').trim()));
    return list;
};

/**
 * Draw a valid diagram, read only.
 *
 * @param {Object} model
 * @param {{label: string, names: Object}} strings accessible name, element and relation names
 * @returns {HTMLElement}
 */
export const drawDiagram = (model, strings) => {
    const {defs, prefix} = markers();
    const svg = node('svg', {role: 'img', 'aria-label': strings.label, 'class': 'filter-projectlab-diagram'});
    svg.appendChild(defs);
    const {width, height} = drawScene(svg, model, prefix);
    svg.setAttribute('viewBox', `${-MARGIN} ${-MARGIN} ${width + 2 * MARGIN} ${height + 2 * MARGIN}`);
    svg.setAttribute('width', width + 2 * MARGIN);

    const wrapper = document.createElement('div');
    wrapper.className = 'filter-projectlab-scroll';
    wrapper.append(svg, describe(model, strings.names));
    return wrapper;
};
