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
 * The projectlab-uml-v1 format: structural validation of a diagram.
 *
 * Only the structure is checked, not whether the diagram is good UML: exercises that ask students to find errors need
 * diagrams with errors. The rules are in docs/SEMANTICS.md; the PHP copy is qtype_projectlab\local\engine\uml_model.
 * Pure functions without Moodle imports, so the viewer, tiny_projectlab and the Node tests use the same file.
 *
 * @module     filter_projectlab/engine/uml/model-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

export const SCHEMA = 'projectlab-uml-v1';

/** All diagram kinds of the format. */
export const KINDS = ['class', 'usecase', 'component', 'deployment', 'sequence', 'activity'];

/** Element and relation types by kind. */
export const TYPES = {
    'class': {
        elements: ['class', 'interface', 'abstract', 'enum'],
        relations: ['association', 'aggregation', 'composition', 'generalization', 'realization', 'dependency'],
    },
    'usecase': {
        elements: ['actor', 'usecase', 'system'],
        relations: ['association', 'include', 'extend', 'generalization'],
    },
    'component': {
        elements: ['component', 'interface'],
        relations: ['association', 'realization', 'dependency'],
    },
    'deployment': {
        elements: ['node', 'artifact'],
        relations: ['association', 'dependency'],
    },
    'sequence': {
        elements: ['lifeline', 'actor', 'loop', 'opt', 'alt', 'else'],
        relations: ['sync', 'async', 'reply', 'create'],
    },
    'activity': {
        elements: ['start', 'end', 'action', 'decision', 'fork', 'lane'],
        relations: ['flow'],
    },
};

/** The element that holds others of a kind: they name it as their parent. */
export const CONTAINERS = {usecase: 'system', activity: 'lane', deployment: 'node'};

/** Elements drawn as areas, with a width and a height. */
export const AREAS = ['system', 'lane', 'node'];

/** Fragments of a sequence diagram: a message can name one of them. */
export const FRAGMENTS = ['loop', 'opt', 'alt', 'else'];

/** Elements whose name may be empty: they are recognised by their place, not by their name. */
export const NAMELESS = ['start', 'end', 'decision', 'fork'].concat(FRAGMENTS);

/** Elements that cannot be an end of a relation. */
export const UNCONNECTABLE = ['system', 'lane'].concat(FRAGMENTS);

/** Limits. */
export const LIMITS = {bytes: 262144, elements: 200, relations: 400, members: 50, name: 100, member: 200, coordinate: 10000,
    minSystem: 100};

const ID = /^[A-Za-z0-9_-]{1,32}$/;
const MULTIPLICITY = /^(?:\*|([0-9]{1,4})(?:\.\.([0-9]{1,4}|\*))?)$/;
const BLANK = /^[ \t\r\n]*$/;

const isObject = (value) => !!value && typeof value === 'object' && !Array.isArray(value);

// Length in code points, as PHP mb_strlen counts.
const length = (text) => Array.from(text).length;

const isName = (value) => typeof value === 'string' && !BLANK.test(value) && length(value) <= LIMITS.name;

const isOptionalText = (value, max) => value === undefined || (typeof value === 'string' && length(value) <= max);

const isMembers = (value) => value === undefined || (Array.isArray(value) && value.length <= LIMITS.members &&
    value.every((line) => typeof line === 'string' && length(line) <= LIMITS.member));

/**
 * Is a multiplicity such as "1", "*", "0..*" or "2..5" well formed?
 *
 * @param {*} value
 * @returns {boolean}
 */
export const isMultiplicity = (value) => {
    const match = typeof value === 'string' ? MULTIPLICITY.exec(value) : null;
    if (!match) {
        return false;
    }
    return !match[2] || match[2] === '*' || Number(match[1]) <= Number(match[2]);
};

const checkMeta = (meta, errors) => {
    if (meta === undefined) {
        return;
    }
    const accept = isObject(meta) ? meta.accept : null;
    const names = (list) => Array.isArray(list) && list.every(isName);
    const ok = isObject(meta) && isOptionalText(meta.title, LIMITS.member) &&
        (accept === undefined || (isObject(accept) && Object.values(accept).every(names))) &&
        (meta.forbidden === undefined || names(meta.forbidden));
    if (!ok) {
        errors.add('meta');
    }
};

const checkElements = (elements, kind, errors) => {
    const types = new Map();
    elements.forEach((element) => {
        if (!isObject(element)) {
            errors.add('element');
            return;
        }
        if (typeof element.id !== 'string' || !ID.test(element.id) || types.has(element.id)) {
            errors.add('element_id');
        } else {
            types.set(element.id, element.type);
        }
        if (!TYPES[kind].elements.includes(element.type)) {
            errors.add('element_type');
        }
        const named = NAMELESS.includes(element.type)
            ? typeof element.name === 'string' && length(element.name) <= LIMITS.name : isName(element.name);
        if (!named) {
            errors.add('element_name');
        }
        if (!isMembers(element.attrs) || !isMembers(element.ops)) {
            errors.add('element_members');
        }
        const coordinate = (v) => v === undefined || (Number.isInteger(v) && v >= 0 && v <= LIMITS.coordinate);
        const side = (v) => v === undefined || (AREAS.includes(element.type) && coordinate(v) && v >= LIMITS.minSystem);
        if (!coordinate(element.x) || !coordinate(element.y) || !side(element.w) || !side(element.h)) {
            errors.add('element_position');
        }
    });
    // The element that holds this one: a boundary, a lane or a node; the alternative of an else.
    elements.forEach((element) => {
        if (!isObject(element) || element.parent === undefined) {
            return;
        }
        const container = element.type === 'else' ? 'alt' : CONTAINERS[kind];
        if (!container || element.type === container || types.get(element.parent) !== container) {
            errors.add('element_parent');
        }
    });
    return types;
};

const checkRelations = (relations, kind, ids, errors) => {
    relations.forEach((relation) => {
        if (!isObject(relation)) {
            errors.add('relation');
            return;
        }
        if (!TYPES[kind].relations.includes(relation.type)) {
            errors.add('relation_type');
        }
        if (!ids.has(relation.from) || !ids.has(relation.to)) {
            errors.add('relation_end');
        }
        if ([relation.multFrom, relation.multTo].some((m) => m !== undefined && !isMultiplicity(m))) {
            errors.add('multiplicity');
        }
        if ([relation.name, relation.roleFrom, relation.roleTo].some((t) => !isOptionalText(t, LIMITS.name))) {
            errors.add('relation_name');
        }
        if (relation.fragment !== undefined && !(kind === 'sequence' && FRAGMENTS.includes(ids.get(relation.fragment)))) {
            errors.add('relation_fragment');
        }
    });
};

/**
 * Validate a diagram.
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
    if (!Array.isArray(model.elements) || model.elements.length > LIMITS.elements) {
        errors.add('elements');
        return result();
    }
    const ids = checkElements(model.elements, model.kind, errors);
    if (!Array.isArray(model.relations) || model.relations.length > LIMITS.relations) {
        errors.add('relations');
        return result();
    }
    checkRelations(model.relations, model.kind, ids, errors);
    return result();
};

/**
 * Parse and validate the JSON text of a diagram.
 *
 * @param {string} raw
 * @returns {{model: Object|null, errors: string[]}} model is null when there are errors
 */
export const parseModel = (raw) => {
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
