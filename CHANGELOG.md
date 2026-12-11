# Changelog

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
