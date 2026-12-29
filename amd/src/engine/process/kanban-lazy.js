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
 * The Kanban board: items are pulled to the right as far as the WIP limits allow; the workers of a column each give
 * one point a day to the oldest items that still need work there.
 *
 * @module     filter_projectlab/engine/process/kanban-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {mulDivRound} from '../fixed-lazy';

/**
 * @param {Object} model a valid kanban model
 * @param {number} days how many days to run
 * @returns {{columns: Object[][], flow: number[][], done: Object[], cycle: number|null}} columns: the items of each
 *      column {id, name, left, since}; flow: the number of items by column at the start and after each day;
 *      cycle: the average days from leaving the first column to reaching the last, times 1000
 */
export const run = (model, days) => {
    const last = model.columns.length - 1;
    const need = (item, i) => item.work?.[model.columns[i].id] || 0;
    const columns = model.columns.map(() => []);
    columns[0] = model.items.map((item) => ({item, left: 0, since: 0, started: 0}));
    const count = () => columns.map((c) => c.length);
    const flow = [count()];
    const done = [];
    for (let day = 1; day <= days; day++) {
        // From right to left, so that a place freed today is taken today.
        for (let i = last - 1; i >= 0; i--) {
            const wip = model.columns[i + 1].wip || 0;
            columns[i].slice().forEach((card) => {
                if (card.left > 0 || (i + 1 < last && wip && columns[i + 1].length >= wip)) {
                    return;
                }
                columns[i].splice(columns[i].indexOf(card), 1);
                columns[i + 1].push(card);
                card.since = day;
                card.left = i + 1 < last ? need(card.item, i + 1) : 0;
                if (i === 0) {
                    card.started = day;
                }
                if (i + 1 === last) {
                    done.push({id: card.item.id, name: card.item.name, day, cycle: day - card.started});
                }
            });
        }
        for (let i = 1; i < last; i++) {
            let workers = model.columns[i].workers || 0;
            columns[i].forEach((card) => {
                if (workers && card.left > 0) {
                    card.left--;
                    workers--;
                }
            });
        }
        flow.push(count());
    }
    const cycle = done.length ? mulDivRound(done.reduce((all, d) => all + d.cycle, 0), 1000, done.length) : null;
    return {columns: columns.map((c) => c.map((card) => ({id: card.item.id, name: card.item.name, left: card.left,
        since: card.since}))), flow, done, cycle};
};
