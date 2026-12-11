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
 * Draws a class diagram as read-only SVG, with the same content as a hidden text list for screen readers.
 *
 * @module     filter_projectlab/ui/diagram
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {layout, sections, LINE, PADDING} from './layout';

const NS = 'http://www.w3.org/2000/svg';
const MARGIN = 12;
let counter = 0;

const node = (name, attributes = {}, text = null) => {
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

// Which marker goes on which end of a relation.
const ENDS = {
    aggregation: {'marker-start': 'diamond'},
    composition: {'marker-start': 'solid'},
    generalization: {'marker-end': 'triangle'},
    realization: {'marker-end': 'triangle'},
    dependency: {'marker-end': 'arrow'},
};

const drawLine = (svg, {relation, start, end}, prefix) => {
    const line = node('line', {x1: start.x, y1: start.y, x2: end.x, y2: end.y, 'class': 'projectlab-relation'});
    if (relation.type === 'dependency' || relation.type === 'realization') {
        line.setAttribute('stroke-dasharray', '6 4');
    }
    Object.entries(ENDS[relation.type] || {}).forEach(([end_, id]) => line.setAttribute(end_, `url(#${prefix}-${id})`));
    svg.appendChild(line);

    // A label near a point of the line, moved a little to the side.
    const label = (text, part) => {
        if (text) {
            svg.appendChild(node('text', {
                x: start.x + (end.x - start.x) * part + 6,
                y: start.y + (end.y - start.y) * part - 6,
            }, text));
        }
    };
    label(relation.multFrom, 0.15);
    label(relation.name, 0.5);
    label(relation.multTo, 0.82);
};

const drawBox = (svg, b, element) => {
    svg.appendChild(node('rect', {x: b.x, y: b.y, width: b.width, height: b.height, 'class': 'projectlab-box'}));
    let y = b.y;
    sections(element).forEach((rows, part) => {
        if (part > 0) {
            svg.appendChild(node('line', {x1: b.x, y1: y, x2: b.x + b.width, y2: y, 'class': 'projectlab-relation'}));
        }
        rows.forEach((row, i) => {
            const attributes = part === 0
                ? {x: b.x + b.width / 2, 'text-anchor': 'middle', 'font-weight': 'bold'}
                : {x: b.x + PADDING};
            if (element.type === 'abstract' && part === 0) {
                attributes['font-style'] = 'italic';
            }
            svg.appendChild(node('text', {...attributes, y: y + (i + 1) * LINE}, row));
        });
        y += Math.max(rows.length, 1) * LINE + PADDING;
    });
};

/**
 * Describe the diagram in text.
 *
 * @param {Object} model
 * @param {Object} types translated relation names by type
 * @returns {HTMLElement}
 */
const describe = (model, types) => {
    const list = document.createElement('ul');
    list.className = 'sr-only visually-hidden';
    const item = (text) => {
        const li = document.createElement('li');
        li.textContent = text;
        list.appendChild(li);
    };
    const names = new Map(model.elements.map((e) => [e.id, e.name]));
    model.elements.forEach((e) => item(sections(e).flat().join('; ')));
    model.relations.forEach((r) => item([
        `${types[r.type]}: ${names.get(r.from)} ${r.multFrom || ''} - ${names.get(r.to)} ${r.multTo || ''}`,
        r.name || '',
    ].join(' ').replace(/\s+/g, ' ').trim()));
    return list;
};

/**
 * Draw a valid class diagram.
 *
 * @param {Object} model
 * @param {{label: string, types: Object}} strings accessible name and relation names
 * @returns {HTMLElement}
 */
export const drawDiagram = (model, strings) => {
    const {boxes, lines, width, height} = layout(model);
    const prefix = `projectlab-${++counter}`;
    const svg = node('svg', {
        viewBox: `${-MARGIN} ${-MARGIN} ${width + 2 * MARGIN} ${height + 2 * MARGIN}`,
        width: width + 2 * MARGIN,
        role: 'img',
        'aria-label': strings.label,
        'class': 'filter-projectlab-diagram',
    });
    const defs = node('defs');
    defs.appendChild(marker(`${prefix}-diamond`, 'M1 6 L10 1 L19 6 L10 11 Z', false, 1));
    defs.appendChild(marker(`${prefix}-solid`, 'M1 6 L10 1 L19 6 L10 11 Z', true, 1));
    defs.appendChild(marker(`${prefix}-triangle`, 'M7 1 L19 6 L7 11 Z', false, 19));
    defs.appendChild(marker(`${prefix}-arrow`, 'M9 1 L19 6 L9 11', false, 19));
    svg.appendChild(defs);

    lines.forEach((line) => drawLine(svg, line, prefix));
    boxes.forEach((b, i) => drawBox(svg, b, model.elements[i]));

    const wrapper = document.createElement('div');
    wrapper.className = 'filter-projectlab-scroll';
    wrapper.append(svg, describe(model, strings.types));
    return wrapper;
};
