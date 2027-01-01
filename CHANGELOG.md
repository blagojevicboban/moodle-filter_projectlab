# Changelog

## 1.2.0 - 2027-01-01

- Optional Lab Tutor: with the plugin `local_labtutor` installed and switched on, a tutor character beside an exercise gives three levels of hints, never the solution. Without that plugin nothing changes.

## 1.1.1 - 2026-12-30

- Security: with separate groups, a teacher without `moodle/site:accessallgroups` can no longer read the team project or the history of a group they do not belong to.
- Security: separate groups set only on the activity, and not on the course, now also limit the team projects, their overview and the class view.

## 1.1.0 - 2026-12-30

- Performance: moved all 20 remaining internal AMD modules behind a thin lazy entrypoint (`first.js` contribution reduced from 129.48 KB to 2.23 KB) and deduplicated `js_call_amd` per page with `WeakMap`.
- Themes: replaced CSS `filter: invert(...)` with explicit CSS variable dark (`vs-dark`) and high-contrast (`hc-black`) themes so SVG diagrams, Gantt charts, S-curves and risk matrices keep accurate colours.
- Curriculum presets (52 -> 66): added 14 new exercises with full Serbian (Latin and Cyrillic) translations — `form-projectbrief`, `form-pmp`, `form-procurement`, `form-qualityplan`, `cards-iso-constraints`, `cards-project-ops`, `cards-org-types`, `cards-raci`, `cards-itto`, `uml-class-solid`, `uml-class-patterns`, `uml-component-microservices`, `uml-deployment-microservices`, and `uml-activity-userflow`.
- Team work: expanded roles to 6 (`leader`, `analyst`, `developer`, `tester`, `designer`, `devops`).
- Fixed: a team project on a page that also has an ordinary exercise in an earlier text opened as a copy of one student.
- Fixed: the limits of work in progress on a Kanban board are passed on, so the class view shows them.
- Tests: added Privacy API PHPUnit tests (`tests/privacy/provider_test.php`) and a Behat rendering scenario (`tests/behat/render_exercise.feature`).

## 1.0.2 - 2026-12-28

- Fixed: Class view always said that the copies could not be loaded. The server now also returns the students who have not started.
- Fixed: in a course with separate groups the teacher gets the newest copies of their own groups, also when other groups have many copies.

## 1.0.1 - 2026-12-20

- Faster pages on the whole site: the internal modules are no longer part of the JavaScript that Moodle loads on every page (first.js). They are loaded only on pages that use the plugin.

## 1.0.0

- First stable release. The maturity is `MATURITY_STABLE`; the formats `projectlab-uml-v1`, `projectlab-plan-v1`, `projectlab-cards-v1`, `projectlab-scrum-v1`, `projectlab-doc-v1`, `projectlab-evm-v1`, `projectlab-quality-v1`, `projectlab-risk-v1`, `projectlab-procure-v1` and `projectlab-govern-v1` are frozen: a later version reads every diagram saved by this one.
- The 52 ready exercises are shown in Serbian (Latin or Cyrillic) on a page whose language is Serbian and in English elsewhere (`amd/src/presets_sr.js`). A class diagram keeps its English identifiers. A unit test fails when a text of a preset has no Serbian form, and the Serbian user story must pass the story checks.
- `docs/TEACHER-GUIDE.md`: which exercise and which check cover which topic of the two subjects, what is done in a real tool, how a task is graded, teams and class.
- Demo courses in English and Serbian (one page per exercise and a quiz of 13 questions graded on the server) are on demo.codelabedu.com.

## 0.9.0 (not released)

- Colour theme button on every exercise: light, dark and high contrast. The choice is kept in the browser under the same key as CodeLab (`codelab_theme`), so it follows the student through every lab; until a choice is made the exercise follows the colour mode of Moodle.
- Class view and Follow the teacher for exercises with `data-mode="edit"` (UML, plans and process exercises): a student's copy is kept on the server (`filter_projectlab_work`) and so follows the student to other devices, the teacher sees the copies of the class and broadcasts the exercise live (`filter_projectlab_live`), students are offered to follow it, with Take a copy, Stop following and Restore original. Capabilities `filter/projectlab:sharework`, `:viewclasswork` and `:broadcast`; five web services; old copies are removed by a scheduled task and when a user is deleted. Not for team project exercises (they have their own shared copy).
- Team project in the browser: an embed with `data-team="key"` and `data-mode="edit"` is worked on by the group together (UML, WBS and schedule); group and role choice, members, saving, news every 5 seconds, a message when a teammate saved first; the teacher gets a table of all groups and the history of each. Exercises of the process family are not yet supported.
- Team project, server side: one shared project per exercise and group (`filter_projectlab_team`), the last 50 changes with the author and role (`filter_projectlab_teamlog`) and the role each member took, leader, analyst or tester (`filter_projectlab_teamrole`).
- Web services `filter_projectlab_team_get`, `_save`, `_set_role`, `_overview` and `_history`. A save names the revision it started from; if somebody saved first nothing is written and the newer project is returned, so no change is lost silently.
- Capabilities `filter/projectlab:teamwork` (students, own group only) and `filter/projectlab:viewteams` (teachers, all groups or their own groups in separate-groups courses).
- Privacy provider exports and deletes roles and history of a user and clears the name from the shared project, the work of the group stays.
- No course backup of the team data: Moodle has no backup hooks for filters.

