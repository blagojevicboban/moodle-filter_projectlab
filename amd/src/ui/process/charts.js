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
 * The charts of the process exercises: the burndown of a sprint and the cumulative flow of a Kanban board.
 *
 * @module     filter_projectlab/ui/process/charts
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const NS = 'http://www.w3.org/2000/svg';
const WIDTH = 480;
const HEIGHT = 200;
const LEFT = 36;
const BOTTOM = 24;
const TOP = 8;

const node = (name, attributes, text) => {
    const element = document.createElementNS(NS, name);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    if (text !== undefined) {
        element.textContent = text;
    }
    return element;
};

// The frame with the axes and their largest values.
const frame = (label, days, top) => {
    const svg = node('svg', {viewBox: `0 0 ${WIDTH} ${HEIGHT}`, 'class': 'filter-projectlab-chart', role: 'img',
        'aria-label': label});
    const x = (day) => LEFT + (WIDTH - LEFT - 8) * day / Math.max(1, days);
    const y = (value) => HEIGHT - BOTTOM - (HEIGHT - BOTTOM - TOP) * value / Math.max(1, top);
    svg.append(
        node('path', {'class': 'projectlab-axis', d: `M${x(0)} ${TOP}V${y(0)}H${WIDTH - 8}`}),
        node('text', {x: LEFT - 4, y: TOP + 8, 'text-anchor': 'end'}, top),
        node('text', {x: LEFT - 4, y: y(0), 'text-anchor': 'end'}, 0),
        node('text', {x: x(days), y: HEIGHT - 8, 'text-anchor': 'end'}, days),
        node('text', {x: x(0), y: HEIGHT - 8}, 0),
    );
    return {svg, x, y};
};

/**
 * @param {number[]} burndown points left at the start and after each day
 * @param {string} label accessible name
 * @returns {SVGElement} with the ideal line dashed
 */
export const drawBurndown = (burndown, label) => {
    const days = burndown.length - 1;
    const top = Math.max(1, ...burndown);
    const {svg, x, y} = frame(label, days, top);
    svg.append(
        node('path', {'class': 'projectlab-ideal', d: `M${x(0)} ${y(burndown[0])}L${x(days)} ${y(0)}`}),
        node('polyline', {'class': 'projectlab-line', points: burndown.map((v, i) => `${x(i)},${y(v)}`).join(' ')}),
    );
    return svg;
};

/**
 * Stacked areas of the number of items by column, the last column at the bottom.
 *
 * @param {number[][]} flow counts by column at the start and after each day
 * @param {string[]} names of the columns
 * @param {string} label accessible name
 * @returns {SVGElement}
 */
export const drawFlow = (flow, names, label) => {
    const days = flow.length - 1;
    const top = Math.max(1, ...flow.map((counts) => counts.reduce((a, b) => a + b, 0)));
    const {svg, x, y} = frame(label, days, top);
    let below = flow.map(() => 0);
    for (let column = names.length - 1; column >= 0; column--) {
        const above = below.map((value, day) => value + flow[day][column]);
        const forth = above.map((v, day) => `${x(day)},${y(v)}`);
        const back = below.map((v, day) => `${x(day)},${y(v)}`).reverse();
        const area = node('polygon', {'class': `projectlab-area projectlab-area-${column % 8}`,
            points: forth.concat(back).join(' ')});
        area.append(node('title', {}, names[column]));
        svg.append(area);
        below = above;
    }
    return svg;
};
