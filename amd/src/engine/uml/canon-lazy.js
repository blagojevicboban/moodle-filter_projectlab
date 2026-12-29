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
 * Canonical form and comparison of projectlab-uml-v1 diagrams, as defined in docs/SEMANTICS.md sections 4 to 6.
 *
 * Both diagrams must have passed validate() and be of the same kind. The PHP copy is
 * qtype_projectlab\local\engine\uml_canon; both give the same numbers, in the same order.
 *
 * @module     filter_projectlab/engine/uml/canon-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {ratio} from '../fixed-lazy';
import {NAMELESS} from './model-lazy';

/** Weights and the penalty (times 1000) used when the question gives none. */
export const DEFAULTS = {element: 2, relation: 2, member: 1, penalty: 500};

/** Aspects in the order they are reported. */
const ASPECTS = ['type', 'parent', 'visibility', 'params', 'direction', 'multFrom', 'multTo', 'name', 'order', 'fragment'];

// Only the white space that PHP trim() removes as well.
const trimmed = (line) => line.replace(/^[ \t\r\n]+|[ \t\r\n]+$/g, '');

const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

/**
 * The canonical form of a name.
 *
 * @param {string} name
 * @returns {string}
 */
export const canonName = (name) => Array.from(String(name).normalize('NFC'))
    .map((c) => (c === 'İ' ? 'i' : c.toLowerCase()))
    .join('')
    .replace(/[ \t\r\n\u00a0_]/g, '');

/**
 * The canonical form of a multiplicity, or '' for none.
 *
 * @param {string|undefined} text a valid multiplicity
 * @returns {string}
 */
export const canonMultiplicity = (text) => {
    if (!text) {
        return '';
    }
    if (text === '*') {
        return '0..*';
    }
    const [lower, upper] = text.split('..');
    const number = (n) => (n === '*' ? '*' : String(Number(n)));
    return `${number(lower)}..${number(upper === undefined ? lower : upper)}`;
};

/**
 * The canonical form of the text of a message or of the guard of a flow: without the arguments of a call and without
 * the square brackets of a guard.
 *
 * @param {string|undefined} text
 * @returns {string}
 */
export const canonLabel = (text) => canonName(trimmed(text || '').replace(/^\[|\]$/g, '').split('(')[0]);

// Split at the commas that are not inside the angle brackets of a generic type.
const splitParams = (text) => {
    const parts = [];
    let depth = 0;
    let part = '';
    for (const c of text) {
        if (c === '<') {
            depth++;
        } else if (c === '>') {
            depth--;
        }
        if (c === ',' && depth <= 0) {
            parts.push(part);
            part = '';
        } else {
            part += c;
        }
    }
    parts.push(part);
    return parts;
};

const afterColon = (text) => {
    const colon = text.indexOf(':');
    return colon < 0 ? '' : text.slice(colon + 1);
};

const canonType = (text) => {
    const type = canonName(text.split('=')[0]);
    return type === 'void' ? '' : type;
};

/**
 * Read a line of attributes or operations.
 *
 * @param {string} line
 * @returns {{kind: string, visibility: string, name: string, type: string, params: string[]}}
 */
export const parseMember = (line) => {
    let text = line.replace(/^[ \t\r\n]+/, '');
    const visibility = '+-#~'.includes(text.charAt(0)) ? text.charAt(0) : '';
    text = text.slice(visibility.length);
    const open = text.indexOf('(');
    if (open < 0) {
        const colon = text.indexOf(':');
        return {kind: 'attribute', visibility, name: canonName((colon < 0 ? text : text.slice(0, colon)).split('=')[0]),
            type: canonType(afterColon(text)), params: []};
    }
    const close = text.lastIndexOf(')');
    const inside = text.slice(open + 1, close < open ? text.length : close);
    const params = canonName(inside) === '' ? [] : splitParams(inside)
        .map((p) => canonType(p.indexOf(':') < 0 ? p : afterColon(p)));
    return {kind: 'operation', visibility, name: canonName(text.slice(0, open)),
        type: close < open ? '' : canonType(afterColon(text.slice(close + 1))), params};
};