## 0.8.0 (not released)

- Stakeholders: power and interest from 1 to 10, the place of each on the grid (manage closely, keep satisfied, keep informed, monitor), how many to manage closely and who has the greatest power times interest; a student places them and works out the values the teacher asks for.
- Change requests against a baseline: the new duration and cost, the change in percent and who decides about each request (the project manager within a tolerance, else the control board); a student works out the asked values.
- Forms of sections (project charter, meeting minutes, change request, closing report, functional specification, test plan, test report): every section needs enough words, required terms must be used, words that cannot be tested are pointed out; the teacher writes the sections and an example text as text, English and Serbian (Latin and Cyrillic).
- New format `projectlab-govern-v1` and the kind `form` of `projectlab-doc-v1`, written as text by the teacher.
- Presets: `stakeholders-library`, `stakeholders-blank`, `change-library`, `form-charter`, `form-minutes`, `form-changerequest`, `form-closure`, `form-spec`, `form-testplan` and `form-testreport`.

## 0.7.0 (not released)

- Risks: a register with probability and impact from 1 to 5, the score and level (low, medium, high), the 5 by 5 matrix, the expected monetary value of each risk and the total, and the highest risk; a student works out the values the teacher asks for.
- Monte Carlo simulation of a schedule with three-point estimates (triangular, whole days, the same result for the same seed): the histogram of the project durations, the chance of meeting the deadline and the durations that 50, 80 and 90 percent of the runs do not exceed.
- Procurement: make or buy (cost of both ways, the cheaper one, the break-even quantity) and a weighted matrix of vendors; the same matrix chooses a life cycle model.
- New formats `projectlab-risk-v1` and `projectlab-procure-v1`, written as text by the teacher.
- Presets: `risk-library`, `risk-blank`, `montecarlo-library`, `makebuy-library`, `vendors-library`, `vendors-models` and cards on responses to a risk and on types of contract.

## 0.6.0 (not released)

- Earned value: a table of cumulative planned value, earned value and actual cost by period, the S-curve, and CV, SV, CPI, SPI, EAC (three methods), ETC, VAC, TCPI with the cost and schedule status; a student works out the values the teacher asks for and checks them.
- Quality charts: a Pareto chart with the vital few, and a control chart with 3-sigma limits and the signals (a point outside, a run of seven on one side).
- New formats `projectlab-evm-v1` and `projectlab-quality-v1`, written as text by the teacher.
- Presets: `evm-library`, `evm-blank`, `pareto-library`, `control-library` and cards on estimating methods, quality assurance and control, and the fishbone categories.

## 0.5.0 (not released)

- Process exercises with ready presets: cards to put in order or into categories (life cycle models, V-model, roles, quality, DevOps, retrospective), a Scrum sprint with backlog, scripted events and burndown, a Kanban board with limits of work in progress and cumulative flow, a user story with acceptance criteria checked in English and Serbian.
- New formats `projectlab-cards-v1`, `projectlab-scrum-v1`, `projectlab-kanban-v1` and `projectlab-doc-v1`.
- Cards and sprints can be written as text.

## 0.4.0 (not released)

- Plans in the new format `projectlab-plan-v1`: work breakdown structures and schedules, with ready and blank presets.
- WBS editor: structure table with codes, effort and dictionary, tree chart, work packages exported as activities.
- Schedule editor: activities with predecessors typed as text (FS, SS, FF, SF and lags), critical path and floats, network diagram, Gantt chart with draggable bars and baseline, resource load, three-point estimates, crashing costs, calendar with holidays.
- JSON, CSV, SVG and PNG export of plans.

## 0.3.0 (not released)

- Sequence diagrams (calls, replies, creation, `loop`, `opt`, `alt` and `else`), activity diagrams (decisions, forks, swimlanes), component and deployment diagrams, each with a ready and a blank preset.
- Comparison of the order, the text and the fragment of messages, of guards, and of control nodes by their place.
- Code skeleton of a class diagram in C#, Java and Python, in the editor.

## 0.2.0 (not released)

- Class and use case diagrams: all element and relation types, lines routed around the boxes, ready and blank presets.
- Diagram editor with touch and keyboard support, properties panel, undo and redo, zoom, JSON import and export, SVG and PNG export.
- `data-mode="edit"` opens an embedded diagram in the editor.
- Canonical form and comparison of diagrams, with synonyms, forbidden names and weights, and the marking of "find the errors" tasks.

## 0.1.0 (not released)

- Phase 0: plugin skeleton, `projectlab-uml-v1` format and validation, fixed-point and random number engine, read-only class diagram with one preset.
