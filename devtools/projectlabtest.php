<?php
// CLI: turn the ProjectLab filter on and make (or update) a test page with the ready diagram in a course.
// Usage, from the Moodle root: php filter/projectlab/devtools/projectlabtest.php [course shortname, default PROG1].
// Prints the URL of the page.

define('CLI_SCRIPT', true);

require(__DIR__ . '/../../../config.php');
require_once($CFG->libdir . '/filterlib.php');
require_once($CFG->dirroot . '/course/modlib.php');

\core\session\manager::set_user(get_admin());
$course = $DB->get_record('course', ['shortname' => $argv[1] ?? 'PROG1'], '*', MUST_EXIST);
filter_set_global_state('projectlab', TEXTFILTER_ON);

$content = '<div class="projectlab-embed" data-projectlab="1" data-preset="uml-class-library"></div>';
$name = 'FS test ProjectLab';
$page = $DB->get_record('page', ['course' => $course->id, 'name' => $name]);
if ($page) {
    $DB->set_field('page', 'content', $content, ['id' => $page->id]);
    $cmid = get_coursemodule_from_instance('page', $page->id, $course->id, false, MUST_EXIST)->id;
} else {
    $info = (object)[
        'modulename' => 'page', 'course' => $course->id, 'section' => 1, 'name' => $name, 'visible' => 1,
        'intro' => '', 'introformat' => FORMAT_HTML, 'content' => $content, 'contentformat' => FORMAT_HTML,
        'display' => 0, 'printintro' => 0, 'printlastmodified' => 0,
    ];
    $info->module = $DB->get_field('modules', 'id', ['name' => 'page'], MUST_EXIST);
    $cmid = add_moduleinfo($info, $course)->coursemodule;
}
purge_all_caches();
echo $CFG->wwwroot . '/mod/page/view.php?id=' . $cmid . PHP_EOL;
