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
 * The projectlab-plan-v1 format: a work breakdown structure (kind wbs) or the activities of a project (kind schedule),
 * and the text form of predecessors, such as "A, B SS+2".
 *
 * The rules are in docs/SEMANTICS.md; the PHP copy is qtype_projectlab\local\engine\plan_model. Pure functions without
 * Moodle imports.
 *
 * @module     filter_projectlab/engine/plan/model-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const SCHEMA = 'projectlab-plan-v1';
export const KINDS = ['wbs', 'schedule'];
export const LINKS = ['FS', 'SS', 'FF', 'SF'];

export const LIMITS = {bytes: 262144, items: 200, activities: 200, links: 20, who: 10, resources: 50, holidays: 200,
    name: 100, note: 500, effort: 100000, duration: 999, lag: 999, delay: 9999, cost: 1000000000, capacity: 100};

const ID = /^[A-Za-z0-9_-]{1,32}$/;
const DATE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const BLANK = /^[ \t\r\n]*$/;

const isObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value);
const length = (text) => Array.from(text).length;
const isName = (value) => typeof value === 'string' && !BLANK.test(value) && length(value) <= LIMITS.name;
const isText = (value, max) => value === undefined || (typeof value === 'string' && length(value) <= max);
const isInt = (value, min, max) => Number.isInteger(value) && value >= min && value <= max;
const isOptionalInt = (value, min, max) => value === undefined || isInt(value, min, max);
const isList = (value, max, test) => value === undefined || (Array.isArray(value) && value.length <= max &&
    value.every(test));

const checkMeta = (meta, errors) => {
    if (meta === undefined) {
        return;
    }
    const accept = isObject(meta) ? meta.accept : null;
    const names = (list) => Array.isArray(list) && list.every(isName);
    if (!(isObject(meta) && isText(meta.title, 200) &&
            (accept === undefined || (isObject(accept) && Object.values(accept).every(names))))) {
        errors.add('meta');
    }
};

// Is there a chain of references that comes back to where it started?
const hasCycle = (ids, next) => {
    const state = new Map();
    return ids.some((root) => {
        const stack = [[root, 0]];
        while (stack.length) {
            const top = stack[stack.length - 1];
            const [id, i] = top;
            if (i === 0) {
                if (state.get(id) === 2) {
                    stack.pop();
                    continue;
                }
                state.set(id, 1);
            }
            const list = next(id);
            if (i < list.length) {
                top[1] = i + 1;
                const other = list[i];
                if (state.get(other) === 1) {
                    return true;
                }
                if (!state.has(other)) {
                    stack.push([other, 0]);
                }
            } else {
                state.set(id, 2);
                stack.pop();
            }
        }
        return false;
    });
};

const checkItems = (items, errors) => {
    const ids = new Set();
    items.forEach((item) => {
        if (!isObject(item)) {
            errors.add('item');
            return;
        }
        if (typeof item.id !== 'string' || !ID.test(item.id) || ids.has(item.id)) {
            errors.add('item_id');
        } else {
            ids.add(item.id);
        }
        if (!isName(item.name) || !isText(item.note, LIMITS.note)) {
            errors.add('item_name');
        }
        if (!isOptionalInt(item.effort, 0, LIMITS.effort)) {
            errors.add('item_effort');
        }
    });
    const objects = items.filter(isObject);
    let parents = true;
    objects.forEach((item) => {
        if (item.parent !== undefined && (!ids.has(item.parent) || item.parent === item.id)) {
            errors.add('item_parent');
            parents = false;
        }
    });
    if (items.length && objects.filter((item) => item.parent === undefined).length !== 1) {
        errors.add('root');
    }
    if (parents) {
        const parentOf = new Map(objects.map((item) => [item.id, item.parent]));
        if (hasCycle(Array.from(ids), (id) => (parentOf.get(id) === undefined ? [] : [parentOf.get(id)]))) {
            errors.add('cycle');
        }
    }
};

const checkActivity = (activity, ids, errors) => {
    if (!isName(activity.name) || !isText(activity.note, LIMITS.note)) {
        errors.add('activity_name');
    }
    const pert = [activity.optimistic, activity.likely, activity.pessimistic];
    const given = pert.filter((v) => v !== undefined).length;
    if (given && !(given === 3 && pert.every((v) => isInt(v, 0, LIMITS.duration)) && pert[0] <= pert[1] &&
            pert[1] <= pert[2])) {
        errors.add('activity_pert');
    }
    if (activity.duration === undefined ? given !== 3 : !isInt(activity.duration, 0, LIMITS.duration)) {
        errors.add('activity_duration');
    }
    const seen = new Set();
    const link = (l) => {
        if (!isObject(l) || typeof l.id !== 'string' || !ids.has(l.id) || l.id === activity.id || seen.has(l.id) ||
                (l.type !== undefined && !LINKS.includes(l.type)) || !isOptionalInt(l.lag, -LIMITS.lag, LIMITS.lag)) {
            return false;
        }
        seen.add(l.id);
        return true;
    };
    if (!isList(activity.after, LIMITS.links, link)) {
        errors.add('activity_link');
    }
    if (!isList(activity.who, LIMITS.who, isName) ||
            (Array.isArray(activity.who) && new Set(activity.who).size !== activity.who.length)) {
        errors.add('activity_resources');
    }
    if (!isOptionalInt(activity.delay, 0, LIMITS.delay) || !isOptionalInt(activity.min, 0, LIMITS.duration) ||
            !isOptionalInt(activity.cost, 0, LIMITS.cost) || !isOptionalInt(activity.baseStart, 0, 999999) ||
            !isOptionalInt(activity.baseDuration, 0, LIMITS.duration)) {
        errors.add('activity_number');
    }
};

