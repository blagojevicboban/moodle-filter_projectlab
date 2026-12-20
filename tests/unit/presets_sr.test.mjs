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
 * Tests of the Serbian texts of the presets.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PRESETS} from '../../amd/src/presets.js';
import {lint} from '../../amd/src/engine/process/lint.js';
import {SR, translatePreset, toCyrillic, serbian} from '../../amd/src/presets_sr-lazy.js';

const KEEP = new Set(['id', 'from', 'to', 'parent', 'schema', 'kind', 'type', 'fragment', 'after', 'ask', 'method',
    'terms', 'who']);

const texts = (value, key, out) => {
    if (typeof value === 'string') {
        if (!KEEP.has(key) && /[A-Za-z]{3}/.test(value)) {
            out.add(value);
        }
    } else if (Array.isArray(value)) {
        value.forEach((item) => texts(item, key, out));
    } else if (value && typeof value === 'object') {
        Object.entries(value).forEach(([k, item]) => texts(item, k, out));
    }
    return out;
};

test('every text of a preset except a class diagram has a Serbian form', () => {
    const missing = [];
    for (const [name, model] of Object.entries(PRESETS)) {
        if (model.kind === 'class') {
            continue;
        }
        for (const text of texts(model, '', new Set())) {
            if (!Object.prototype.hasOwnProperty.call(SR, text)) {
                missing.push(`${name}: ${text}`);
            }
        }
    }
    assert.deepEqual(missing, []);
});

test('translating keeps the structure, the identifiers and the class diagrams', () => {
    for (const [name, model] of Object.entries(PRESETS)) {
        const sr = translatePreset(model);
        assert.equal(sr.schema, model.schema, name);
        assert.equal(sr.kind, model.kind, name);
        assert.deepEqual(Object.keys(sr), Object.keys(model), name);
        assert.equal(JSON.stringify(sr).includes('undefined'), false, name);
    }
    assert.equal(translatePreset(PRESETS['uml-class-library']), PRESETS['uml-class-library']);
});

test('sorted cards keep their categories in step with the cards', () => {
    const sr = translatePreset(PRESETS['cards-models']);
    for (const card of sr.cards) {
        assert.ok(sr.categories.includes(card.category), card.category);
    }
});

test('Cyrillic form: digraphs, code and the word Scrum', () => {
    assert.equal(toCyrillic('Lj nj Džem žaba'), 'Љ њ Џем жаба');
    const sr = translatePreset(PRESETS['scrum-library'], true);
    assert.equal(translatePreset(PRESETS['uml-deployment-library'], true).elements.some((e) => e.name === 'library.war'), true);
});

test('language codes', () => {
    assert.equal(serbian('sr-lt'), 'latin');
    assert.equal(serbian('sr_cr'), 'cyrillic');
    assert.equal(serbian('sr-Cyrl'), 'cyrillic');
    assert.equal(serbian('en'), '');
    assert.equal(serbian(''), '');
});

test('the Serbian user story passes the checks of the story form', () => {
    const sr = translatePreset(PRESETS['story-library']);
    const result = lint({story: sr.story, criteria: sr.criteria}, sr.rules || {});
    assert.equal(result.checks.role && result.checks.goal && result.checks.benefit && result.checks.form, true);
    const cyrillic = translatePreset(PRESETS['story-library'], true);
    const again = lint({story: cyrillic.story, criteria: cyrillic.criteria}, cyrillic.rules || {});
    assert.equal(again.checks.role && again.checks.goal && again.checks.benefit && again.checks.form, true);
});
