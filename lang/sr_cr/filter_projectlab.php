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
 * Language strings for filter_projectlab, language 'sr_cr'.
 *
 * @package    filter_projectlab
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */

$string['col_actions'] = 'Радње';
$string['col_after'] = 'Претходници';
$string['col_code'] = 'Шифра';
$string['col_cost'] = 'Трошак по скраћеном дану';
$string['col_critical'] = 'Критична';
$string['col_delay'] = 'Не пре дана';
$string['col_duration'] = 'Трајање';
$string['col_ef'] = 'EF';
$string['col_effort'] = 'Обим посла';
$string['col_es'] = 'ES';
$string['col_float'] = 'Резерва';
$string['col_id'] = 'Ознака';
$string['col_lf'] = 'LF';
$string['col_likely'] = 'Вероватно';
$string['col_ls'] = 'LS';
$string['col_min'] = 'Најкраће';
$string['col_name'] = 'Назив';
$string['col_note'] = 'Опис у речнику';
$string['col_optimistic'] = 'Оптимистично';
$string['col_pessimistic'] = 'Песимистично';
$string['col_who'] = 'Ресурси';
$string['editor_add'] = 'Додај:';
$string['editor_attrs'] = 'Атрибути, по један у реду';
$string['editor_code'] = 'Код';
$string['editor_codesave'] = 'Сачувај код';
$string['editor_connect'] = 'Повежи:';
$string['editor_delete'] = 'Обриши';
$string['editor_earlier'] = 'Раније';
$string['editor_error_else'] = 'Грана else припада алтернативи: прво додајте алт.';
$string['editor_error_full'] = 'Дијаграм је пун: ништа више се не може додати.';
$string['editor_error_import'] = 'Ово није ProjectLab дијаграм у облику JSON.';
$string['editor_error_kind'] = 'Увезени дијаграм је друге врсте.';
$string['editor_error_mult'] = 'Мултиплицитет се пише као 1, *, 0..* или 2..5.';
$string['editor_error_name'] = 'Име не може бити празно.';
$string['editor_error_png'] = 'Слика PNG није могла да се направи. Користите SVG.';
$string['editor_error_system'] = 'Овај елемент не може да се повеже.';
$string['editor_exportjson'] = 'Сачувај JSON';
$string['editor_exportpng'] = 'Сачувај PNG';
$string['editor_exportsvg'] = 'Сачувај SVG';
$string['editor_fragment'] = 'Фрагмент';
$string['editor_guard'] = 'Услов (guard)';
$string['editor_height'] = 'Висина';
$string['editor_hint_from'] = 'Изаберите први елемент везе.';
$string['editor_hint_place'] = 'Додирните место за нови елемент.';
$string['editor_hint_to'] = 'Изаберите други елемент везе.';
$string['editor_import'] = 'Отвори JSON';
$string['editor_importdo'] = 'Додај у дијаграм';
$string['editor_importfile'] = 'Датотека';
$string['editor_importtext'] = 'или овде налепите JSON';
$string['editor_keys'] = 'Тастатура: Tab прелази са ставке на ставку, Enter бира, стрелице померају изабране елементе, Delete брише, Ctrl+Z и Ctrl+Y поништавају и враћају, + и - увећавају и умањују, 0 приказује све.';
$string['editor_label'] = 'Назив везе';
$string['editor_language'] = 'Језик';
$string['editor_later'] = 'Касније';
$string['editor_message'] = 'Порука';
$string['editor_multfrom'] = 'Мултиплицитет на почетку';
$string['editor_multto'] = 'Мултиплицитет на крају';
$string['editor_name'] = 'Име';
$string['editor_nofragment'] = 'Нема';
$string['editor_nothing'] = 'Додајте елемент или изаберите постојећи да га измените. За везу изаберите врсту везе па два елемента.';
$string['editor_ops'] = 'Операције, по једна у реду';
$string['editor_properties'] = 'Својства';
$string['editor_redo'] = 'Врати';
$string['editor_rolefrom'] = 'Улога на почетку';
$string['editor_roleto'] = 'Улога на крају';
$string['editor_selectall'] = 'Изабери све';
$string['editor_swap'] = 'Обрни смер';
$string['editor_toolbar'] = 'Алати за дијаграм';
$string['editor_type'] = 'Врста';
$string['editor_undo'] = 'Поништи';
$string['editor_width'] = 'Ширина';
$string['editor_zoomfit'] = 'Прикажи све';
$string['editor_zoomin'] = 'Увећај';
$string['editor_zoomout'] = 'Умањи';
$string['error_config'] = 'Ова ProjectLab вежба не може да се прочита ({$a}).';
$string['filtername'] = 'ProjectLab';
$string['plan_activities'] = 'Радни пакети као активности';
$string['plan_addactivity'] = 'Додај активност';
$string['plan_addchild'] = 'Додај део';
$string['plan_addroot'] = 'Додај пројекат';
$string['plan_baseline'] = 'Запамти основни план';
$string['plan_capacity'] = 'Капацитет';
$string['plan_cost'] = 'Трошак скраћивања: {$a}.';
$string['plan_details'] = 'Процене и скраћивање';
$string['plan_down'] = 'Помери наниже';
$string['plan_estimate'] = '{$a->id}: очекивано {$a->expected}, одступање {$a->deviation}.';
$string['plan_exportcsv'] = 'CSV';
$string['plan_holidays'] = 'Празници (датуми)';
$string['plan_indent'] = 'Учини делом претходне ставке';
$string['plan_invalid'] = 'Та вредност не може да се употреби.';
$string['plan_newactivity'] = 'Нова активност';
$string['plan_newitem'] = 'Нова ставка';
$string['plan_outdent'] = 'Помери ниво изнад';
$string['plan_overload'] = 'Преоптерећење: {$a->name}, дани {$a->days}.';
$string['plan_pert'] = 'Одступање критичног пута: {$a}.';
$string['plan_projectduration'] = 'Трајање пројекта (дани)';
$string['plan_remove'] = 'Уклони';
$string['plan_start'] = 'Први дан пројекта';
$string['plan_summary'] = 'Трајање пројекта: {$a->duration} дана. Критичне активности: {$a->critical}.';
$string['plan_up'] = 'Помери навише';
$string['pluginname'] = 'ProjectLab';
$string['preset_cards_devops'] = 'Картице: ток DevOps фаза';
$string['preset_cards_models'] = 'Картице: који модел животног циклуса одговара';
$string['preset_cards_quality'] = 'Картице: квалитет софтвера';
$string['preset_cards_retro'] = 'Картице: ретроспектива спринта';
$string['preset_cards_roles'] = 'Картице: улоге у тиму';
$string['preset_cards_vmodel'] = 'Картице: фазе и нивои тестирања В-модела';
$string['preset_cards_waterfall'] = 'Картице: фазе модела водопада';
$string['preset_kanban_library'] = 'Канбан: табла за библиотеку';
$string['preset_schedule_blank'] = 'План активности: празан';
$string['preset_schedule_library'] = 'План активности: пројекат библиотеке';
$string['preset_scrum_library'] = 'Сцрум: спринт за библиотеку';
$string['preset_story_blank'] = 'Корисничка прича: празна';
$string['preset_story_library'] = 'Корисничка прича: резервација';
$string['preset_uml_activity_blank'] = 'Празан дијаграм активности';
$string['preset_uml_activity_library'] = 'Дијаграм активности: библиотека';
$string['preset_uml_class_blank'] = 'Празан дијаграм класа';
$string['preset_uml_class_library'] = 'Класни дијаграм: библиотека';
$string['preset_uml_component_blank'] = 'Празан дијаграм компоненти';
$string['preset_uml_component_library'] = 'Дијаграм компоненти: библиотека';
$string['preset_uml_deployment_blank'] = 'Празан дијаграм распоређивања';
$string['preset_uml_deployment_library'] = 'Дијаграм распоређивања: библиотека';
$string['preset_uml_sequence_blank'] = 'Празан дијаграм секвенце';
$string['preset_uml_sequence_library'] = 'Дијаграм секвенце: библиотека';
$string['preset_uml_usecase_blank'] = 'Празан дијаграм случајева употребе';
$string['preset_uml_usecase_library'] = 'Дијаграм случајева употребе: библиотека';
$string['preset_wbs_blank'] = 'WBS: празан';
$string['preset_wbs_library'] = 'WBS: пројекат библиотеке';
$string['privacy:metadata'] = 'ProjectLab филтер не чува личне податке.';
$string['proc_add'] = 'Додај у спринт';
$string['proc_backlog'] = 'Списак захтева (backlog)';
$string['proc_badsource'] = 'Овај текст не може да се прочита {$a}';
$string['proc_burndown'] = 'Графикон сагоревања: преостали бодови по данима';
$string['proc_capacity'] = 'Капацитет у бодовима';
$string['proc_check'] = 'Провери';
$string['proc_check_benefit'] = 'Прича каже зашто (како бих …)';
$string['proc_check_form'] = 'Сваки сценарио има Дато, Када и Онда, тим редом';
$string['proc_check_goal'] = 'Прича каже шта се жели (желим …)';
$string['proc_check_role'] = 'Прича каже ко (Као …)';
$string['proc_check_scenarios'] = 'Има довољно потпуних сценарија';
$string['proc_check_terms'] = 'Употребљени су обавезни појмови';
$string['proc_choose'] = 'Изаберите…';
$string['proc_committed'] = 'планирано';
$string['proc_criteria'] = 'Критеријуми прихватања (Дато / Када / Онда)';
$string['proc_cycle'] = 'Просечно време циклуса у данима';
$string['proc_day'] = 'Дан';
$string['proc_days'] = 'Радних дана у спринту';
$string['proc_done'] = 'Завршених ставки';
$string['proc_donepoints'] = 'завршено бодова';
$string['proc_event_absence'] = 'Одсуство';
$string['proc_event_add'] = 'Додато у спринт';
$string['proc_event_block'] = 'Блокада';
$string['proc_fivedays'] = 'Пет дана';
$string['proc_flow'] = 'Кумулативни дијаграм тока: ставке по колонама и данима';
$string['proc_goalvalue'] = 'Вредност коју треба испоручити';
$string['proc_help_order'] = 'По једна картица у реду, исправним редоследом.';
$string['proc_help_scrum'] = 'Редови: days 5, capacity 30, member Ana 3, item US1 8 80 Назив, block US1 sprint 1 day 1 for 2, absence Ana sprint 1 day 2, add US5 sprint 2 day 3, goal 200, must US1, solution US1 US2.';
$string['proc_help_sort'] = 'По једна категорија у реду: Категорија: картица; картица';
$string['proc_item'] = '{$a->points} бодова, вредност {$a->value}, преостало {$a->left}';
$string['proc_met_capacity'] = 'Спринт стаје у капацитет';
$string['proc_met_commitment'] = 'Све из спринта је завршено';
$string['proc_met_must'] = 'Обавезне ставке су завршене';
$string['proc_met_value'] = 'Испоручена је тражена вредност';
$string['proc_must'] = 'Обавезне ставке';
$string['proc_nextday'] = 'Следећи дан';
$string['proc_nocategory'] = 'Без категорије';
$string['proc_reset'] = 'Испочетка';
$string['proc_rule_scenarios'] = 'Потребних потпуних сценарија';
$string['proc_rule_terms'] = 'Обавезни појмови, одвојени зарезом';
$string['proc_runsprint'] = 'Покрени спринт';
$string['proc_score'] = 'Тачно: {$a->right} од {$a->total}';
$string['proc_source'] = 'Задатак као текст';
$string['proc_sprint'] = 'Спринт';
$string['proc_story'] = 'Корисничка прича';
$string['proc_story_hint'] = 'Напишите ко, шта и зашто жели, па најмање {$a} потпуних сценарија.';
$string['proc_team'] = 'Тим (бодова дневно):';
$string['proc_vague'] = 'Речи које се не могу проверити: {$a}';
$string['proc_value'] = 'вредност';
$string['proc_when'] = 'спринт {$a->sprint}, дан {$a->day}, дана: {$a->days}';
$string['proc_wip'] = 'WIP ограничење';
$string['proc_workers'] = 'Радника';
$string['relation_aggregation'] = 'Агрегација';
$string['relation_association'] = 'Асоцијација';
$string['relation_async'] = 'Асинхрона порука';
$string['relation_composition'] = 'Композиција';
$string['relation_create'] = 'Стварање';
$string['relation_dependency'] = 'Зависност';
$string['relation_extend'] = 'Проширење (extend)';
$string['relation_flow'] = 'Ток';
$string['relation_generalization'] = 'Наслеђивање';
$string['relation_include'] = 'Укључивање (include)';
$string['relation_realization'] = 'Реализација';
$string['relation_reply'] = 'Одговор';
$string['relation_sync'] = 'Синхрони позив';
$string['type_abstract'] = 'Апстрактна класа';
$string['type_action'] = 'Акција';
$string['type_actor'] = 'Актер';
$string['type_alt'] = 'Алтернатива (alt)';
$string['type_artifact'] = 'Артефакт';
$string['type_class'] = 'Класа';
$string['type_component'] = 'Компонента';
$string['type_decision'] = 'Одлука или спајање';
$string['type_else'] = 'Иначе (else)';
$string['type_end'] = 'Крај';
$string['type_enum'] = 'Набрајање';
$string['type_fork'] = 'Разгранавање или синхронизација';
$string['type_interface'] = 'Интерфејс';
$string['type_lane'] = 'Трака';
$string['type_lifeline'] = 'Линија живота';
$string['type_loop'] = 'Петља (loop)';
$string['type_node'] = 'Чвор';
$string['type_opt'] = 'Опција (opt)';
$string['type_start'] = 'Почетак';
$string['type_system'] = 'Граница система';
$string['type_usecase'] = 'Случај употребе';
$string['view_gantt'] = 'Гантов дијаграм';
$string['view_load'] = 'Оптерећење ресурса';
$string['view_network'] = 'Мрежни дијаграм';
$string['view_wbs'] = 'Структура поделе посла (WBS)';
