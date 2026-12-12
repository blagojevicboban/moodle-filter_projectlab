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
 * Viewer of ProjectLab embeds: finds them and shows their diagram, read only, or in the editor when the embed has
 * data-mode="edit".
 *
 * Every kind of UML diagram, both kinds of plan and the process exercises are shown.
 *
 * @module     filter_projectlab/viewer
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {getString, getStrings} from 'core/str';
import {TYPES} from './engine/uml/model';
import {isPlan, isProcess, parseAny} from './engine/parse';
import {createProcessEditor} from './ui/process/editor';
import {drawWbs, drawNetwork, drawGantt} from './ui/plan/draw';
import {getPreset} from './presets';
import {drawDiagram} from './ui/diagram';
import {createEditor} from './ui/editor';
import {mount as mountTeam} from './team';

const component = 'filter_projectlab';

/**
 * The diagram of an embed: data-config, or a ready one named by data-preset.
 *
 * @param {HTMLElement} element
 * @returns {{model: Object|null, errors: string[], preset: string|null}}
 */
const readEmbed = (element) => {
    const raw = element.getAttribute('data-config');
    if (raw !== null) {
        return {...parseAny(raw), preset: null};
    }
    const preset = element.getAttribute('data-preset') || '';
    const model = getPreset(preset);
    return model ? {model, errors: [], preset} : {model: null, errors: ['preset'], preset: null};
};

const paragraph = (text, className) => {
    const p = document.createElement('p');
    p.className = className;
    p.textContent = text;
    return p;
};

const typeNames = async(kind) => {
    const keys = TYPES[kind].elements.map((type) => `type_${type}`)
        .concat(TYPES[kind].relations.map((type) => `relation_${type}`));
    const values = await getStrings(keys.map((key) => ({key, component})));
    return Object.fromEntries(keys.map((key, i) => [key, values[i]]));
};

/**
 * Draw a diagram, read only, as an embed does.
 *
 * @param {HTMLElement} host emptied and filled
 * @param {Object} model a valid diagram
 * @param {string} label accessible name
 * @returns {Promise<void>}
 */
export const draw = async(host, model, label) => {
    if (isProcess(model)) {
        await createProcessEditor(host, {model, label, task: {type: 'view'}});
        return;
    }
    if (isPlan(model)) {
        let drawings = [];
        if (model.kind === 'wbs' && model.items.length) {
            drawings = [drawWbs(model, label)];
        } else if (model.kind === 'schedule' && model.activities.length) {
            drawings = [drawGantt(model, label), drawNetwork(model, label)];
        }
        host.replaceChildren(...drawings.map((drawing) => {
            const scroll = document.createElement('div');
            scroll.className = 'filter-projectlab-scroll';
            scroll.appendChild(drawing);
            return scroll;
        }));
        return;
    }
    const names = await typeNames(model.kind);
    host.replaceChildren(drawDiagram(model, {label, names}));
};

/**
 * Show one embed.
 *
 * @param {HTMLElement} element
 * @param {Object|null} team what the server says about the team projects of this page
 */
const show = async(element, team) => {
    element.setAttribute('data-projectlab-ready', '1');
    const {model, errors, preset} = readEmbed(element);
    const frame = document.createElement('div');
    frame.className = 'filter-projectlab-workspace';
    const heading = document.createElement('div');
    heading.className = 'filter-projectlab-title';
    frame.appendChild(heading);

    let title = element.getAttribute('data-title') || model?.meta?.title || '';
    if (!title) {
        title = await getString(preset ? `preset_${preset.replace(/-/g, '_')}` : 'pluginname', component);
    }
    heading.textContent = title;

    if (!model) {
        frame.appendChild(paragraph(await getString('error_config', component, errors.join(', ')),
            'filter-projectlab-error'));
    } else if (element.hasAttribute('data-team') && team && element.getAttribute('data-mode') === 'edit'
            && !isProcess(model)) {
        // A team project: the group works on one shared copy of the exercise.
        const host = document.createElement('div');
        frame.appendChild(host);
        element.replaceChildren(frame);
        const key = (element.getAttribute('data-team').replace(/[^A-Za-z0-9_-]/g, '_') || preset || 'team').slice(0, 64);
        await mountTeam(host, {...team, key, model, title, createEditor, draw});
        return;
    } else if (element.getAttribute('data-mode') === 'edit') {
        const host = document.createElement('div');
        frame.appendChild(host);
        element.replaceChildren(frame);
        await createEditor(host, {model, label: title});
        return;
    } else {
        const host = document.createElement('div');
        await draw(host, model, title);
        frame.appendChild(host);
    }
    element.replaceChildren(frame);
};

/**
 * Show every embed of the page that is not shown yet.
 *
 * @param {Object|null} team contextid, groups, userid, canwork, canview for the team projects of the page
 */
export const init = (team = null) => {
    document.querySelectorAll('[data-projectlab]:not([data-projectlab-ready])').forEach((element) => {
        show(element, team).catch(() => {
            element.removeAttribute('data-projectlab-ready');
        });
    });
};
