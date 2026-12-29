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
 * Geometry of a diagram: the size and position of every element and the points of every relation. Pure functions.
 *
 * In every relation the diamond of an aggregation or composition is at "from" (the whole); the triangle of a
 * generalization or realization and the arrow of a dependency, include or extend are at "to".
 *
 * @module     filter_projectlab/ui/layout-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {AREAS} from '../engine/uml/model-lazy';
import {routeAll} from './route-lazy';

export const LINE = 18;
export const PADDING = 8;
/** The size of a new area, by its type. */
export const AREA = {system: {w: 320, h: 360}, lane: {w: 280, h: 520}, node: {w: 240, h: 180}};
// Sizes of the elements that do not grow with their name.
const FIXED = {start: [24, 24], end: [28, 28], decision: [44, 44], fork: [120, 10]};
// A sequence diagram: the distance of two messages, the room for the guard of a fragment and of two lifelines.
export const STEP = 44;
const GUARD = 24;
const COLUMN = 200;
const CHAR = 7.5;
const MIN_WIDTH = 140;
const GRID = {columns: 3, width: 320, height: 220};

const textWidth = (text) => Math.ceil(Array.from(String(text)).length * CHAR);

/**
 * The text rows of a class box: header (stereotype and name), attributes and operations.
 *
 * @param {Object} element
 * @returns {string[][]}
 */
export const sections = (element) => {
    const stereotype = {'interface': '«interface»', 'enum': '«enumeration»', 'abstract': '«abstract»'}[element.type];
    const header = stereotype ? [stereotype, element.name] : [element.name];
    return [header, element.attrs || [], element.ops || []];
};

const size = (element, kind) => {
    if (AREAS.includes(element.type)) {
        return {width: element.w || AREA[element.type].w, height: element.h || AREA[element.type].h};
    }
    if (FIXED[element.type]) {
        const [width, height] = FIXED[element.type];
        return {width, height};
    }
    if (['action', 'component', 'lifeline'].includes(element.type)) {
        return {width: Math.max(120, textWidth(element.name) + 4 * PADDING), height: element.type === 'component' ? 50 : 40};
    }
    if (element.type === 'artifact' || (kind === 'component' && element.type === 'interface')) {
        return {width: Math.max(120, textWidth(element.name) + 2 * PADDING), height: 2 * LINE + 2 * PADDING};
    }
    if (element.type === 'actor') {
        return {width: Math.max(60, textWidth(element.name) + PADDING), height: 90};
    }
    if (element.type === 'usecase') {
        return {width: Math.max(MIN_WIDTH, textWidth(element.name) + 5 * PADDING), height: 60};
    }
    const parts = sections(element);
    return {
        width: Math.max(MIN_WIDTH, ...parts.flat().map((line) => textWidth(line) + 2 * PADDING)),
        height: parts.reduce((height, rows) => height + Math.max(rows.length, 1) * LINE + PADDING, 0),
    };
};

/**
 * The box of an element.
 *
 * @param {Object} element
 * @param {number} index used for the position when the element has none
 * @param {string} [kind] of the diagram
 * @returns {{id: string, type: string, x: number, y: number, width: number, height: number}}
 */
export const box = (element, index, kind) => ({
    id: element.id,
    type: element.type,
    x: element.x === undefined ? (index % GRID.columns) * GRID.width : element.x,
    y: element.y === undefined ? Math.floor(index / GRID.columns) * GRID.height : element.y,
    ...size(element, kind),
});

/**
 * Where the line from the centre of a box towards a point leaves its shape (an ellipse for a use case).
 *
 * @param {{x: number, y: number, width: number, height: number, type: string=}} b
 * @param {number} px
 * @param {number} py
 * @returns {{x: number, y: number}}
 */
export const edgePoint = (b, px, py) => {
    const cx = b.x + b.width / 2;
    const cy = b.y + b.height / 2;
    const dx = px - cx;
    const dy = py - cy;
    if (dx === 0 && dy === 0) {
        return {x: cx, y: cy};
    }
    const scale = b.type === 'usecase' || b.type === 'start' || b.type === 'end'
        ? 1 / Math.hypot(dx / (b.width / 2), dy / (b.height / 2))
        : Math.min(dx ? b.width / 2 / Math.abs(dx) : Infinity, dy ? b.height / 2 / Math.abs(dy) : Infinity);
    return {x: Math.round(cx + dx * scale), y: Math.round(cy + dy * scale)};
};

