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
 * Download a diagram as a file: JSON, SVG or PNG. The pictures are drawn anew with their own style, so they look the
 * same in every theme, on a white background, and show the whole diagram.
 *
 * @module     filter_projectlab/ui/exporter-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {drawScene, markers, node} from './diagram-lazy';

const PAD = 24;
const SCALE = 2;
// Largest side of the PNG in pixels, below the canvas limit of phones.
const MAX_SIDE = 4096;
const STYLE = 'text{font:13px sans-serif;fill:#1b1f23}' +
    '.projectlab-box,.projectlab-hollow{fill:#fff;stroke:#1b1f23}.projectlab-filled{fill:#1b1f23;stroke:#1b1f23}' +
    '.projectlab-relation,.projectlab-figure,.projectlab-open{stroke:#1b1f23;stroke-width:1.2;fill:none}' +
    '.projectlab-boundary,.projectlab-frame{fill:none;stroke:#1b1f23}.projectlab-area{fill:none;stroke:none}' +
    '.projectlab-small{font-size:11px}.projectlab-grid{stroke:#d5d9de;fill:none}' +
    '.projectlab-link-line,.projectlab-float{stroke:#5a6270;fill:none}.projectlab-float{stroke-dasharray:3 2}' +
    '.projectlab-bar{fill:#8fb8de;stroke:#1b1f23}.projectlab-bar.projectlab-critical{fill:#e0776c}' +
    '.projectlab-box.projectlab-critical,.projectlab-open.projectlab-critical{stroke:#ca3120;stroke-width:2.5}' +
    '.projectlab-baseline{fill:#8a929e}';

/**
 * Save a blob as a file.
 *
 * @param {Blob} blob
 * @param {string} name
 */
export const download = (blob, name) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

/**
 * The diagram as a standalone SVG document.
 *
 * @param {Object} model a valid diagram
 * @returns {{text: string, width: number, height: number}}
 */
export const standaloneSvg = (model) => {
    const {defs, prefix} = markers();
    const svg = node('svg', {});
    svg.appendChild(node('style', {}, STYLE));
    svg.appendChild(defs);
    const background = node('rect', {x: -PAD, y: -PAD, fill: '#fff'});
    svg.appendChild(background);
    const geometry = drawScene(svg, model, prefix);
    const width = geometry.width + 2 * PAD;
    const height = geometry.height + 2 * PAD;
    background.setAttribute('width', width);
    background.setAttribute('height', height);
    svg.setAttribute('viewBox', `${-PAD} ${-PAD} ${width} ${height}`);
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    return {text: new XMLSerializer().serializeToString(svg), width, height};
};

/**
 * @param {Object} model
 * @param {string} name file name without extension
 */
export const downloadSvg = (model, name) => {
    download(new Blob([standaloneSvg(model).text], {type: 'image/svg+xml;charset=utf-8'}), `${name}.svg`);
};

/**
 * @param {Object} model
 * @param {string} name file name without extension
 * @returns {Promise<void>}
 */
export const downloadPng = (model, name) => {
    const {text, width, height} = standaloneSvg(model);
    return picture({text, width, height}, name);
};

// Draw an SVG document on a canvas and save it as PNG.
const picture = ({text, width, height}, name) => {
    const scale = Math.min(SCALE, MAX_SIDE / Math.max(width, height));
    return new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = Math.round(width * scale);
            canvas.height = Math.round(height * scale);
            canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
            canvas.toBlob((blob) => {
                if (blob) {
                    download(blob, `${name}.png`);
                    resolve();
                } else {
                    reject(new Error('png'));
                }
            }, 'image/png');
        };
        image.onerror = () => reject(new Error('png'));
        image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(text);
    });
};

// A drawing with its own width and height as a standalone SVG document on white.
const standalone = (svg) => {
    const width = Number(svg.getAttribute('width'));
    const height = Number(svg.getAttribute('height'));
    svg.removeAttribute('class');
    svg.insertBefore(node('rect', {width, height, fill: '#fff'}), svg.firstChild);
    svg.insertBefore(node('style', {}, STYLE), svg.firstChild);
    return {text: new XMLSerializer().serializeToString(svg), width, height};
};

/**
 * @param {SVGElement} svg a new drawing of a plan, changed by this
 * @param {string} name file name without extension
 */
export const downloadDrawing = (svg, name) => {
    download(new Blob([standalone(svg).text], {type: 'image/svg+xml;charset=utf-8'}), `${name}.svg`);
};

/**
 * @param {SVGElement} svg a new drawing of a plan, changed by this
 * @param {string} name file name without extension
 * @returns {Promise<void>}
 */
export const downloadDrawingPng = (svg, name) => picture(standalone(svg), name);

/**
 * @param {Object} model
 * @param {string} name file name without extension
 */
export const downloadJson = (model, name) => {
    download(new Blob([JSON.stringify(model, null, 2)], {type: 'application/json'}), `${name}.json`);
};
