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
 * The changes the plan editor makes, as pure functions over a valid plan. A change that would make the plan invalid is
 * not made.
 *
 * @module     filter_projectlab/ui/plan/ops-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {validate, parseLinks, LIMITS, SCHEMA} from '../../engine/plan/model-lazy';
import {durationOf, schedule} from '../../engine/plan/cpm-lazy';

// Make the change on a copy and keep it only when the plan stays valid.
const attempt = (model, change) => {
    const next = JSON.parse(JSON.stringify(model));
    if (change(next) === false || !validate(next).ok) {
        return false;
    }
    Object.keys(model).forEach((key) => delete model[key]);
    Object.assign(model, next);
    return true;
};

// A, B, ..., Z, AA, AB, ...
const letters = (n) => (n < 26 ? '' : letters(Math.floor(n / 26) - 1)) + String.fromCharCode(65 + n % 26);

const freeId = (list, make) => {
    const used = new Set(list.map((e) => e.id));
    let i = 0;
    while (used.has(make(i))) {
        i++;
    }
    return make(i);
};

/**
 * @param {Object} model a schedule
 * @param {string} name
 * @returns {string|null} the id of the new activity
 */
export const addActivity = (model, name) => {
    const id = freeId(model.activities, letters);
    return attempt(model, (next) => next.activities.push({id, name, duration: 1})) ? id : null;
};

/**
 * Remove an activity and the dependencies on it.
 *
 * @param {Object} model
 * @param {string} id
 * @returns {boolean}
 */
export const removeActivity = (model, id) => attempt(model, (next) => {
    next.activities = next.activities.filter((a) => a.id !== id);
    next.activities.forEach((a) => {
        if (a.after) {
            a.after = a.after.filter((l) => l.id !== id);
            if (!a.after.length) {
                delete a.after;
            }
        }
    });
});

const OPTIONAL_NUMBERS = ['optimistic', 'likely', 'pessimistic', 'min', 'cost', 'delay'];

const put = (object, field, value) => {
    if (value === undefined) {
        delete object[field];
    } else {
        object[field] = value;
    }
};

const number = (text) => (String(text).trim() === '' ? undefined : Number(text));

/**
 * Set one field of an activity from the text of its input.
 *
 * @param {Object} model
 * @param {string} id
 * @param {string} field name, duration, after, who, delay, min, cost, optimistic, likely or pessimistic
 * @param {string} text
 * @returns {boolean} false when the value cannot be used
 */
export const setActivity = (model, id, field, text) => attempt(model, (next) => {
    const activity = next.activities.find((a) => a.id === id);
    if (!activity) {
        return false;
    }
    if (field === 'name') {
        activity.name = text.trim();
    } else if (field === 'after') {
        const links = parseLinks(text);
        if (links === null) {
            return false;
        }
        // Ids are typed in any case.
        links.forEach((link) => {
            const found = next.activities.find((a) => a.id === link.id) ||
                next.activities.find((a) => a.id.toLowerCase() === link.id.toLowerCase());
            link.id = found ? found.id : link.id;
        });
        put(activity, 'after', links.length ? links : undefined);
    } else if (field === 'who') {
        const names = Array.from(new Set(text.split(/[,;]/).map((n) => n.trim()).filter((n) => n !== '')));
        put(activity, 'who', names.length ? names : undefined);
    } else if (field === 'duration') {
        put(activity, 'duration', number(text));
    } else if (OPTIONAL_NUMBERS.includes(field)) {
        put(activity, field, number(text));
        // Estimates come in threes: the first one typed fills the other two.
        const pert = ['optimistic', 'likely', 'pessimistic'];
        if (pert.includes(field)) {
            const value = activity[field];
            pert.forEach((key) => put(activity, key, value === undefined ? undefined : activity[key] ?? value));
            if (value === undefined) {
                activity.duration = activity.duration ?? 1;
            } else {
                // The duration is then the expected one.
                delete activity.duration;
            }
        }
    } else {
        return false;
    }
    return true;
});

/**
 * Remember the schedule as it is now, to compare later changes with it.
 *
 * @param {Object} model
 * @returns {boolean}
 */
export const setBaseline = (model) => attempt(model, (next) => {
    const {rows} = schedule(next.activities);
    next.activities.forEach((a) => {
        a.baseStart = rows[a.id].es;
        a.baseDuration = durationOf(a);
    });
});

/**
 * @param {Object} model
 * @param {string} name of a resource
 * @param {string} text capacity
 * @returns {boolean}
 */
export const setCapacity = (model, name, text) => attempt(model, (next) => {
    next.resources = (next.resources || []).filter((r) => r.name !== name).concat({name, capacity: number(text) ?? 1});
});

