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
 * CLI: make the course PLTEST for the browser tests of the class view, Follow the teacher, the colour theme and the team
 * project: two students (codelabstudent and codelabclass1) in the group "Team A", a third one (codelabclass2) in "Team B",
 * and two pages: one with an editable class diagram, one with the same diagram as a team project.
 * Usage, from the Moodle root: php public/filter/projectlab/devtools/mkbrowsertest.php
 * Prints the course module ids: classlive page, then team page.
 *
 * @package    filter_projectlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

define('CLI_SCRIPT', true);

require(__DIR__ . '/../../../config.php');
require_once($CFG->libdir . '/filterlib.php');
require_once($CFG->dirroot . '/course/modlib.php');
require_once($CFG->dirroot . '/group/lib.php');
require_once($CFG->dirroot . '/course/lib.php');

\core\session\manager::set_user(get_admin());
filter_set_global_state('projectlab', TEXTFILTER_ON);

$course = $DB->get_record('course', ['shortname' => 'PLTEST']);
if (!$course) {
    $course = create_course((object) ['fullname' => 'ProjectLab browser test', 'shortname' => 'PLTEST', 'category' => 1,
        'format' => 'topics', 'numsections' => 1]);
}
$plugin = enrol_get_plugin('manual');
$instance = $DB->get_record('enrol', ['courseid' => $course->id, 'enrol' => 'manual'], '*', MUST_EXIST);
$roleid = $DB->get_field('role', 'id', ['shortname' => 'student']);
$teams = ['Team A' => ['codelabstudent', 'codelabclass1'], 'Team B' => ['codelabclass2']];
foreach ($teams as $team => $usernames) {
    $group = $DB->get_record('groups', ['courseid' => $course->id, 'name' => $team]);
    $groupid = $group ? $group->id : groups_create_group((object) ['courseid' => $course->id, 'name' => $team]);
    foreach ($usernames as $username) {
        $user = $DB->get_record('user', ['username' => $username], '*', MUST_EXIST);
        if (!$DB->record_exists('user_enrolments', ['enrolid' => $instance->id, 'userid' => $user->id])) {
            $plugin->enrol_user($instance, $user->id, $roleid);
        }
        groups_add_member($groupid, $user->id);
    }
}

$embed = '<div data-projectlab="1" data-preset="uml-class-library" data-mode="edit"%s></div>';
$pages = [
    'projectlab classlive test' => sprintf($embed, ''),
    'projectlab team test' => sprintf($embed, ' data-team="browsertest"'),
];
foreach ($pages as $name => $html) {
    $page = $DB->get_record('page', ['course' => $course->id, 'name' => $name]);
    if ($page) {
        $DB->set_field('page', 'content', $html, ['id' => $page->id]);
        echo get_coursemodule_from_instance('page', $page->id, $course->id, false, MUST_EXIST)->id . "\n";
        continue;
    }
    $info = add_moduleinfo((object) ['modulename' => 'page', 'module' => $DB->get_field('modules', 'id', ['name' => 'page']),
        'course' => $course->id, 'section' => 0, 'visible' => 1, 'name' => $name,
        'introeditor' => ['text' => '', 'format' => FORMAT_HTML, 'itemid' => 0],
        'page' => ['text' => $html, 'format' => FORMAT_HTML, 'itemid' => 0], 'display' => 5, 'printintro' => 0,
        'printlastmodified' => 0, 'cmidnumber' => ''], $course);
    $DB->set_field('page', 'content', $html, ['id' => $info->instance]);
    echo $info->coursemodule . "\n";
}
purge_all_caches();