// The accepted names and the forbidden ones, from the reference and from the question.
const dictionary = (reference, options) => {
    const accept = new Map();
    const forbidden = new Set();
    [reference.meta || {}, options].forEach((source) => {
        Object.entries(source.accept || {}).forEach(([name, others]) => {
            const key = canonName(name);
            if (!accept.has(key)) {
                accept.set(key, new Set());
            }
            others.forEach((other) => accept.get(key).add(canonName(other)));
        });
        (source.forbidden || []).forEach((name) => forbidden.add(canonName(name)));
    });
    const synonym = (wanted, given) => accept.has(wanted) && accept.get(wanted).has(given);
    return {
        synonym,
        same: (wanted, given) => wanted === given || synonym(wanted, given),
        forbidden: (name) => forbidden.has(name),
    };
};

const settings = (options) => {
    const given = options.weights || {};
    const weight = (kind) => (own(given, kind) ? given[kind] : DEFAULTS[kind]);
    return {
        element: weight('element'),
        relation: weight('relation'),
        member: weight('member'),
        penalty: own(options, 'penalty') ? options.penalty : DEFAULTS.penalty,
    };
};

// Control nodes and fragments of the same family may be paired with each other, as an element of a wrong type.
const family = (type) => {
    if (type === 'decision' || type === 'fork') {
        return 'branch';
    }
    return type === 'loop' || type === 'opt' || type === 'alt' ? 'fragment' : type;
};

// What a nameless element shares with another: its relations to paired elements, or the messages inside a fragment.
const shared = (reference, answer, pairs, element, other) => {
    const mate = new Map();
    pairs.forEach((a, r) => mate.set(reference.elements[r].id, answer.elements[a].id));
    const used = new Set();
    let count = 0;
    reference.relations.forEach((wanted) => {
        let match;
        if (wanted.fragment === element.id) {
            match = (given) => given.fragment === other.id && given.from === mate.get(wanted.from) &&
                given.to === mate.get(wanted.to) && canonLabel(given.name) === canonLabel(wanted.name);
        } else if (wanted.from === element.id && wanted.to !== element.id) {
            match = (given) => given.from === other.id && given.to === mate.get(wanted.to);
        } else if (wanted.to === element.id && wanted.from !== element.id) {
            match = (given) => given.to === other.id && given.from === mate.get(wanted.from);
        } else {
            return;
        }
        const i = answer.relations.findIndex((given, k) => !used.has(k) && match(given));
        if (i >= 0) {
            used.add(i);
            count++;
        }
    });
    return count;
};

// Pair the nameless elements: those that share the most first, of the same type before another type of the family;
// the ones that share nothing are paired by type, in their order.
const pairNameless = (reference, answer, pairs, used) => {
    const open = (type) => {
        const found = [];
        reference.elements.forEach((element, r) => {
            if (pairs.has(r) || !NAMELESS.includes(element.type)) {
                return;
            }
            answer.elements.forEach((other, a) => {
                if (!used.has(a) && (type ? other.type === element.type : family(other.type) === family(element.type))) {
                    found.push([r, a, element, other]);
                }
            });
        });
        return found;
    };
    [true, false].forEach((type) => {
        for (;;) {
            let best = null;
            open(type).forEach(([r, a, element, other]) => {
                const count = shared(reference, answer, pairs, element, other);
                if (count > 0 && (!best || count > best.count)) {
                    best = {r, a, count};
                }
            });
            if (!best) {
                break;
            }
            pairs.set(best.r, best.a);
            used.add(best.a);
        }
    });
    [true, false].forEach((type) => open(type).forEach(([r, a]) => {
        if (!pairs.has(r) && !used.has(a)) {
            pairs.set(r, a);
            used.add(a);
        }
    }));
};