/**
 * @param {Object} model
 * @param {string} field start or holidays
 * @param {string} text a date, or dates separated by spaces or commas
 * @returns {boolean}
 */
export const setCalendar = (model, field, text) => attempt(model, (next) => {
    const calendar = {...next.calendar};
    if (field === 'start' && text === '') {
        delete next.calendar;
        return true;
    }
    if (field === 'start') {
        calendar.start = text;
    } else {
        const dates = text.split(/[\s,;]+/).filter((d) => d !== '');
        put(calendar, 'holidays', dates.length ? dates : undefined);
    }
    next.calendar = calendar;
    return true;
});

/**
 * The items of a work breakdown structure from the root down, each with its depth and its code (1, 1.1, 1.1.1).
 *
 * @param {Object[]} items
 * @returns {{item: Object, depth: number, code: string, children: number}[]}
 */
export const tree = (items) => {
    const list = [];
    const visit = (item, depth, code) => {
        const children = items.filter((i) => i.parent === item.id);
        list.push({item, depth, code, children: children.length});
        children.forEach((child, i) => visit(child, depth + 1, `${code}.${i + 1}`));
    };
    items.filter((i) => i.parent === undefined).forEach((root, i) => visit(root, 0, String(i + 1)));
    return list;
};

/**
 * @param {Object} model a wbs
 * @param {string|null} parent null for the root
 * @param {string} name
 * @returns {string|null} the id of the new item
 */
export const addItem = (model, parent, name) => {
    const id = freeId(model.items, (i) => `i${i + 1}`);
    const item = parent === null ? {id, name} : {id, name, parent};
    return model.items.length < LIMITS.items && attempt(model, (next) => next.items.push(item)) ? id : null;
};

/**
 * Set the name, the effort or the note of an item.
 *
 * @param {Object} model
 * @param {string} id
 * @param {string} field
 * @param {string} text
 * @returns {boolean}
 */
export const setItem = (model, id, field, text) => attempt(model, (next) => {
    const item = next.items.find((i) => i.id === id);
    if (!item) {
        return false;
    }
    if (field === 'name') {
        item.name = text.trim();
    } else if (field === 'effort') {
        put(item, 'effort', number(text));
    } else {
        put(item, 'note', text.trim() === '' ? undefined : text);
    }
    return true;
});

/**
 * Remove an item with everything below it.
 *
 * @param {Object} model
 * @param {string} id
 * @returns {boolean}
 */
export const removeItem = (model, id) => attempt(model, (next) => {
    const gone = new Set([id]);
    for (let size = 0; size !== gone.size;) {
        size = gone.size;
        next.items.filter((i) => gone.has(i.parent)).forEach((i) => gone.add(i.id));
    }
    next.items = next.items.filter((i) => !gone.has(i.id));
});

/**
 * Move an item among its siblings (up, down), one level down under the sibling before it (indent) or one level up after
 * its parent (outdent).
 *
 * @param {Object} model
 * @param {string} id
 * @param {string} way
 * @returns {boolean}
 */
export const moveItem = (model, id, way) => attempt(model, (next) => {
    const item = next.items.find((i) => i.id === id);
    if (!item || item.parent === undefined) {
        return false;
    }
    const siblings = next.items.filter((i) => i.parent === item.parent);
    const at = siblings.indexOf(item);
    const reinsert = (index) => {
        next.items.splice(next.items.indexOf(item), 1);
        next.items.splice(index(), 0, item);
    };
    if (way === 'up' && at > 0) {
        reinsert(() => next.items.indexOf(siblings[at - 1]));
    } else if (way === 'down' && at < siblings.length - 1) {
        reinsert(() => next.items.indexOf(siblings[at + 1]) + 1);
    } else if (way === 'indent' && at > 0) {
        item.parent = siblings[at - 1].id;
        reinsert(() => next.items.length);
    } else if (way === 'outdent') {
        const parent = next.items.find((i) => i.id === item.parent);
        if (parent.parent === undefined) {
            return false;
        }
        item.parent = parent.parent;
        reinsert(() => next.items.indexOf(parent) + 1);
    } else {
        return false;
    }
    return true;
});

/**
 * The work packages of a structure as the activities of a schedule, to be linked and estimated.
 *
 * @param {Object} model a wbs
 * @returns {Object} a schedule
 */
export const toSchedule = (model) => ({
    schema: SCHEMA,
    kind: 'schedule',
    activities: tree(model.items).filter((row) => !row.children && row.depth > 0).map((row, i) => ({
        id: letters(i),
        name: row.item.name,
        duration: Math.min(LIMITS.duration, row.item.effort ?? 1),
    })),
});
