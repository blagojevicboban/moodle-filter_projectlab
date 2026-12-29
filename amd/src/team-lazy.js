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
 * Team project: the students of a group work on one shared project, the teacher sees all groups and their history.
 *
 * A change is saved a moment after the last edit together with the revision it started from. When another member saved
 * first, the newer project is shown instead and the student is told. The page asks for news every few seconds and shows
 * the newer project at once when the student has nothing waiting to be saved.
 *
 * @module     filter_projectlab/team-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {call as fetchMany} from 'core/ajax';
import Templates from 'core/templates';
import {getString, getStrings} from 'core/str';

const component = 'filter_projectlab';
const ROLES = ['leader', 'analyst', 'developer', 'tester', 'designer', 'devops'];
const SAVE_DELAY = 1500;
const POLL_DELAY = 5000;
let counter = 0;

const request = (methodname, args) => fetchMany([{methodname: `filter_projectlab_team_${methodname}`, args}])[0];

const stamp = (time) => (time ? new Date(time * 1000).toLocaleString() : '');

const roleNames = async() => {
    const keys = ROLES.map((role) => `team_role_${role}`);
    const values = await getStrings(keys.map((key) => ({key, component})));
    return Object.fromEntries(ROLES.map((role, i) => [role, values[i]]));
};

/**
 * The members of a group as a list, each with the role taken.
 *
 * @param {HTMLElement} list
 * @param {Array} members
 * @param {Object} names role names
 */
const showMembers = (list, members, names) => {
    list.replaceChildren(...members.map((member) => {
        const item = document.createElement('li');
        item.textContent = member.role ? `${member.fullname} (${names[member.role] || member.role})` : member.fullname;
        return item;
    }));
};

/**
 * A student's team project in a frame.
 */
class Team {
    constructor(frame, settings, names) {
        this.frame = frame;
        this.settings = settings;
        this.names = names;
        this.groupid = settings.groups[0].id;
        this.rev = 0;
        this.model = settings.model;
        this.pending = null;
        this.saving = false;
        this.timer = null;
        this.poller = null;
    }

    async start() {
        const {groups} = this.settings;
        const roles = [{value: '', name: await getString('team_role_none', component)}]
            .concat(ROLES.map((value) => ({value, name: this.names[value]})));
        const {html, js} = await Templates.renderForPromise('filter_projectlab/team', {
            uniqid: `projectlab-team-${++counter}`,
            groups: groups.map((group, i) => ({id: group.id, name: group.name, selected: i === 0})),
            multiple: groups.length > 1,
            groupname: groups[0].name,
            roles,
        });
        await Templates.replaceNodeContents(this.frame, html, js);
        this.status = this.frame.querySelector('[data-region="status"]');
        this.members = this.frame.querySelector('[data-region="members"]');
        this.work = this.frame.querySelector('[data-region="work"]');
        this.roleSelect = this.frame.querySelector('[data-region="role"]');
        this.frame.addEventListener('change', (e) => this.onChange(e));
        await this.load();
        this.poller = window.setInterval(() => this.poll(), POLL_DELAY);
    }

    say(key, a) {
        getString(key, component, a).then((text) => {
            this.status.textContent = text;
            return text;
        }).catch(() => null);
    }

    args(extra = {}) {
        return {contextid: this.settings.contextid, workkey: this.settings.key, groupid: this.groupid, ...extra};
    }

    // Put the editor of the shared project on the page, in a fresh element, so no old listeners remain.
    async show(model) {
        this.model = model;
        const host = document.createElement('div');
        this.work.replaceChildren(host);
        await this.settings.createEditor(host, {
            model,
            label: this.settings.title,
            onChange: (json) => this.queue(json),
        });
    }

    showTeam(result) {
        showMembers(this.members, result.members, this.names);
        const mine = result.members.find((member) => member.userid === this.settings.userid);
        this.roleSelect.value = mine?.role || '';
    }

    // First load or after a refusal: take the server's project, else start from the exercise.
    async load(message = '') {
        const result = await request('get', this.args());
        this.rev = result.rev;
        this.showTeam(result);
        let model = this.settings.model;
        if (result.state) {
            try {
                model = JSON.parse(result.state);
            } catch (e) {
                model = this.settings.model;
            }
        }
        await this.show(model);
        if (message) {
            this.say(message);
        }
    }

    queue(json) {
        this.pending = json;
        window.clearTimeout(this.timer);
        this.timer = window.setTimeout(() => this.flush(), SAVE_DELAY);
        this.say('team_saving');
    }

