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
 * The code skeleton of a class diagram in C#, Java or Python, as defined in docs/SEMANTICS.md section 7. Pure
 * functions.
 *
 * @module     filter_projectlab/engine/uml/codegen-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

/** Languages and the extensions of their files. */
export const LANGUAGES = {csharp: 'cs', java: 'java', python: 'py'};

// The usual names of types in diagrams, by language: C#, Java, Python.
const TYPES = {
    string: ['string', 'String', 'str'],
    'int': ['int', 'int', 'int'],
    integer: ['int', 'int', 'int'],
    'boolean': ['bool', 'boolean', 'bool'],
    bool: ['bool', 'boolean', 'bool'],
    'double': ['double', 'double', 'float'],
    'float': ['float', 'float', 'float'],
    date: ['DateTime', 'LocalDate', 'date'],
    'void': ['void', 'void', 'None'],
};

const COLUMN = {csharp: 0, java: 1, python: 2};

const VISIBILITY = {'+': 'public', '-': 'private', '#': 'protected', '~': 'internal'};

// A name of a diagram as an identifier: other characters join the words.
const identifier = (text) => {
    const words = String(text).split(/[^\p{L}\p{N}_]+/u).filter(Boolean);
    const joined = words.map((w, i) => (i ? w.charAt(0).toUpperCase() + w.slice(1) : w)).join('');
    return /^\p{N}/u.test(joined) ? `_${joined}` : joined || '_';
};

const capital = (name) => name.charAt(0).toUpperCase() + name.slice(1);

const lower = (name) => name.charAt(0).toLowerCase() + name.slice(1);

const typeName = (text, language) => {
    const type = text.trim();
    const generic = /^(?:List|ArrayList)\s*<(.+)>$/i.exec(type);
    const array = /^(.+)\[\]$/.exec(type);
    if (generic) {
        const inner = typeName(generic[1], language);
        return language === 'python' ? `list[${inner}]` : `List<${inner}>`;
    }
    if (array) {
        const inner = typeName(array[1], language);
        return language === 'python' ? `list[${inner}]` : `${inner}[]`;
    }
    const known = TYPES[type.toLowerCase()];
    return known ? known[COLUMN[language]] : identifier(type);
};

// A line of attributes or operations, with the names as written.
const read = (line) => {
    let text = line.trim();
    const visibility = '+-#~'.includes(text.charAt(0)) ? text.charAt(0) : '';
    text = text.slice(visibility.length).trim();
    const after = (part) => (part.includes(':') ? part.slice(part.indexOf(':') + 1).split('=')[0].trim() : '');
    const before = (part) => part.split(':')[0].split('=')[0].trim();
    const open = text.indexOf('(');
    if (open < 0) {
        return {operation: false, visibility, name: before(text), type: after(text), params: []};
    }
    const close = text.lastIndexOf(')');
    const inside = text.slice(open + 1, close < open ? text.length : close);
    const params = inside.split(/,(?![^<]*>)/).map((p) => p.trim()).filter(Boolean)
        .map((p, i) => (p.includes(':') ? {name: before(p), type: after(p)} : {name: `p${i + 1}`, type: p}));
    return {operation: true, visibility, name: text.slice(0, open).trim(),
        type: close < open ? '' : after(text.slice(close + 1)), params};
};

const members = (element) => (element.attrs || []).concat(element.ops || []).map(read).filter((m) => m.name !== '');

const many = (multiplicity) => {
    const upper = (multiplicity || '1').split('..').pop();
    return upper === '*' || Number(upper) > 1;
};

// The fields that the associations, aggregations and compositions of a class give it.
const links = (model, element) => model.relations
    .filter((r) => r.from === element.id && ['association', 'aggregation', 'composition'].includes(r.type))
    .map((r) => {
        const target = identifier(model.elements.find((e) => e.id === r.to).name);
        const list = many(r.multTo);
        const name = r.roleTo ? identifier(r.roleTo) : lower(target) + (list ? 'List' : '');
        return {visibility: '-', name, type: list ? `List<${target}>` : target};
    });

// What a class extends and what it implements.
const parents = (model, element) => {
    const of = (type) => model.relations.filter((r) => r.type === type && r.from === element.id)
        .map((r) => identifier(model.elements.find((e) => e.id === r.to).name));
    return {base: of('generalization'), interfaces: of('realization')};
};

