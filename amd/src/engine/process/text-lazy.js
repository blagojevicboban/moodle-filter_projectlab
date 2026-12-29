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
 * The text form in which cards and a Scrum exercise are written by a teacher.
 *
 * Cards to order: one card per line, in the correct order. Cards to sort: "Category: card; card". Scrum: lines
 * "days 10", "capacity 20", "spread 0", "sprints 3", "seed 7", "member Name 4", "item US1 5 80 Name of the item",
 * "block US1 sprint 1 day 3 for 2", "absence Name sprint 1 day 2 for 1", "add US4 sprint 1 day 5",
 * "goal 150", "must US1 US2" and "solution US1 US3". Earned value: "bac 100000", "method typical", "ask cv sv cpi" and
 * "Name; pv; ev; ac" for each period (ev and ac left out of the periods after the status date). Pareto: "Cause: count"
 * and "vital 800". Control chart: "samples 4 5 6", "decimals 1" and "limits center sigma". Risks: "Name; p; i" or
 * "Name; p; i; probability %; cost" and "ask score level". Monte Carlo: "runs 1000", "deadline 30", "seed 7" and
 * "A | Name | 2 4 8 | B, C SS+1" for each activity (one number is a duration, three are optimistic, likely and
 * pessimistic). Make or buy: "quantity 100", "make fixed unit" and "buy fixed unit". Vendors: "criterion Name; weight"
 * and "vendor Name; rating rating ...". Stakeholders: "split 5", "ask quadrant closely" and "Name; power; interest".
 * Change requests: "base days cost", "tolerance 5", "ask newdays route" and "Name; days; cost". A form: "terms word, word"
 * and, for each section, a line "== Title; least words" followed by its text. Lines starting with # are skipped.
 *
 * @module     filter_projectlab/engine/process/text-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {formatLinks, parseLinks} from '../plan/model-lazy';

const lines = (text) => String(text).split('\n').map((l) => l.trim()).filter((l) => l !== '' && l[0] !== '#');

const cardsText = (model) => {
    if (model.kind === 'order') {
        return model.cards.map((c) => c.text).join('\n');
    }
    const row = (category) => `${category}: ` +
        model.cards.filter((c) => c.category === category).map((c) => c.text).join('; ');
    return model.categories.map(row).join('\n');
};

const readCards = (text, model) => {
    if (model.kind === 'order') {
        return {...model, cards: lines(text).map((line) => ({text: line}))};
    }
    const categories = [];
    const cards = [];
    for (const line of lines(text)) {
        const colon = line.indexOf(':');
        const category = line.slice(0, colon).trim();
        if (colon < 1 || category === '') {
            return null;
        }
        if (!categories.includes(category)) {
            categories.push(category);
        }
        line.slice(colon + 1).split(';').map((c) => c.trim()).filter((c) => c !== '')
            .forEach((c) => cards.push({text: c, category}));
    }
    return {...model, categories, cards};
};

const scrumText = (model) => {
    const out = [`days ${model.sprintDays}`, `capacity ${model.capacity}`];
    ['spread', 'sprints', 'seed'].forEach((key) => model[key] !== undefined && out.push(`${key} ${model[key]}`));
    model.members.forEach((m) => out.push(`member ${m.name} ${m.perDay}`));
    model.items.forEach((i) => out.push(`item ${i.id} ${i.points} ${i.value || 0} ${i.name}`));
    (model.events || []).forEach((e) => out.push(`${e.type} ${e.type === 'absence' ? e.member : e.item}` +
        ` sprint ${e.sprint} day ${e.day}${e.days ? ` for ${e.days}` : ''}`));
    if (model.goal?.value !== undefined) {
        out.push(`goal ${model.goal.value}`);
    }
    if (model.goal?.must?.length) {
        out.push(`must ${model.goal.must.join(' ')}`);
    }
    if (model.plans?.[0]?.length) {
        out.push(`solution ${model.plans[0].join(' ')}`);
    }
    return out.join('\n');
};

