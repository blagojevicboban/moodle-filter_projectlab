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
 * Geometry of a read-only class diagram: box sizes, positions and the ends of the relations. Pure functions.
 *
 * In every relation the diamond of an aggregation or composition is at "from" (the whole); the triangle of a
 * generalization or realization and the arrow of a dependency are at "to".
 *
 * @module     filter_projectlab/ui/layout
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const LINE = 18;
export const PADDING = 8;
const CHAR = 7.5;
const MIN_WIDTH = 140;
const GRID = {columns: 3, width: 320, height: 220};

/**
 * The text rows of a box: header (stereotype and name), attributes and operations.
 *
 * @param {Object} element
 * @returns {string[][]}
 */
export const sections = (element) => {
    const stereotype = {'interface': '«interface»', 'enum': '«enumeration»', 'abstract': '«abstract»'}[element.type];
    const header = stereotype ? [stereotype, element.name] : [element.name];
    return [header, element.attrs || [], element.ops || []];
};

/**
 * The box of an element.
 *
 * @param {Object} element
 * @param {number} index used for the position when the element has none
 * @returns {{id: string, x: number, y: number, width: number, height: number}}
 */
export const box = (element, index) => {
    const parts = sections(element);
    const longest = Math.max(...parts.flat().map((line) => Array.from(line).length));
    return {
        id: element.id,
        x: element.x === undefined ? (index % GRID.columns) * GRID.width : element.x,
        y: element.y === undefined ? Math.floor(index / GRID.columns) * GRID.height : element.y,
        width: Math.max(MIN_WIDTH, Math.ceil(longest * CHAR) + 2 * PADDING),
        height: parts.reduce((height, rows) => height + Math.max(rows.length, 1) * LINE + PADDING, 0),
    };
};

/**
 * Where the line from the centre of a box towards a point leaves the box.
 *
 * @param {{x: number, y: number, width: number, height: number}} b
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
    const scale = Math.min(dx ? b.width / 2 / Math.abs(dx) : Infinity, dy ? b.height / 2 / Math.abs(dy) : Infinity);
    return {x: cx + dx * scale, y: cy + dy * scale};
};

/**
 * Boxes and lines of a diagram, and the size of the drawing.
 *
 * @param {Object} model a valid class diagram
 * @returns {{boxes: Object[], lines: Object[], width: number, height: number}}
 */
export const layout = (model) => {
    const boxes = model.elements.map(box);
    const byId = new Map(boxes.map((b) => [b.id, b]));
    const centre = (b) => ({x: b.x + b.width / 2, y: b.y + b.height / 2});
    const lines = model.relations.map((relation) => {
        const from = byId.get(relation.from);
        const to = byId.get(relation.to);
        return {
            relation,
            start: edgePoint(from, centre(to).x, centre(to).y),
            end: edgePoint(to, centre(from).x, centre(from).y),
        };
    });
    return {
        boxes,
        lines,
        width: Math.max(0, ...boxes.map((b) => b.x + b.width)),
        height: Math.max(0, ...boxes.map((b) => b.y + b.height)),
    };
};
