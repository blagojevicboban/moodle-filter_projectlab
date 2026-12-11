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
 * @module     filter_projectlab/ui/layout
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {routeAll} from './route';

export const LINE = 18;
export const PADDING = 8;
export const SYSTEM = {w: 320, h: 360};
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

const size = (element) => {
    if (element.type === 'system') {
        return {width: element.w || SYSTEM.w, height: element.h || SYSTEM.h};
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
 * @returns {{id: string, type: string, x: number, y: number, width: number, height: number}}
 */
export const box = (element, index) => ({
    id: element.id,
    type: element.type,
    x: element.x === undefined ? (index % GRID.columns) * GRID.width : element.x,
    y: element.y === undefined ? Math.floor(index / GRID.columns) * GRID.height : element.y,
    ...size(element),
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
    const scale = b.type === 'usecase'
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

/**
 * Boxes and lines of a diagram, and the size of the drawing.
 *
 * @param {Object} model a valid diagram
 * @returns {{boxes: Object[], lines: Object[], width: number, height: number}} a line is {relation, index, points}
 */
export const layout = (model) => {
    const boxes = model.elements.map(box);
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
