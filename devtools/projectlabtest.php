<?php
// CLI: turn the ProjectLab filter on and make (or update) in a course a test page (a drawing, an editor and a use case
// diagram) and a sample question (when qtype_projectlab is installed).
// Usage, from the Moodle root: php filter/projectlab/devtools/projectlabtest.php [course shortname, default PROG1].
// Prints the URL of the page, then of the preview and of the editing form of the question.

define('CLI_SCRIPT', true);

require(__DIR__ . '/../../../config.php');
require_once($CFG->libdir . '/filterlib.php');
require_once($CFG->dirroot . '/course/modlib.php');
require_once($CFG->libdir . '/questionlib.php');

\core\session\manager::set_user(get_admin());
$course = $DB->get_record('course', ['shortname' => $argv[1] ?? 'PROG1'], '*', MUST_EXIST);
filter_set_global_state('projectlab', TEXTFILTER_ON);

$embed = fn($preset, $more = '') => '<div class="projectlab-embed" data-projectlab="1" data-preset="' . $preset . '"'
    . $more . '></div>';
$content = $embed('uml-class-library') . $embed('uml-class-library', ' data-mode="edit"') . $embed('uml-usecase-library');
foreach (['sequence', 'activity', 'component', 'deployment'] as $kind) {
    $content .= $embed("uml-{$kind}-library", ' data-mode="edit"');
}
$content .= $embed('wbs-library', ' data-mode="edit"') . $embed('schedule-library', ' data-mode="edit"');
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
echo $CFG->wwwroot . '/mod/page/view.php?id=' . $cmid . PHP_EOL;

if (question_bank::is_qtype_installed('projectlab')) {
    $bank = \core_question\local\bank\question_bank_helper::get_default_open_instance_system_type($course, true);
    $context = context_module::instance($bank->id);
    $category = question_get_default_category($context->id, true);
    $name = 'FS test ProjectLab library';
    $sql = "SELECT q.id
              FROM {question} q
              JOIN {question_versions} v ON v.questionid = q.id
              JOIN {question_bank_entries} e ON e.id = v.questionbankentryid
             WHERE e.questioncategoryid = ? AND q.name = ?
          ORDER BY q.id DESC";
    $question = $DB->get_record_sql($sql, [$category->id, $name], IGNORE_MULTIPLE);
    if (!$question) {
        $reference = json_encode(['schema' => 'projectlab-uml-v1', 'kind' => 'class', 'elements' => [
            ['id' => 'book', 'type' => 'class', 'name' => 'Book', 'x' => 0, 'y' => 0, 'attrs' => ['- isbn: String']],
            ['id' => 'copy', 'type' => 'class', 'name' => 'Copy', 'x' => 320, 'y' => 0],
        ], 'relations' => [
            ['type' => 'composition', 'from' => 'book', 'to' => 'copy', 'multFrom' => '1', 'multTo' => '1..*'],
        ]]);
        $form = (object)[
            'category' => $category->id . ',' . $context->id, 'name' => $name,
            'questiontext' => ['text' => '<p>A book has one or more copies.</p>', 'format' => FORMAT_HTML],
            'generalfeedback' => ['text' => '', 'format' => FORMAT_HTML], 'defaultmark' => 1, 'penalty' => 0,
            'status' => \core_question\local\bank\question_version_status::QUESTION_STATUS_READY,
            'checktype' => 'uml_match', 'referencediagram' => $reference, 'startdiagram' => '', 'synonyms' => '',
            'forbidden' => '', 'elementweight' => 2, 'relationweight' => 2, 'memberweight' => 1, 'penaltyweight' => 500,
        ];
        $new = (object)['category' => $category->id, 'qtype' => 'projectlab', 'createdby' => $USER->id];
        $question = question_bank::get_qtype('projectlab')->save_question($new, $form);
    }
    echo $CFG->wwwroot . '/question/bank/previewquestion/preview.php?cmid=' . $bank->id . '&id=' . $question->id . PHP_EOL;
    echo $CFG->wwwroot . '/question/bank/editquestion/question.php?cmid=' . $bank->id . '&id=' . $question->id . PHP_EOL;
}
// One question of each check of plans: their previews and the editing form of the last.
if (question_bank::is_qtype_installed('projectlab')) {
    // The test questions without PHPUnit, which their base class belongs to.
    if (!class_exists('question_test_helper')) {
        // phpcs:ignore moodle.Files.LineLength, PSR1.Classes.ClassDeclaration
        abstract class question_test_helper {}
    }
    require_once($CFG->dirroot . '/question/type/projectlab/tests/helper.php');
    $helper = new qtype_projectlab_test_helper();
    foreach (['wbs', 'cpm', 'gantt'] as $which) {
        $form = $helper->{"get_projectlab_question_form_data_{$which}"}();
        $form->name = "FS test ProjectLab {$which}";
        $question = $DB->get_record_sql($sql, [$category->id, $form->name], IGNORE_MULTIPLE);
        if (!$question) {
            $form->category = $category->id . ',' . $context->id;
            $new = (object)['category' => $category->id, 'qtype' => 'projectlab', 'createdby' => $USER->id];
            $question = question_bank::get_qtype('projectlab')->save_question($new, $form);
        }
        echo $CFG->wwwroot . '/question/bank/previewquestion/preview.php?cmid=' . $bank->id . '&id=' . $question->id . PHP_EOL;
    }
    echo $CFG->wwwroot . '/question/bank/editquestion/question.php?cmid=' . $bank->id . '&id=' . $question->id . PHP_EOL;
}
purge_all_caches();
