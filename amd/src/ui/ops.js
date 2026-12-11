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
 * Changes of a diagram, made by the editor: pure functions on the model, which they modify.
 *
 * @module     filter_projectlab/ui/ops
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {LIMITS, isMultiplicity} from '../engine/uml/model';
import {box, layout, SYSTEM} from './layout';

export const GRID = 20;

const clamp = (value) => Math.max(0, Math.min(LIMITS.coordinate, value));

/**
 * A coordinate on the grid and in range.
 *
 * @param {number} value
 * @returns {number}
 */
export const snap = (value) => clamp(Math.round(value / GRID) * GRID);

const cut = (text, max) => Array.from(text).slice(0, max).join('');

/**
 * A copy of a diagram where every element has a position, and a system boundary a size.
 *
 * @param {Object} model a valid diagram
 * @returns {Object}
 */
export const prepare = (model) => {
    const copy = JSON.parse(JSON.stringify(model));
    layout(copy).boxes.forEach((b, i) => {
        const element = copy.elements[i];
        element.x = b.x;
        element.y = b.y;
        if (element.type === 'system') {
            element.w = b.width;
            element.h = b.height;
        }
    });
    return copy;
};

const freeId = (taken, prefix) => {
    let n = 1;
    while (taken.has(`${prefix}${n}`)) {
        n++;
    }
    return `${prefix}${n}`;
};

/**
 * Put every actor and use case into the system boundary that holds its centre.
 *
 * @param {Object} model
 */
export const assignParents = (model) => {
    if (model.kind !== 'usecase') {
        return;
    }
    const boxes = model.elements.map(box);
    model.elements.forEach((element, i) => {
        if (element.type === 'system') {
            return;
        }
        const x = boxes[i].x + boxes[i].width / 2;
        const y = boxes[i].y + boxes[i].height / 2;
        const parent = boxes.find((s) => s.type === 'system' && x >= s.x && x <= s.x + s.width && y >= s.y &&
            y <= s.y + s.height);
        if (parent) {
            element.parent = parent.id;
        } else {
            delete element.parent;
        }
    });
};

/**
 * Add an element.
 *
 * @param {Object} model
 * @param {string} type
 * @param {number} x
 * @param {number} y
 * @param {string} name the name of the type, used to make a new name such as "Class 2"
 * @returns {string|null} the id, or null when the diagram is full
 */
export const addElement = (model, type, x, y, name) => {
    if (model.elements.length >= LIMITS.elements) {
        return null;
    }
    const names = new Set(model.elements.map((e) => e.name));
    let n = 1;
    while (names.has(`${name} ${n}`)) {
        n++;
    }
    const id = freeId(new Set(model.elements.map((e) => e.id)), 'e');
    const element = {id, type, name: cut(`${name} ${n}`, LIMITS.name), x: snap(x), y: snap(y)};
    if (type === 'system') {
        element.w = SYSTEM.w;
        element.h = SYSTEM.h;
    }
    model.elements.push(element);
    assignParents(model);
    return id;
};

/**
 * Add a relation.
 *
 * @param {Object} model
 * @param {string} type
 * @param {string} from element id
 * @param {string} to element id
 * @returns {number} the index of the relation, or -1 when the diagram is full or an end is a system boundary
 */
export const addRelation = (model, type, from, to) => {
    const ends = [from, to].map((id) => model.elements.find((e) => e.id === id));
    if (model.relations.length >= LIMITS.relations || ends.some((e) => !e || e.type === 'system')) {
        return -1;
    }
    return model.relations.push({type, from, to}) - 1;
};

/**
 * Move elements by a distance; a system boundary takes along what is inside it.
 *
 * @param {Object} model
 * @param {Iterable<string>} ids
 * @param {number} dx
 * @param {number} dy
 */
export const move = (model, ids, dx, dy) => {
    const moved = new Set(ids);
    model.elements.forEach((e) => {
        if (e.parent !== undefined && moved.has(e.parent)) {
            moved.add(e.id);
        }
    });
    const chosen = model.elements.filter((e) => moved.has(e.id));
    // The group stops at the border as a whole.
    const x = Math.max(dx, -Math.min(...chosen.map((e) => e.x)));
    const y = Math.max(dy, -Math.min(...chosen.map((e) => e.y)));
    chosen.forEach((e) => {
        e.x = snap(e.x + x);
        e.y = snap(e.y + y);
    });
    assignParents(model);
};

/**
 * Resize a system boundary.
 *
 * @param {Object} model
 * @param {string} id
 * @param {number} w
 * @param {number} h
 */
export const resize = (model, id, w, h) => {
    const element = model.elements.find((e) => e.id === id && e.type === 'system');
    if (element) {
        const side = (v, old) => (Number.isFinite(v) ? Math.max(LIMITS.minSystem, snap(v)) : old);
        element.w = side(w, element.w);
        element.h = side(h, element.h);
        assignParents(model);
    }
};

