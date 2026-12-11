# ProjectLab filter for Moodle (filter_projectlab)

UML diagrams and software project management for secondary vocational schools. ProjectLab is a family of three plugins: `filter_projectlab` (diagrams and calculations in the browser), `tiny_projectlab` (a TinyMCE button) and `qtype_projectlab` (quiz questions graded on the server).

**Status: 0.3.0 alpha (phase B).** Class, use case, sequence, activity, component and deployment diagrams: drawing, an editor and the comparison with a correct diagram; the code skeleton of a class diagram in C#, Java and Python.

- `amd/src/engine/`: integer and fixed-point arithmetic, seeded random numbers, the diagram format and the comparison of two diagrams.
- `amd/src/ui/`: the drawing and the editor. Choose a type and tap where it goes, tap two elements to join them, drag, pinch to zoom; undo and redo; everything also from the keyboard. A diagram can be saved as JSON, SVG or PNG and a JSON fragment added to another one.
- `docs/SEMANTICS.md`: the rules both the browser and the server follow.

## Embedding

```html
<div class="projectlab-embed" data-projectlab="1" data-preset="uml-class-library"></div>
```

The presets are `uml-<kind>-library` (an example) and `uml-<kind>-blank`, where the kind is `class`, `usecase`, `sequence`, `activity`, `component` or `deployment`. `data-config` can hold a whole `projectlab-uml-v1` diagram instead of a preset name, `data-title` a title, and `data-mode="edit"` opens the diagram in the editor. What a student draws on a page is not saved on the server; use a quiz question for that.

## Development

```sh
node --import ./tests/register.mjs --test tests/unit/*.test.mjs
node --import ./tests/register.mjs tests/fixtures/make-vectors.mjs   # after a change to the engine
devtools/sync-projectlab.sh                                          # copy into the Moodle of WSL and build
```

The second command writes the shared vectors again; the sync script copies them to `qtype_projectlab/tests/fixtures`.

After the sync, in the Moodle of WSL, `php filter/projectlab/devtools/projectlabtest.php` makes a test page and a sample question and prints their addresses; `devtools/cdp-projectlab.mjs` checks them in a headless browser, with a mouse and with touch on a phone width.

## License

GNU GPL v3 or later.
