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
 * The critical path of a schedule, resource load, shortening costs, three-point estimates and the calendar.
 *
 * Days are whole working days counted from 0: an activity that starts on day ES and lasts d days finishes at the end of
 * day EF - 1, where EF = ES + d. The rules are in docs/SEMANTICS.md; the PHP copy (without the calendar, which only
 * serves the display) is qtype_projectlab\local\engine\plan_cpm.
 *
 * @module     filter_projectlab/engine/plan/cpm-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {divRound, divFloor, sum} from '../fixed-lazy';

/**
 * The duration of an activity: the one given, else the expected duration of its three estimates.
 *
 * @param {Object} activity
 * @returns {number}
 */
export const durationOf = (activity) => (activity.duration === undefined
    ? divRound(activity.optimistic + 4 * activity.likely + activity.pessimistic, 6) : activity.duration);

// Every activity after all of its predecessors; of those that are ready, the earliest in the list first.
const order = (activities) => {
    const done = new Set();
    const list = [];
    while (list.length < activities.length) {
        const next = activities.find((a) => !done.has(a.id) && (a.after || []).every((l) => done.has(l.id)));
        if (!next) {
            throw new RangeError('cycle');
        }
        done.add(next.id);
        list.push(next);
    }
    return list;
};

/**
 * Forward and backward pass.
 *
 * @param {Object[]} activities of a valid schedule
 * @returns {{duration: number, rows: Object, critical: string[]}} rows by id: duration, es, ef, ls, lf, float, free,
 *      critical; critical lists the ids in the order of the activities
 */
export const schedule = (activities) => {
    const sorted = order(activities);
    const rows = Object.create(null);
    sorted.forEach((a) => {
        const d = durationOf(a);
        let es = a.delay || 0;
        (a.after || []).forEach((link) => {
            const before = rows[link.id];
            const lag = link.lag || 0;
            const bound = {
                FS: () => before.ef + lag,
                SS: () => before.es + lag,
                FF: () => before.ef + lag - d,
                SF: () => before.es + lag - d,
            }[link.type || 'FS']();
            es = Math.max(es, bound);
        });
        rows[a.id] = {duration: d, es, ef: es + d};
    });
    const duration = activities.reduce((max, a) => Math.max(max, rows[a.id].ef), 0);
    const successors = Object.create(null);
    activities.forEach((a) => (a.after || []).forEach((link) => {
        successors[link.id] = (successors[link.id] || []).concat({id: a.id, type: link.type || 'FS', lag: link.lag || 0});
    }));
    sorted.slice().reverse().forEach((a) => {
        const row = rows[a.id];
        let lf = duration;
        let free = null;
        (successors[a.id] || []).forEach((link) => {
            const next = rows[link.id];
            const bound = {
                FS: () => next.ls - link.lag,
                SS: () => next.ls - link.lag + row.duration,
                FF: () => next.lf - link.lag,
                SF: () => next.lf - link.lag + row.duration,
            }[link.type]();
            lf = Math.min(lf, bound);
            const slack = {
                FS: () => next.es - link.lag - row.ef,
                SS: () => next.es - link.lag - row.es,
                FF: () => next.ef - link.lag - row.ef,
                SF: () => next.ef - link.lag - row.es,
            }[link.type]();
            free = free === null ? slack : Math.min(free, slack);
        });
        row.lf = lf;
        row.ls = lf - row.duration;
        row.float = row.ls - row.es;
        row.free = Math.min(free === null ? duration - row.ef : free, row.float);
        row.critical = row.float <= 0;
    });
    return {duration, rows, critical: activities.filter((a) => rows[a.id].critical).map((a) => a.id)};
};

/**
 * How many activities use each resource on each day.
 *
 * @param {Object} model a valid schedule
 * @param {Object=} result of schedule(), computed when not given
 * @returns {{name: string, capacity: number, days: number[], over: number[]}[]} resources in the order they are listed
 *      and then in the order they are first used; over lists the days with more activities than the capacity
 */
export const load = (model, result = schedule(model.activities)) => {
    const resources = new Map();
    const resource = (name, capacity = 1) => {
        if (!resources.has(name)) {
            resources.set(name, {name, capacity, days: Array(result.duration).fill(0), over: []});
        }
        return resources.get(name);
    };
    (model.resources || []).forEach((r) => resource(r.name, r.capacity || 1));
    model.activities.forEach((a) => (a.who || []).forEach((name) => {
        const {days} = resource(name);
        for (let day = result.rows[a.id].es; day < result.rows[a.id].ef; day++) {
            days[day]++;
        }
    }));
    return Array.from(resources.values()).map((r) => ({...r,
        over: r.days.map((n, day) => (n > r.capacity ? day : -1)).filter((day) => day >= 0)}));
};

/**
 * What it costs to shorten the activities of a schedule to their durations.
 *
 * @param {Object[]} original the activities before shortening
 * @param {Object[]} activities the same ids; a missing one costs nothing
 * @returns {number} money in the smallest unit
 */
export const crashCost = (original, activities) => {
    const now = new Map(activities.map((a) => [a.id, durationOf(a)]));
    return sum(original.filter((a) => now.has(a.id))
        .map((a) => Math.max(0, durationOf(a) - now.get(a.id)) * (a.cost || 0)));
};

// The largest integer whose square is not above n.
const isqrt = (n) => {
    let root = Math.floor(Math.sqrt(n));
    while (root * root > n) {
        root--;
    }
    while ((root + 1) * (root + 1) <= n) {
        root++;
    }
    return root;
};

/**
 * Expected duration and standard deviation of three estimates, times 1000.
 *
 * @param {Object} activity with optimistic, likely and pessimistic
 * @returns {{expected: number, deviation: number}}
 */
export const pert = (activity) => ({
    expected: divRound((activity.optimistic + 4 * activity.likely + activity.pessimistic) * 1000, 6),
    deviation: divRound((activity.pessimistic - activity.optimistic) * 1000, 6),
});

/**
 * The standard deviation of the critical activities that have three estimates, times 1000: the root of the sum of their
 * variances, rounded down.
 *
 * @param {Object[]} activities
 * @param {string[]} critical ids
 * @returns {number|null} null when no critical activity has estimates
 */
export const pathDeviation = (activities, critical) => {
    const spreads = activities.filter((a) => critical.includes(a.id) && a.pessimistic !== undefined)
        .map((a) => a.pessimistic - a.optimistic);
    return spreads.length ? divFloor(isqrt(sum(spreads.map((s) => s * s)) * 1000000), 6) : null;
};

const DAY = 86400000;

/**
 * The dates of the first working days of a calendar.
 *
 * @param {{start: string, workdays: number[]=, holidays: string[]=}} calendar workdays 1 (Monday) to 7
 * @param {number} count how many working days
 * @returns {string[]} ISO dates
 */
export const workDates = (calendar, count) => {
    const workdays = calendar.workdays || [1, 2, 3, 4, 5];
    const holidays = new Set(calendar.holidays || []);
    const dates = [];
    let time = Date.parse(`${calendar.start}T00:00:00Z`);
    for (let i = 0; dates.length < count && i < count * 10 + 400 && !Number.isNaN(time); i++, time += DAY) {
        const date = new Date(time);
        const iso = date.toISOString().slice(0, 10);
        if (workdays.includes(date.getUTCDay() || 7) && !holidays.has(iso)) {
            dates.push(iso);
        }
    }
    return dates;
};
