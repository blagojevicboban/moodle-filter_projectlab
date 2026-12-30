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

namespace filter_projectlab\external;

use core_external\external_api;
use core_external\external_function_parameters;
use core_external\external_multiple_structure;
use core_external\external_single_structure;
use core_external\external_value;
use filter_projectlab\local\groupaccess;

/**
 * Team project: one shared state per exercise and group. A save names the revision it started from; when somebody saved
 * in between, nothing is written and the newer state comes back, so no change is silently lost.
 *
 * @package    filter_projectlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class team extends external_api {
    /** Longest state that is kept (JSON). */
    const MAX_LENGTH = 300000;
    /** Changes kept in the history of a team. */
    const MAX_HISTORY = 50;
    /** The roles. */
    const ROLES = ['leader', 'analyst', 'developer', 'tester', 'designer', 'devops'];

    /**
     * The context, after the checks every call needs.
     *
     * @param int $contextid
     * @param int $groupid
     * @param bool $write the user will change the project
     * @return \context
     */
    protected static function check(int $contextid, int $groupid, bool $write): \context {
        global $USER;
        $context = \context::instance_by_id($contextid);
        self::validate_context($context);
        $coursecontext = $context->get_course_context(true);
        $group = groups_get_group($groupid, 'id, courseid', MUST_EXIST);
        if ($group->courseid != $coursecontext->instanceid) {
            throw new \invalid_parameter_exception('The group is not in this course');
        }
        $member = groups_is_member($groupid, $USER->id);
        if ($write) {
            require_capability('filter/projectlab:teamwork', $context);
            if (!$member) {
                throw new \moodle_exception('nopermissions', 'error', '', 'work in a group one does not belong to');
            }
        } else if (!$member) {
            require_capability('filter/projectlab:viewteams', $context);
            // Separate groups: the work of a group one does not belong to needs access to all groups.
            if (groupaccess::own_groups_only($context)) {
                require_capability('moodle/site:accessallgroups', $context);
            }
        }
        return $context;
    }

    /**
     * The members of a group with their roles.
     *
     * @param int $contextid
     * @param string $workkey
     * @param int $groupid
     * @return array
     */
    protected static function members(int $contextid, string $workkey, int $groupid): array {
        global $DB;
        $roles = $DB->get_records_menu(
            'filter_projectlab_teamrole',
            ['contextid' => $contextid, 'workkey' => $workkey, 'groupid' => $groupid],
            '',
            'userid, role'
        );
        $fields = 'u.id, u.firstname, u.lastname, u.firstnamephonetic, u.lastnamephonetic, u.middlename, u.alternatename';
        $out = [];
        foreach (groups_get_members($groupid, $fields, 'u.lastname, u.firstname') as $user) {
            $out[] = ['userid' => (int) $user->id, 'fullname' => fullname($user), 'role' => $roles[$user->id] ?? ''];
        }
        return $out;
    }

    /**
     * Structure of the member list.
     *
     * @return external_multiple_structure
     */
    protected static function members_structure(): external_multiple_structure {
        return new external_multiple_structure(new external_single_structure([
            'userid' => new external_value(PARAM_INT, 'The member'),
            'fullname' => new external_value(PARAM_TEXT, 'Name of the member'),
            'role' => new external_value(PARAM_ALPHA, 'The role, empty when none was taken'),
        ]));
    }

    /**
     * Parameters of get.
     *
     * @return external_function_parameters
     */
    public static function get_parameters(): external_function_parameters {
        return new external_function_parameters([
            'contextid' => new external_value(PARAM_INT, 'Context of the page with the exercise'),
            'workkey' => new external_value(PARAM_ALPHANUMEXT, 'Which exercise of the page'),
            'groupid' => new external_value(PARAM_INT, 'The group'),
        ]);
    }

    /**
     * The shared project of a group.
     *
     * @param int $contextid
     * @param string $workkey
     * @param int $groupid
     * @return array
     */
    public static function get(int $contextid, string $workkey, int $groupid): array {
        global $DB;
        $params = self::validate_parameters(
            self::get_parameters(),
            ['contextid' => $contextid, 'workkey' => $workkey, 'groupid' => $groupid]
        );
        $context = self::check($params['contextid'], $params['groupid'], false);
        $key = substr($params['workkey'], 0, 64);
        $team = $DB->get_record('filter_projectlab_team', ['contextid' => $context->id, 'workkey' => $key,
            'groupid' => $params['groupid']]);
        return [
            'rev' => $team ? (int) $team->rev : 0,
            'state' => $team ? $team->state : '',
            'userid' => $team ? (int) $team->userid : 0,
            'timemodified' => $team ? (int) $team->timemodified : 0,
            'members' => self::members($context->id, $key, $params['groupid']),
        ];
    }

    /**
     * What get returns.
     *
     * @return external_single_structure
     */
    public static function get_returns(): external_single_structure {
        return new external_single_structure([
            'rev' => new external_value(PARAM_INT, 'Number of the last change, 0 when nothing is saved'),
            'state' => new external_value(PARAM_RAW, 'The shared project (JSON), empty when nothing is saved'),
            'userid' => new external_value(PARAM_INT, 'Who made the last change'),
            'timemodified' => new external_value(PARAM_INT, 'When'),
            'members' => self::members_structure(),
        ]);
    }

    /**
     * Parameters of save.
     *
     * @return external_function_parameters
     */
    public static function save_parameters(): external_function_parameters {
        return new external_function_parameters([
            'contextid' => new external_value(PARAM_INT, 'Context of the page with the exercise'),
            'workkey' => new external_value(PARAM_ALPHANUMEXT, 'Which exercise of the page'),
            'groupid' => new external_value(PARAM_INT, 'The group'),
            'state' => new external_value(PARAM_RAW, 'The project (JSON)'),
            'baserev' => new external_value(PARAM_INT, 'The revision the change started from'),
        ]);
    }

    /**
     * Save the shared project.
     *
     * @param int $contextid
     * @param string $workkey
     * @param int $groupid
     * @param string $state
     * @param int $baserev
     * @return array
     */
    public static function save(int $contextid, string $workkey, int $groupid, string $state, int $baserev): array {
        global $DB, $USER;
        $params = self::validate_parameters(self::save_parameters(), ['contextid' => $contextid,
            'workkey' => $workkey, 'groupid' => $groupid, 'state' => $state, 'baserev' => $baserev]);
        $context = self::check($params['contextid'], $params['groupid'], true);
        $model = json_decode($params['state'], true, 64);
        if (strlen($params['state']) > self::MAX_LENGTH || !is_array($model) || !$model) {
            throw new \invalid_parameter_exception('Not a valid state');
        }
        $key = substr($params['workkey'], 0, 64);
        $where = ['contextid' => $context->id, 'workkey' => $key, 'groupid' => $params['groupid']];
        $transaction = $DB->start_delegated_transaction();
        $team = $DB->get_record('filter_projectlab_team', $where, '*', IGNORE_MISSING);
        $current = $team ? (int) $team->rev : 0;
        if ($current !== $params['baserev']) {
            $transaction->allow_commit();
            return [
                'saved' => false,
                'rev' => $current,
                'state' => $team ? $team->state : '',
                'userid' => $team ? (int) $team->userid : 0,
            ];
        }
        $now = time();
        $rev = $current + 1;
        if ($team) {
            $team->state = $params['state'];
            $team->rev = $rev;
            $team->userid = $USER->id;
            $team->timemodified = $now;
            $DB->update_record('filter_projectlab_team', $team);
            $teamid = $team->id;
        } else {
            $teamid = $DB->insert_record('filter_projectlab_team', (object) ($where + ['state' => $params['state'],
                'rev' => $rev, 'userid' => $USER->id, 'timemodified' => $now]));
        }
        $role = (string) $DB->get_field('filter_projectlab_teamrole', 'role', $where + ['userid' => $USER->id]);
        $DB->insert_record('filter_projectlab_teamlog', (object) ['teamid' => $teamid, 'rev' => $rev,
            'userid' => $USER->id, 'role' => $role, 'state' => $params['state'], 'timemodified' => $now]);
        if ($rev > self::MAX_HISTORY) {
            $DB->delete_records_select(
                'filter_projectlab_teamlog',
                'teamid = :teamid AND rev <= :old',
                ['teamid' => $teamid, 'old' => $rev - self::MAX_HISTORY]
            );
        }
        $transaction->allow_commit();
        return ['saved' => true, 'rev' => $rev, 'state' => '', 'userid' => (int) $USER->id];
    }

    /**
     * What save returns.
     *
     * @return external_single_structure
     */
    public static function save_returns(): external_single_structure {
        return new external_single_structure([
            'saved' => new external_value(PARAM_BOOL, 'False when somebody saved first; state is then the newer one'),
            'rev' => new external_value(PARAM_INT, 'The revision now'),
            'state' => new external_value(PARAM_RAW, 'The newer project when the save was refused, else empty'),
            'userid' => new external_value(PARAM_INT, 'Who made the last change'),
        ]);
    }

    /**
     * Parameters of set_role.
     *
     * @return external_function_parameters
     */
    public static function set_role_parameters(): external_function_parameters {
        return new external_function_parameters([
            'contextid' => new external_value(PARAM_INT, 'Context of the page with the exercise'),
            'workkey' => new external_value(PARAM_ALPHANUMEXT, 'Which exercise of the page'),
            'groupid' => new external_value(PARAM_INT, 'The group'),
            'role' => new external_value(PARAM_ALPHA, 'leader, analyst, tester, or empty to give the role up'),
        ]);
    }

    /**
     * Take a role.
     *
     * @param int $contextid
     * @param string $workkey
     * @param int $groupid
     * @param string $role
     * @return array
     */
    public static function set_role(int $contextid, string $workkey, int $groupid, string $role): array {
        global $DB, $USER;
        $params = self::validate_parameters(self::set_role_parameters(), ['contextid' => $contextid,
            'workkey' => $workkey, 'groupid' => $groupid, 'role' => $role]);
        $context = self::check($params['contextid'], $params['groupid'], true);
        if ($params['role'] !== '' && !in_array($params['role'], self::ROLES, true)) {
            throw new \invalid_parameter_exception('Unknown role');
        }
        $key = substr($params['workkey'], 0, 64);
        $where = ['contextid' => $context->id, 'workkey' => $key, 'groupid' => $params['groupid'],
            'userid' => $USER->id];
        $DB->delete_records('filter_projectlab_teamrole', $where);
        if ($params['role'] !== '') {
            $DB->insert_record('filter_projectlab_teamrole', (object) ($where + ['role' => $params['role']]));
        }
        return ['members' => self::members($context->id, $key, $params['groupid'])];
    }

    /**
     * What set_role returns.
     *
     * @return external_single_structure
     */
    public static function set_role_returns(): external_single_structure {
        return new external_single_structure(['members' => self::members_structure()]);
    }

    /**
     * Parameters of overview.
     *
     * @return external_function_parameters
     */
    public static function overview_parameters(): external_function_parameters {
        return new external_function_parameters([
            'contextid' => new external_value(PARAM_INT, 'Context of the page with the exercise'),
            'workkey' => new external_value(PARAM_ALPHANUMEXT, 'Which exercise of the page'),
        ]);
    }

    /**
     * The team projects of all groups the teacher may see.
     *
     * @param int $contextid
     * @param string $workkey
     * @return array
     */
    public static function overview(int $contextid, string $workkey): array {
        global $DB, $USER;
        $params = self::validate_parameters(self::overview_parameters(), ['contextid' => $contextid,
            'workkey' => $workkey]);
        $context = \context::instance_by_id($params['contextid']);
        self::validate_context($context);
        require_capability('filter/projectlab:viewteams', $context);
        $course = get_course($context->get_course_context(true)->instanceid);
        $key = substr($params['workkey'], 0, 64);
        $groups = groups_get_all_groups($course->id, groupaccess::own_groups_only($context) ? $USER->id : 0);
        $teams = $DB->get_records('filter_projectlab_team', ['contextid' => $context->id, 'workkey' => $key], '', '*');
        $bygroup = [];
        foreach ($teams as $team) {
            $bygroup[$team->groupid] = $team;
        }
        $out = [];
        foreach ($groups as $group) {
            $team = $bygroup[$group->id] ?? null;
            $out[] = [
                'groupid' => (int) $group->id,
                'name' => format_string($group->name, true, ['context' => $context]),
                'teamid' => $team ? (int) $team->id : 0,
                'rev' => $team ? (int) $team->rev : 0,
                'state' => $team ? $team->state : '',
                'userid' => $team ? (int) $team->userid : 0,
                'timemodified' => $team ? (int) $team->timemodified : 0,
                'members' => self::members($context->id, $key, (int) $group->id),
            ];
        }
        return ['teams' => $out];
    }

    /**
     * What overview returns.
     *
     * @return external_single_structure
     */
    public static function overview_returns(): external_single_structure {
        return new external_single_structure([
            'teams' => new external_multiple_structure(new external_single_structure([
                'groupid' => new external_value(PARAM_INT, 'The group'),
                'name' => new external_value(PARAM_TEXT, 'Name of the group'),
                'teamid' => new external_value(PARAM_INT, 'Id of the saved project, 0 when none'),
                'rev' => new external_value(PARAM_INT, 'Number of the last change'),
                'state' => new external_value(PARAM_RAW, 'The shared project (JSON)'),
                'userid' => new external_value(PARAM_INT, 'Who made the last change'),
                'timemodified' => new external_value(PARAM_INT, 'When'),
                'members' => self::members_structure(),
            ])),
        ]);
    }

    /**
     * Parameters of history.
     *
     * @return external_function_parameters
     */
    public static function history_parameters(): external_function_parameters {
        return new external_function_parameters([
            'contextid' => new external_value(PARAM_INT, 'Context of the page with the exercise'),
            'teamid' => new external_value(PARAM_INT, 'The saved team project'),
        ]);
    }

    /**
     * The last changes of a team project.
     *
     * @param int $contextid
     * @param int $teamid
     * @return array
     */
    public static function history(int $contextid, int $teamid): array {
        global $DB;
        $params = self::validate_parameters(self::history_parameters(), ['contextid' => $contextid,
            'teamid' => $teamid]);
        $team = $DB->get_record('filter_projectlab_team', ['id' => $params['teamid'],
            'contextid' => $params['contextid']], '*', MUST_EXIST);
        $context = self::check((int) $team->contextid, (int) $team->groupid, false);
        require_capability('filter/projectlab:viewteams', $context);
        $records = $DB->get_records(
            'filter_projectlab_teamlog',
            ['teamid' => $team->id],
            'rev DESC',
            '*',
            0,
            self::MAX_HISTORY
        );
        $names = [];
        $out = [];
        foreach ($records as $r) {
            if (!isset($names[$r->userid])) {
                $user = \core_user::get_user($r->userid);
                $names[$r->userid] = $user ? fullname($user) : '';
            }
            $out[] = ['rev' => (int) $r->rev, 'userid' => (int) $r->userid, 'fullname' => $names[$r->userid],
                'role' => $r->role, 'state' => $r->state, 'timemodified' => (int) $r->timemodified];
        }
        return ['changes' => $out];
    }

    /**
     * What history returns.
     *
     * @return external_single_structure
     */
    public static function history_returns(): external_single_structure {
        return new external_single_structure([
            'changes' => new external_multiple_structure(new external_single_structure([
                'rev' => new external_value(PARAM_INT, 'Number of the change'),
                'userid' => new external_value(PARAM_INT, 'Who made it'),
                'fullname' => new external_value(PARAM_TEXT, 'Name of the author'),
                'role' => new external_value(PARAM_ALPHA, 'Role of the author then'),
                'state' => new external_value(PARAM_RAW, 'The project after the change (JSON)'),
                'timemodified' => new external_value(PARAM_INT, 'When'),
            ])),
        ]);
    }
}