    async flush() {
        if (this.saving || this.pending === null) {
            return;
        }
        const json = this.pending;
        this.pending = null;
        this.saving = true;
        try {
            const result = await request('save', this.args({state: json, baserev: this.rev}));
            if (result.saved) {
                this.rev = result.rev;
                this.say('team_saved');
            } else {
                // Somebody saved first: their project replaces what was on the screen, and edits made since are dropped.
                this.pending = null;
                this.saving = false;
                await this.load('team_conflict');
            }
        } catch (e) {
            this.pending = this.pending ?? json;
            this.say('team_error');
        } finally {
            this.saving = false;
        }
        if (this.pending !== null) {
            this.flush();
        }
    }

    async poll() {
        if (!this.frame.isConnected) {
            window.clearInterval(this.poller);
            return;
        }
        if (document.hidden || this.saving || this.pending !== null) {
            return;
        }
        try {
            const result = await request('get', this.args());
            this.showTeam(result);
            if (result.rev > this.rev && this.pending === null && !this.saving) {
                await this.load('team_updated');
            }
        } catch (e) {
            this.say('team_error');
        }
    }

    async onChange(e) {
        const region = e.target.dataset?.region;
        if (region === 'group') {
            this.groupid = Number(e.target.value);
            this.pending = null;
            await this.load();
        } else if (region === 'role') {
            try {
                const result = await request('set_role', this.args({role: e.target.value}));
                showMembers(this.members, result.members, this.names);
            } catch (err) {
                this.say('team_error');
            }
        }
    }
}

/**
 * The teacher's view: every group of the course with its members and last change, and the history of one group.
 */
class Overview {
    constructor(frame, settings, names) {
        this.frame = frame;
        this.settings = settings;
        this.names = names;
        this.teams = [];
        this.changes = [];
        this.history = null;
    }

    async start() {
        this.frame.addEventListener('click', (e) => this.onClick(e));
        await this.refresh();
    }

    async refresh() {
        const result = await request('overview', {contextid: this.settings.contextid, workkey: this.settings.key});
        this.teams = result.teams;
        this.changes = [];
        this.history = null;
        await this.render();
    }

    async render(shown = null) {
        const rolename = (role) => (role ? this.names[role] || role : '');
        const context = {
            teams: this.teams.map((team, index) => ({
                index,
                name: team.name,
                rev: team.rev,
                lastchange: stamp(team.timemodified),
                haswork: team.teamid > 0,
                members: team.members.map((member, i, all) => ({fullname: member.fullname,
                    rolename: rolename(member.role), last: i === all.length - 1})),
            })),
            hashistory: this.history !== null,
            history: this.history === null ? null : {
                title: this.history,
                changes: this.changes.map((change, index) => ({index, rev: change.rev, fullname: change.fullname,
                    rolename: rolename(change.role), time: stamp(change.timemodified)})),
            },
        };
        const {html, js} = await Templates.renderForPromise('filter_projectlab/team_overview', context);
        await Templates.replaceNodeContents(this.frame, html, js);
        if (shown) {
            const host = this.frame.querySelector('[data-region="shown"]');
            await this.settings.draw(host, shown.model, shown.title);
        }
    }

    parse(text) {
        try {
            return JSON.parse(text);
        } catch (e) {
            return null;
        }
    }

    async onClick(e) {
        const button = e.target.closest('[data-action]');
        if (!button) {
            return;
        }
        const index = Number(button.dataset.index);
        const action = button.dataset.action;
        if (action === 'refresh') {
            await this.refresh();
        } else if (action === 'open') {
            const model = this.parse(this.teams[index].state);
            await this.render(model ? {model, title: this.teams[index].name} : null);
        } else if (action === 'history') {
            const team = this.teams[index];
            const result = await request('history', {contextid: this.settings.contextid, teamid: team.teamid});
            this.changes = result.changes;
            this.history = team.name;
            await this.render();
        } else if (action === 'version') {
            const change = this.changes[index];
            const model = this.parse(change.state);
            await this.render(model ? {model, title: `${this.history}: ${change.rev}`} : null);
        }
    }
}

/**
 * Put the team project into a frame.
 *
 * @param {HTMLElement} frame the element the editor goes into, emptied
 * @param {Object} settings contextid, key (which exercise), groups [{id, name}], userid, canwork, canview, model (the
 *      exercise as the teacher wrote it), title, createEditor and draw (from the viewer)
 * @returns {Promise<void>}
 */
export const mount = async(frame, settings) => {
    const names = await roleNames();
    const parts = [];
    if (settings.canwork && settings.groups.length) {
        const own = document.createElement('div');
        parts.push(own);
        frame.replaceChildren(own);
        await new Team(own, settings, names).start();
    }
    if (settings.canview) {
        const overview = document.createElement('div');
        frame.appendChild(overview);
        await new Overview(overview, settings, names).start();
    } else if (!parts.length) {
        const p = document.createElement('p');
        p.className = 'filter-projectlab-error';
        p.textContent = await getString('team_nogroup', component);
        frame.replaceChildren(p);
    }
};
