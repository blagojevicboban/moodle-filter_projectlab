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
 * Reads the JSON text of any ProjectLab model: a UML diagram or a plan.
 *
 * @module     filter_projectlab/engine/parse-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

import {parseModel} from './uml/model-lazy';
import {parsePlan, SCHEMA as PLAN} from './plan/model-lazy';
import {parseProcess, CARDS, SCRUM, KANBAN, DOC, EVM, QUALITY, RISK, PROCURE, GOVERN} from './process/model-lazy';

const PROCESS = [CARDS, SCRUM, KANBAN, DOC, EVM, QUALITY, RISK, PROCURE, GOVERN];

/**
 * @param {Object|null} model
 * @returns {boolean} is it a plan (a work breakdown structure or a schedule)?
 */
export const isPlan = (model) => model?.schema === PLAN;

/**
 * @param {Object|null} model
 * @returns {boolean} is it a process exercise (cards, Scrum, Kanban, a user story or a form, earned value, quality, risks,
 *      procurement, stakeholders, change requests)?
 */
export const isProcess = (model) => PROCESS.includes(model?.schema);

/**
 * Parse and validate by the schema the text names.
 *
 * @param {string} raw
 * @returns {{model: Object|null, errors: string[]}}
 */
export const parseAny = (raw) => {
    let schema = null;
    try {
        schema = JSON.parse(raw)?.schema;
    } catch (e) {
        // The parser of diagrams reports it.
    }
    if (PROCESS.includes(schema)) {
        return parseProcess(raw);
    }
    return schema === PLAN ? parsePlan(raw) : parseModel(raw);
};