const NUMBERS = {days: 'sprintDays', capacity: 'capacity', spread: 'spread', sprints: 'sprints', seed: 'seed'};

const readScrum = (text, model) => {
    const result = {schema: model.schema, kind: 'scrum', sprintDays: 10, capacity: 20, members: [], items: []};
    if (model.meta) {
        result.meta = model.meta;
    }
    const events = [];
    const goal = {};
    const read = (line) => {
        const words = line.split(/\s+/);
        const [word] = words;
        if (Object.prototype.hasOwnProperty.call(NUMBERS, word) && words.length === 2 && /^\d+$/.test(words[1])) {
            result[NUMBERS[word]] = Number(words[1]);
            return true;
        }
        let match = /^member\s+(.+?)\s+(\d+)$/.exec(line);
        if (match) {
            result.members.push({name: match[1], perDay: Number(match[2])});
            return true;
        }
        match = /^item\s+(\S+)\s+(\d+)\s+(\d+)\s+(.+)$/.exec(line);
        if (match) {
            result.items.push({id: match[1], name: match[4], points: Number(match[2]), value: Number(match[3])});
            return true;
        }
        match = /^(block|absence|add)\s+(.+?)\s+sprint\s+(\d+)\s+day\s+(\d+)(?:\s+for\s+(\d+))?$/.exec(line);
        if (match) {
            const event = {type: match[1], sprint: Number(match[3]), day: Number(match[4])};
            event[match[1] === 'absence' ? 'member' : 'item'] = match[2];
            if (match[5]) {
                event.days = Number(match[5]);
            }
            events.push(event);
            return true;
        }
        if (word === 'goal' && words.length === 2 && /^\d+$/.test(words[1])) {
            goal.value = Number(words[1]);
            return true;
        }
        if (word === 'must') {
            goal.must = words.slice(1);
            return true;
        }
        if (word === 'solution') {
            result.plans = [words.slice(1)];
            return true;
        }
        return false;
    };
    if (!lines(text).every(read)) {
        return null;
    }
    if (events.length) {
        result.events = events;
    }
    if (Object.keys(goal).length) {
        result.goal = goal;
    }
    return result;
};

const evmText = (model) => {
    const out = [`bac ${model.bac}`];
    if (model.method) {
        out.push(`method ${model.method}`);
    }
    if (model.ask) {
        out.push(`ask ${model.ask.join(' ')}`);
    }
    model.periods.forEach((p) => out.push([p.name, p.pv, p.ev, p.ac].filter((v) => v !== undefined).join('; ')));
    return out.join('\n');
};

// A model that keeps the schema, the kind and the title of the one being edited.
const head = (model, more) => ({schema: model.schema, kind: model.kind, ...(model.meta ? {meta: model.meta} : {}), ...more});

const readEvm = (text, model) => {
    const result = head(model, {bac: 0, periods: []});
    const number = (word) => (/^\d{1,15}$/.test(word) ? Number(word) : NaN);
    const read = (line) => {
        const words = line.split(/\s+/);
        if (line.includes(';')) {
            const parts = line.split(';').map((part) => part.trim());
            const name = parts.shift();
            const values = parts.map(number);
            if (name === '' || values.length < 1 || values.length === 2 || values.length > 3 || values.some(Number.isNaN)) {
                return false;
            }
            result.periods.push({name, pv: values[0], ...(values.length === 3 ? {ev: values[1], ac: values[2]} : {})});
            return true;
        }
        if (words[0] === 'bac' && words.length === 2 && !Number.isNaN(number(words[1]))) {
            result.bac = number(words[1]);
            return true;
        }
        if (words[0] === 'method' && words.length === 2) {
            result.method = words[1];
            return true;
        }
        if (words[0] === 'ask' && words.length > 1) {
            result.ask = words.slice(1);
            return true;
        }
        return false;
    };
    return lines(text).every(read) ? result : null;
};

