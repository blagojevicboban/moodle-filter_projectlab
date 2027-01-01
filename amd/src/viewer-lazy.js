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
 * @module     filter_projectlab/viewer-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {getString, getStrings} from 'core/str';
import {TYPES} from './engine/uml/model-lazy';
import {isPlan, isProcess, parseAny} from './engine/parse-lazy';
import {createProcessEditor} from './ui/process/editor-lazy';
import {drawWbs, drawNetwork, drawGantt} from './ui/plan/draw-lazy';
import {getPreset} from './presets-lazy';
import {serbian, translatePreset} from './presets_sr-lazy';
import {drawDiagram} from './ui/diagram-lazy';
import {createEditor} from './ui/editor-lazy';
import {mount as mountTeam} from './team-lazy';
import {attach} from './classlive-lazy';
import {themeButton} from './theme-lazy';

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
    if (!model) {
        return {model: null, errors: ['preset'], preset: null};
    }
    const script = serbian(document.documentElement.lang);
    return {model: script ? translatePreset(model, script === 'cyrillic') : model, errors: [], preset};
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
 * An editor in an element that the class view and follow the teacher can read and replace: the editors have no way to
 * load another work, so the editor is made again in a fresh element (as the team project does).
 *
 * @param {HTMLElement} frame the workspace; the editor is its last child
 * @param {Object} model the exercise
 * @param {string} title accessible name
 * @returns {Promise<Object>} the adapter of filter_projectlab/classlive
 */
const mountEditable = async(frame, model, title) => {
    const listeners = [];
    let current = '';
    let holder = null;
    const build = async(start, state = null) => {
        const host = document.createElement('div');
        if (holder) {
            holder.replaceWith(host);
        } else {
            frame.appendChild(host);
        }
        holder = host;
        const editor = await createEditor(host, {model: start, label: title, onChange: (json) => {
            current = json;
            listeners.forEach((callback) => callback());
        }});
        if (state && isProcess(start)) {
            // The progress of a process exercise is not the exercise: put it back.
            editor.state = state;
            await editor.render();
        }
        current = isProcess(start) ? JSON.stringify(editor.state) : JSON.stringify(editor.getModel());
        return editor;
    };
    await build(model);
    const original = current;
    return {
        root: frame,
        editable: true,
        original,
        getState: () => current,
        setState: (json) => {
            const data = JSON.parse(json);
            return isProcess(model) ? build(model, data) : build(data);
        },
        onChange: (callback) => listeners.push(callback),
        mount: (element, json) => draw(element, JSON.parse(json), title),
    };
};

/**
 * Show one embed.
 *
 * @param {HTMLElement} element
 * @param {Object|null} team what the server says about the team projects of this page
 * @param {Object|null} work the class view and follow the teacher: contextid, share, view, broadcast, follow
 */
const show = async(element, team, work) => {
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
    const name = document.createElement('span');
    name.textContent = title;
    const words = await getStrings(['toggletheme', 'theme_light', 'theme_dark', 'theme_contrast'].map((key) => ({key, component})));
    heading.append(name, themeButton({root: frame, label: words[0], className: 'btn btn-outline-secondary btn-sm',
        names: {'vs': words[1], 'vs-dark': words[2], 'hc-black': words[3]}}));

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
        element.replaceChildren(frame);
        const adapter = await mountEditable(frame, model, title);
        addTutor(element, frame, adapter, title, model);
        if (work && work.contextid) {
            await attach({adapter, work});
        }
        return;
    } else {
        const host = document.createElement('div');
        await draw(host, model, title);
        frame.appendChild(host);
    }
    element.replaceChildren(frame);
};

let tutorConfig = null;

/**
 * Mount the optional Lab Tutor character (local_labtutor) beside an editable ProjectLab exercise.
 *
 * @param {HTMLElement} element
 * @param {HTMLElement} frame
 * @param {Object} adapter
 * @param {string} title
 * @param {Object} model
 */
const addTutor = async(element, frame, adapter, title, model) => {
    if (!tutorConfig || element.closest('.que') || !frame) {
        return;
    }
    const before = element.previousElementSibling;
    const prev = before && /^(P|H[1-6]|DIV)$/.test(before.tagName) && !before.querySelector('[data-projectlab]')
        ? before.textContent.trim().slice(0, 1200) : '';
    const task = [title || '', prev].filter(Boolean).join('\n').slice(0, 1500);
    try {
        const {mount: mountTutor} = await import('local_labtutor/avatar');
        await mountTutor(frame, {
            contextid: tutorConfig.contextid,
            kind: 'projectlab',
            name: tutorConfig.name,
            ai: tutorConfig.ai,
            openquiz: tutorConfig.openquiz || '',
            speech: Boolean(tutorConfig.speech),
            speechlang: tutorConfig.speechlang || '',
            lang: () => (model && model.kind) || 'UML / Project Management',
            getTask: () => task,
            getWork: () => {
                try {
                    return adapter && typeof adapter.getState === 'function' ? String(adapter.getState()).slice(0, 5000) : '';
                } catch (e) {
                    return '';
                }
            },
            getProblem: () => {
                const err = frame.querySelector('.alert-danger, .filter-projectlab-error, [role="alert"]');
                return err ? err.textContent.trim().slice(0, 1000) : '';
            },
            getOutcome: () => (frame.querySelector('.alert-danger, .filter-projectlab-error') ? 'error' : ''),
        });
    } catch (e) {
        // Optional companion plugin: without local_labtutor the exercise works as before.
    }
};

/**
 * Show every embed of the page that is not shown yet.
 *
 * @param {Object|null} team contextid, groups, userid, canwork, canview for the team projects of the page
 * @param {Object|null} work contextid, share, view, broadcast, follow for the class view and follow the teacher
 * @param {Object|null} [tutor] Lab Tutor config (local_labtutor), null when off
 */
export const init = (team = null, work = null, tutor = null) => {
    tutorConfig = tutor || null;
    document.querySelectorAll('[data-projectlab]:not([data-projectlab-ready])').forEach((element) => {
        show(element, team, work).catch(() => {
            element.removeAttribute('data-projectlab-ready');
        });
    });
};
