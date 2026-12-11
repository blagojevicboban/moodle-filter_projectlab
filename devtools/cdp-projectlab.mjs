// Browser smoke test over the Chrome DevTools Protocol, without dependencies (Node 22+).
// Opens the test page of projectlabtest.php and the TinyMCE dialog on it, and saves a screenshot of each.
// Usage: MOODLE_USER=admin MOODLE_PASS=... node cdp-projectlab.mjs <page URL> <output folder>
// BROWSER names the Chrome or Edge executable (default: Edge on Windows).
import {spawn} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [url, out] = process.argv.slice(2);
const {MOODLE_USER, MOODLE_PASS} = process.env;
if (!url || !out || !MOODLE_USER || !MOODLE_PASS) {
    throw new Error('Usage: MOODLE_USER=... MOODLE_PASS=... node cdp-projectlab.mjs <page URL> <output folder>');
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
    await evaluate(`document.querySelector('#username').value = ${JSON.stringify(MOODLE_USER)};
        document.querySelector('#password').value = ${JSON.stringify(MOODLE_PASS)};
        window.projectlabold = true; document.querySelector('#loginbtn').click()`);
    await waitFor('!window.projectlabold && document.readyState === "complete"', 'the login');

    await goto(url);
    await waitFor('!!document.querySelector("svg.filter-projectlab-diagram rect")', 'the diagram');
    const boxes = await evaluate('document.querySelectorAll("svg.filter-projectlab-diagram rect").length');
    console.log(`Page: ${boxes} classes drawn`);
    await screenshot('page.png');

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
