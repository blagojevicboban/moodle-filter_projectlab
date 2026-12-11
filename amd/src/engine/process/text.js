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
 * "goal 150", "must US1 US2" and "solution US1 US3". Lines starting with # are skipped.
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

/**
 * @param {Object} model cards or scrum
 * @returns {string}
 */
export const toText = (model) => (model.kind === 'scrum' ? scrumText(model) : cardsText(model));

/**
 * @param {string} text
 * @param {Object} model the one being edited: its kind and title are kept
 * @returns {Object|null} null when a line cannot be read; the result still has to be validated
 */
export const fromText = (text, model) => (model.kind === 'scrum' ? readScrum(text, model) : readCards(text, model));
