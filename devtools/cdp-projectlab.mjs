// Browser smoke test over the Chrome DevTools Protocol, without dependencies (Node 22+).
// Opens the test page of projectlabtest.php, draws in its editor with the mouse, opens the TinyMCE dialog, answers and
// edits the sample question and repeats the editor on a phone with touch, with a screenshot of each.
// Usage: MOODLE_USER=admin MOODLE_PASS=... node cdp-projectlab.mjs <page> <preview> <edit form> <output folder>
//     [<wbs preview> <cpm preview> <schedule preview> <schedule edit form>]
// The URLs are the lines projectlabtest.php prints; with the last four the plans are tried too.
// BROWSER names the Chrome or Edge executable (default: Edge on Windows).
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [url, preview, editform, out, wbsview, cpmview, ganttview, ganttform] = process.argv.slice(2);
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