// Pair the elements: by name and type, then synonym, then the other type.
const pairElements = (reference, answer, dict) => {
    const names = answer.elements.map((e) => canonName(e.name));
    const wanted = reference.elements.map((e) => canonName(e.name));
    const pairs = new Map();
    const used = new Set();
    [[false, true], [true, true], [false, false], [true, false]].forEach(([synonym, type]) => {
        reference.elements.forEach((element, r) => {
            if (pairs.has(r) || NAMELESS.includes(element.type)) {
                return;
            }
            const a = answer.elements.findIndex((other, i) => !used.has(i) && !NAMELESS.includes(other.type) &&
                (synonym ? dict.synonym(wanted[r], names[i]) : wanted[r] === names[i]) &&
                (!type || other.type === element.type));
            if (a >= 0) {
                pairs.set(r, a);
                used.add(a);
            }
        });
    });
    // The one system boundary of each diagram is the same boundary, whatever it is called.
    const systems = (model) => model.elements.map((e, i) => (e.type === 'system' ? i : -1)).filter((i) => i >= 0);
    const r = systems(reference);
    const a = systems(answer);
    if (r.length === 1 && a.length === 1 && !pairs.has(r[0]) && !used.has(a[0])) {
        pairs.set(r[0], a[0]);
        used.add(a[0]);
    }
    pairNameless(reference, answer, pairs, used);
    return pairs;
};

const compareMember = (wanted, given, dict) => {
    const wrong = [];
    if (wanted.visibility && wanted.visibility !== given.visibility) {
        wrong.push('visibility');
    }
    if (wanted.type && !dict.same(wanted.type, given.type)) {
        wrong.push('type');
    }
    if (wanted.kind === 'operation' && (wanted.params.length !== given.params.length ||
            wanted.params.some((type, i) => !dict.same(type, given.params[i])))) {
        wrong.push('params');
    }
    return wrong;
};

const membersOf = (element) => (element.attrs || []).concat(element.ops || [])
    .map((line) => ({line, ...parseMember(line)}))
    .filter((member) => member.name !== '');

// Score and wrong aspects of a message of a sequence diagram or of a flow of an activity diagram.
const compareDirected = (kind, wanted, given, straight, from, to, dict) => {
    const wrong = [];
    let score = 400;
    const type = kind === 'sequence' ? 200 : 300;
    if (wanted.type === given.type) {
        score += type;
    } else {
        wrong.push('type');
    }
    if (straight || from === to) {
        score += 100;
    } else {
        wrong.push('direction');
    }
    const label = canonLabel(wanted.name);
    if (label === '' || dict.same(label, canonLabel(given.name))) {
        score += kind === 'sequence' ? 300 : 200;
    } else {
        wrong.push('name');
    }
    return {score, wrong};
};

// Score and wrong aspects of an answer relation for a reference relation, joined to the same paired elements.
const compareRelation = (kind, wanted, given, from, to, dict) => {
    const straight = given.from === from && given.to === to;
    const reversed = given.from === to && given.to === from;
    if (!straight && !reversed) {
        return null;
    }
    if (kind === 'sequence' || kind === 'activity') {
        return compareDirected(kind, wanted, given, straight, from, to, dict);
    }
    const sameType = wanted.type === given.type;
    const directed = wanted.type !== 'association';
    const orientations = [];
    if (straight) {
        orientations.push([given.multFrom, given.multTo, false]);
    }
    if (reversed) {
        // From to itself the direction cannot be wrong.
        orientations.push([given.multTo, given.multFrom, from !== to]);
    }
    let best = null;
    orientations.forEach(([multFrom, multTo, swapped]) => {
        const wrong = [];
        let score = 400;
        if (sameType) {
            score += 300;
            if (directed && swapped) {
                wrong.push('direction');
            } else {
                score += 100;
            }
        } else {
            wrong.push('type');
        }
        [['multFrom', wanted.multFrom, multFrom], ['multTo', wanted.multTo, multTo]].forEach(([aspect, w, g]) => {
            const expected = canonMultiplicity(w);
            if (expected === '' || expected === canonMultiplicity(g)) {
                score += 100;
            } else {
                wrong.push(aspect);
            }
        });
        if (!best || score > best.score) {
            best = {score, wrong};
        }
    });
    return best;
};