const paretoText = (model) => {
    const out = model.causes.map((c) => `${c.name}: ${c.count}`);
    return (model.vital === undefined ? out : out.concat(`vital ${model.vital}`)).join('\n');
};

const readPareto = (text, model) => {
    const result = head(model, {causes: []});
    const read = (line) => {
        const vital = /^vital\s+(\d{1,4})$/.exec(line);
        if (vital) {
            result.vital = Number(vital[1]);
            return true;
        }
        const colon = line.lastIndexOf(':');
        const count = line.slice(colon + 1).trim();
        if (colon < 1 || line.slice(0, colon).trim() === '' || !/^\d{1,9}$/.test(count)) {
            return false;
        }
        result.causes.push({name: line.slice(0, colon).trim(), count: Number(count)});
        return true;
    };
    return lines(text).every(read) ? result : null;
};

const controlText = (model) => {
    const out = [`samples ${model.samples.join(' ')}`];
    if (model.decimals !== undefined) {
        out.push(`decimals ${model.decimals}`);
    }
    if (model.limits) {
        out.push(`limits ${model.limits.center} ${model.limits.sigma}`);
    }
    return out.join('\n');
};

const readControl = (text, model) => {
    const result = head(model, {samples: []});
    const read = (line) => {
        let match = /^samples((?:\s+-?\d{1,7})+)$/.exec(line);
        if (match) {
            result.samples.push(...match[1].trim().split(/\s+/).map(Number));
            return true;
        }
        match = /^decimals\s+(\d)$/.exec(line);
        if (match) {
            result.decimals = Number(match[1]);
            return true;
        }
        match = /^limits\s+(-?\d{1,7})\s+(\d{1,7})$/.exec(line);
        if (match) {
            result.limits = {center: Number(match[1]), sigma: Number(match[2])};
            return true;
        }
        return false;
    };
    return lines(text).every(read) ? result : null;
};


const riskText = (model) => {
    const out = model.risks.map((r) => [r.name, r.p, r.i, r.prob, r.cost].filter((v) => v !== undefined).join('; '));
    return (model.ask ? out.concat(`ask ${model.ask.join(' ')}`) : out).join('\n');
};

const readRisk = (text, model) => {
    const result = head(model, {risks: []});
    const read = (line) => {
        if (line.startsWith('ask ')) {
            result.ask = line.split(/\s+/).slice(1);
            return true;
        }
        const parts = line.split(';').map((part) => part.trim());
        const name = parts.shift();
        const values = parts.map((part) => (/^-?\d{1,10}$/.test(part) ? Number(part) : NaN));
        if (name === '' || (values.length !== 2 && values.length !== 4) || values.some(Number.isNaN)) {
            return false;
        }
        result.risks.push({name, p: values[0], i: values[1], ...(values.length === 4 ? {prob: values[2], cost: values[3]} : {})});
        return true;
    };
    return lines(text).every(read) ? result : null;
};

const monteCarloText = (model) => {
    const out = [];
    ['runs', 'deadline', 'seed'].filter((key) => model[key] !== undefined).forEach((key) => out.push(`${key} ${model[key]}`));
    if (model.ask) {
        out.push(`ask ${model.ask.join(' ')}`);
    }
    model.activities.forEach((a) => out.push([a.id, a.name,
        a.duration === undefined ? `${a.optimistic} ${a.likely} ${a.pessimistic}` : a.duration,
        formatLinks(a.after)].join(' | ')));
    return out.join('\n');
};

