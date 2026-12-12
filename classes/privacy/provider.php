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
 * Privacy provider for filter_projectlab.
 *
 * @package    filter_projectlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

namespace filter_projectlab\privacy;

use core_privacy\local\metadata\collection;
use core_privacy\local\request\approved_contextlist;
use core_privacy\local\request\approved_userlist;
use core_privacy\local\request\contextlist;
use core_privacy\local\request\transform;
use core_privacy\local\request\userlist;
use core_privacy\local\request\writer;

/**
 * Privacy provider: the copies for the class view and the live broadcasts, the shared project of a team, its history
 * and the roles of the members. The shared project belongs to the whole group, so deleting one member removes their
 * roles and history entries and clears their name from the project, but keeps the work of the others.
 *
 * @package    filter_projectlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
class provider implements
    \core_privacy\local\metadata\provider,
    \core_privacy\local\request\core_userlist_provider,
    \core_privacy\local\request\plugin\provider {
    /**
     * The data kept.
     *
     * @param collection $collection
     * @return collection
     */
    public static function get_metadata(collection $collection): collection {
        $collection->add_database_table('filter_projectlab_team', [
            'contextid' => 'privacy:metadata:team:contextid',
            'groupid' => 'privacy:metadata:team:groupid',
            'state' => 'privacy:metadata:team:state',
            'userid' => 'privacy:metadata:team:userid',
            'timemodified' => 'privacy:metadata:team:timemodified',
        ], 'privacy:metadata:team');
        $collection->add_database_table('filter_projectlab_teamlog', [
            'userid' => 'privacy:metadata:teamlog:userid',
            'role' => 'privacy:metadata:teamlog:role',
            'state' => 'privacy:metadata:teamlog:state',
            'timemodified' => 'privacy:metadata:teamlog:timemodified',
        ], 'privacy:metadata:teamlog');
        $collection->add_database_table('filter_projectlab_teamrole', [
            'contextid' => 'privacy:metadata:teamrole:contextid',
            'groupid' => 'privacy:metadata:teamrole:groupid',
            'userid' => 'privacy:metadata:teamrole:userid',
            'role' => 'privacy:metadata:teamrole:role',
        ], 'privacy:metadata:teamrole');
        $collection->add_database_table('filter_projectlab_work', [
            'contextid' => 'privacy:metadata:work:contextid',
            'userid' => 'privacy:metadata:work:userid',
            'state' => 'privacy:metadata:work:state',
            'timemodified' => 'privacy:metadata:work:timemodified',
        ], 'privacy:metadata:work');
        $collection->add_database_table('filter_projectlab_live', [
            'contextid' => 'privacy:metadata:live:contextid',
            'userid' => 'privacy:metadata:live:userid',
            'state' => 'privacy:metadata:live:state',
            'timemodified' => 'privacy:metadata:live:timemodified',
        ], 'privacy:metadata:live');
        return $collection;
    }

    /**
     * Contexts with data of a user.
     *
     * @param int $userid
     * @return contextlist
     */
    public static function get_contexts_for_userid(int $userid): contextlist {
        $contextlist = new contextlist();
        $contextlist->add_from_sql(
            'SELECT contextid FROM {filter_projectlab_team} WHERE userid = :userid',
            ['userid' => $userid]
        );
        $contextlist->add_from_sql(
            'SELECT t.contextid FROM {filter_projectlab_teamlog} l JOIN {filter_projectlab_team} t ON t.id = l.teamid
              WHERE l.userid = :userid',
            ['userid' => $userid]
        );
        $contextlist->add_from_sql(
            'SELECT contextid FROM {filter_projectlab_teamrole} WHERE userid = :userid',
            ['userid' => $userid]
        );
        foreach (['work', 'live'] as $table) {
            $contextlist->add_from_sql(
                "SELECT DISTINCT contextid FROM {filter_projectlab_{$table}} WHERE userid = :userid",
                ['userid' => $userid]
            );
        }
        return $contextlist;
    }

    /**
     * Users with data in a context.
     *
     * @param userlist $userlist
     */
    public static function get_users_in_context(userlist $userlist) {
        $params = ['contextid' => $userlist->get_context()->id];
        $userlist->add_from_sql('userid', 'SELECT userid FROM {filter_projectlab_team} WHERE contextid = :contextid', $params);
        $userlist->add_from_sql(
            'userid',
            'SELECT l.userid FROM {filter_projectlab_teamlog} l JOIN {filter_projectlab_team} t ON t.id = l.teamid
              WHERE t.contextid = :contextid',
            $params
        );
        $userlist->add_from_sql('userid', 'SELECT userid FROM {filter_projectlab_teamrole} WHERE contextid = :contextid', $params);
        foreach (['work', 'live'] as $table) {
            $userlist->add_from_sql(
                'userid',
                "SELECT userid FROM {filter_projectlab_{$table}} WHERE contextid = :contextid",
                $params
            );
        }
    }

    /**
     * Export the data of a user.
     *
     * @param approved_contextlist $contextlist
     */
    public static function export_user_data(approved_contextlist $contextlist) {
        global $DB;
        $userid = $contextlist->get_user()->id;
        foreach ($contextlist->get_contexts() as $context) {
            $changes = $DB->get_records_sql(
                'SELECT l.id, t.workkey, t.groupid, l.rev, l.role, l.state, l.timemodified
                   FROM {filter_projectlab_teamlog} l JOIN {filter_projectlab_team} t ON t.id = l.teamid
                  WHERE t.contextid = :contextid AND l.userid = :userid ORDER BY l.timemodified',
                ['contextid' => $context->id, 'userid' => $userid]
            );
            $roles = $DB->get_records('filter_projectlab_teamrole', ['contextid' => $context->id, 'userid' => $userid]);
            self::export_copies($context, $userid);
            if (!$changes && !$roles) {
                continue;
            }
            writer::with_context($context)->export_data(
                [get_string('privacy:pathteam', 'filter_projectlab')],
                (object) [
                    'roles' => array_map(
                        fn($r) => (object) ['exercise' => $r->workkey, 'groupid' => $r->groupid, 'role' => $r->role],
                        array_values($roles)
                    ),
                    'changes' => array_map(fn($c) => (object) [
                        'exercise' => $c->workkey,
                        'groupid' => $c->groupid,
                        'revision' => $c->rev,
                        'role' => $c->role,
                        'state' => $c->state,
                        'timemodified' => transform::datetime($c->timemodified),
                    ], array_values($changes)),
                ]
            );
        }
    }

    /**
     * Export the copies of exercises of the class view and the live broadcasts of a user.
     *
     * @param \context $context
     * @param int $userid
     */
    protected static function export_copies(\context $context, int $userid): void {
        global $DB;
        $where = ['contextid' => $context->id, 'userid' => $userid];
        $records = $DB->get_records('filter_projectlab_work', $where, 'timemodified ASC');
        if ($records) {
            writer::with_context($context)->export_data(
                [get_string('privacy:path', 'filter_projectlab')],
                (object) ['copies' => array_map(fn($r) => (object) [
                    'exercise' => $r->workkey,
                    'state' => $r->state,
                    'timemodified' => transform::datetime($r->timemodified),
                ], array_values($records))]
            );
        }
        $records = $DB->get_records('filter_projectlab_live', $where);
        if ($records) {
            writer::with_context($context)->export_data(
                [get_string('privacy:pathlive', 'filter_projectlab')],
                (object) ['broadcasts' => array_map(fn($r) => (object) [
                    'exercise' => $r->workkey,
                    'state' => $r->state,
                    'timemodified' => transform::datetime($r->timemodified),
                ], array_values($records))]
            );
        }
    }

    /**
     * Delete the data of a context.
     *
     * @param \context $context
     */
    public static function delete_data_for_all_users_in_context(\context $context) {
        global $DB;
        $teams = $DB->get_fieldset_select('filter_projectlab_team', 'id', 'contextid = ?', [$context->id]);
        if ($teams) {
            [$insql, $params] = $DB->get_in_or_equal($teams);
            $DB->delete_records_select('filter_projectlab_teamlog', "teamid {$insql}", $params);
        }
        $DB->delete_records('filter_projectlab_team', ['contextid' => $context->id]);
        $DB->delete_records('filter_projectlab_teamrole', ['contextid' => $context->id]);
        $DB->delete_records('filter_projectlab_work', ['contextid' => $context->id]);
        $DB->delete_records('filter_projectlab_live', ['contextid' => $context->id]);
    }

    /**
     * Delete the data of a user in some contexts.
     *
     * @param approved_contextlist $contextlist
     */
    public static function delete_data_for_user(approved_contextlist $contextlist) {
        $userid = $contextlist->get_user()->id;
        foreach ($contextlist->get_contexts() as $context) {
            self::delete_users($context->id, [$userid]);
        }
    }

    /**
     * Delete the data of some users in a context.
     *
     * @param approved_userlist $userlist
     */
    public static function delete_data_for_users(approved_userlist $userlist) {
        self::delete_users($userlist->get_context()->id, $userlist->get_userids());
    }

    /**
     * Remove roles and history entries of users and clear their name from the shared projects (the work stays).
     *
     * @param int $contextid
     * @param int[] $userids
     */
    protected static function delete_users(int $contextid, array $userids): void {
        global $DB;
        if (!$userids) {
            return;
        }
        [$insql, $params] = $DB->get_in_or_equal($userids, SQL_PARAMS_NAMED);
        $params['contextid'] = $contextid;
        $DB->delete_records_select('filter_projectlab_teamrole', "contextid = :contextid AND userid {$insql}", $params);
        $DB->delete_records_select('filter_projectlab_work', "contextid = :contextid AND userid {$insql}", $params);
        $DB->delete_records_select('filter_projectlab_live', "contextid = :contextid AND userid {$insql}", $params);
        $DB->execute(
            "DELETE FROM {filter_projectlab_teamlog}
              WHERE userid {$insql} AND teamid IN (SELECT id FROM {filter_projectlab_team} WHERE contextid = :contextid)",
            $params
        );
        $DB->execute(
            "UPDATE {filter_projectlab_team} SET userid = 0 WHERE contextid = :contextid AND userid {$insql}",
            $params
        );
    }
}
