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
 * Language strings for filter_projectlab, language 'en'.
 *
 * @package    filter_projectlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

$string['col_actions'] = 'Actions';
$string['col_after'] = 'Predecessors';
$string['col_code'] = 'Code';
$string['col_cost'] = 'Cost per day saved';
$string['col_critical'] = 'Critical';
$string['col_delay'] = 'Not before day';
$string['col_duration'] = 'Duration';
$string['col_ef'] = 'EF';
$string['col_effort'] = 'Effort';
$string['col_es'] = 'ES';
$string['col_float'] = 'Float';
$string['col_id'] = 'Id';
$string['col_lf'] = 'LF';
$string['col_likely'] = 'Likely';
$string['col_ls'] = 'LS';
$string['col_min'] = 'Shortest';
$string['col_name'] = 'Name';
$string['col_note'] = 'Dictionary entry';
$string['col_optimistic'] = 'Optimistic';
$string['col_pessimistic'] = 'Pessimistic';
$string['col_who'] = 'Resources';
$string['editor_add'] = 'Add:';
$string['editor_attrs'] = 'Attributes, one per line';
$string['editor_code'] = 'Code';
$string['editor_codesave'] = 'Save the code';
$string['editor_connect'] = 'Connect:';
$string['editor_delete'] = 'Delete';
$string['editor_earlier'] = 'Earlier';
$string['editor_error_else'] = 'An else belongs to an alternative: add an alt first.';
$string['editor_error_full'] = 'The diagram is full: nothing more can be added.';
$string['editor_error_import'] = 'This is not a ProjectLab diagram in JSON.';
$string['editor_error_kind'] = 'The imported diagram is of another kind.';
$string['editor_error_mult'] = 'A multiplicity is written like 1, *, 0..* or 2..5.';
$string['editor_error_name'] = 'A name cannot be empty.';
$string['editor_error_png'] = 'The PNG picture could not be made. Use SVG instead.';
$string['editor_error_system'] = 'This element cannot be connected.';
$string['editor_exportjson'] = 'Save JSON';
$string['editor_exportpng'] = 'Save PNG';
$string['editor_exportsvg'] = 'Save SVG';
$string['editor_fragment'] = 'Fragment';
$string['editor_guard'] = 'Guard (condition)';
$string['editor_height'] = 'Height';
$string['editor_hint_from'] = 'Choose the first element of the relation.';
$string['editor_hint_place'] = 'Tap where the new element goes.';
$string['editor_hint_to'] = 'Choose the second element of the relation.';
$string['editor_import'] = 'Open JSON';
$string['editor_importdo'] = 'Add to the diagram';
$string['editor_importfile'] = 'File';
$string['editor_importtext'] = 'or paste the JSON here';
$string['editor_keys'] = 'Keyboard: Tab moves between items, Enter selects, the arrows move the selected elements, Delete removes, Ctrl+Z and Ctrl+Y undo and redo, + and - zoom, 0 shows everything.';
$string['editor_label'] = 'Name of the relation';
$string['editor_language'] = 'Language';
$string['editor_later'] = 'Later';
$string['editor_message'] = 'Message';
$string['editor_multfrom'] = 'Multiplicity at the start';
$string['editor_multto'] = 'Multiplicity at the end';
$string['editor_name'] = 'Name';
$string['editor_nofragment'] = 'None';
$string['editor_nothing'] = 'Add an element, or choose one to change it. To connect, choose a relation and then two elements.';
$string['editor_ops'] = 'Operations, one per line';
$string['editor_properties'] = 'Properties';
$string['editor_redo'] = 'Redo';
$string['editor_rolefrom'] = 'Role at the start';
$string['editor_roleto'] = 'Role at the end';
$string['editor_selectall'] = 'Select all';
$string['editor_swap'] = 'Swap direction';
$string['editor_toolbar'] = 'Diagram tools';
$string['editor_type'] = 'Type';
$string['editor_undo'] = 'Undo';
$string['editor_width'] = 'Width';
$string['editor_zoomfit'] = 'Fit';
$string['editor_zoomin'] = 'Zoom in';
$string['editor_zoomout'] = 'Zoom out';
$string['error_config'] = 'This ProjectLab exercise could not be read ({$a}).';
$string['filtername'] = 'ProjectLab';
$string['plan_activities'] = 'Work packages as activities';
$string['plan_addactivity'] = 'Add an activity';
$string['plan_addchild'] = 'Add a part';
$string['plan_addroot'] = 'Add the project';
$string['plan_baseline'] = 'Set baseline';
$string['plan_capacity'] = 'Capacity';
$string['plan_cost'] = 'Cost of shortening: {$a}.';
$string['plan_details'] = 'Estimates and shortening';
$string['plan_down'] = 'Move down';
$string['plan_estimate'] = '{$a->id}: expected {$a->expected}, deviation {$a->deviation}.';
$string['plan_exportcsv'] = 'CSV';
$string['plan_holidays'] = 'Holidays (dates)';
$string['plan_indent'] = 'Make a part of the one above';
$string['plan_invalid'] = 'That value cannot be used.';
$string['plan_newactivity'] = 'New activity';
$string['plan_newitem'] = 'New item';
$string['plan_outdent'] = 'Move one level up';
$string['plan_overload'] = 'Overloaded: {$a->name} on days {$a->days}.';
$string['plan_pert'] = 'Deviation of the critical path: {$a}.';
$string['plan_projectduration'] = 'Duration of the project (days)';
$string['plan_remove'] = 'Remove';
$string['plan_start'] = 'First day of the project';
$string['plan_summary'] = 'Project duration: {$a->duration} days. Critical activities: {$a->critical}.';
$string['plan_up'] = 'Move up';
$string['pluginname'] = 'ProjectLab';
$string['preset_cards_devops'] = 'Cards: the DevOps pipeline';
$string['preset_cards_models'] = 'Cards: which life cycle model fits';
$string['preset_cards_quality'] = 'Cards: quality of software';
$string['preset_cards_retro'] = 'Cards: sprint retrospective';
$string['preset_cards_roles'] = 'Cards: roles in a team';
$string['preset_cards_vmodel'] = 'Cards: phases and test levels of the V-model';
$string['preset_cards_waterfall'] = 'Cards: phases of the waterfall model';
$string['preset_kanban_library'] = 'Kanban: library board';
$string['preset_schedule_blank'] = 'Schedule: empty';
$string['preset_schedule_library'] = 'Schedule: library project';
$string['preset_scrum_library'] = 'Scrum: library sprint';
$string['preset_story_blank'] = 'User story: empty';
$string['preset_story_library'] = 'User story: reservation';
$string['preset_uml_activity_blank'] = 'Empty activity diagram';
$string['preset_uml_activity_library'] = 'Activity diagram: library';
$string['preset_uml_class_blank'] = 'Empty class diagram';
$string['preset_uml_class_library'] = 'Class diagram: library';
$string['preset_uml_component_blank'] = 'Empty component diagram';
$string['preset_uml_component_library'] = 'Component diagram: library';
$string['preset_uml_deployment_blank'] = 'Empty deployment diagram';
$string['preset_uml_deployment_library'] = 'Deployment diagram: library';
$string['preset_uml_sequence_blank'] = 'Empty sequence diagram';
$string['preset_uml_sequence_library'] = 'Sequence diagram: library';
$string['preset_uml_usecase_blank'] = 'Empty use case diagram';
$string['preset_uml_usecase_library'] = 'Use case diagram: library';
$string['preset_wbs_blank'] = 'WBS: empty';
$string['preset_wbs_library'] = 'WBS: library project';
$string['privacy:metadata'] = 'The ProjectLab filter does not store any personal data.';
$string['proc_add'] = 'Add to the sprint';
$string['proc_backlog'] = 'Backlog';
$string['proc_badsource'] = 'This text cannot be read {$a}';
$string['proc_burndown'] = 'Burndown of the sprint: points left by day';
$string['proc_capacity'] = 'Capacity in points';
$string['proc_check'] = 'Check';
$string['proc_check_benefit'] = 'The story says why (so that …)';
$string['proc_check_form'] = 'Every scenario has Given, When and Then, in this order';
$string['proc_check_goal'] = 'The story says what is wanted (I want …)';
$string['proc_check_role'] = 'The story says who (As a …)';
$string['proc_check_scenarios'] = 'There are enough complete scenarios';
$string['proc_check_terms'] = 'The required terms are used';
$string['proc_choose'] = 'Choose…';
$string['proc_committed'] = 'planned';
$string['proc_criteria'] = 'Acceptance criteria (Given / When / Then)';
$string['proc_cycle'] = 'Average cycle time in days';
$string['proc_day'] = 'Day';
$string['proc_days'] = 'Working days of a sprint';
$string['proc_done'] = 'Items done';
$string['proc_donepoints'] = 'points done';
$string['proc_event_absence'] = 'Absent';
$string['proc_event_add'] = 'Added to the sprint';
$string['proc_event_block'] = 'Blocked';
$string['proc_fivedays'] = 'Five days';
$string['proc_flow'] = 'Cumulative flow: items by column and day';
$string['proc_goalvalue'] = 'Value to deliver';
$string['proc_help_order'] = 'One card per line, in the correct order.';
$string['proc_help_scrum'] = 'Lines: days 5, capacity 30, member Ana 3, item US1 8 80 Name, block US1 sprint 1 day 1 for 2, absence Ana sprint 1 day 2, add US5 sprint 2 day 3, goal 200, must US1, solution US1 US2.';
$string['proc_help_sort'] = 'One category per line: Category: card; card';
$string['proc_item'] = '{$a->points} points, value {$a->value}, left {$a->left}';
$string['proc_met_capacity'] = 'The sprint fits into the capacity';
$string['proc_met_commitment'] = 'Everything in the sprint got finished';
$string['proc_met_must'] = 'The required items are done';
$string['proc_met_value'] = 'The value to deliver is reached';
$string['proc_must'] = 'Required items';
$string['proc_nextday'] = 'Next day';
$string['proc_nocategory'] = 'Without a category';
$string['proc_reset'] = 'Start over';
$string['proc_rule_scenarios'] = 'Complete scenarios required';
$string['proc_rule_terms'] = 'Required terms, separated by commas';
$string['proc_runsprint'] = 'Run the sprint';
$string['proc_score'] = 'Right: {$a->right} of {$a->total}';
$string['proc_source'] = 'The exercise as text';
$string['proc_sprint'] = 'Sprint';
$string['proc_story'] = 'User story';
$string['proc_story_hint'] = 'Write who wants what and why, then at least {$a} complete scenario(s).';
$string['proc_team'] = 'Team (points a day):';
$string['proc_vague'] = 'Words that cannot be tested: {$a}';
$string['proc_value'] = 'value';
$string['proc_when'] = 'sprint {$a->sprint}, day {$a->day}, days: {$a->days}';
$string['proc_wip'] = 'WIP limit';
$string['proc_workers'] = 'Workers';
$string['relation_aggregation'] = 'Aggregation';
$string['relation_association'] = 'Association';
$string['relation_async'] = 'Asynchronous message';
$string['relation_composition'] = 'Composition';
$string['relation_create'] = 'Creation';
$string['relation_dependency'] = 'Dependency';
$string['relation_extend'] = 'Extend';
$string['relation_flow'] = 'Flow';
$string['relation_generalization'] = 'Generalization';
$string['relation_include'] = 'Include';
$string['relation_realization'] = 'Realization';
$string['relation_reply'] = 'Reply';
$string['relation_sync'] = 'Synchronous call';
$string['type_abstract'] = 'Abstract class';
$string['type_action'] = 'Action';
$string['type_actor'] = 'Actor';
$string['type_alt'] = 'Alternative (alt)';
$string['type_artifact'] = 'Artifact';
$string['type_class'] = 'Class';
$string['type_component'] = 'Component';
$string['type_decision'] = 'Decision or merge';
$string['type_else'] = 'Else';
$string['type_end'] = 'End';
$string['type_enum'] = 'Enumeration';
$string['type_fork'] = 'Fork or join';
$string['type_interface'] = 'Interface';
$string['type_lane'] = 'Swimlane';
$string['type_lifeline'] = 'Lifeline';
$string['type_loop'] = 'Loop (loop)';
$string['type_node'] = 'Node';
$string['type_opt'] = 'Option (opt)';
$string['type_start'] = 'Start';
$string['type_system'] = 'System boundary';
$string['type_usecase'] = 'Use case';
$string['view_gantt'] = 'Gantt chart';
$string['view_load'] = 'Load of the resources';
$string['view_network'] = 'Network diagram';
$string['view_wbs'] = 'Work breakdown structure';
