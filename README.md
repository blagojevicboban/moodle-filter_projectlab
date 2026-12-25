# ProjectLab filter for Moodle (filter_projectlab)

**Website:** [ProjectLab on CodeLab Edu](https://codelabedu.com/uml-project-management-moodle) · [playground](https://codelabedu.com/play-projectlab) · [free question packs](https://codelabedu.com/packs)

UML diagrams and software project management for secondary vocational schools. ProjectLab is a family of three plugins: `filter_projectlab` (diagrams and calculations in the browser), `tiny_projectlab` (a TinyMCE button) and `qtype_projectlab` (quiz questions graded on the server).

**Status: 1.0.0 stable.** UML diagrams (class, use case, sequence, activity, component, deployment) with an editor, comparison with a correct diagram and code skeletons; project plans: work breakdown structure, critical path, network diagram, Gantt chart, resource load, three-point estimates and crashing; the development process: cards on life cycle models, roles and quality, a Scrum sprint simulation, a Kanban board and user stories; costs and quality: earned value with the S-curve, indices and forecasts, a Pareto chart and a control chart; risks and procurement: a risk register with the matrix and expected values, a Monte Carlo simulation of a schedule, make or buy and a weighted matrix of vendors; project documents: stakeholders on the power and interest grid, change requests with who decides, and forms of sections (charter, minutes, closing report, specification, test plan). Team work: a group works on one shared project with roles, the teacher sees all groups and their history; the class view and Follow the teacher; a colour theme button; find-the-errors exercises (with the question type).

- `amd/src/engine/`: integer and fixed-point arithmetic, seeded random numbers, the formats of diagrams and plans, the critical path and the marking.
- `amd/src/ui/`: the drawing and the editor. Choose a type and tap where it goes, tap two elements to join them, drag, pinch to zoom; undo and redo; everything also from the keyboard. A diagram can be saved as JSON, SVG or PNG and a JSON fragment added to another one.
- `docs/SEMANTICS.md`: the rules both the browser and the server follow.

## Language

The ready exercises are shown in Serbian, Latin or Cyrillic, when the language of the page is Serbian, and in English otherwise. `data-config` and the questions you write are shown as typed. See `docs/TEACHER-GUIDE.md` for the topics each exercise covers.

## Embedding

```html
<div class="projectlab-embed" data-projectlab="1" data-preset="uml-class-library"></div>
```

The presets are `uml-<kind>-library` (an example) and `uml-<kind>-blank`, where the kind is `class`, `usecase`, `sequence`, `activity`, `component` or `deployment`. Plans have the presets `wbs-library`, `schedule-library`, `wbs-blank` and `schedule-blank`. The process exercises have the presets `cards-waterfall`, `cards-vmodel`, `cards-models`, `cards-roles`, `cards-quality`, `cards-devops`, `cards-retro`, `scrum-library`, `kanban-library`, `story-library`, `story-blank`, `cards-estimating`, `cards-quality-work`, `cards-fishbone`, `evm-library`, `evm-blank`, `pareto-library`, `control-library`, `cards-risk-response`, `cards-contracts`, `risk-library`, `risk-blank`, `montecarlo-library`, `makebuy-library`, `vendors-library` and `vendors-models`; without `data-mode="edit"` they show the solution, with it they are shuffled or empty and check themselves. Continuous integration is covered as the order of its stages only; running workflows belongs to ShellLab. `data-config` can hold a whole `projectlab-uml-v1` diagram `projectlab-plan-v1` plan or process exercise instead of a preset name, `data-title` a title, and `data-mode="edit"` opens the diagram in the editor. What a student draws on a page is not saved on the server; use a quiz question for that.

## Development

```sh
node --import ./tests/register.mjs --test tests/unit/*.test.mjs
node --import ./tests/register.mjs tests/fixtures/make-vectors.mjs   # after a change to the engine
devtools/sync-projectlab.sh                                          # copy into the Moodle of WSL and build
```

The second command writes the shared vectors again; the sync script copies them to `qtype_projectlab/tests/fixtures`.

After the sync, in the Moodle of WSL, `php filter/projectlab/devtools/projectlabtest.php` makes a test page and a sample question and prints their addresses; `devtools/cdp-projectlab.mjs` checks them in a headless browser, with a mouse and with touch on a phone width.

## Support the project

This plugin is free and open source, and every feature in it stays free. If it is useful in your teaching, you can support its development:

- [Sponsor on GitHub](https://github.com/sponsors/blagojevicboban)
- [Donate via PayPal](https://paypal.me/blagojevicboban)

A donation is voluntary. It does not unlock features or buy support. Bug reports and ideas are just as welcome in the issue tracker of this repository.

## License

GNU GPL v3 or later.
