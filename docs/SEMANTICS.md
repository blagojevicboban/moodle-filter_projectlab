# ProjectLab semantics (draft, 0.1)

This file is the single source of truth for the JavaScript engine (`filter_projectlab/amd/src/engine`) and its PHP copy
(`qtype_projectlab/classes/local/engine`). Both are tested against the same vectors in `tests/fixtures`.

## 1. Numbers (`fixed`)

- Every value is an integer in the range `-(2^53 - 1) .. 2^53 - 1`. A result outside it is an error, on both sides.
- Ratios, indices and percentages are stored times 1000: `1000` is 1.000 or 100 %, `125` is 12.5 %.
- Money is stored in the smallest unit of the currency.
- Rounding is to the nearest integer and a half goes up, towards positive infinity: `2.5` gives `3`, `-2.5` gives `-2`.
- `a * b / c` is computed as one product followed by one division, so there is one rounding. The product itself must be
  in range.
- Typed numbers use a point or a comma, no thousands separators, and at most the allowed number of decimals.

## 2. Randomness (`prng`)

- xorshift32 with shifts 13, 17, 5. The seed is the low 32 bits of the task seed; seed 0 is replaced by `0x9E3779B9`.
- `next()` is in `1 .. 2^32 - 1`.
- `int(min, max)` takes `next() - 1` and rejects values in the incomplete last block, so there is no modulo bias.
- `shuffle` is Fisher-Yates from the last item down, with `int(0, i)`.

## 3. The `projectlab-uml-v1` format

```json
{
  "schema": "projectlab-uml-v1",
  "kind": "class",
  "meta": {"title": "Library", "accept": {"Member": ["Reader"]}},
  "elements": [{"id": "c1", "type": "class", "name": "Member", "attrs": ["- name: String"], "ops": [], "x": 0, "y": 0}],
  "relations": [{"type": "association", "from": "c1", "to": "c1", "multFrom": "1", "multTo": "0..*", "name": ""}]
}
```

- Kinds: `class`, `usecase`, `component`, `deployment`, `sequence`, `activity`. Version 0.1 understands the first two;
  the others give `kind_unsupported`.
- Class elements: `class`, `interface`, `abstract`, `enum`. Class relations: `association`, `aggregation`,
  `composition`, `generalization`, `realization`, `dependency`.
- Use case elements: `actor`, `usecase`, `system`. A use case or actor can name a `system` element as `parent`.
  Use case relations: `association`, `include`, `extend`, `generalization`.
- Direction: the whole of an aggregation or composition is `from`. In a generalization or realization `from` is the
  child or the implementing class. A dependency, `include` or `extend` points from `from` to `to`.
- `x` and `y` (0 to 10000) only place the drawing and are never graded.
- Names and ids: ids are `[A-Za-z0-9_-]{1,32}` and unique; a name is not blank and at most 100 code points. Blank means
  only spaces, tabs and line breaks.
- Multiplicity: `*`, a number, or `lower..upper` with `upper` a number not below `lower`, or `*`.
- Limits: 256 KiB of JSON, 200 elements, 400 relations, 50 attributes or operations of 200 code points.

**Validation is structural only.** It does not reject bad UML (a realization of a class, an `include` from an actor):
the error-finding exercises need such diagrams.

### Error codes

`not_json`, `too_large`, `not_object`, `schema`, `kind`, `kind_unsupported`, `meta`, `elements`, `element`,
`element_id`, `element_type`, `element_name`, `element_members`, `element_position`, `element_parent`, `relations`,
`relation`, `relation_type`, `relation_end`, `multiplicity`, `relation_name`. Both sides report the same codes in the
same order, each once.

## 4. Not defined yet

Written with the phase that needs them: the canonical form of a diagram and partial points (A), the calendar and the
critical path (C), Scrum and Kanban (D), earned value (E), risk and Monte Carlo (F).