const readMonteCarlo = (text, model) => {
    const result = head(model, {activities: []});
    const read = (line) => {
        const setting = /^(runs|deadline|seed)\s+(\d{1,10})$/.exec(line);
        if (setting) {
            result[setting[1]] = Number(setting[2]);
            return true;
        }
        if (line.startsWith('ask ')) {
            result.ask = line.split(/\s+/).slice(1);
            return true;
        }
        const parts = line.split('|').map((part) => part.trim());
        const numbers = (parts[2] || '').split(/\s+/);
        if (parts.length < 3 || parts.length > 4 || parts[0] === '' || parts[1] === '' ||
                !(numbers.length === 1 || numbers.length === 3) || !numbers.every((n) => /^\d{1,4}$/.test(n))) {
            return false;
        }
        const after = parseLinks(parts[3] || '');
        if (after === null) {
            return false;
        }
        const [first, second, third] = numbers.map(Number);
        result.activities.push({id: parts[0], name: parts[1],
            ...(numbers.length === 1 ? {duration: first} : {optimistic: first, likely: second, pessimistic: third}),
            ...(after.length ? {after} : {})});
        return true;
    };
    return lines(text).every(read) ? result : null;
};

const makeBuyText = (model) => {
    const out = [`quantity ${model.quantity}`, `make ${model.make.fixed} ${model.make.unit}`,
        `buy ${model.buy.fixed} ${model.buy.unit}`];
    return (model.ask ? out.concat(`ask ${model.ask.join(' ')}`) : out).join('\n');
};

const readMakeBuy = (text, model) => {
    const result = head(model, {});
    const read = (line) => {
        let match = /^quantity\s+(\d{1,10})$/.exec(line);
        if (match) {
            result.quantity = Number(match[1]);
            return true;
        }
        match = /^(make|buy)\s+(\d{1,10})\s+(\d{1,10})$/.exec(line);
        if (match) {
            result[match[1]] = {fixed: Number(match[2]), unit: Number(match[3])};
            return true;
        }
        if (line.startsWith('ask ')) {
            result.ask = line.split(/\s+/).slice(1);
            return true;
        }
        return false;
    };
    return lines(text).every(read) ? result : null;
};

const vendorsText = (model) => {
    const out = model.criteria.map((c) => `criterion ${c.name}; ${c.weight}`)
        .concat(model.vendors.map((v) => `vendor ${v.name}; ${v.scores.join(' ')}`));
    return (model.ask ? out.concat(`ask ${model.ask.join(' ')}`) : out).join('\n');
};

const readVendors = (text, model) => {
    const result = head(model, {criteria: [], vendors: []});
    const read = (line) => {
        const match = /^(criterion|vendor)\s+([^;]+);\s*(.+)$/.exec(line);
        if (match && match[1] === 'criterion' && /^\d{1,4}$/.test(match[3].trim())) {
            result.criteria.push({name: match[2].trim(), weight: Number(match[3])});
            return true;
        }
        if (match && match[1] === 'vendor' && /^\d{1,4}(\s+\d{1,4})*$/.test(match[3].trim())) {
            result.vendors.push({name: match[2].trim(), scores: match[3].trim().split(/\s+/).map(Number)});
            return true;
        }
        if (line.startsWith('ask ')) {
            result.ask = line.split(/\s+/).slice(1);
            return true;
        }
        return false;
    };
    return lines(text).every(read) ? result : null;
};

const stakeholdersText = (model) => {
    const out = [];
    if (model.split !== undefined) {
        out.push(`split ${model.split}`);
    }
    if (model.ask) {
        out.push(`ask ${model.ask.join(' ')}`);
    }
    return out.concat(model.people.map((p) => `${p.name}; ${p.power}; ${p.interest}`)).join('\n');
};

const readStakeholders = (text, model) => {
    const result = head(model, {people: []});
    const read = (line) => {
        const split = /^split\s+(\d)$/.exec(line);
        if (split) {
            result.split = Number(split[1]);
            return true;
        }
        if (line.startsWith('ask ')) {
            result.ask = line.split(/\s+/).slice(1);
            return true;
        }
        const parts = line.split(';').map((part) => part.trim());
        const name = parts.shift();
        if (name === '' || parts.length !== 2 || !parts.every((part) => /^\d{1,3}$/.test(part))) {
            return false;
        }
        result.people.push({name, power: Number(parts[0]), interest: Number(parts[1])});
        return true;
    };
    return lines(text).every(read) ? result : null;
};

