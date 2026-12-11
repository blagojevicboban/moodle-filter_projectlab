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
 * and "vital 800". Control chart: "samples 4 5 6", "decimals 1" and "limits center sigma". Lines starting with # are
 * skipped.
 *
 * @module     filter_projectlab/engine/process/text
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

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

const WRITERS = {scrum: scrumText, evm: evmText, pareto: paretoText, control: controlText};
const READERS = {scrum: readScrum, evm: readEvm, pareto: readPareto, control: readControl};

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