// C# and Java.
const braces = (language, model, element) => {
    const java = language === 'java';
    const name = identifier(element.name);
    const open = java ? ' {' : '\n{';
    if (element.type === 'enum') {
        const values = members(element).map((m) => `    ${identifier(m.name)}`);
        return `public enum ${name}${open}\n${values.join(',\n')}${values.length ? '\n' : ''}}`;
    }
    const {base, interfaces} = parents(model, element);
    const isInterface = element.type === 'interface';
    const kind = isInterface ? 'interface' : `${element.type === 'abstract' ? 'abstract ' : ''}class`;
    let head = `public ${kind} ${name}`;
    if (java) {
        // An interface extends other interfaces.
        const extended = isInterface ? base.concat(interfaces) : base;
        head += extended.length ? ` extends ${extended.join(', ')}` : '';
        head += !isInterface && interfaces.length ? ` implements ${interfaces.join(', ')}` : '';
    } else {
        const all = base.concat(interfaces);
        head += all.length ? ` : ${all.join(', ')}` : '';
    }
    const own = members(element);
    // Java has no word for package visibility.
    const visibility = (v, fallback) => {
        const word = VISIBILITY[v] || fallback;
        return java && word === 'internal' ? '' : `${word} `;
    };
    const fields = own.filter((m) => !m.operation).concat(links(model, element)).map((f) =>
        `    ${visibility(f.visibility, 'private')}${f.type ? typeName(f.type, language) : 'Object'} ${identifier(f.name)};`);
    const methods = own.filter((m) => m.operation).map((m) => {
        const method = java ? identifier(m.name) : capital(identifier(m.name));
        const params = m.params.map((p) => `${typeName(p.type || 'Object', language)} ${identifier(p.name)}`).join(', ');
        const constructor = !m.type && identifier(m.name) === name;
        const result = constructor ? '' : `${typeName(m.type || 'void', language)} `;
        const signature = `${result}${method}(${params})`;
        if (isInterface) {
            return `    ${signature};`;
        }
        const body = java ? 'throw new UnsupportedOperationException();' : 'throw new NotImplementedException();';
        const start = java ? ' {' : '\n    {';
        return `    ${visibility(m.visibility, 'public')}${signature}${start}\n        ${body}\n    }`;
    });
    const parts = [fields.join('\n'), methods.join('\n\n')].filter(Boolean);
    return `${head}${open}\n${parts.join('\n\n')}${parts.length ? '\n' : ''}}`;
};

const python = (model, element) => {
    const name = identifier(element.name);
    if (element.type === 'enum') {
        const values = members(element).map((m, i) => `    ${identifier(m.name)} = ${i + 1}`);
        return `class ${name}(Enum):\n${values.join('\n') || '    pass'}`;
    }
    const {base, interfaces} = parents(model, element);
    const abstract = element.type === 'abstract' || element.type === 'interface';
    const all = base.concat(interfaces);
    if (abstract && !all.length) {
        all.push('ABC');
    }
    const own = members(element);
    const attribute = (m) => ({'-': '__', '#': '_'}[m.visibility] || '') + identifier(m.name);
    const fields = own.filter((m) => !m.operation).concat(links(model, element));
    const parts = [];
    if (fields.length) {
        const lines = fields.map((f) => {
            const type = f.type ? typeName(f.type, 'python') : 'object';
            return `        self.${attribute(f)}: ${type} = ${type.startsWith('list[') ? '[]' : 'None'}`;
        });
        parts.push(`    def __init__(self):\n${lines.join('\n')}`);
    }
    own.filter((m) => m.operation).forEach((m) => {
        const params = ['self'].concat(m.params.map((p) =>
            `${identifier(p.name)}: ${typeName(p.type || 'object', 'python')}`));
        const method = identifier(m.name) === name ? '__init__' : attribute(m);
        const result = typeName(m.type || 'void', 'python');
        parts.push(`${abstract ? '    @abstractmethod\n' : ''}    def ${method}(${params.join(', ')}) -> ${result}:\n` +
            '        raise NotImplementedError');
    });
    return `class ${name}${all.length ? `(${all.join(', ')})` : ''}:\n${parts.join('\n\n') || '    pass'}`;
};

// Base classes and interfaces before what builds on them, as Python needs; a cycle stays in the order of the diagram.
const ordered = (model) => {
    const done = new Set();
    const result = [];
    const visit = (element) => {
        if (done.has(element.id)) {
            return;
        }
        done.add(element.id);
        model.relations.filter((r) => r.from === element.id && (r.type === 'generalization' || r.type === 'realization'))
            .forEach((r) => visit(model.elements.find((e) => e.id === r.to)));
        result.push(element);
    };
    model.elements.forEach(visit);
    return result;
};

/**
 * The skeleton of the classes of a diagram.
 *
 * @param {Object} model a valid class diagram
 * @param {string} language csharp, java or python
 * @returns {string} empty for another kind of diagram or language, or without classes
 */
export const generate = (model, language) => {
    if (model.kind !== 'class' || !Object.prototype.hasOwnProperty.call(LANGUAGES, language)) {
        return '';
    }
    const elements = ordered(model);
    const code = elements.map((e) => (language === 'python' ? python(model, e) : braces(language, model, e)));
    if (!code.length) {
        return '';
    }
    if (language !== 'python') {
        return `${code.join('\n\n')}\n`;
    }
    const header = [
        elements.some((e) => e.type === 'abstract' || e.type === 'interface') ? 'from abc import ABC, abstractmethod' : '',
        code.some((c) => /\bdate\b/.test(c)) ? 'from datetime import date' : '',
        elements.some((e) => e.type === 'enum') ? 'from enum import Enum' : '',
    ].filter(Boolean);
    const top = ['from __future__ import annotations'].concat(header).join('\n');
    return `${top}\n\n\n${code.join('\n\n\n')}\n`;
};
