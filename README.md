# ProjectLab filter for Moodle (filter_projectlab)

UML diagrams and software project management for secondary vocational schools. ProjectLab is a family of three plugins: `filter_projectlab` (diagrams and calculations in the browser), `tiny_projectlab` (a TinyMCE button) and `qtype_projectlab` (quiz questions graded on the server).

**Status: 0.1.0 alpha (phase 0).** The format, the engine and one read-only class diagram.

- `amd/src/engine/`: integer and fixed-point arithmetic, seeded random numbers, the diagram format.
- `docs/SEMANTICS.md`: the rules both the browser and the server follow.

## Embedding

```html
<div class="projectlab-embed" data-projectlab="1" data-preset="uml-class-library"></div>
```

`data-config` can hold a whole `projectlab-uml-v1` diagram instead of a preset name, and `data-title` a title.

## Development

```sh
node --import ./tests/register.mjs --test tests/unit/*.test.mjs
node --import ./tests/register.mjs tests/fixtures/make-vectors.mjs   # after a change to the engine
devtools/sync-projectlab.sh                                          # copy into the Moodle of WSL and build
```

The second command writes the shared vectors again; the sync script copies them to `qtype_projectlab/tests/fixtures`.

## License

GNU GPL v3 or later.
