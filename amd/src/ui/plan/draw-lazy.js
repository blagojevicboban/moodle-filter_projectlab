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
 * SVG drawings of a plan: the tree of a work breakdown structure, the network of a schedule, its Gantt chart and the
 * load of its resources.
 *
 * Every function returns a new svg element with its natural width and height.
 *
 * @module     filter_projectlab/ui/plan/draw-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {node} from '../diagram-lazy';
import {schedule, load, workDates} from '../../engine/plan/cpm-lazy';
import {tree} from './ops-lazy';

let counter = 0;

const svg = (width, height, label) => node('svg', {'class': 'filter-projectlab-plan', width, height,
    viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': label});

const text = (x, y, value, more = {}) => node('text', {x, y, 'text-anchor': 'middle', ...more}, value);

const clip = (value, size) => {
    const points = Array.from(value);
    return points.length > size ? `${points.slice(0, size - 1).join('')}…` : value;
};

const titled = (element, value) => {
    element.appendChild(node('title', {}, value));
    return element;
};

// An arrowhead of this drawing.
const arrow = (root) => {
    const id = `projectlab-arrow-${++counter}`;
    // In pixels of the drawing, so that a thick line does not get a large head.
    const marker = node('marker', {id, viewBox: '0 0 8 8', refX: 8, refY: 4, markerWidth: 8, markerHeight: 8,
        markerUnits: 'userSpaceOnUse', orient: 'auto'});
    marker.appendChild(node('path', {d: 'M0 0L8 4L0 8z', 'class': 'projectlab-filled'}));
    const defs = node('defs');
    defs.appendChild(marker);
    root.appendChild(defs);
    return `url(#${id})`;
};

/**
 * The classic chart of a work breakdown structure: the parts of the root side by side, everything below them in a column.
 *
 * @param {Object} model a valid wbs
 * @param {string} label accessible name
 * @returns {SVGElement}
 */
export const drawWbs = (model, label) => {
    const W = 168;
    const H = 40;
    const STEP = 18;
    const rows = tree(model.items);
    const places = new Map();
    let column = -1;
    let line = 0;
    let width = W;
    let height = H;
    rows.forEach((row) => {
        if (row.depth === 1) {
            column++;
            line = 0;
        }
        const x = row.depth ? column * (W + STEP * 2) + (row.depth - 1) * STEP : 0;
        const y = row.depth ? 70 + line++ * (H + 12) : 0;
        places.set(row.item.id, {x, y, row});
        width = Math.max(width, x + W);
        height = Math.max(height, y + H);
    });
    const root = rows[0];
    if (root) {
        places.get(root.item.id).x = (width - W) / 2;
    }
    const chart = svg(width + 2, height + 2, label);
    places.forEach(({x, y, row}) => {
        const parent = places.get(row.item.parent);
        if (parent) {
            chart.appendChild(node('path', {'class': 'projectlab-open', d: row.depth === 1
                ? `M${parent.x + W / 2 + 1} ${parent.y + H + 1}V55H${x + W / 2 + 1}V${y + 1}`
                : `M${parent.x + 9} ${parent.y + H + 1}V${y + H / 2 + 1}H${x + 1}`}));
        }
    });
    places.forEach(({x, y, row}) => {
        const group = node('g', {transform: `translate(${x + 1} ${y + 1})`});
        group.appendChild(node('rect', {'class': 'projectlab-box', width: W, height: H, rx: 4}));
        const effort = row.item.effort === undefined ? '' : ` (${row.item.effort})`;
        group.appendChild(text(W / 2, 17, clip(row.item.name, 24)));
        group.appendChild(text(W / 2, 33, row.code + effort, {'class': 'projectlab-small'}));
        chart.appendChild(titled(group, `${row.code} ${row.item.name}${effort}`));
    });
    return chart;
};

/**
 * The network of a schedule, activities as boxes: ES, duration, EF above the name and LS, float, LF below it.
 *
 * @param {Object} model a valid schedule
 * @param {string} label accessible name
 * @param {{numbers: boolean=}} options numbers false for an exercise: only the durations
 * @returns {SVGElement}
 */
export const drawNetwork = (model, label, {numbers = true} = {}) => {
    const W = 156;
    const H = 66;
    const {rows} = schedule(model.activities);
    const byId = new Map(model.activities.map((a) => [a.id, a]));
    const depths = new Map();
    const depth = (a) => {
        if (!depths.has(a.id)) {
            depths.set(a.id, (a.after || []).reduce((d, l) => Math.max(d, depth(byId.get(l.id)) + 1), 0));
        }
        return depths.get(a.id);
    };
    const filled = [];
    const places = new Map(model.activities.map((a) => {
        const column = depth(a);
        const line = filled[column] || 0;
        filled[column] = line + 1;
        return [a.id, {x: column * (W + 56) + 1, y: line * (H + 20) + 1}];
    }));
    const width = Math.max(1, filled.length) * (W + 56) - 56 + 2;
    const height = Math.max(1, ...filled.filter((n) => n)) * (H + 20) - 20 + 2;
    const chart = svg(width, height, label);
    const head = arrow(chart);
    model.activities.forEach((a) => (a.after || []).forEach((link) => {
        const from = places.get(link.id);
        const to = places.get(a.id);
        const critical = numbers && rows[a.id].critical && rows[link.id].critical;
        chart.appendChild(node('path', {'class': `projectlab-open${critical ? ' projectlab-critical' : ''}`,
            'marker-end': head,
            d: `M${from.x + W} ${from.y + H / 2}h12L${to.x - 16} ${to.y + H / 2}H${to.x}`}));
        const type = link.type || 'FS';
        const lag = link.lag || 0;
        if (type !== 'FS' || lag) {
            chart.appendChild(text(to.x - 28, to.y + H / 2 - 5, `${type}${lag > 0 ? '+' : ''}${lag || ''}`,
                {'class': 'projectlab-small'}));
        }
    }));
    model.activities.forEach((a) => {
        const row = rows[a.id];
        const {x, y} = places.get(a.id);
        const group = node('g', {transform: `translate(${x} ${y})`});
        group.appendChild(node('rect', {width: W, height: H,
            'class': `projectlab-box${numbers && row.critical ? ' projectlab-critical' : ''}`}));
        group.appendChild(node('path', {'class': 'projectlab-open', d: `M0 20H${W}M0 46H${W}`}));
        const cells = (values, cellY) => values.forEach((value, i) => group.appendChild(
            text(W / 6 + i * W / 3, cellY, value === null ? '' : value, {'class': 'projectlab-small'})));
        cells(numbers ? [row.es, row.duration, row.ef] : [null, row.duration, null], 14);
        group.appendChild(text(W / 2, 38, clip(`${a.id}  ${a.name}`, 22)));
        cells(numbers ? [row.ls, row.float, row.lf] : [null, null, null], 61);
        chart.appendChild(titled(group, `${a.id} ${a.name}`));
    });
    return chart;
};

const DAY = 26;
const LINE = 28;
const NAMES = 180;
const HEAD = 40;

/** Pixels of one day on the Gantt chart. */
export const DAY_WIDTH = DAY;

/**
 * The Gantt chart: a bar for each activity over the working days, its float, the baseline and the dependencies.
 *
 * @param {Object} model a valid schedule
 * @param {string} label accessible name
 * @param {{drag: boolean=}} options drag: bars carry handles for the editor
 * @returns {SVGElement}
 */
export const drawGantt = (model, label, {drag = false} = {}) => {
    const result = schedule(model.activities);
    const baseline = (a) => (a.baseStart === undefined ? 0 : a.baseStart + (a.baseDuration || 0));
    const days = Math.max(result.duration, 1, ...model.activities.map(baseline)) + (drag ? 5 : 1);
    const width = NAMES + days * DAY + 2;
    const height = HEAD + model.activities.length * LINE + 2;
    const chart = svg(width, height, label);
    const head = arrow(chart);
    const dates = model.calendar ? workDates(model.calendar, days) : [];
    for (let day = 0; day <= days; day++) {
        const x = NAMES + day * DAY;
        chart.appendChild(node('path', {'class': 'projectlab-grid', d: `M${x} ${HEAD - 8}V${height}`}));
        if (day < days) {
            chart.appendChild(text(x + DAY / 2, HEAD - 8, day + 1, {'class': 'projectlab-small'}));
        }
        if (day % 5 === 0 && dates[day]) {
            chart.appendChild(text(x + 2, 12, dates[day].slice(5), {'class': 'projectlab-small', 'text-anchor': 'start'}));
        }
    }
    const lines = new Map(model.activities.map((a, i) => [a.id, HEAD + i * LINE]));
    const x = (day) => NAMES + day * DAY;
    model.activities.forEach((a) => (a.after || []).forEach((link) => {
        const type = link.type || 'FS';
        const from = result.rows[link.id];
        const to = result.rows[a.id];
        const x1 = x(type[0] === 'F' ? from.ef : from.es);
        const x2 = x(type[1] === 'S' ? to.es : to.ef);
        const y1 = lines.get(link.id) + LINE / 2;
        const y2 = lines.get(a.id) + LINE / 2;
        const bend = type[1] === 'S' ? Math.min(x1, x2) - 7 : Math.max(x1, x2) + 7;
        chart.appendChild(node('path', {'class': 'projectlab-link-line', 'marker-end': head,
            d: type === 'FS' && x2 >= x1 ? `M${x1} ${y1}h4V${y2 < y1 ? y2 + 10 : y2 - 10}H${x2 + 3}V${y2 < y1 ? y2 + 7 : y2 - 7}`
                : `M${x1} ${y1}H${bend}V${y2}H${x2}`}));
    }));
    model.activities.forEach((a) => {
        const row = result.rows[a.id];
        const y = lines.get(a.id);
        chart.appendChild(text(4, y + 19, clip(`${a.id}  ${a.name}`, 24), {'text-anchor': 'start'}));
        if (a.baseStart !== undefined) {
            chart.appendChild(node('rect', {'class': 'projectlab-baseline', x: x(a.baseStart), y: y + 22,
                width: (a.baseDuration || 0) * DAY, height: 4}));
        }
        if (row.float > 0) {
            chart.appendChild(node('path', {'class': 'projectlab-float', d: `M${x(row.ef)} ${y + 14}h${row.float * DAY}v-5`}));
        }
        const critical = row.critical ? ' projectlab-critical' : '';
        const group = node('g', drag ? {'data-bar': a.id} : {});
        if (row.duration) {
            group.appendChild(node('rect', {'class': `projectlab-bar${critical}`, x: x(row.es), y: y + 6,
                width: row.duration * DAY, height: 16, rx: 2}));
        } else {
            group.appendChild(node('path', {'class': `projectlab-bar${critical}`,
                d: `M${x(row.es)} ${y + 5}l9 9l-9 9l-9 -9z`}));
        }
        if (drag && row.duration) {
            group.appendChild(node('rect', {'class': 'projectlab-grip', 'data-grip': a.id, x: x(row.ef) - 7, y: y + 6,
                width: 9, height: 16}));
        }
        chart.appendChild(titled(group, `${a.id} ${a.name}: ${row.es + 1}–${row.ef} (${row.duration})`));
    });
    return chart;
};

// The class of a day of a resource: over its capacity, used or free.
const loadClass = (over, count) => {
    if (over) {
        return ' projectlab-over';
    }
    return count ? ' projectlab-used' : '';
};

/**
 * The load of each resource day by day; days above its capacity stand out.
 *
 * @param {Object} model a valid schedule
 * @param {string} label accessible name
 * @returns {SVGElement}
 */
export const drawLoad = (model, label) => {
    const result = schedule(model.activities);
    const resources = load(model, result);
    const days = Math.max(result.duration, 1);
    const width = NAMES + days * DAY + 2;
    const height = HEAD + resources.length * LINE + 2;
    const chart = svg(width, height, label);
    for (let day = 0; day < days; day++) {
        chart.appendChild(text(NAMES + day * DAY + DAY / 2, HEAD - 8, day + 1, {'class': 'projectlab-small'}));
    }
    resources.forEach((resource, i) => {
        const y = HEAD + i * LINE;
        chart.appendChild(text(4, y + 19, clip(`${resource.name} (${resource.capacity})`, 24), {'text-anchor': 'start'}));
        resource.days.forEach((count, day) => {
            const over = count > resource.capacity;
            chart.appendChild(node('rect', {x: NAMES + day * DAY, y: y + 3, width: DAY, height: LINE - 6,
                'class': `projectlab-load${loadClass(over, count)}`}));
            if (count) {
                chart.appendChild(text(NAMES + day * DAY + DAY / 2, y + 19, over ? `${count}!` : count));
            }
        });
    });
    return chart;
};
