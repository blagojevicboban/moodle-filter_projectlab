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
 * The charts of the process exercises: the burndown of a sprint, the cumulative flow of a Kanban board, the S-curve of
 * earned value, a Pareto chart, a control chart and the histogram of a Monte Carlo run.
 *
 * @module     filter_projectlab/ui/process/charts-lazy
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

// A frame for values from a lowest to a highest one, with a label of the first and of the last place on the x axis.
const plane = (label, places, low, high, ends) => {
    const svg = node('svg', {viewBox: `0 0 ${WIDTH} ${HEIGHT}`, 'class': 'filter-projectlab-chart', role: 'img',
        'aria-label': label});
    const x = (place) => LEFT + (WIDTH - LEFT - 8) * place / Math.max(1, places - 1);
    const y = (value) => HEIGHT - BOTTOM - (HEIGHT - BOTTOM - TOP) * (value - low) / Math.max(1, high - low);
    svg.append(
        node('path', {'class': 'projectlab-axis', d: `M${LEFT} ${TOP}V${HEIGHT - BOTTOM}H${WIDTH - 8}`}),
        node('text', {x: LEFT - 4, y: TOP + 8, 'text-anchor': 'end'}, high),
        node('text', {x: LEFT - 4, y: HEIGHT - BOTTOM, 'text-anchor': 'end'}, low),
        node('text', {x: LEFT, y: HEIGHT - 8}, ends[0]),
        node('text', {x: WIDTH - 8, y: HEIGHT - 8, 'text-anchor': 'end'}, ends[1]),
    );
    return {svg, x, y};
};

const line = (name, values, x, y, series) => {
    const polyline = node('polyline', {'class': `projectlab-line projectlab-${name}`,
        points: values.map((v, i) => `${x(i)},${y(v)}`).join(' ')});
    polyline.append(node('title', {}, series));
    return polyline;
};

/**
 * The S-curve: the planned value of every period and the earned value and actual cost up to the status date.
 *
 * @param {{names: string[], pv: number[], ev: number[], ac: number[]}} curves
 * @param {string[]} series names of the three lines, in this order
 * @param {string} label accessible name
 * @returns {SVGElement}
 */
export const drawScurve = (curves, series, label) => {
    const top = Math.max(1, ...curves.pv, ...curves.ev, ...curves.ac);
    const {svg, x, y} = plane(label, curves.names.length, 0, top, [curves.names[0], curves.names.at(-1)]);
    svg.append(line('pv', curves.pv, x, y, series[0]), line('ev', curves.ev, x, y, series[1]),
        line('ac', curves.ac, x, y, series[2]));
    [[series[0], 'pv'], [series[1], 'ev'], [series[2], 'ac']].forEach(([name, key], i) => {
        svg.append(node('text', {x: LEFT + 8 + 120 * i, y: TOP + 10, 'class': `projectlab-key projectlab-${key}`}, name));
    });
    return svg;
};

/**
 * Bars by cause, from the largest, with the cumulative share as a line and the line of the vital few.
 *
 * @param {{rows: Object[], vital: number}} data the result of pareto()
 * @param {number} threshold share of the vital few, times 1000
 * @param {string} label accessible name
 * @returns {SVGElement}
 */
export const drawPareto = (data, threshold, label) => {
    const {rows} = data;
    const top = Math.max(1, ...rows.map((r) => r.count));
    const {svg, y} = plane(label, rows.length, 0, top, ['', '']);
    const width = (WIDTH - LEFT - 8) / rows.length;
    // The share runs from 0 to 100 % on the same height as the counts.
    const share = (value) => y(top * value / 1000);
    rows.forEach((row, i) => {
        const bar = node('rect', {'class': `projectlab-bar${i < data.vital ? ' projectlab-vital' : ''}`,
            x: LEFT + width * i + 2, y: y(row.count), width: Math.max(1, width - 4), height: y(0) - y(row.count)});
        bar.append(node('title', {}, `${row.name}: ${row.count}`));
        svg.append(bar);
    });
    const centre = (i) => LEFT + width * (i + 0.5);
    svg.append(
        node('path', {'class': 'projectlab-ideal', d: `M${LEFT} ${share(threshold)}H${WIDTH - 8}`}),
        node('polyline', {'class': 'projectlab-line projectlab-ev',
            points: rows.map((r, i) => `${centre(i)},${share(r.cumulative)}`).join(' ')}),
    );
    return svg;
};

/**
 * Samples with the centre line, the control limits and the signals marked.
 *
 * @param {Object} data the result of control()
 * @param {number[]} samples
 * @param {string} label accessible name
 * @returns {SVGElement}
 */
export const drawControl = (data, samples, label) => {
    const low = Math.min(data.lcl, ...samples);
    const high = Math.max(data.ucl, ...samples);
    const {svg, x, y} = plane(label, samples.length, low, high, [1, samples.length]);
    const rule = (value, name) => node('path', {'class': `projectlab-ideal projectlab-${name}`,
        d: `M${x(0)} ${y(value)}H${x(samples.length - 1)}`});
    svg.append(rule(data.ucl, 'limit'), rule(data.lcl, 'limit'), rule(data.center, 'centre'),
        node('polyline', {'class': 'projectlab-line', points: samples.map((v, i) => `${x(i)},${y(v)}`).join(' ')}));
    samples.forEach((value, i) => {
        const flag = data.flags[i];
        const signal = flag.limit || flag.run;
        svg.append(node('circle', {'class': `projectlab-point${signal ? ' projectlab-signal' : ''}`, cx: x(i), cy: y(value),
            r: signal ? 4 : 2.5}));
    });
    return svg;
};

/**
 * The durations of a Monte Carlo run as bars, those that end by the deadline marked, with the deadline as a line.
 *
 * @param {{duration: number, count: number}[]} histogram the result of simulate(), from the shortest duration
 * @param {number|undefined} deadline
 * @param {string} label accessible name
 * @returns {SVGElement}
 */
export const drawHistogram = (histogram, deadline, label) => {
    const first = histogram[0].duration;
    const last = histogram.at(-1).duration;
    const places = last - first + 1;
    const counts = new Map(histogram.map((h) => [h.duration, h.count]));
    const top = Math.max(1, ...histogram.map((h) => h.count));
    const {svg, y} = plane(label, places, 0, top, [first, last]);
    const width = (WIDTH - LEFT - 8) / places;
    for (let duration = first; duration <= last; duration++) {
        const count = counts.get(duration) || 0;
        const met = deadline !== undefined && duration <= deadline;
        const bar = node('rect', {'class': `projectlab-bar${met ? ' projectlab-vital' : ''}`,
            x: LEFT + width * (duration - first) + 1, y: y(count), width: Math.max(1, width - 2), height: y(0) - y(count)});
        bar.append(node('title', {}, `${duration}: ${count}`));
        svg.append(bar);
    }
    if (deadline !== undefined) {
        const at = LEFT + width * Math.max(0, Math.min(places, deadline - first + 1));
        svg.append(node('path', {'class': 'projectlab-ideal projectlab-limit', d: `M${at} ${TOP}V${y(0)}`}));
    }
    return svg;
};
