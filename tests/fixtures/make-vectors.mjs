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
 * Writes the vectors that both the JavaScript engine and its PHP copy in qtype_projectlab are tested against.
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import * as fixed from '../../amd/src/engine/fixed.js';
import {createPrng} from '../../amd/src/engine/prng.js';
import {parseModel} from '../../amd/src/engine/uml/model.js';
import {PRESETS} from '../../amd/src/presets.js';
import {canonVectors} from './canon-cases.mjs';
import {planVectors} from './plan-cases.mjs';
import {processVectors} from './process-cases.mjs';

const MAX = fixed.MAX_SAFE;

const attempt = (fn, args) => {
    try {
        return {args, result: fixed[fn](...args)};
    } catch (e) {
        return {args, error: e.message};
    }
};

export const fixedVectors = () => {
    const pairs = [[7, 2], [-7, 2], [7, -2], [-7, -2], [5, 3], [-5, 3], [0, -5], [1, 3], [2, 3], [10, 5], [MAX, 2],
        [-MAX, 2], [MAX, MAX], [MAX - 1, MAX], [1, 0]];
    const cases = {
        divFloor: pairs,
        divCeil: pairs,
        divRound: pairs,
        mulDivRound: [[100, 333, 1000], [12345, 1000, 7], [-12345, 1000, 7], [MAX, 2, 3], [3000000, 3000000000, 7]],
        ratio: [[80, 100], [100, 80], [1, 3], [2, 3], [-1, 2000], [5, 0]],
        applyRatio: [[200000, 125], [999, 1], [-999, 500]],
        sum: [[[]], [[1, 2, 3]], [[MAX, 1]]],
        parseFixed: [['12', 2], ['12,5', 2], [' -0.05 ', 2], ['12.345', 2], ['1 000', 0], ['', 2], ['a', 2],
            ['999999999999999', 6], ['-0', 2]],
        formatFixed: [[0, 2], [5, 2], [-5, 2], [123456, 3, ','], [-1000, 3], [42, 0]],
    };
    return Object.fromEntries(Object.entries(cases).map(([fn, list]) => [fn, list.map((args) => attempt(fn, args))]));
};

export const prngVectors = () => [0, 1, 42, 123456789, 4294967295, 4294967297, -1].map((seed) => {
    const a = createPrng(seed);
    const b = createPrng(seed);
    const c = createPrng(seed);
    return {
        seed,
        next: Array.from({length: 8}, a.next),
        // A range above half of the span makes rejections certain to happen.
        int: [[1, 6], [-5, 5], [7, 7], [0, 2999999999], [0, 2999999999], [0, 2999999999]]
            .map(([min, max]) => ({min, max, value: b.int(min, max)})),
        shuffle: c.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]),
    };
});

export const umlVectors = () => {
    const element = {id: 'a', type: 'class', name: 'A'};
    const base = (over = {}) => ({schema: 'projectlab-uml-v1', kind: 'class', elements: [element], relations: [], ...over});
    const rel = (over) => base({relations: [{type: 'association', from: 'a', to: 'a', ...over}]});
    const el = (over) => base({elements: [{...element, ...over}]});
    const usecase = (elements) => base({kind: 'usecase', elements});
    const system = {id: 's', type: 'system', name: 'S'};
    const raws = ['', 'null', '[]', '{}', '{', '"x"', JSON.stringify('x'.repeat(262144))];
    const models = [
        PRESETS['uml-class-library'], base(), base({elements: []}), base({schema: 'other'}), base({kind: 'state'}),
        base({kind: 'sequence'}), base({kind: 'constructor'}), base({meta: {title: 'T', accept: {A: ['B']}}}),
        base({meta: []}), base({meta: {accept: {A: 'B'}}}), base({meta: {accept: {A: ['']}}}), base({elements: {}}),
        base({relations: {}}), base({elements: [1]}), base({relations: [null]}), base({elements: [element, element]}),
        el({id: 'a b'}), el({id: 5}), el({type: 'actor'}), el({name: ' \t'}), el({name: ' '}),
        el({name: 'š'.repeat(100)}), el({name: '😀'.repeat(100)}), el({name: 'x'.repeat(101)}), el({attrs: 'x'}),
        el({ops: [1]}), el({x: -1}), el({y: 1.5}), el({x: 10000}), el({parent: 'a'}),
        rel({}), rel({type: 'include'}), rel({to: 'zz'}), rel({from: 1}), rel({multFrom: '0..*', multTo: '*'}),
        rel({multFrom: '5..2'}), rel({multTo: 'many'}), rel({multTo: 1}), rel({name: 7}), rel({roleTo: 'x'.repeat(101)}),
        usecase([system, {id: 'u', type: 'usecase', name: 'U', parent: 's'}]),
        usecase([{id: 'u', type: 'usecase', name: 'U', parent: 'x'}]),
        usecase([system, {...system, id: 't', parent: 's'}]),
        usecase([{...system, w: 100, h: 10000}]), usecase([{...system, w: 99}]), usecase([{...system, h: 10001}]),
        el({w: 200}), PRESETS['uml-sequence-library'], PRESETS['uml-activity-library'],
        PRESETS['uml-component-library'], PRESETS['uml-deployment-library'],
        base({kind: 'activity', elements: [{id: 's', type: 'start', name: ''}, {id: 'a', type: 'action', name: ''}]}),
        base({kind: 'sequence', elements: [{id: 'e', type: 'else', name: '', parent: 'e'}]}),
        base({kind: 'sequence', elements: [{id: 'a', type: 'lifeline', name: 'A'}],
            relations: [{type: 'sync', from: 'a', to: 'a', fragment: 'a'}]}),
        rel({fragment: 'a'}),
        base({kind: 'deployment', elements: [{id: 'n', type: 'node', name: 'N', w: 200, h: 100},
            {id: 'm', type: 'node', name: 'M', parent: 'n'}]}), base({meta: {forbidden: ['A']}}), base({meta: {forbidden: 'A'}}), base({meta: {forbidden: [1]}}),
    ];
    return raws.concat(models.map((model) => JSON.stringify(model)))
        .map((raw) => ({raw, errors: parseModel(raw).errors}));
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const dir = path.dirname(fileURLToPath(import.meta.url));
    const write = (name, data) => fs.writeFileSync(path.join(dir, name), JSON.stringify(data, null, 1) + '\n');
    write('fixed-vectors.json', fixedVectors());
    write('prng-vectors.json', prngVectors());
    write('uml-vectors.json', umlVectors());
    write('canon-vectors.json', canonVectors());
    fs.writeFileSync(path.join(dir, 'plan-vectors.json'), JSON.stringify(planVectors()) + '\n');
    fs.writeFileSync(path.join(dir, 'process-vectors.json'), JSON.stringify(processVectors()) + '\n');
}
