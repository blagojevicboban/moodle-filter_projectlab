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
 * Browser test of the team project and the colour theme (ProjectLab), with three browsers: two students of the group
 * "Team A" and the teacher (admin). Pages are made by mkbrowsertest.php in the Moodle root.
 * Usage: PAGE=<cmid of the team page> node moodle-filter_projectlab/devtools/cdp-team.mjs
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import {BASE, launch, login, sleep} from '../../devtools/demo-video/cdp.mjs';

const PAGE = process.env.PAGE;
let failures = 0;
const check = (name, ok, detail = '') => {
    failures += ok ? 0 : 1;
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail !== '' ? ': ' + detail : ''}`);
};
const count = (b) => b.eval('document.querySelectorAll("[data-region=work] svg g[role=button]").length');
const status = (b) => b.eval('document.querySelector("[data-region=status]")?.textContent.trim()');
const student = async(username) => {
    const b = await launch();
    await b.goto(`${BASE}/login/index.php`, '!!document.querySelector("#username")');
    await b.eval(`document.querySelector("#username").value=${JSON.stringify(username)};document.querySelector("#password").value="Demo-2026";document.querySelector("#loginbtn").click();true`);
    await sleep(2500);
    await b.goto(`${BASE}/mod/page/view.php?id=${PAGE}&lang=en`, '!!document.querySelector("[data-region=work] svg g[role=button]")');
    await sleep(500);
    return b;
};
const a = await student('codelabstudent');
const b = await student('codelabclass1');
const t = await launch();
try {
    await login(t);
    check('the student has a group and a role choice', await a.eval('!!document.querySelector("[data-region=role]")'));
    const before = await count(a);
    check('both students see the same project at the start', before === await count(b), `${before} / ${await count(b)}`);
    await a.eval('document.querySelector("[data-region=work] [data-add=class]").click();true');
    await sleep(500);
    check('A changed the project', await count(a) === before + 1);
    await a.waitFor('/saved/i.test(document.querySelector("[data-region=status]")?.textContent)', 20000);
    check('A sees that the change was saved', true, await status(a));
    await b.waitFor(`document.querySelectorAll("[data-region=work] svg g[role=button]").length === ${before + 1}`, 30000);
    check('B receives the change of A', true, await status(b));
    // The students take roles; both are listed.
    await b.eval('(() => { const s = document.querySelector("[data-region=role]"); s.value = s.options[1].value; s.dispatchEvent(new Event("change", {bubbles: true})); })()');
    await sleep(1500);
    check('the members and roles are listed', (await b.eval('document.querySelectorAll("[data-region=members] li").length')) >= 2,
        await b.eval('document.querySelector("[data-region=members]").textContent.replace(/\\s+/g, " ")'));
    // A conflict: both change before the next poll; the one that saves second gets the newer project.
    await a.eval('document.querySelector("[data-region=work] [data-add=class]").click();true');
    await b.eval('document.querySelector("[data-region=work] [data-add=class]").click();true');
    await sleep(9000);
    const [ca, cb] = [await count(a), await count(b)];
    check('after a conflict both show the same project', ca === cb, `${ca} / ${cb}`);
    // The teacher sees the groups, the project of one and its history.
    await t.goto(`${BASE}/mod/page/view.php?id=${PAGE}&lang=en`, '!!document.querySelector(".filter-projectlab-team-overview")');
    const table = await t.eval('document.querySelector(".filter-projectlab-team-overview table").textContent.replace(/\\s+/g, " ")');
    check('the teacher sees Team A with its members', /Team A/.test(table) && /Student/.test(table), table.slice(0, 160));
    await t.eval('document.querySelector(".filter-projectlab-team-overview [data-action=open]").click();true');
    await t.waitFor('!!document.querySelector("[data-region=shown] svg")', 20000);
    check('the teacher opens the project of the team', true);
    await t.eval('document.querySelector(".filter-projectlab-team-overview [data-action=history]").click();true');
    await t.waitFor('document.querySelectorAll("[data-action=version]").length >= 2', 20000);
    check('the teacher sees the history', true);
    // The colour theme.
    const theme = (x) => x.eval('document.querySelector(".filter-projectlab-workspace").dataset.labtheme');
    const first = await theme(a);
    await a.eval('document.querySelector(".filter-projectlab-workspace [data-action=theme]").click();true');
    const second = await theme(a);
    check('the theme button changes the theme', first !== second, `${first} -> ${second}`);
    check('the choice is kept', await a.eval('localStorage.getItem("codelab_theme")') === second);
    await a.eval('document.querySelector(".filter-projectlab-workspace [data-action=theme]").click();document.querySelector(".filter-projectlab-workspace [data-action=theme]").click();true');
    check('three clicks come round to the first theme', await theme(a) === first);
    await a.eval('localStorage.removeItem("codelab_theme");true');
} finally {
    await a.close?.();
    await b.close?.();
    await t.close?.();
}
console.log(failures ? `${failures} FAILED` : 'ALL PASSED');
process.exit(failures ? 1 : 0);
