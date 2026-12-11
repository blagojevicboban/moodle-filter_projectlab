# ProjectLab semantics (draft, 0.2)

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

- Kinds: `class`, `usecase`, `component`, `deployment`, `sequence`, `activity`. Version 0.2 understands the first two;
  the others give `kind_unsupported`.
- Class elements: `class`, `interface`, `abstract`, `enum`. Class relations: `association`, `aggregation`,
  `composition`, `generalization`, `realization`, `dependency`.
- Use case elements: `actor`, `usecase`, `system`. A use case or actor can name a `system` element as `parent`.
  Use case relations: `association`, `include`, `extend`, `generalization`.
- Direction: the whole of an aggregation or composition is `from`. In a generalization or realization `from` is the
  child or the implementing class. A dependency, `include` or `extend` points from `from` to `to`.
- `x` and `y` (0 to 10000) only place the drawing and are never graded. A `system` may also have `w` and `h`
  (100 to 10000), the size of its boundary; they are not graded either (`element_position` when wrong).
- `meta.accept` maps a name to a list of other names that are accepted for it; `meta.forbidden` is a list of names
  that a student diagram must not contain (`meta` when wrong).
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

## 4. Canonical form (`uml/canon`)

Comparison never looks at ids, positions or sizes, only at the canonical form of names, members and multiplicities.

### 4.1 Names

The canonical form of a name: Unicode NFC, each code point lower-cased on its own (U+0130 becomes `i`), then spaces,
tabs, line breaks, no-break spaces and underscores removed. `Library Member`, `library_member` and `LibraryMember` are
the same name. Diacritics and alphabets are significant (`Clan` is not `Član`): the teacher adds them as synonyms.

**Synonyms** come from `meta.accept` of the reference and from the question; both are added together. They hold for
element names, member names and type names.

### 4.2 Members

A line of `attrs` or `ops` is an **operation** when it contains `(`, otherwise an **attribute**, wherever it was typed.

- A leading `+`, `-`, `#` or `~` is the visibility.
- Attribute: `name` up to `:`, the type after it. A default value (`= ...`) is ignored.
- Operation: `name` up to `(`; the parameters up to the last `)`, split at commas outside `<>`; of each parameter
  only the type counts (the part after `:`, or the whole parameter without one); the return type after `:`.
- The type `void` is the same as no type.

### 4.3 Multiplicities

`lower..upper` without leading zeros: `*` is `0..*`, `3` is `3..3`. An empty or absent multiplicity is "none".

## 5. Comparison (`uml_match`)

Both diagrams have to be of the same kind. All numbers are integers; a **score** of an item is 0 to 1000.

### 5.1 Which element is which

One reference element is paired with at most one answer element. Four passes, each over the reference elements in their
order, taking the first free answer element that fits:

1. same canonical name and same type,
2. synonym and same type,
3. same canonical name, other type,
4. synonym, other type.

A fifth step: when both diagrams have exactly one `system` and both are still free, they are paired whatever their
names, and count as correctly named.

Score of a paired element: 1000, minus 500 for a wrong type, minus 250 when the reference element is inside a system
boundary and the answer element is not inside the paired one. A missing element scores 0.

### 5.2 Members

Compared inside paired elements, attributes with attributes and operations with operations: first by canonical name,
then by synonym. A found member scores 1000, minus 250 for each of: visibility, type, parameter types. An aspect
that the reference does not give (no visibility, no type) is not checked. Parameter types of an operation are always
checked.

### 5.3 Relations

A reference relation can be paired with an answer relation that joins the paired elements of its two ends, in either
direction. The score of a possible pair:

- 400 for the connection,
- 300 for the same type,
- 100 for the right direction (only with the right type),
- 100 for each end whose multiplicity is right; an end without a multiplicity in the reference counts as right.

Direction matters for every type except `association`: `from` and `to` must not be swapped. Multiplicities belong to
the element at their end, so they are compared element by element even when the line was drawn the other way. A
relation from an element to itself takes the better of both orientations (its direction is always right).

Pairs are taken greedily: highest score first, then the earlier reference relation, then the earlier answer relation.
Names of relations and roles are not graded.

### 5.4 Weights, penalties and the mark

- Weights (0 to 10): element 2, relation 2, member 1 unless the question says otherwise. Weight 0 means that kind of
  item is neither graded nor penalised.
- `got = sum(weight * score)` over the reference items, `max = sum(weight * 1000)`.
- **Extra** items cost `weight * penalty` each; `penalty` is 0 to 1000, by default 500. Extra are: answer elements and
  relations that were not paired, and members that were not paired in an element whose reference lists any members.
- **Forbidden** names (`meta.forbidden` of the reference and the question): every answer element with such a name costs
  `element weight * 1000` (at least weight 1), on top of being extra.
- `net = max(0, got - cost)`.

**Starting diagram.** When the task gives a diagram to complete, what it already contains earns nothing:
`fraction = ratio(max(0, net(answer) - net(start)), max - net(start))`. Without one,
`fraction = ratio(net(answer), max)`. `ratio` is times 1000, rounded as in section 1. When there is nothing to earn
(`max - net(start) <= 0`), the fraction is 0.

## 6. Finding errors (`uml_errors`)

The student gets a diagram with deliberate errors and corrects it. The teacher gives that diagram and the correct one.
Items are paired as in section 5. Every reference item (element, member, relation) is then **absent** or **present**
with a set of **wrong aspects**:

| Item | Aspects |
|---|---|
| element | `type`, `parent` |
| member | `visibility`, `type`, `params` |
| relation | `type`, `direction`, `multFrom`, `multTo` |

`direction` is only wrong on a relation whose type is right. Extra and forbidden items are known by their kind and
canonical names (and for relations the type), so that they can be recognised in another diagram.

- The **defects** are those of the faulty diagram: one for each absent item, one for each wrong aspect of a present
  item, one for each extra item.
- An absent item is **fixed** when it is now present without wrong aspects. A wrong aspect is fixed when the item is
  present and the aspect is right: deleting a wrong item fixes nothing. An extra item is fixed when it is gone.
- A **new error** is: an item that had no defect and is now absent or has a wrong aspect (one per item), a new wrong
  aspect of an item that already had a wrong one (one each), and an extra item that the faulty diagram did not have.
- `fraction = ratio(max(0, fixed * 1000 - new * penalty), defects * 1000)`. A faulty diagram without defects is refused
  by the question form.

Wrong names count as an absent plus an extra element, with all relations of the element, so faulty diagrams should keep
the names right.

## 7. Not defined yet

Written with the phase that needs them: the calendar and the critical path (C), Scrum and Kanban (D), earned value
(E), risk and Monte Carlo (F).
