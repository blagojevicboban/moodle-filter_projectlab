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
 * Undo and redo by snapshots of the diagram JSON, after filter_logiclab/ui/history.
 *
 * @module     filter_projectlab/ui/history-lazy
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

const LIMIT = 100;

export class History {
    /**
     * @param {Object} model the initial diagram
     */
    constructor(model) {
        this.stack = [JSON.stringify(model)];
        this.index = 0;
    }

    /**
     * Record a new state; an unchanged state is ignored.
     *
     * @param {Object} model
     * @returns {boolean} true when recorded
     */
    push(model) {
        const snapshot = JSON.stringify(model);
        if (snapshot === this.stack[this.index]) {
            return false;
        }
        this.stack = this.stack.slice(0, this.index + 1);
        this.stack.push(snapshot);
        if (this.stack.length > LIMIT) {
            this.stack.shift();
        }
        this.index = this.stack.length - 1;
        return true;
    }

    /** @returns {boolean} */
    canUndo() {
        return this.index > 0;
    }

    /** @returns {boolean} */
    canRedo() {
        return this.index < this.stack.length - 1;
    }

    /** @returns {Object|null} the previous diagram */
    undo() {
        return this.canUndo() ? JSON.parse(this.stack[--this.index]) : null;
    }

    /** @returns {Object|null} the next diagram */
    redo() {
        return this.canRedo() ? JSON.parse(this.stack[++this.index]) : null;
    }
}