/**
 * Delete elements with their relations, and relations.
 *
 * @param {Object} model
 * @param {Iterable<string>} ids element ids
 * @param {number|null} [relation] index of a relation
 */
export const remove = (model, ids, relation = null) => {
    const gone = new Set(ids);
    model.relations = model.relations.filter((r, i) => i !== relation && !gone.has(r.from) && !gone.has(r.to));
    model.elements = model.elements.filter((e) => !gone.has(e.id));
    assignParents(model);
};

/**
 * Set the name, type or members of an element.
 *
 * @param {Object} model
 * @param {string} id
 * @param {string} field name, type, attrs or ops (attrs and ops as text, one per line)
 * @param {string} value
 * @returns {boolean} false when the value is refused
 */
export const setElement = (model, id, field, value) => {
    const element = model.elements.find((e) => e.id === id);
    if (!element) {
        return false;
    }
    if (field === 'name') {
        if (value.trim() === '') {
            return false;
        }
        element.name = cut(value.trim(), LIMITS.name);
    } else if (field === 'type') {
        element.type = value;
    } else if (field === 'attrs' || field === 'ops') {
        element[field] = value.split('\n').map((line) => cut(line.trim(), LIMITS.member)).filter(Boolean)
            .slice(0, LIMITS.members);
    }
    assignParents(model);
    return true;
};

/**
 * Set a property of a relation; an empty text removes it.
 *
 * @param {Object} model
 * @param {number} index
 * @param {string} field type, name, roleFrom, roleTo, multFrom or multTo
 * @param {string} value
 * @returns {boolean} false when the value is refused
 */
export const setRelation = (model, index, field, value) => {
    const relation = model.relations[index];
    const text = value.trim();
    if (!relation || (field.startsWith('mult') && text !== '' && !isMultiplicity(text))) {
        return false;
    }
    if (field === 'type') {
        relation.type = text;
    } else if (text === '') {
        delete relation[field];
    } else {
        relation[field] = cut(text, LIMITS.name);
    }
    return true;
};

/**
 * Swap the ends of a relation, with their multiplicities and roles.
 *
 * @param {Object} model
 * @param {number} index
 */
export const swap = (model, index) => {
    const r = model.relations[index];
    if (!r) {
        return;
    }
    [['from', 'to'], ['multFrom', 'multTo'], ['roleFrom', 'roleTo']].forEach(([a, b]) => {
        const [first, second] = [r[a], r[b]];
        [[a, second], [b, first]].forEach(([key, value]) => {
            if (value === undefined) {
                delete r[key];
            } else {
                r[key] = value;
            }
        });
    });
};

/**
 * Part of a diagram: the chosen elements and the relations among them; everything when none is chosen.
 *
 * @param {Object} model
 * @param {Iterable<string>} ids
 * @returns {Object} a valid diagram of the same kind
 */
export const fragment = (model, ids) => {
    const chosen = new Set(ids);
    const copy = JSON.parse(JSON.stringify(model));
    if (chosen.size) {
        delete copy.meta;
        copy.elements = copy.elements.filter((e) => chosen.has(e.id));
        copy.elements.forEach((e) => {
            if (e.parent !== undefined && !chosen.has(e.parent)) {
                delete e.parent;
            }
        });
        copy.relations = copy.relations.filter((r) => chosen.has(r.from) && chosen.has(r.to));
    }
    return copy;
};

/**
 * Add a fragment to a diagram of the same kind, with new ids; into an empty diagram it keeps its positions.
 *
 * @param {Object} model
 * @param {Object} part a valid diagram
 * @returns {string[]|null} the new element ids, or null when the kinds differ or the result would be too big
 */
export const merge = (model, part) => {
    if (part.kind !== model.kind || model.elements.length + part.elements.length > LIMITS.elements ||
            model.relations.length + part.relations.length > LIMITS.relations) {
        return null;
    }
    const added = prepare(part);
    // Below what is already there.
    const offset = model.elements.length
        ? Math.ceil((layout(model).height + 2 * GRID) / GRID) * GRID - Math.min(...added.elements.map((e) => e.y), 0)
        : 0;
    const taken = new Set(model.elements.map((e) => e.id));
    const ids = new Map();
    added.elements.forEach((e) => {
        const id = freeId(taken, 'e');
        taken.add(id);
        ids.set(e.id, id);
    });
    added.elements.forEach((e) => model.elements.push({...e, id: ids.get(e.id), y: clamp(e.y + offset),
        ...(e.parent === undefined ? {} : {parent: ids.get(e.parent)})}));
    added.relations.forEach((r) => model.relations.push({...r, from: ids.get(r.from), to: ids.get(r.to)}));
    assignParents(model);
    return Array.from(ids.values());
};
