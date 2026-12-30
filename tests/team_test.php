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

namespace filter_projectlab;

use filter_projectlab\external\team;

/**
 * Tests of the team project web services.
 *
 * @package    filter_projectlab
 * @category   test
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 * @covers     \filter_projectlab\external\team
 */
final class team_test extends \advanced_testcase {
    /** A valid project. */
    const STATE = '{"schema":"projectlab-plan-v1","kind":"wbs","items":[]}';

    /**
     * A course with a teacher, two groups and a student in each.
     *
     * @return array
     */
    protected function setup_course(): array {
        $this->resetAfterTest();
        $gen = $this->getDataGenerator();
        $course = $gen->create_course();
        $teacher = $gen->create_and_enrol($course, 'editingteacher');
        $one = $gen->create_and_enrol($course, 'student');
        $two = $gen->create_and_enrol($course, 'student');
        $other = $gen->create_and_enrol($course, 'student');
        $g1 = $gen->create_group(['courseid' => $course->id]);
        $g2 = $gen->create_group(['courseid' => $course->id]);
        $gen->create_group_member(['groupid' => $g1->id, 'userid' => $one->id]);
        $gen->create_group_member(['groupid' => $g1->id, 'userid' => $two->id]);
        $gen->create_group_member(['groupid' => $g2->id, 'userid' => $other->id]);
        return [\context_course::instance($course->id), $teacher, $one, $two, $other, $g1, $g2];
    }

    /**
     * Two members share one project; a save from an old revision is refused and nothing is lost.
     */
    public function test_shared_state_and_conflict(): void {
        [$context, , $one, $two, , $g1] = $this->setup_course();
        $this->setUser($one);
        $first = team::save($context->id, 'ex1', $g1->id, self::STATE, 0);
        $this->assertTrue($first['saved']);
        $this->assertSame(1, $first['rev']);
        $this->setUser($two);
        $seen = team::get($context->id, 'ex1', $g1->id);
        $this->assertSame(self::STATE, $seen['state']);
        $this->assertCount(2, $seen['members']);
        $newer = str_replace('[]', '[{"id":"a"}]', self::STATE);
        $this->assertTrue(team::save($context->id, 'ex1', $g1->id, $newer, 1)['saved']);
        $this->setUser($one);
        $stale = team::save($context->id, 'ex1', $g1->id, self::STATE, 1);
        $this->assertFalse($stale['saved']);
        $this->assertSame(2, $stale['rev']);
        $this->assertSame($newer, $stale['state']);
        $this->assertSame($newer, team::get($context->id, 'ex1', $g1->id)['state']);
    }

    /**
     * A student cannot work in or read the project of another group.
     */
    public function test_other_group_refused(): void {
        [$context, , $one, , , , $g2] = $this->setup_course();
        $this->setUser($one);
        $this->expectException(\moodle_exception::class);
        team::save($context->id, 'ex1', $g2->id, self::STATE, 0);
    }

    /**
     * A student cannot read another group's project.
     */
    public function test_other_group_not_readable(): void {
        [$context, , $one, , , , $g2] = $this->setup_course();
        $this->setUser($one);
        $this->expectException(\required_capability_exception::class);
        team::get($context->id, 'ex1', $g2->id);
    }

    /**
     * Roles are kept per member and written into the history; the teacher sees all groups and the history.
     */
    public function test_roles_history_and_overview(): void {
        [$context, $teacher, $one, , , $g1] = $this->setup_course();
        $this->setUser($one);
        $members = team::set_role($context->id, 'ex1', $g1->id, 'leader')['members'];
        $roles = array_column($members, 'role', 'userid');
        $this->assertSame('leader', $roles[$one->id]);
        team::save($context->id, 'ex1', $g1->id, self::STATE, 0);
        $this->setUser($teacher);
        $overview = team::overview($context->id, 'ex1')['teams'];
        $this->assertCount(2, $overview);
        $withwork = array_values(array_filter($overview, fn($t) => $t['teamid'] > 0));
        $this->assertCount(1, $withwork);
        $history = team::history($context->id, $withwork[0]['teamid'])['changes'];
        $this->assertCount(1, $history);
        $this->assertSame('leader', $history[0]['role']);
    }

    /**
     * Separate groups of the course: a non-editing teacher reads only the projects of their own groups.
     */
    public function test_separate_groups_of_course(): void {
        global $DB;
        [$context, $editing, $one, , $other, $g1, $g2] = $this->setup_course();
        $DB->set_field('course', 'groupmode', SEPARATEGROUPS, ['id' => $context->instanceid]);
        rebuild_course_cache($context->instanceid);
        $this->check_separate_groups($context, get_course($context->instanceid), $editing, $one, $other, $g1, $g2);
    }

