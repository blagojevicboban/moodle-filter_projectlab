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
 * Privacy provider tests for filter_projectlab.
 *
 * @package    filter_projectlab
 * @category   test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

namespace filter_projectlab\privacy;

use core_privacy\local\metadata\collection;
use core_privacy\local\request\approved_contextlist;
use core_privacy\local\request\userlist;
use core_privacy\local\request\writer;
use core_privacy\tests\provider_testcase;

/**
 * Privacy provider tests for filter_projectlab.
 *
 * @package    filter_projectlab
 * @category   test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \filter_projectlab\privacy\provider
 */
final class provider_test extends provider_testcase {
    /**
     * Metadata describes all five plugin tables.
     */
    public function test_get_metadata(): void {
        $collection = new collection('filter_projectlab');
        $collection = provider::get_metadata($collection);
        $tables = array_map(static fn($item) => $item->get_name(), $collection->get_collection());
        $this->assertEqualsCanonicalizing([
            'filter_projectlab_team',
            'filter_projectlab_teamlog',
            'filter_projectlab_teamrole',
            'filter_projectlab_work',
            'filter_projectlab_live',
        ], $tables);
    }

    /**
     * Context discovery, export and deletion work for student work and team data.
     */
    public function test_export_and_delete_user_data(): void {
        global $DB;
        $this->resetAfterTest();

        $course = $this->getDataGenerator()->create_course();
        $context = \context_course::instance($course->id);
        $student = $this->getDataGenerator()->create_and_enrol($course, 'student');
        $now = time();

        $DB->insert_record('filter_projectlab_work', (object) [
            'contextid' => $context->id,
            'workkey' => 'ex1',
            'userid' => $student->id,
            'state' => '{"schema":"projectlab-uml-v1","kind":"class","elements":[],"relations":[]}',
            'timemodified' => $now,
        ]);
        $DB->insert_record('filter_projectlab_teamrole', (object) [
            'contextid' => $context->id,
            'workkey' => 'team1',
            'groupid' => 1,
            'userid' => $student->id,
            'role' => 'developer',
            'timemodified' => $now,
        ]);

        $contextlist = provider::get_contexts_for_userid($student->id);
        $this->assertContains((int) $context->id, array_map('intval', $contextlist->get_contextids()));

        $userlist = new userlist($context, 'filter_projectlab');
        provider::get_users_in_context($userlist);
        $this->assertContains((int) $student->id, array_map('intval', $userlist->get_userids()));

        $approved = new approved_contextlist($student, 'filter_projectlab', [$context->id]);
        provider::export_user_data($approved);
        $this->assertTrue(writer::with_context($context)->has_any_data());

        provider::delete_data_for_user($approved);
        $this->assertSame(0, $DB->count_records('filter_projectlab_work', ['userid' => $student->id]));
        $this->assertSame(0, $DB->count_records('filter_projectlab_teamrole', ['userid' => $student->id]));
    }
}