const changeText = (model) => {
    const out = [`base ${model.base.days} ${model.base.cost}`];
    if (model.tolerance !== undefined) {
        out.push(`tolerance ${model.tolerance}`);
    }
    if (model.ask) {
        out.push(`ask ${model.ask.join(' ')}`);
    }
    return out.concat(model.requests.map((r) => `${r.name}; ${r.days}; ${r.cost}`)).join('\n');
};

const readChange = (text, model) => {
    const result = head(model, {base: {days: 0, cost: 0}, requests: []});
    const read = (line) => {
        let match = /^base\s+(\d{1,10})\s+(\d{1,10})$/.exec(line);
        if (match) {
            result.base = {days: Number(match[1]), cost: Number(match[2])};
            return true;
        }
        match = /^tolerance\s+(\d{1,3})$/.exec(line);
        if (match) {
            result.tolerance = Number(match[1]);
            return true;
        }
        if (line.startsWith('ask ')) {
            result.ask = line.split(/\s+/).slice(1);
            return true;
        }
        const parts = line.split(';').map((part) => part.trim());
        const name = parts.shift();
        if (name === '' || parts.length !== 2 || !parts.every((part) => /^-?\d{1,10}$/.test(part))) {
            return false;
        }
        result.requests.push({name, days: Number(parts[0]), cost: Number(parts[1])});
        return true;
    };
    return lines(text).every(read) ? result : null;
};

const formText = (model) => {
    const out = [];
    if (model.rules?.terms?.length) {
        out.push(`terms ${model.rules.terms.join(', ')}`);
    }
    model.sections.forEach((s) => out.push(`== ${s.title}${s.words ? `; ${s.words}` : ''}`,
        ...(s.text || '').split('\n').map((l) => l.trim()).filter((l) => l !== '' && l[0] !== '#')));
    return out.join('\n');
};

const readForm = (text, model) => {
    const result = head(model, {sections: []});
    let open = null;
    const read = (line) => {
        const header = /^==\s+(.+)$/.exec(line);
        if (header) {
            const match = /^(.*?);\s*(\d{1,3})$/.exec(header[1]);
            open = {title: (match ? match[1] : header[1]).trim(), ...(match ? {words: Number(match[2])} : {})};
            result.sections.push(open);
            return open.title !== '';
        }
        if (open) {
            open.text = open.text === undefined ? line : `${open.text}\n${line}`;
            return true;
        }
        const terms = /^terms\s+(.+)$/.exec(line);
        if (terms) {
            result.rules = {terms: terms[1].split(',').map((t) => t.trim()).filter((t) => t !== '')};
            return true;
        }
        return false;
    };
    return lines(text).every(read) ? result : null;
};

const WRITERS = {scrum: scrumText, evm: evmText, pareto: paretoText, control: controlText, risk: riskText,
    montecarlo: monteCarloText, makebuy: makeBuyText, vendors: vendorsText, stakeholders: stakeholdersText,
    change: changeText, form: formText};
const READERS = {scrum: readScrum, evm: readEvm, pareto: readPareto, control: readControl, risk: readRisk,
    montecarlo: readMonteCarlo, makebuy: readMakeBuy, vendors: readVendors, stakeholders: readStakeholders,
    change: readChange, form: readForm};

/**
 * @param {Object} model cards, scrum, evm, pareto or control
 * @returns {string}
 */
export const toText = (model) => (WRITERS[model.kind] || cardsText)(model);

/**
 * @param {string} text
 * @param {Object} model the one being edited: its kind and title are kept
 * @returns {Object|null} null when a line cannot be read; the result still has to be validated
 */
export const fromText = (text, model) => (READERS[model.kind] || readCards)(text, model);