    /**
     * The same with separate groups only in the activity that shows the exercise.
     */
    public function test_separate_groups_of_activity(): void {
        [$context, $editing, $one, , $other, $g1, $g2] = $this->setup_course();
        $course = get_course($context->instanceid);
        $forum = $this->getDataGenerator()->create_module('forum', ['course' => $course->id], ['groupmode' => SEPARATEGROUPS]);
        $this->check_separate_groups(
            \context_module::instance($forum->cmid),
            $course,
            $editing,
            $one,
            $other,
            $g1,
            $g2
        );
    }

    /**
     * Without separate groups a non-editing teacher still reads the projects of all groups.
     */
    public function test_no_separate_groups(): void {
        [$context, , , , $other, , $g2] = $this->setup_course();
        $teacher = $this->getDataGenerator()->create_and_enrol(get_course($context->instanceid), 'teacher');
        $this->setUser($other);
        team::save($context->id, 'ex1', $g2->id, self::STATE, 0);
        $this->setUser($teacher);
        $this->assertSame(self::STATE, team::get($context->id, 'ex1', $g2->id)['state']);
        $this->assertCount(2, team::overview($context->id, 'ex1')['teams']);
    }

    /**
     * Both groups save a project; a non-editing teacher of the first group must not reach the second one.
     *
     * @param \context $context the page with the exercise
     * @param \stdClass $course
     * @param \stdClass $editing the editing teacher, who may access all groups
     * @param \stdClass $one member of the first group
     * @param \stdClass $other member of the second group
     * @param \stdClass $g1
     * @param \stdClass $g2
     */
    protected function check_separate_groups(
        \context $context,
        \stdClass $course,
        \stdClass $editing,
        \stdClass $one,
        \stdClass $other,
        \stdClass $g1,
        \stdClass $g2
    ): void {
        global $DB;
        $teacher = $this->getDataGenerator()->create_and_enrol($course, 'teacher');
        $this->getDataGenerator()->create_group_member(['groupid' => $g1->id, 'userid' => $teacher->id]);
        $this->setUser($one);
        team::save($context->id, 'ex1', $g1->id, self::STATE, 0);
        $this->setUser($other);
        team::save($context->id, 'ex1', $g2->id, self::STATE, 0);
        $foreign = (int) $DB->get_field('filter_projectlab_team', 'id', ['groupid' => $g2->id], MUST_EXIST);

        $this->setUser($teacher);
        $this->assertSame(self::STATE, team::get($context->id, 'ex1', $g1->id)['state']);
        $this->assertSame([(int) $g1->id], array_column(team::overview($context->id, 'ex1')['teams'], 'groupid'));
        $calls = [
            fn() => team::get($context->id, 'ex1', $g2->id),
            fn() => team::history($context->id, $foreign),
        ];
        foreach ($calls as $call) {
            try {
                $call();
                $this->fail('The project of another group was readable');
            } catch (\required_capability_exception $e) {
                $this->assertSame('nopermissions', $e->errorcode);
            }
        }

        $this->setUser($editing);
        $this->assertSame(self::STATE, team::get($context->id, 'ex1', $g2->id)['state']);
        $this->assertCount(1, team::history($context->id, $foreign)['changes']);
    }

    /**
     * An unknown role and a broken state are rejected.
     */
    public function test_invalid_input(): void {
        [$context, , $one, , , $g1] = $this->setup_course();
        $this->setUser($one);
        try {
            team::set_role($context->id, 'ex1', $g1->id, 'boss');
            $this->fail('Unknown role accepted');
        } catch (\invalid_parameter_exception $e) {
            $this->assertNotEmpty($e->getMessage());
        }
        $this->expectException(\invalid_parameter_exception::class);
        team::save($context->id, 'ex1', $g1->id, 'not json', 0);
    }

    /**
     * Deleting a member removes their roles and history but keeps the work of the group.
     */
    public function test_privacy_delete_keeps_group_work(): void {
        [$context, , $one, $two, , $g1] = $this->setup_course();
        $this->setUser($one);
        team::set_role($context->id, 'ex1', $g1->id, 'tester');
        team::save($context->id, 'ex1', $g1->id, self::STATE, 0);
        $this->setUser($two);
        team::save($context->id, 'ex1', $g1->id, str_replace('[]', '[{"id":"b"}]', self::STATE), 1);
        $list = new \core_privacy\local\request\approved_contextlist($one, 'filter_projectlab', [$context->id]);
        privacy\provider::delete_data_for_user($list);
        global $DB;
        $this->assertSame(0, $DB->count_records('filter_projectlab_teamrole'));
        $this->assertSame(1, $DB->count_records('filter_projectlab_teamlog'));
        $this->assertSame(1, $DB->count_records('filter_projectlab_team'));
    }
}