const checkActivities = (activities, errors) => {
    const ids = new Set();
    const objects = [];
    activities.forEach((activity) => {
        if (!isObject(activity)) {
            errors.add('activity');
            return;
        }
        if (typeof activity.id !== 'string' || !ID.test(activity.id) || ids.has(activity.id)) {
            errors.add('activity_id');
        } else {
            ids.add(activity.id);
            objects.push(activity);
        }
    });
    activities.filter(isObject).forEach((activity) => checkActivity(activity, ids, errors));
    if (!errors.has('activity_link')) {
        const before = new Map(objects.map((a) => [a.id, (a.after || []).map((l) => l.id)]));
        if (hasCycle(Array.from(ids), (id) => before.get(id))) {
            errors.add('cycle');
        }
    }
};

const checkCalendar = (calendar, errors) => {
    if (calendar === undefined) {
        return;
    }
    const date = (v) => typeof v === 'string' && DATE.test(v);
    const days = (list) => Array.isArray(list) && list.length >= 1 && list.length <= 7 &&
        list.every((d) => isInt(d, 1, 7));
    if (!(isObject(calendar) && date(calendar.start) && (calendar.workdays === undefined || days(calendar.workdays)) &&
            isList(calendar.holidays, LIMITS.holidays, date))) {
        errors.add('calendar');
    }
};

/**
 * Validate a plan.
 *
 * @param {*} model
 * @returns {{ok: boolean, errors: string[]}} error codes in the order found, each once
 */
export const validate = (model) => {
    const errors = new Set();
    const result = () => ({ok: errors.size === 0, errors: Array.from(errors)});
    if (!isObject(model)) {
        errors.add('not_object');
        return result();
    }
    if (model.schema !== SCHEMA) {
        errors.add('schema');
    }
    if (!KINDS.includes(model.kind)) {
        errors.add('kind');
        return result();
    }
    checkMeta(model.meta, errors);
    if (model.kind === 'wbs') {
        if (!Array.isArray(model.items) || model.items.length > LIMITS.items) {
            errors.add('items');
        } else {
            checkItems(model.items, errors);
        }
        return result();
    }
    checkCalendar(model.calendar, errors);
    const resource = (r) => isObject(r) && isName(r.name) && isOptionalInt(r.capacity, 1, LIMITS.capacity);
    if (!isList(model.resources, LIMITS.resources, resource)) {
        errors.add('resources');
    }
    if (!Array.isArray(model.activities) || model.activities.length > LIMITS.activities) {
        errors.add('activities');
    } else {
        checkActivities(model.activities, errors);
    }
    return result();
};

/**
 * Parse and validate the JSON text of a plan.
 *
 * @param {string} raw
 * @returns {{model: Object|null, errors: string[]}} model is null when there are errors
 */
export const parsePlan = (raw) => {
    if (typeof raw !== 'string') {
        return {model: null, errors: ['not_json']};
    }
    if (new TextEncoder().encode(raw).length > LIMITS.bytes) {
        return {model: null, errors: ['too_large']};
    }
    let model;
    try {
        model = JSON.parse(raw);
    } catch (e) {
        return {model: null, errors: ['not_json']};
    }
    const {ok, errors} = validate(model);
    return {model: ok ? model : null, errors};
};

/**
 * The predecessors of an activity as text: "A, B SS+2, C FS-1".
 *
 * @param {Object[]|undefined} after
 * @returns {string}
 */
export const formatLinks = (after) => (after || []).map((link) => {
    const type = link.type || 'FS';
    const lag = link.lag || 0;
    if (type === 'FS' && !lag) {
        return link.id;
    }
    return `${link.id} ${type}${lag > 0 ? '+' : ''}${lag || ''}`;
}).join(', ');

/**
 * Read predecessors typed as text. Entries are separated by commas or semicolons; the type and the lag follow the id,
 * with a space or a colon. A type and lag right after the id need that space.
 *
 * @param {string} text
 * @returns {Object[]|null} null when an entry cannot be read
 */
export const parseLinks = (text) => {
    const entries = String(text).split(/[,;]/).map((e) => e.trim()).filter((e) => e !== '');
    const links = entries.map((entry) => {
        const match = /^([A-Za-z0-9_-]{1,32}?)(?:(?:\s*:\s*|\s+)(FS|SS|FF|SF)?\s*([+-]\s*[0-9]{1,3})?)?$/i.exec(entry);
        if (!match) {
            return null;
        }
        const link = {id: match[1]};
        const type = (match[2] || 'FS').toUpperCase();
        const lag = Number((match[3] || '0').replace(/\s/g, ''));
        if (type !== 'FS') {
            link.type = type;
        }
        if (lag) {
            link.lag = lag;
        }
        return link;
    });
    return links.includes(null) ? null : links;
};
