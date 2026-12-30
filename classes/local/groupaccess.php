<?php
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

namespace filter_projectlab\local;

/**
 * Which groups of the course a user may see from the page of an exercise.
 *
 * @package    filter_projectlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class groupaccess {
    /**
     * Whether the user may see only their own groups: the course or the activity has separate groups and the user may
     * not access all groups.
     *
     * @param \context $context the context of the page with the exercise
     * @return bool
     */
    public static function own_groups_only(\context $context): bool {
        $coursecontext = $context->get_course_context(false);
        if (!$coursecontext || has_capability('moodle/site:accessallgroups', $context)) {
            return false;
        }
        if (groups_get_course_groupmode(get_course($coursecontext->instanceid)) == SEPARATEGROUPS) {
            return true;
        }
        $cm = $context->contextlevel === CONTEXT_MODULE ? get_coursemodule_from_id('', $context->instanceid) : null;
        return $cm && plugin_supports('mod', $cm->modname, FEATURE_GROUPS, false)
            && groups_get_activity_groupmode($cm) == SEPARATEGROUPS;
    }
}
