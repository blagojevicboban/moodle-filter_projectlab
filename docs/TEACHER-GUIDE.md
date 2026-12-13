# ProjectLab teacher guide

ProjectLab simulates two subjects of the Serbian secondary school curriculum for IT technicians (Prosvetni glasnik
12/2024): Software development projects (third year: software development process, technical documentation, project
management; fourth year) and the elective Project management (basic terms, integration, scope, cost and quality, risk and
procurement). Everything runs in the browser; a graded task is checked again on the Moodle server, with the same integer
arithmetic as in the browser, so a student's result never depends on the device. The simulator does not show the name of
any commercial tool: the terms are the standard ones (UML 2.x, critical path method, earned value, Scrum, Kanban).

## How to use

1. Edit a page, label or quiz description, press the ProjectLab button of the editor and pick an exercise (or paste
   `<div data-projectlab="1" data-preset="uml-class-library" data-mode="edit"></div>`). Without `data-mode="edit"` the
   exercise shows its solution, with it the student works on it.
2. For a graded task add a question of the type *ProjectLab* to a quiz, pick the check (table below), draw or type the
   correct model and, where the check needs it, the faulty starting model. Press *Check the question* before you save: the
   correct answer must earn the full mark.
3. Add `data-team="project1"` to a diagram, a work breakdown structure or a schedule so that a group of the course edits
   one shared model (*Team work*): each student picks a role, the changes of everyone are kept with the name and the role,
   and the teacher opens *Teams* to see every group and the history. Process exercises (cards, Scrum, risks) are not team
   work: their state is the answer of one student.
4. During class open *Class* on an exercise to see what each student did, or *Broadcast live* to let them follow you.
5. The colour theme button (light, dark, high contrast) follows the student through every lab of the family.
6. Texts of the ready exercises are shown in Serbian (Latin or Cyrillic) on a page of a Serbian course and in English
   elsewhere. A question you write is shown exactly as you typed it.

## Topics, exercises and checks

| Topic of the curriculum | Exercises (`data-preset`) | Check of a question |
|---|---|---|
| Model of a system, UML, requirements to a functional specification | `uml-usecase-library`, `uml-usecase-blank`, `form-spec` | `uml_match`, `uml_errors`, `doc_lint` |
| Structural diagrams: class, component, deployment | `uml-class-library`, `uml-component-library`, `uml-deployment-library` and the `-blank` ones | `uml_match`, `uml_errors` |
| Behaviour diagrams: sequence, activity | `uml-sequence-library`, `uml-activity-library` and the `-blank` ones | `uml_match`, `uml_errors` |
| Software as a product, quality, roles in a team | `cards-quality`, `cards-roles` | `order_sort` |
| Life cycle and models: waterfall, V-model, iterative, agile | `cards-waterfall`, `cards-vmodel`, `cards-models`, `vendors-models` | `order_sort`, `risk` |
| DevOps and the role of testing | `cards-devops`, `cards-vmodel`, `form-testplan`, `form-testreport` | `order_sort`, `doc_lint` |
| Agile methods: Scrum, Kanban, user stories, retrospective | `scrum-library`, `kanban-library`, `story-library`, `story-blank`, `cards-retro` | `scrum_sim`, `doc_lint`, `order_sort` |
| Technical documentation by phase | `form-charter`, `form-spec`, `form-minutes`, `form-testplan`, `form-testreport`, `form-closure` | `doc_lint` |
| Scope: requirements, work breakdown, verification | `wbs-library`, `wbs-blank`, `story-library` | `wbs`, `find_errors` |
| Integration: plan, execution, change control, closing | `change-library`, `form-changerequest`, `form-closure`, `form-charter` | `risk` (change), `doc_lint` |
| Planning: schedule, network, critical path, Gantt | `schedule-library`, `schedule-blank` | `cpm`, `gantt_target`, `find_errors` |
| Cost and quality: estimating, earned value, Pareto, fishbone, control chart | `cards-estimating`, `evm-library`, `evm-blank`, `pareto-library`, `control-library`, `cards-fishbone`, `cards-quality-work` | `order_sort`, `evm` |
| Risk: register, matrix, expected value, responses, Monte Carlo | `risk-library`, `risk-blank`, `cards-risk-response`, `montecarlo-library` | `risk`, `order_sort` |
| Procurement: contracts, make or buy, choosing a vendor | `cards-contracts`, `makebuy-library`, `vendors-library` | `order_sort`, `risk` |
| Basic terms, stakeholders | `stakeholders-library`, `stakeholders-blank` | `risk` (stakeholders) |

`find_errors` (find the wrong rows of a faulty exercise and say why) works with the plan and process kinds: a WBS, a
schedule, cards, a Scrum sprint, a story, a form, earned value, risks, Monte Carlo, make or buy, vendors, stakeholders
and change requests. The student marks the rows that are wrong and writes a reason; the reason is part of the answer and
you read it in the review of the attempt.

## Real names to say aloud

| In ProjectLab | In a real project |
|---|---|
| Class, use case, sequence, activity, component and deployment diagram | The same UML 2.x diagrams in any modelling tool |
| Schedule with durations and dependencies | A network plan and a Gantt chart in a project tool |
| Earned value (PV, EV, AC, CPI, SPI, EAC) | The same indices in reports to the sponsor |
| Scrum sprint, Kanban board | A board of a team tool |
| Forms (charter, minutes, change request, test plan) | Templates of the school or of the company |

## What ProjectLab does not cover

- **Version control, GitHub, issues and workflows (YAML)**: ShellLab. **Running and testing code**: CodeLab and TestLab.
  **ER diagrams and SQL**: CodeLab and DBLab. Containers and microservices as a practice: ShellLab (Docker) later.
- **Installing and configuring a modelling tool** and the screens of commercial tools: do these in the real tool; the
  outcomes about modelling and reasoning are covered here.
- **Business plan of the elective Entrepreneurship** (SWOT, PEST): not part of the 1.0.0 library.
- **Synchronising** with outside tools is not done.

## How a task is graded

- *Comparing a model* (`uml_match`, `uml_errors`, `wbs`): elements and relations are matched by type and name after the
  names are normalised; accepted synonyms are listed in the question (`Copy = Exemplar`). Weights of elements, relations
  and members and a penalty for extra items are set in the form. The result is by elements and thresholds, never by
  pixels or exact text.
- *Working out numbers* (`cpm`, `gantt_target`, `evm`, `risk`, Monte Carlo): the server repeats the calculation on the
  student's input. Money is in whole units; indices and percents are fixed point with the rounding of `docs/SEMANTICS.md`;
  chance in Monte Carlo is the same for the same seed.
- *Documents* (`doc_lint`): the words per section, the required terms and the words that cannot be tested (`fast`,
  `easy`) are checked, in English and Serbian, Latin and Cyrillic. The content is not judged.
- *Process exercises* (`order_sort`, `scrum_sim`): order or category of cards; the sprint is simulated with the seed of the
  task, so the outcome the student predicts is the one the server computes.

## Teams and the class

*Team work* keeps one project per exercise and group in the database of the filter, not in the course backup (Moodle has
no backup hooks for filters). Saving is by revision: if two students save at once, the later one is refused and receives
the newer project. *Class* and *Broadcast live* work with `data-mode="edit"`. Privacy: the plugin exports and deletes the
roles and the history of a user; the shared project of the group stays and keeps no name.
