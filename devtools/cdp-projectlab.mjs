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
 * Browser smoke test over the Chrome DevTools Protocol, without dependencies (Node 22+).
 * Opens the test page of projectlabtest.php, draws in its editor with the mouse, opens the TinyMCE dialog, answers and
 * edits the sample question and repeats the editor on a phone with touch, with a screenshot of each.
 * Usage: MOODLE_USER=admin MOODLE_PASS=... node cdp-projectlab.mjs <page> <preview> <edit form> <output folder>
 *     [<wbs preview> <cpm preview> <schedule preview> <schedule edit form>
 *     [<cards preview> <sprint preview> <story preview> <sprint edit form> <earned value preview> <risk preview>
 *     <stakeholders preview> <form preview>]]
 * The URLs are the lines projectlabtest.php prints; with the further four each, plans and processes are tried too.
 * BROWSER names the Chrome or Edge executable (default: Edge on Windows).
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [url, preview, editform, out, wbsview, cpmview, ganttview, ganttform, cardsview, scrumview, storyview, scrumform,
    evmview, riskview, peopleview, formview] =
    process.argv.slice(2);
const {MOODLE_USER, MOODLE_PASS} = process.env;
if (!url || !preview || !editform || !out || !MOODLE_USER || !MOODLE_PASS) {
    throw new Error('Usage: MOODLE_USER=... MOODLE_PASS=... node cdp-projectlab.mjs <page> <preview> <edit form> <output folder>');
}
const browser = process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'projectlab-cdp-'));
const child = spawn(browser, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--window-size=1280,1000', 'about:blank'], {stdio: 'ignore'});
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let socket;
let id = 0;
const waiting = new Map();
const problems = [];

const send = (method, params = {}) => new Promise((resolve, reject) => {
    waiting.set(++id, {resolve, reject});
    socket.send(JSON.stringify({id, method, params}));
});

const evaluate = async(expression) => {
    const {result, exceptionDetails} = await send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
    if (exceptionDetails) {
        throw new Error(exceptionDetails.exception?.description || exceptionDetails.text);
    }
    return result.value;
};

const waitFor = async(expression, what) => {
    for (let i = 0; i < 150; i++) {
        if (await evaluate(expression).catch(() => false)) {
            return;
        }
        await sleep(200);
    }
    throw new Error(`Timed out waiting for ${what}`);
};

const goto = async(address) => {
    await evaluate('window.projectlabold = true');
    await send('Page.navigate', {url: address});
    await waitFor('!window.projectlabold && document.readyState === "complete"', address);
};

const screenshot = async(name) => {
    const {data} = await send('Page.captureScreenshot', {format: 'png'});
    fs.writeFileSync(path.join(out, name), Buffer.from(data, 'base64'));
};

const check = (ok, what) => {
    if (!ok) {
        problems.push(`FAILED: ${what}`);
    }
    console.log(`${ok ? 'ok' : 'FAILED'}: ${what}`);
};

// The centre of the first element matching a selector, scrolled into view.
const centre = (selector, dx = 0.5, dy = 0.5) => evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    element.scrollIntoView({block: 'center', behavior: 'instant'});
    const r = element.getBoundingClientRect();
    return {x: r.left + r.width * ${dx}, y: r.top + r.height * ${dy}};
})()`);

let touch = false;
const tapAt = async({x, y}) => {
    if (touch) {
        await send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [{x, y}]});
        await send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
    } else {
        await send('Input.dispatchMouseEvent', {type: 'mousePressed', x, y, button: 'left', clickCount: 1});
        await send('Input.dispatchMouseEvent', {type: 'mouseReleased', x, y, button: 'left', clickCount: 1});
    }
    await sleep(300);
};
const tap = async(selector, dx, dy) => tapAt(await centre(selector, dx, dy));

const editor = '.filter-projectlab-editor';
const count = (selector) => evaluate(`document.querySelectorAll(${JSON.stringify(selector)}).length`);

// Add a class on an empty place of the canvas, join it to an existing one, then take both changes back.
const draw = async(device) => {
    const elements = `${editor} [data-element]`;
    const relations = `${editor} [data-relation]`;
    const before = [await count(elements), await count(relations)];
    await tap(`${editor} [data-add="class"]`);
    // Below the diagram, which starts at the top of the canvas.
    await tap(`${editor} [data-region="canvas"]`, 0.5, 0.92);
    check(await count(elements) === before[0] + 1, `${device}: a tap places a class`);
    await tap(`${editor} [data-connect="association"]`);
    await tap(`${editor} [data-element="member"] rect`, 0.5, 0.2);
    check(await count(relations) === before[1] + 1, `${device}: two taps join the new class and Member`);
    await tap(`${editor} [data-action="undo"]`);
    await tap(`${editor} [data-action="undo"]`);
    check(await count(elements) === before[0] && await count(relations) === before[1], `${device}: undo`);
};

const planeditor = '.filter-projectlab-planeditor';
const type = async(selector, value) => {
    await evaluate(`(() => {
        const input = document.querySelector(${JSON.stringify(selector)});
        input.value = ${JSON.stringify(String(value))};
        input.dispatchEvent(new Event('change', {bubbles: true}));
    })()`);
    await sleep(400);
};
const textOf = (selector) => evaluate(`document.querySelector(${JSON.stringify(selector)})?.textContent || ''`);

// Finish the previewed question and wait for its mark.
const finish = async(what) => {
    await evaluate(`window.projectlabold = true; document.querySelector('[name="finish"]').click()`);
    await waitFor('!window.projectlabold && document.readyState === "complete"', `the grading of ${what}`);
    await sleep(1500);
    check(await count('.que.projectlab.correct') === 1, `${what}: the right answer gets the full mark`);
};

const plans = async() => {
    const wbs = `.projectlab-embed:nth-of-type(8) ${planeditor}`;
    const plan = `.projectlab-embed:nth-of-type(9) ${planeditor}`;
    await goto(url);
    await waitFor(`document.querySelectorAll('${planeditor} tbody tr').length === 20`, 'the two plan editors');
    await centre(wbs, 0.5, 0);
    await screenshot('wbs.png');
    await tap(`${wbs} [data-action="addchild"][data-id="design"]`);
    check(await count(`${wbs} tbody tr`) === 14, 'wbs: a part is added');
    await tap(`${wbs} [data-action="undo"]`);
    check(await count(`${wbs} tbody tr`) === 13, 'wbs: undo');

    await centre(plan, 0.5, 0);
    check((await textOf(`${plan} [data-region="summary"]`)).includes('20 days'), 'schedule: the duration is 20 days');
    await screenshot('schedule.png');
    await type(`${plan} [data-key="C:duration"]`, 8);
    check((await textOf(`${plan} [data-region="summary"]`)).includes('A, B, C, E, F'), 'schedule: C becomes critical');
    await type(`${plan} [data-key="A:after"]`, 'F');
    check((await textOf(`${plan} [data-region="message"]`)) !== '' &&
        await evaluate(`document.querySelector('${plan} [data-key="A:after"]').value === ''`), 'schedule: a cycle is refused');
    await centre(`${plan} [data-region="gantt"]`);
    await screenshot('gantt.png');
    const bar = await centre(`${plan} [data-bar="G"] rect`, 0.3, 0.5);
    await send('Input.dispatchMouseEvent', {type: 'mousePressed', ...bar, button: 'left', clickCount: 1});
    await send('Input.dispatchMouseEvent', {type: 'mouseMoved', x: bar.x + 52, y: bar.y, button: 'left', buttons: 1});
    await send('Input.dispatchMouseEvent', {type: 'mouseReleased', x: bar.x + 52, y: bar.y, button: 'left', clickCount: 1});
    await sleep(500);
    check(await evaluate(`document.querySelector('${plan} [data-key="G:delay"]').value === '15'`),
        'schedule: dragging a bar delays the activity');
    await centre(`${plan} [data-region="network"]`);
    await screenshot('network.png');
    await centre(`${plan} [data-region="load"]`);
    await screenshot('load.png');

    await goto(wbsview);
    await waitFor(`!!document.querySelector('${planeditor} [data-action="importtext"]')`, 'the wbs question');
    await tap(`${planeditor} [data-action="import"]`);
    await evaluate(`document.querySelector('${planeditor} [data-region="text"]').value = JSON.stringify({
        schema: 'projectlab-plan-v1', kind: 'wbs', items: [{id: 'p', name: 'Library'},
        {id: 'a', name: 'Analysis', parent: 'p'}, {id: 'b', name: 'Planning', parent: 'p'}]})`);
    await tap(`${planeditor} [data-action="importtext"]`);
    await screenshot('wbs-question.png');
    await finish('wbs question');

    await goto(cpmview);
    await waitFor(`!!document.querySelector('${planeditor} [data-key="A:es"]')`, 'the cpm question');
    for (const [row, es, float, critical] of [['A', 0, 0, true], ['B', 2, 0, true], ['C', 2, 2, false]]) {
        await type(`[data-key="${row}:es"]`, es);
        await type(`[data-key="${row}:float"]`, float);
        if (critical) {
            await tap(`[data-key="${row}:critical"]`);
        }
    }
    await type('[data-key=":projectduration"]', 7);
    await screenshot('cpm-question.png');
    await finish('cpm question');
    await screenshot('cpm-review.png');

    await goto(ganttview);
    await waitFor(`!!document.querySelector('${planeditor} [data-key="B:duration"]')`, 'the schedule question');
    await type('[data-key="B:duration"]', 4);
    await screenshot('gantt-question.png');
    await finish('schedule question');
    await screenshot('gantt-review.png');

    await goto(ganttform);
    await waitFor(`document.querySelectorAll('${planeditor} tbody tr').length === 6`, 'the two schedules of the form');
    await centre('#qtype-projectlab-referencediagram', 0.5, 0);
    await screenshot('gantt-form.png');
    check(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'),
        'schedule form: the tables stay inside the page');
};

// The process exercises on the test page and their three questions.
const processes = async() => {
    const exercise = (n) => `.projectlab-embed:nth-of-type(${n}) .filter-projectlab-process`;
    const [order, sort, scrum, kanban, story] = [10, 11, 12, 13, 14].map(exercise);
    await goto(url);
    await waitFor(`document.querySelectorAll('.filter-projectlab-process .filter-projectlab-card').length > 20`,
        'the process exercises');
    await sleep(1000);

    await centre(order, 0.5, 0);
    const first = await textOf(`${order} li span`);
    await tap(`${order} li:first-child [data-action="down"]`);
    await sleep(500);
    check(await textOf(`${order} li:nth-child(2) span`) === first, 'cards: a card moves down');
    await tap(`${order} [data-action="check"]`);
    check(/\d+ (of|od) 6|\d+ \S+ 6/.test(await textOf(`${order} [data-region="report"]`)), 'cards: the order is checked');
    await screenshot('cards-order.png');

    await centre(sort, 0.5, 0);
    await type(`${sort} select`, 'Unit testing');
    check(await evaluate(`document.querySelector('${sort} select').value === 'Unit testing'`),
        'cards: a category is chosen');
    await screenshot('cards-sort.png');

    await centre(scrum, 0.5, 0);
    for (const item of ['US1', 'US6', 'US2', 'US5']) {
        await tap(`${scrum} [data-action="add"][data-id="${item}"]`);
        await sleep(400);
    }
    await tap(`${scrum} [data-action="runsprint"]`);
    await sleep(800);
    check(await count(`${scrum} .filter-projectlab-chart`) === 1, 'scrum: the burndown is drawn');
    check(await count(`${scrum} .projectlab-ok`) === 4, 'scrum: the goals of the first sprint are met');
    await centre(`${scrum} [data-action="runsprint"]`);
    await screenshot('scrum.png');

    await centre(kanban, 0.5, 0);
    for (let i = 0; i < 3; i++) {
        await tap(`${kanban} [data-action="week"]`);
        await sleep(400);
    }
    check(await count(`${kanban} .filter-projectlab-chart polygon`) === 5, 'kanban: the cumulative flow is drawn');
    await type(`${kanban} [data-field="wip"]`, 1);
    check(await evaluate(`document.querySelector('${kanban} [data-field="wip"]').value === '1'`),
        'kanban: a limit is changed');
    await screenshot('kanban.png');
    await centre(`${kanban} [data-region="flow"]`);
    await screenshot('kanban-flow.png');

    await centre(story, 0.5, 0);
    await evaluate(`(() => {
        const field = document.querySelector('${story} [data-field="story"]');
        field.value = 'Kao član želim da rezervišem knjigu kako bih je dobio.';
        field.dispatchEvent(new Event('input', {bubbles: true}));
    })()`);
    await sleep(500);
    check(await count(`${story} .projectlab-ok`) === 3, 'story: the three parts are found while typing');
    await screenshot('story.png');

    // Earned value, Pareto and control chart on the page.
    const [evm, pareto, chart] = [15, 16, 17].map(exercise);
    await centre(evm, 0.5, 0);
    check(await count(`${evm} svg.filter-projectlab-chart polyline`) === 3, 'evm: the S-curve has its three lines');
    const asked = [['cv', '-12000'], ['sv', '-7000'], ['cpi', '0.85'], ['spi', '0.907'], ['eac', '141176']];
    for (const [key, value] of asked) {
        await type(`${evm} [data-key="evm-${key}"]`, value);
    }
    await tap(`${evm} [data-action="check"]`);
    await sleep(500);
    check(await count(`${evm} .projectlab-ok`) === 5, 'evm: right values are all marked right');
    await type(`${evm} [data-key="evm-cpi"]`, '0.5');
    await tap(`${evm} [data-action="check"]`);
    await sleep(500);
    check(await count(`${evm} .projectlab-no`) === 1, 'evm: a wrong index is marked wrong');
    await screenshot('evm.png');
    await centre(pareto, 0.5, 0);
    check(await count(`${pareto} rect.projectlab-bar`) === 6 && await count(`${pareto} rect.projectlab-vital`) === 3,
        'pareto: six bars, three of them the vital few');
    await screenshot('pareto.png');
    await centre(chart, 0.5, 0);
    check(await count(`${chart} circle.projectlab-signal`) === 8 && await count(`${chart} .projectlab-no`) === 2,
        'control chart: a point outside the limits and a run of seven are signalled');
    await screenshot('control.png');

    // Risks, a Monte Carlo run, make or buy and a weighted matrix on the page.
    const [risk, carlo, makebuy, vendors] = [18, 19, 20, 21].map(exercise);
    await centre(risk, 0.5, 0);
    check(await count(`${risk} .filter-projectlab-matrix td[class*="projectlab-level"]`) === 25,
        'risk: the matrix has 25 cells');
    const scores = [12, 12, 4, 10, 6, 6];
    const levels = ['medium', 'medium', 'low', 'medium', 'medium', 'medium'];
    const values = [6000, 7500, 800, 6000, 1200, -3000];
    for (let i = 0; i < 6; i++) {
        await type(`${risk} [data-key="score-${i}"]`, scores[i]);
        await type(`${risk} [data-key="level-${i}"]`, levels[i]);
        await type(`${risk} [data-key="emv-${i}"]`, values[i]);
    }
    await type(`${risk} [data-key="ans-total"]`, '18500');
    await type(`${risk} [data-key="ans-top"]`, '2');
    await tap(`${risk} [data-action="check"]`);
    await sleep(500);
    check(await count(`${risk} .projectlab-ok`) === 5, 'risk: right values are all marked right');
    await type(`${risk} [data-key="score-0"]`, '1');
    await tap(`${risk} [data-action="check"]`);
    await sleep(500);
    check(await count(`${risk} .projectlab-no`) === 1, 'risk: a wrong score is marked wrong');
    await screenshot('risk.png');
    await centre(carlo, 0.5, 0);
    check(await count(`${carlo} svg.filter-projectlab-chart rect.projectlab-bar`) >= 15 &&
        await count(`${carlo} svg.filter-projectlab-chart .projectlab-limit`) === 1,
        'montecarlo: the histogram has its bars and the deadline');
    for (const [key, value] of [['chance', '45'], ['p80', '28'], ['p90', '30']]) {
        await type(`${carlo} [data-key="ans-${key}"]`, value);
    }
    await tap(`${carlo} [data-action="check"]`);
    await sleep(500);
    check(await count(`${carlo} .projectlab-ok`) === 3, 'montecarlo: the values read from the run are right');
    await screenshot('montecarlo.png');
    await centre(makebuy, 0.5, 0);
    for (const [key, value] of [['make', '40000'], ['buy', '38000'], ['best', 'buy'], ['breakeven', '431']]) {
        await type(`${makebuy} [data-key="ans-${key}"]`, value);
    }
    await tap(`${makebuy} [data-action="check"]`);
    await sleep(500);
    check(await count(`${makebuy} .projectlab-ok`) === 4, 'makebuy: right values are all marked right');
    await screenshot('makebuy.png');
    await centre(vendors, 0.5, 0);
    for (const [i, total] of [93, 94, 89].entries()) {
        await type(`${vendors} [data-key="totals-${i}"]`, total);
    }
    await type(`${vendors} [data-key="ans-best"]`, '2');
    await tap(`${vendors} [data-action="check"]`);
    await sleep(500);
    check(await count(`${vendors} .projectlab-ok`) === 2, 'vendors: the weighted scores and the best choice are right');
    await screenshot('vendors.png');

    // Stakeholders, change requests and a form on the page.
    const [people, change, form] = [22, 23, 24].map(exercise);
    await centre(people, 0.5, 0);
    const places = ['closely', 'satisfied', 'informed', 'closely', 'monitor', 'monitor', 'informed', 'satisfied'];
    for (const [i, place] of places.entries()) {
        await type(`${people} [data-key="quadrant-${i}"]`, place);
    }
    await type(`${people} [data-key="ans-closely"]`, '2');
    await type(`${people} [data-key="ans-top"]`, '1');
    await tap(`${people} [data-action="check"]`);
    await sleep(500);
    check(await count(`${people} .projectlab-ok`) === 3, 'stakeholders: the places, the count and the top are right');
    await type(`${people} [data-key="quadrant-0"]`, 'monitor');
    await tap(`${people} [data-action="check"]`);
    await sleep(500);
    check(await count(`${people} .projectlab-no`) === 1, 'stakeholders: a wrong place is marked wrong');
    await screenshot('stakeholders.png');
    await centre(change, 0.5, 0);
    for (const [i, route] of ['manager', 'board', 'board', 'manager'].entries()) {
        await type(`${change} [data-key="route-${i}"]`, route);
    }
    for (const [key, value] of [['newdays', '129'], ['newcost', '256200'], ['dayspct', '8'], ['boards', '2']]) {
        await type(`${change} [data-key="ans-${key}"]`, value);
    }
    await tap(`${change} [data-action="check"]`);
    await sleep(500);
    check(await count(`${change} .projectlab-ok`) === 5, 'change: the new baseline, the route and the board count are right');
    await type(`${change} [data-key="route-0"]`, 'board');
    await tap(`${change} [data-action="check"]`);
    await sleep(500);
    check(await count(`${change} .projectlab-no`) === 1, 'change: a wrong route is marked wrong');
    await screenshot('change.png');
    await centre(form, 0.5, 0);
    check(await count(`${form} textarea`) === 10 && await count(`${form} .projectlab-no`) === 11,
        'form: ten sections, none of the eleven checks is met at the start');
    const write = (n, text) => evaluate(`(() => {
        const field = document.querySelector('${form} [data-key="section-${n}"]');
        field.value = ${JSON.stringify(text)};
        field.dispatchEvent(new Event('input', {bubbles: true}));
    })()`);
    for (let n = 0; n < 10; n++) {
        await write(n, `${n === 0 ? 'The scope, the budget and the sponsor of the project are written here. ' : ''}` +
            'word '.repeat(12));
    }
    await sleep(500);
    check(await count(`${form} .projectlab-ok`) === 11, 'form: enough words and the required terms meet every check');
    await write(2, 'too short');
    await sleep(300);
    check(await count(`${form} .projectlab-no`) === 1, 'form: a short section is marked');
    await screenshot('form.png');

    await goto(cardsview);
    await waitFor(`document.querySelectorAll('.filter-projectlab-process select').length === 3`, 'the cards question');
    for (let i = 0; i < 3; i++) {
        const card = await textOf(`.filter-projectlab-process li:nth-child(${i + 1}) label`);
        await type(`[data-key="card-${i}"]`, card === 'Late changes' ? 'Stop' : 'Keep');
    }
    await screenshot('cards-question.png');
    await finish('cards question');

    await goto(scrumview);
    await waitFor(`!!document.querySelector('.filter-projectlab-process [data-action="add"]')`, 'the sprint question');
    for (const item of ['US1', 'US2']) {
        await tap(`.filter-projectlab-process [data-action="add"][data-id="${item}"]`);
        await sleep(400);
    }
    check(await count('.filter-projectlab-process [data-action="runsprint"]') === 0,
        'sprint question: no simulation to try with');
    await screenshot('scrum-question.png');
    await finish('sprint question');
    await screenshot('scrum-review.png');

    await goto(storyview);
    await waitFor(`!!document.querySelector('.filter-projectlab-process [data-field="story"]')`, 'the story question');
    await evaluate(`(() => {
        const values = {story: 'As a member I want to reserve a book so that it waits for me.',
            criteria: 'Given a book on loan\\nWhen I reserve it\\nThen I am queued'};
        Object.entries(values).forEach(([name, value]) => {
            const field = document.querySelector('.filter-projectlab-process [data-field="' + name + '"]');
            field.value = value;
            field.dispatchEvent(new Event('input', {bubbles: true}));
        });
    })()`);
    check(await count('.filter-projectlab-report') === 0, 'story question: no hints while writing');
    await finish('story question');
    await screenshot('story-review.png');

    await goto(scrumform);
    await waitFor(`!!document.querySelector('#qtype-projectlab-referencediagram [data-field="source"]')`,
        'the form of the sprint question');
    check((await evaluate(`document.querySelector('#qtype-projectlab-referencediagram [data-field="source"]').value`))
        .includes('solution US1 US2'), 'form: the sprint opens as text');
    await type('#qtype-projectlab-referencediagram [data-field="source"]',
        'days 5\ncapacity 12\nmember Ana 3\nitem US9 5 70 Fines\ngoal 70\nsolution US9');
    check(await evaluate(`document.querySelector('#id_referencediagram').value.includes('US9')`),
        'form: the text is written into the JSON field');
    await type('#qtype-projectlab-referencediagram [data-field="source"]', 'nonsense');
    check(await evaluate(`!document.querySelector('#qtype-projectlab-referencediagram [data-region="error"]').hidden`),
        'form: a line that cannot be read is refused');
    await centre('#qtype-projectlab-referencediagram', 0.5, 0);
    await screenshot('scrum-form.png');

    if (evmview) {
        await goto(evmview);
        await waitFor(`!!document.querySelector('.filter-projectlab-process [data-field="evm"]')`, 'the earned value question');
        check(!(await evaluate('document.body.innerHTML')).includes('"answer":{'), 'evm question: the solution is not sent');
        for (const [key, value] of [['cv', '-12000'], ['cpi', '0.769'], ['eac', '156000'], ['coststatus', 'over']]) {
            await type(`.filter-projectlab-process [data-key="evm-${key}"]`, value);
        }
        await screenshot('evm-question.png');
        await finish('evm question');
        await screenshot('evm-review.png');
    }

    if (riskview) {
        await goto(riskview);
        await waitFor(`!!document.querySelector('.filter-projectlab-process [data-field="ans"]')`, 'the risk question');
        check(!(await evaluate('document.body.innerHTML')).includes('"answer":{'), 'risk question: the solution is not sent');
        for (const [i, [score, value]] of [[12, 6000], [12, 7500], [4, 800]].entries()) {
            await type(`.filter-projectlab-process [data-key="score-${i}"]`, score);
            await type(`.filter-projectlab-process [data-key="emv-${i}"]`, value);
        }
        await type('.filter-projectlab-process [data-key="ans-top"]', '2');
        await screenshot('risk-question.png');
        await finish('risk question');
        await screenshot('risk-review.png');
    }

    if (peopleview) {
        await goto(peopleview);
        await waitFor(`!!document.querySelector('.filter-projectlab-process [data-field="ans"]')`, 'the stakeholders question');
        check(!(await evaluate('document.body.innerHTML')).includes('"answer":{'),
            'stakeholders question: the solution is not sent');
        for (const [i, place] of ['satisfied', 'informed', 'closely'].entries()) {
            await type(`.filter-projectlab-process [data-key="quadrant-${i}"]`, place);
        }
        await type('.filter-projectlab-process [data-key="ans-closely"]', '1');
        await type('.filter-projectlab-process [data-key="ans-top"]', '3');
        await screenshot('stakeholders-question.png');
        await finish('stakeholders question');
        check(/5 (of|od|од) 5|5 \S+ 5/.test(await evaluate('document.body.innerText')) ||
            (await evaluate('document.body.innerText')).includes('Correct values'), 'stakeholders question: the review is marked');
        await screenshot('stakeholders-review.png');
    }

    if (formview) {
        await goto(formview);
        await waitFor(`!!document.querySelector('.filter-projectlab-process [data-field="section"]')`, 'the form question');
        // The preview of the question bank tells the teacher the right answer; what the student gets is the diagram.
        const given = await evaluate(`document.querySelector('.qtype-projectlab-diagram').getAttribute('data-diagram')`);
        check(!given.includes('The library needs') && !given.includes('"terms"'), 'form question: the example is not sent');
        // The right answer: enough words in every section and the required term.
        for (const [n, text] of ['The library needs a web catalogue.', 'The scope is the catalogue and the loans.'].entries()) {
            await evaluate(`(() => {
                const field = document.querySelector('.filter-projectlab-process [data-key="section-${n}"]');
                field.value = ${JSON.stringify(text)};
                field.dispatchEvent(new Event('input', {bubbles: true}));
            })()`);
        }
        await sleep(500);
        await screenshot('form-question.png');
        await finish('form question');
        await screenshot('form-review.png');
    }
};

try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) {
        await sleep(200);
    }
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
    const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    socket = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
        socket.onopen = resolve;
        socket.onerror = reject;
    });
    socket.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.method === 'Runtime.exceptionThrown') {
            problems.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
        } else if (message.method === 'Runtime.consoleAPICalled' && message.params.type === 'error') {
            problems.push(message.params.args.map((a) => a.value || a.description).join(' '));
        }
        const request = waiting.get(message.id);
        if (request) {
            waiting.delete(message.id);
            if (message.error) {
                request.reject(new Error(message.error.message));
            } else {
                request.resolve(message.result);
            }
        }
    };
    await send('Runtime.enable');
    await send('Page.enable');
    fs.mkdirSync(out, {recursive: true});

    const root = new URL('/', url).href;
    await goto(`${root}login/index.php`);
    await waitFor('!!document.querySelector("#username")', 'the login form');
    await evaluate(`document.querySelector('#username').value = ${JSON.stringify(MOODLE_USER)};
        document.querySelector('#password').value = ${JSON.stringify(MOODLE_PASS)};
        window.projectlabold = true; document.querySelector('#loginbtn').click()`);
    await waitFor('!window.projectlabold && document.readyState === "complete"', 'the login');

    const ready = `!!document.querySelector("${editor} [data-element]")`;
    await goto(url);
    await waitFor(ready, 'the editor on the page');
    await waitFor('document.querySelectorAll("svg.filter-projectlab-diagram").length === 7', 'the seven diagrams');
    await screenshot('page.png');
    await centre('.projectlab-embed:nth-of-type(3)', 0.5, 0.5);
    await screenshot('usecase.png');
    await draw('mouse');
    await screenshot('editor.png');

    // The code of the class diagram.
    await tap(`${editor} [data-action="code"]`);
    check(await evaluate(`document.querySelector('${editor} [data-region="source"]').value.includes('class Member')`),
        'class: the code of the diagram');
    await tap(`${editor} [data-action="code"]`);

    // The other kinds: add an element, join two with a tap on each, undo.
    for (const [i, kind, type, relation, from, to] of [
        [4, 'sequence', 'lifeline', 'sync', 'member', 'desk'],
        [5, 'activity', 'action', 'flow', 'bring', 'check'],
        [6, 'component', 'component', 'dependency', 'web', 'database'],
        [7, 'deployment', 'artifact', 'association', 'browser', 'war'],
    ]) {
        const own = `.projectlab-embed:nth-of-type(${i}) ${editor}`;
        const before = [await count(`${own} [data-element]`), await count(`${own} [data-relation]`)];
        await centre(own);
        await screenshot(`${kind}.png`);
        await tap(`${own} [data-connect="${relation}"]`);
        await tap(`${own} [data-element="${from}"]`, 0.5, kind === 'sequence' ? 0.02 : 0.5);
        await tap(`${own} [data-element="${to}"]`, 0.5, kind === 'sequence' ? 0.02 : 0.5);
        check(await count(`${own} [data-relation]`) === before[1] + 1, `${kind}: two taps join two elements`);
        await screenshot(`${kind}-joined.png`);
        await tap(`${own} [data-action="undo"]`);
        await tap(`${own} [data-add="${type}"]`);
        await tap(`${own} [data-region="canvas"]`, 0.92, 0.92);
        check(await count(`${own} [data-element]`) === before[0] + 1, `${kind}: a tap places an element`);
        await tap(`${own} [data-action="undo"]`);
        check(await count(`${own} [data-relation]`) === before[1], `${kind}: undo`);
    }

    const cmid = new URL(url).searchParams.get('id');
    await goto(`${root}course/modedit.php?update=${cmid}`);
    await waitFor('!!window.tinymce?.get("id_page")?.getBody()?.querySelector("[data-projectlab]")', 'the editor');
    await evaluate(`(() => {
        const editor = window.tinymce.get('id_page');
        const embed = editor.getBody().querySelector('[data-projectlab]');
        editor.selection.select(embed);
        editor.dispatch('dblclick', {target: embed});
    })()`);
    await waitFor('!!document.querySelector(".tiny-projectlab-preview svg rect")', 'the dialog preview');
    console.log('Dialog: preview drawn');
    await sleep(500);
    await screenshot('dialog.png');

    await goto(preview);
    await waitFor(`!!document.querySelector('${editor} [data-action="importtext"]')`, 'the editor of the question');
    const reference = await evaluate(`JSON.stringify({schema: 'projectlab-uml-v1', kind: 'class', elements: [
        {id: 'book', type: 'class', name: 'Book', x: 0, y: 0, attrs: ['- isbn: String']},
        {id: 'copy', type: 'class', name: 'Copy', x: 320, y: 0}], relations: [
        {type: 'composition', from: 'book', to: 'copy', multFrom: '1', multTo: '1..*'}]})`);
    await tap(`${editor} [data-action="import"]`);
    await evaluate(`document.querySelector('${editor} [data-region="text"]').value = ${JSON.stringify(reference)}`);
    await tap(`${editor} [data-action="importtext"]`);
    check(await evaluate('document.querySelector("textarea[name$=answer]").value.includes("composition")'),
        'question: the diagram is written into the answer field');
    await screenshot('question.png');
    await evaluate(`window.projectlabold = true; document.querySelector('[name="finish"]').click()`);
    await waitFor('!window.projectlabold && document.readyState === "complete"', 'the grading');
    await waitFor('document.querySelectorAll("svg.filter-projectlab-diagram").length === 2', 'both diagrams of the review');
    check(await count('.que.projectlab.correct') === 1, 'question: the correct diagram gets the full mark');
    await screenshot('review.png');

    await goto(editform);
    await waitFor(`document.querySelectorAll("${editor}").length === 2`, 'the two editors of the form');
    check(await count(`#qtype-projectlab-referencediagram [data-element]`) === 2, 'form: the correct diagram opens');
    await centre('#qtype-projectlab-referencediagram', 0.5, 0.5);
    await screenshot('form.png');

    if (ganttform) {
        await plans();
    }
    if (scrumform) {
        await processes();
    }

    await send('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 2, mobile: true});
    await send('Emulation.setTouchEmulationEnabled', {enabled: true});
    touch = true;
    await goto(url);
    await waitFor(ready, 'the editor on the phone');
    check(await evaluate('document.documentElement.scrollWidth <= window.innerWidth'), 'phone: no sideways scrolling');
    check(await evaluate(`document.querySelector('.filter-projectlab-toolbar').offsetHeight <= 220`),
        'phone: the toolbar is four rows');
    await draw('touch');
    await centre('.filter-projectlab-toolbar');
    await screenshot('phone.png');
    if (ganttform) {
        await centre(`.projectlab-embed:nth-of-type(9) ${planeditor}`, 0.5, 0);
        await screenshot('phone-schedule.png');
    }

    console.log(problems.length ? `Browser errors:\n${problems.join('\n')}` : 'No browser errors');
    process.exitCode = problems.length ? 1 : 0;
} finally {
    // Close the browser through the protocol: its processes would otherwise stay and keep Node waiting.
    if (socket?.readyState === WebSocket.OPEN) {
        socket.send(JSON.stringify({id: ++id, method: 'Browser.close'}));
        socket.close();
    }
    child.kill();
}
