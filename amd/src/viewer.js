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
 * Viewer of ProjectLab embeds: finds them and shows their diagram, read only.
 *
 * Version 0.1 draws class diagrams; a valid diagram of another kind says that its drawing comes later.
 *
 * @module     filter_projectlab/viewer
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {getString, getStrings} from 'core/str';
import {parseModel, TYPES} from './engine/uml/model';
import {getPreset} from './presets';
import {drawDiagram} from './ui/diagram';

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
        return {...parseModel(raw), preset: null};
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

const relationNames = async() => {
    const keys = TYPES.class.relations;
    const values = await getStrings(keys.map((type) => ({key: `relation_${type}`, component})));
    return Object.fromEntries(keys.map((type, i) => [type, values[i]]));
};

/**
 * Show one embed.
 *
 * @param {HTMLElement} element
 */
const show = async(element) => {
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
    } else if (model.kind === 'class') {
        frame.appendChild(drawDiagram(model, {label: title, types: await relationNames()}));
    } else {
        frame.appendChild(paragraph(await getString('notyet', component), 'filter-projectlab-notice'));
    }
    element.replaceChildren(frame);
};

/**
 * Show every embed of the page that is not shown yet.
 */
export const init = () => {
    document.querySelectorAll('[data-projectlab]:not([data-projectlab-ready])').forEach((element) => {
        show(element).catch(() => {
            element.removeAttribute('data-projectlab-ready');
        });
    });
};