// The pairs, in the order of the reference, whose answer positions form a longest increasing sequence.
const inOrder = (positions) => {
    const length = positions.map(() => 1);
    const before = positions.map(() => -1);
    positions.forEach((a, i) => {
        for (let j = 0; j < i; j++) {
            if (positions[j] < a && length[j] + 1 > length[i]) {
                length[i] = length[j] + 1;
                before[i] = j;
            }
        }
    });
    const kept = new Set();
    let last = length.indexOf(Math.max(0, ...length));
    while (last >= 0) {
        kept.add(last);
        last = before[last];
    }
    return kept;
};

// A message out of order or in another fragment loses part of its score.
const checkMessages = (reference, answer, pairs, refIds, matched) => {
    const found = reference.relations.map((wanted, r) => r).filter((r) => matched.has(r));
    const kept = inOrder(found.map((r) => matched.get(r).a));
    found.forEach((r, i) => {
        const c = matched.get(r);
        const wanted = reference.relations[r].fragment;
        const given = answer.relations[c.a].fragment;
        const wrong = [];
        let score = c.score;
        if (!kept.has(i)) {
            wrong.push('order');
            score -= 250;
        }
        const mate = wanted === undefined ? undefined : pairs.get(refIds.get(wanted));
        const expected = mate === undefined ? undefined : answer.elements[mate].id;
        if (wanted === undefined ? given !== undefined : expected === undefined || given !== expected) {
            wrong.push('fragment');
            score -= 150;
        }
        matched.set(r, {...c, score: Math.max(0, score), wrong: c.wrong.concat(wrong)});
    });
};

const sorted = (wrong) => ASPECTS.filter((aspect) => wrong.includes(aspect));

/**
 * Compare an answer with the reference.
 *
 * @param {Object} reference a valid diagram
 * @param {Object} answer a valid diagram of the same kind
 * @param {{weights: Object=, penalty: number=, accept: Object=, forbidden: string[]=}} [options]
 * @returns {{items: Object[], extras: Object[], got: number, max: number, cost: number, net: number, fraction: number}}
 *      items: one per graded reference item {key, group, label, present, wrong, score, weight}
 *      extras: {key, group, label, weight} where weight is 0 for kinds that are not penalised
 */
