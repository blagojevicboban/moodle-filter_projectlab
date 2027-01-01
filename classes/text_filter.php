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

/**
 * ProjectLab filter.
 *
 * @package    filter_projectlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

namespace filter_projectlab;

/**
 * Turns embedded ProjectLab diagrams (data-projectlab) into drawings.
 *
 * @package    filter_projectlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class text_filter extends \core_filters\text_filter {
    /** @var \WeakMap|null The pages that already start the viewer. */
    private static ?\WeakMap $queued = null;

    /**
     * Load the ProjectLab viewer AMD module when the text contains an embedded diagram.
     *
     * @param string $text
     * @param array $options
     * @return string
     */
    public function filter($text, array $options = []) {
        global $PAGE;
        if (!is_string($text) || strpos($text, 'data-projectlab') === false) {
            return $text;
        }
        if (self::$queued === null) {
            self::$queued = new \WeakMap();
        }
        if (!isset(self::$queued[$PAGE])) {
            $tutor = class_exists('\\local_labtutor\\local\\tutor') ? \local_labtutor\local\tutor::config($PAGE->context) : null;
            $PAGE->requires->js_call_amd(
                'filter_projectlab/viewer',
                'init',
                [$this->team_settings(), $this->work_settings(), $tutor]
            );
            self::$queued[$PAGE] = true;
        }
        return $text;
    }

    /**
     * What the class view and follow the teacher need: the students keep their copies, the teachers see the class and
     * broadcast. It is added to the page, not to the filtered text, so it is not cached for other users.
     *
     * @return array
     */
    protected function work_settings(): array {
        $work = ['contextid' => (int) $this->context->id, 'share' => false, 'view' => false, 'broadcast' => false,
            'follow' => false];
        if (isloggedin() && !isguestuser() && $this->context->get_course_context(false)) {
            $work['share'] = has_capability('filter/projectlab:sharework', $this->context);
            $work['view'] = has_capability('filter/projectlab:viewclasswork', $this->context);
            $work['broadcast'] = has_capability('filter/projectlab:broadcast', $this->context);
            $work['follow'] = !$work['broadcast'];
        }
        return $work;
    }

    /**
     * What the viewer needs for team projects: the groups of the user and what the user may do. Null when the user is not
     * logged in or the text is outside a course. The viewer is started once for all the texts of a page, so this does not
     * depend on the text. It is added to the page, not to the filtered text, so it is not cached for other users.
     *
     * @return array|null
     */
    protected function team_settings(): ?array {
        global $USER;
        if (!isloggedin() || isguestuser()) {
            return null;
        }
        $coursecontext = $this->context->get_course_context(false);
        if (!$coursecontext) {
            return null;
        }
        $canwork = has_capability('filter/projectlab:teamwork', $this->context);
        $canview = has_capability('filter/projectlab:viewteams', $this->context);
        $groups = [];
        if ($canwork) {
            foreach (groups_get_all_groups($coursecontext->instanceid, $USER->id) as $group) {
                $groups[] = ['id' => (int) $group->id, 'name' => format_string(
                    $group->name,
                    true,
                    ['context' => $coursecontext]
                )];
            }
        }
        return [
            'contextid' => (int) $this->context->id,
            'userid' => (int) $USER->id,
            'canwork' => $canwork,
            'canview' => $canview,
            'groups' => $groups,
        ];
    }
}
