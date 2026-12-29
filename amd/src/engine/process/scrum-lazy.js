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
 * The Scrum simulation: whole numbers only, and the same result for the same seed here and in PHP.
 *
 * @module     filter_projectlab/engine/process/scrum-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {createPrng} from '../prng-lazy';

// Is something of this type scripted for this subject on this day?
const active = (events, type, subject, sprint, day) => events.some((e) => e.type === type && e.sprint === sprint &&
    (type === 'absence' ? e.member : e.item) === subject && day >= e.day && day < e.day + (e.days || 1));

/**
 * Run the sprints that have a plan.
 *
 * @param {Object} model a valid scrum model
 * @param {string[][]} [plans] ids of the items of each sprint in the order of work; the plans of the model by default
 * @returns {{sprints: Object[], remaining: Object}} sprints: {committed, done, points, value, burndown, output};
 *      remaining: points left by item id
 */
export const simulate = (model, plans = model.plans || []) => {
    const items = new Map(model.items.map((i) => [i.id, i]));
    const events = model.events || [];
    const remaining = new Map(model.items.map((i) => [i.id, i.points]));
    const rng = createPrng(model.seed ?? 1);
    const spread = model.spread || 0;
    const total = (ids) => ids.reduce((all, id) => all + items.get(id).points, 0);
    const left = (ids) => ids.reduce((all, id) => all + remaining.get(id), 0);
    const sprints = plans.map((plan, index) => {
        const sprint = index + 1;
        const work = plan.filter((id) => remaining.get(id) > 0);
        const committed = total(work);
        const burndown = [left(work)];
        const output = [];
        const done = [];
        for (let day = 1; day <= model.sprintDays; day++) {
            events.filter((e) => e.type === 'add' && e.sprint === sprint && e.day === day).forEach((e) => {
                if (!work.includes(e.item) && remaining.get(e.item) > 0) {
                    work.push(e.item);
                }
            });
            const present = model.members.filter((m) => !active(events, 'absence', m.name, sprint, day));
            let capacity = present.reduce((all, m) => all + m.perDay, 0);
            if (spread) {
                capacity = Math.max(0, capacity + rng.int(-spread, spread));
            }
            output.push(capacity);
            work.forEach((id) => {
                if (capacity > 0 && remaining.get(id) > 0 && !active(events, 'block', id, sprint, day)) {
                    const used = Math.min(capacity, remaining.get(id));
                    capacity -= used;
                    remaining.set(id, remaining.get(id) - used);
                    if (remaining.get(id) === 0) {
                        done.push(id);
                    }
                }
            });
            burndown.push(left(work));
        }
        return {committed, done, points: total(done),
            value: done.reduce((all, id) => all + (items.get(id).value || 0), 0), burndown, output};
    });
    return {sprints, remaining: Object.fromEntries(remaining)};
};