export const compare = (reference, answer, options = {}) => {
    const dict = dictionary(reference, options);
    const weights = settings(options);
    const items = [];
    const extras = [];
    const item = (key, group, label, present, wrong, score, more = {}) => {
        if (weights[group] > 0) {
            items.push({key, group, label, present, wrong: sorted(wrong), score, weight: weights[group], ...more});
        }
    };
    const extra = (key, group, label, more = {}) => {
        if (weights[group] > 0) {
            extras.push({key, group, label, weight: weights[group], ...more});
        }
    };
    let forbidden = 0;
    const pairs = pairElements(reference, answer, dict);
    const paired = new Set(pairs.values());
    const byId = (model) => new Map(model.elements.map((e, i) => [e.id, i]));
    const refIds = byId(reference);
    const ansIds = byId(answer);

    // A nameless element is called by its type.
    const called = (element) => element.name || element.type;

    // Elements.
    reference.elements.forEach((element, r) => {
        const a = pairs.get(r);
        if (a === undefined) {
            item(`element:${r}`, 'element', called(element), false, [], 0);
            return;
        }
        const given = answer.elements[a];
        const wrong = [];
        let score = 1000;
        if (given.type !== element.type) {
            wrong.push('type');
            score -= 500;
        }
        if (element.parent !== undefined) {
            const parent = pairs.get(refIds.get(element.parent));
            if (parent === undefined || given.parent !== answer.elements[parent].id) {
                wrong.push('parent');
                score -= 250;
            }
        }
        item(`element:${r}`, 'element', called(element), true, wrong, score);
    });
    answer.elements.forEach((element, a) => {
        const name = NAMELESS.includes(element.type) ? '' : canonName(element.name);
        if (name !== '' && dict.forbidden(name)) {
            forbidden++;
        }
        if (!paired.has(a)) {
            extra(`element:${name || `:${element.type}`}`, 'element', called(element));
        }
    });

    // Members of paired elements.
    reference.elements.forEach((element, r) => {
        const wanted = membersOf(element);
        const given = pairs.has(r) ? membersOf(answer.elements[pairs.get(r)]) : [];
        const used = new Set();
        const found = new Map();
        [false, true].forEach((synonym) => wanted.forEach((member, i) => {
            if (found.has(i)) {
                return;
            }
            const j = given.findIndex((other, k) => !used.has(k) && other.kind === member.kind &&
                (synonym ? dict.synonym(member.name, other.name) : member.name === other.name));
            if (j >= 0) {
                found.set(i, j);
                used.add(j);
            }
        }));
        wanted.forEach((member, i) => {
            const key = `member:${r}:${i}`;
            const label = `${element.name}: ${trimmed(member.line)}`;
            if (!found.has(i)) {
                item(key, 'member', label, false, [], 0);
                return;
            }
            const wrong = compareMember(member, given[found.get(i)], dict);
            item(key, 'member', label, true, wrong, 1000 - 250 * wrong.length);
        });
        if (wanted.length) {
            given.forEach((member, k) => {
                if (!used.has(k)) {
                    extra(`member:${canonName(element.name)}:${member.kind}:${member.name}`, 'member',
                        `${element.name}: ${trimmed(member.line)}`);
                }
            });
        }
    });

    // Relations: the best pairs first.
    const label = (model, ids, relation) => {
        const name = (id) => called(model.elements[ids.get(id)]);
        const ends = `${name(relation.from)} - ${name(relation.to)}`;
        const text = model.kind === 'sequence' || model.kind === 'activity' ? trimmed(relation.name || '') : '';
        return text === '' ? ends : `${ends}: ${text}`;
    };
    const candidates = [];
    reference.relations.forEach((wanted, r) => {
        const from = pairs.get(refIds.get(wanted.from));
        const to = pairs.get(refIds.get(wanted.to));
        if (from === undefined || to === undefined) {
            return;
        }
        answer.relations.forEach((given, a) => {
            const result = compareRelation(reference.kind, wanted, given, answer.elements[from].id,
                answer.elements[to].id, dict);
            if (result) {
                candidates.push({r, a, ...result});
            }
        });
    });
    candidates.sort((x, y) => y.score - x.score || x.r - y.r || x.a - y.a);
    const matched = new Map();
    const taken = new Set();
    candidates.forEach((c) => {
        if (!matched.has(c.r) && !taken.has(c.a)) {
            matched.set(c.r, c);
            taken.add(c.a);
        }
    });
    if (reference.kind === 'sequence') {
        checkMessages(reference, answer, pairs, refIds, matched);
    }
    reference.relations.forEach((wanted, r) => {
        const c = matched.get(r);
        item(`relation:${r}`, 'relation', label(reference, refIds, wanted), !!c, c ? c.wrong : [], c ? c.score : 0,
            {type: wanted.type});
    });
    // Name elements as the reference does, so that the same extra relation is recognised in another diagram.
    const referenceName = new Map();
    const nameKey = (element) => (NAMELESS.includes(element.type) ? `:${element.type}` : canonName(element.name));
    pairs.forEach((a, r) => referenceName.set(answer.elements[a].id, nameKey(reference.elements[r])));
    const canonEnd = (id) => (referenceName.has(id) ? referenceName.get(id) : nameKey(answer.elements[ansIds.get(id)]));
    answer.relations.forEach((relation, a) => {
        if (taken.has(a)) {
            return;
        }
        const ends = [canonEnd(relation.from), canonEnd(relation.to)];
        if (relation.type === 'association') {
            ends.sort();
        }
        const text = reference.kind === 'sequence' || reference.kind === 'activity' ? `:${canonLabel(relation.name)}` : '';
        extra(`relation:${relation.type}:${ends[0]}:${ends[1]}${text}`, 'relation', label(answer, ansIds, relation),
            {type: relation.type});
    });

    const got = items.reduce((total, i) => total + i.weight * i.score, 0);
    const max = items.reduce((total, i) => total + i.weight * 1000, 0);
    const cost = extras.reduce((total, e) => total + e.weight * weights.penalty, 0) +
        forbidden * Math.max(1, weights.element) * 1000;
    const net = Math.max(0, got - cost);
    return {items, extras, forbidden, got, max, cost, net, fraction: max > 0 ? ratio(net, max) : 0};
};