// Straight lines, the custom of use case diagrams; several lines between two elements are moved apart.
const straight = (relations, byId) => {
    const seen = new Map();
    return relations.map((relation) => {
        const from = byId.get(relation.from);
        const to = byId.get(relation.to);
        const pair = [relation.from, relation.to].sort().join(' ');
        const n = seen.get(pair) || 0;
        seen.set(pair, n + 1);
        const shift = Math.ceil(n / 2) * (n % 2 ? 16 : -16);
        if (from === to) {
            const x = from.x + from.width;
            const y = from.y + from.height / 2;
            return [{x: x - 12, y: y - 8}, {x: x + 30 + shift, y: y - 30}, {x: x + 30 + shift, y: y + 30},
                {x: x - 12, y: y + 8}];
        }
        const centre = (b) => ({x: b.x + b.width / 2, y: b.y + b.height / 2});
        const a = edgePoint(from, centre(to).x + shift, centre(to).y + shift);
        const z = edgePoint(to, centre(from).x + shift, centre(from).y + shift);
        return [a, z];
    });
};

const isParticipant = (element) => element.type === 'lifeline' || element.type === 'actor';

// A sequence diagram: participants in a row, messages below each other, frames around the messages of the fragments.
const sequence = (model) => {
    const head = model.elements.some((e) => e.type === 'actor') ? 90 : 40;
    let column = 0;
    const boxes = model.elements.map((element, i) => {
        if (!isParticipant(element)) {
            return {id: element.id, type: element.type, x: 0, y: 0, width: 160, height: 36};
        }
        const b = box(element, i, model.kind);
        b.x = element.x === undefined ? column * COLUMN : element.x;
        b.y = element.type === 'actor' ? 0 : head - b.height;
        column++;
        return b;
    });
    const byId = new Map(boxes.map((b) => [b.id, b]));
    const centre = (id) => byId.get(id).x + byId.get(id).width / 2;
    const alternative = new Map(model.elements.filter((e) => e.type === 'else' && e.parent !== undefined)
        .map((e) => [e.id, e.parent]));
    const rows = new Map();
    let y = head;
    let previous;
    const lines = model.relations.map((relation, index) => {
        y += STEP;
        if (relation.fragment !== undefined && relation.fragment !== previous) {
            y += GUARD;
        }
        previous = relation.fragment;
        const a = centre(relation.from);
        const z = centre(relation.to);
        // A message of an else is inside its alternative too.
        [relation.fragment, alternative.get(relation.fragment)].filter((id) => id !== undefined).forEach((id) => {
            const row = rows.get(id) || {top: y, bottom: y, ends: []};
            row.bottom = y;
            row.ends.push(a, z);
            rows.set(id, row);
        });
        const self = relation.from === relation.to;
        const points = self ? [{x: a, y}, {x: a + 40, y}, {x: a + 40, y: y + 20}, {x: a, y: y + 20}]
            : [{x: a, y}, {x: z, y}];
        if (self) {
            y += 20;
        }
        return {relation, index, points};
    });
    let bottom = y + STEP;
    boxes.forEach((b, i) => {
        const element = model.elements[i];
        if (isParticipant(element)) {
            return;
        }
        const row = rows.get(element.id);
        if (!row) {
            // A fragment without messages waits below the diagram.
            b.y = bottom;
            bottom += b.height + PADDING;
            return;
        }
        // An else shares the sides of its alternative.
        const ends = rows.get(alternative.get(element.id))?.ends || row.ends;
        b.x = Math.max(0, Math.min(...ends) - 60);
        b.width = Math.max(...ends) + 60 - b.x;
        b.y = row.top - 36;
        b.height = row.bottom - b.y + (alternative.has(element.id) ? 14 : 24);
    });
    boxes.forEach((b, i) => {
        if (isParticipant(model.elements[i])) {
            b.bottom = bottom;
        }
    });
    return {
        boxes,
        lines,
        width: Math.max(0, ...boxes.map((b) => b.x + b.width), ...lines.flatMap((line) => line.points.map((p) => p.x))),
        height: model.elements.length ? bottom : 0,
    };
};

/**
 * Boxes and lines of a diagram, and the size of the drawing.
 *
 * @param {Object} model a valid diagram
 * @returns {{boxes: Object[], lines: Object[], width: number, height: number}} a line is {relation, index, points}
 */
export const layout = (model) => {
    if (model.kind === 'sequence') {
        return sequence(model);
    }
    const boxes = model.elements.map((e, i) => box(e, i, model.kind));
    const byId = new Map(boxes.map((b) => [b.id, b]));
    const paths = model.kind === 'usecase'
        ? straight(model.relations, byId)
        : routeAll(model.relations, byId, boxes);
    const lines = model.relations.map((relation, index) => ({relation, index, points: paths[index]}));
    const points = paths.flat();
    return {
        boxes,
        lines,
        width: Math.max(0, ...boxes.map((b) => b.x + b.width), ...points.map((p) => p.x)),
        height: Math.max(0, ...boxes.map((b) => b.y + b.height), ...points.map((p) => p.y)),
    };
};