/**
 * The mark of a uml_match task: what the starting diagram already has earns nothing.
 *
 * @param {Object} reference
 * @param {Object} answer
 * @param {Object|null} [start] the diagram the student started from
 * @param {Object} [options] as in compare()
 * @returns {{fraction: number, result: Object}} fraction times 1000, result of compare() for the answer
 */
export const gradeMatch = (reference, answer, start = null, options = {}) => {
    const result = compare(reference, answer, options);
    const base = start ? compare(reference, start, options).net : 0;
    const open = result.max - base;
    return {fraction: open > 0 ? ratio(Math.max(0, result.net - base), open) : 0, result};
};

// The defects of a comparison: key => {item or extra, wrong aspects or true for absent}.
const defectsOf = (result) => {
    const map = new Map();
    result.items.forEach((i) => {
        if (!i.present) {
            map.set(i.key, {item: i, absent: true, wrong: []});
        } else if (i.wrong.length) {
            map.set(i.key, {item: i, absent: false, wrong: i.wrong});
        }
    });
    return map;
};

// How many of each extra there are.
const countExtras = (extras) => extras.reduce((map, e) => map.set(e.key, (map.get(e.key) || 0) + 1), new Map());

/**
 * The mark of a uml_errors task.
 *
 * @param {Object} reference the correct diagram
 * @param {Object} faulty the diagram with the errors, given to the student
 * @param {Object} answer
 * @param {Object} [options] as in compare()
 * @returns {{fraction: number, defects: number, fixed: number, added: number, result: Object}}
 */
export const gradeErrors = (reference, faulty, answer, options = {}) => {
    const before = compare(reference, faulty, options);
    const after = compare(reference, answer, options);
    const then = defectsOf(before);
    const now = defectsOf(after);
    let defects = 0;
    let fixed = 0;
    let added = 0;
    before.items.forEach((i) => {
        const old = then.get(i.key);
        const current = now.get(i.key);
        if (!old) {
            added += current ? 1 : 0;
        } else if (old.absent) {
            defects++;
            fixed += current ? 0 : 1;
        } else {
            old.wrong.forEach((aspect) => {
                defects++;
                fixed += current && (current.absent || current.wrong.includes(aspect)) ? 0 : 1;
            });
            added += current ? current.wrong.filter((aspect) => !old.wrong.includes(aspect)).length : 0;
        }
    });
    const had = countExtras(before.extras);
    const has = countExtras(after.extras);
    had.forEach((count, key) => {
        defects += count;
        fixed += Math.max(0, count - (has.get(key) || 0));
    });
    has.forEach((count, key) => {
        added += Math.max(0, count - (had.get(key) || 0));
    });
    const penalty = settings(options).penalty;
    const fraction = defects > 0 ? ratio(Math.max(0, fixed * 1000 - added * penalty), defects * 1000) : 0;
    return {fraction, defects, fixed, added, result: after};
};
