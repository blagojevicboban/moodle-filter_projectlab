# ProjectLab semantics (draft, 0.5)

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

- Kinds: `class`, `usecase`, `component`, `deployment`, `sequence`, `activity`.
- Class elements: `class`, `interface`, `abstract`, `enum`. Class relations: `association`, `aggregation`,
  `composition`, `generalization`, `realization`, `dependency`.
- Use case elements: `actor`, `usecase`, `system`. A use case or actor can name a `system` element as `parent`.
  Use case relations: `association`, `include`, `extend`, `generalization`.
- Component diagrams: `component`, `interface`; `association`, `realization` (the component provides the interface),
  `dependency` (it requires it).
- Deployment diagrams: `node`, `artifact`; `association` (a communication path, its name the protocol), `dependency`.
  An artifact can name a `node` as `parent`; nodes are not nested.
- Sequence diagrams: `lifeline`, `actor`, `loop`, `opt`, `alt`, `else`; messages `sync`, `async`, `reply`, `create`.
  **The order of `relations` is the order of the messages.** A message can name a fragment element as `fragment`
  (`relation_fragment` when wrong); an `else` names its `alt` as `parent`. Fragments are not nested otherwise. Only `x`
  of a lifeline places it.
- Activity diagrams: `start`, `end`, `action`, `decision` (also a merge), `fork` (also a join), `lane`; relations
  `flow`, the name of a flow is its guard. An element can name a `lane` as `parent`.
- The names of `start`, `end`, `decision`, `fork`, `loop`, `opt`, `alt` and `else` may be empty (the name of a fragment
  is its guard).
- Direction: the whole of an aggregation or composition is `from`. In a generalization or realization `from` is the
  child or the implementing class. A dependency, `include` or `extend` points from `from` to `to`.
- `x` and `y` (0 to 10000) only place the drawing and are never graded. A `system` may also have `w` and `h`
  (100 to 10000), the size of its boundary, as may a `lane` and a `node`; they are not graded either (`element_position` when wrong).
- `meta.accept` maps a name to a list of other names that are accepted for it; `meta.forbidden` is a list of names
  that a student diagram must not contain (`meta` when wrong).
- Names and ids: ids are `[A-Za-z0-9_-]{1,32}` and unique; a name is not blank and at most 100 code points. Blank means
  only spaces, tabs and line breaks.
- Multiplicity: `*`, a number, or `lower..upper` with `upper` a number not below `lower`, or `*`.
- Limits: 256 KiB of JSON, 200 elements, 400 relations, 50 attributes or operations of 200 code points.

**Validation is structural only.** It does not reject bad UML (a realization of a class, an `include` from an actor):
the error-finding exercises need such diagrams.

### Error codes

`not_json`, `too_large`, `not_object`, `schema`, `kind`, `meta`, `elements`, `element`,
`element_id`, `element_type`, `element_name`, `element_members`, `element_position`, `element_parent`, `relations`,
`relation_fragment`,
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

**Messages and flows** (sequence and activity diagrams) have their own scores. The name of one is compared without
the arguments of a call and without the square brackets of a guard (`borrow(isbn)` is `borrow`, `[valid]` is `valid`);
synonyms hold. A name that the reference leaves empty accepts any.

| | message | flow |
|---|---|---|
| joins the paired elements | 400 | 400 |
| same type | 200 | 300 |
| right direction (a message or flow of the element to itself is always right) | 100 | 100 |
| right name | 300 | 200 |

After the pairs of a sequence diagram are taken, two things are checked and subtracted from the score (never below 0):

- **order**, 250: the pairs are listed in the order of the reference; a longest run of them whose answer messages are
  also in increasing order is in order (of equally long runs, the one that ends first), the others are out of order;
- **fragment**, 150: the answer message has to be in the element paired with the fragment of the reference message, or
  in none when that one is in none.

### Elements without a name of their own

`start`, `end`, `decision`, `fork`, `loop`, `opt`, `alt` and `else` are never paired by name; the passes of 5.1 skip
them. After those passes, such elements are paired by what they share: the number of relations to already paired
elements in the same direction, for a fragment the number of its messages (same ends and name) that are in the other
one. The pair that shares most is taken first, again and again while any pair shares something; first among elements of
the same type, then also `decision` with `fork` and `loop`, `opt`, `alt` with one another (a wrong `type`). Those left
are paired by type, in their order. Their name is not graded, they cannot be forbidden, and in the list of extra items
they are known by their type.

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
| relation | `type`, `direction`, `multFrom`, `multTo`, `name`, `order`, `fragment` |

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

## 7. Code skeletons (`uml/codegen`)

A class diagram becomes C#, Java or Python. It is a help for reading, nothing is graded from it.

- A class, abstract class, interface or enumeration becomes the same construct; in Python an abstract class and an
  interface are `ABC` classes with abstract methods. Base classes come first in the text.
- `generalization` is the base, `realization` an implemented interface.
- An `association`, `aggregation` or `composition` gives the class at `from` a field of the class at `to`, named by the
  role at `to`, or else by the class; a list when the upper multiplicity at `to` is above 1.
- `String`, `int`, `boolean`, `double`, `float`, `Date`, `void`, `List<X>` and `X[]` become the types of the language;
  other types keep their name.
- Operations have a body that says they are not implemented.

## 8. The `projectlab-plan-v1` format

Two kinds: a work breakdown structure and the activities of a schedule.

```json
{"schema": "projectlab-plan-v1", "kind": "wbs",
 "items": [{"id": "p", "name": "Library system", "effort": 8}, {"id": "a", "name": "Analysis", "parent": "p",
            "effort": 8, "note": "dictionary entry"}]}
```

```json
{"schema": "projectlab-plan-v1", "kind": "schedule",
 "calendar": {"start": "2026-03-02", "workdays": [1, 2, 3, 4, 5], "holidays": ["2026-03-04"]},
 "resources": [{"name": "Ana", "capacity": 1}],
 "activities": [{"id": "B", "name": "Design", "duration": 4, "after": [{"id": "A", "type": "FS", "lag": 0}],
                 "who": ["Ana"], "delay": 0, "min": 2, "cost": 100}]}
```

- A structure that is not empty has exactly one item without a `parent`; there are no cycles. The order of `items` is
  the order of siblings.
- An activity has a `duration` in whole working days (0 is a milestone), or the three estimates `optimistic`,
  `likely`, `pessimistic` (in this order of size), or both; a given duration wins.
- `after` lists predecessors: `type` is `FS` (default), `SS`, `FF` or `SF`, `lag` may be negative. No cycles.
- `delay` is the earliest start, `min` the shortest duration an activity can be crashed to, `cost` the price of one day
  saved, `baseStart` and `baseDuration` the remembered baseline.
- `meta.accept` holds synonyms, as for diagrams.
- Limits: 256 KiB of JSON, 200 items or activities, 20 predecessors and 10 resources of an activity.

Error codes: `not_json`, `too_large`, `not_object`, `schema`, `kind`, `meta`, `calendar`, `resources`, `items`, `item`,
`item_id`, `item_name`, `item_effort`, `item_parent`, `root`, `activities`, `activity`, `activity_id`,
`activity_name`, `activity_pert`, `activity_duration`, `activity_link`, `activity_resources`, `activity_number`,
`cycle`.

As text, predecessors are separated by commas or semicolons: `A, B SS+2, C FF-1`.

## 9. The critical path (`plan/cpm`)

Days are counted from 0. An activity that starts on day `ES` and lasts `d` days has `EF = ES + d` and works on days
`ES .. EF - 1`. People read this as the days `ES + 1 .. EF`.

- **Forward pass**, activities after all their predecessors. `ES` is the largest of 0, `delay` and, for each
  predecessor with lag `l`: `FS` its `EF + l`; `SS` its `ES + l`; `FF` its `EF + l - d`; `SF` its `ES + l - d`.
- The **duration of the project** is the largest `EF`.
- **Backward pass**, in reverse order. `LF` is the smallest of the project duration and, for each successor with lag
  `l`: `FS` its `LS - l`; `SS` its `LS - l + d`; `FF` its `LF - l`; `SF` its `LF - l + d`. `LS = LF - d`.
- **Float** is `LS - ES`; an activity with float 0 is **critical**. There can be several critical paths.
- **Free float** is the smallest slack of the links to the successors (without successors, the project duration minus
  `EF`), never more than the float.
- **Load** of a resource on a day is the number of activities with it that work that day; it is overloaded above its
  capacity (1 unless given). Levelling is done by the student with `delay`.
- **Crashing cost** is the sum of `(original duration - new duration) * cost`.
- **Three-point estimate** (times 1000): expected `(o + 4m + p) / 6`, deviation `(p - o) / 6`; as the duration of an
  activity the expected one rounded to whole days. The deviation of the critical path is the root of the sum of the
  squared deviations of its estimated activities, rounded down.
- The **calendar** only turns day numbers into the dates shown; no mark depends on it.

## 10. Marking plans (`plan/check`)

### 10.1 `wbs`

Roots are paired; other items by canonical name (section 4.1), then by synonym, each reference item in order with the
first free one. Every reference item but the root scores 1000, minus 500 when its parent is not the paired parent,
minus 250 when it is a work package (no parts) but has parts, minus 250 when it is a work package with an effort and
the effort differs. A missing item scores 0. Items that were not paired are extra. **The 100 % rule:** a parent of the
answer whose effort is given, and the efforts of all its parts too, must have their sum. Each extra item and each broken
parent costs `weight * penalty`. The start diagram and the fraction are as in section 5.4.

### 10.2 `cpm`

The student gets the activities and fills in the duration of the project and, for each activity, the columns the teacher
asks for (`es`, `ef`, `ls`, `lf`, `float`, `critical`). Each value is right or wrong;
`fraction = ratio(right, all asked)`. The `critical` marks count only when at least one activity is marked, so that an
empty column is not right for the activities that are not critical.

### 10.3 `gantt_target`

The student gets a schedule and changes it so that the project lasts at most `target` days, no resource is overloaded
and, with a budget, the crashing cost is at most the budget. Only `delay` and `duration` may change, a duration only
downwards and not below `min`. Anything else (activities, dependencies, who does what, capacities) gives 0.

Of the requirements that the starting schedule does not meet, `n`, the answer meets `m`; it breaks `k` of those the
start met. `fraction = max(0, m - k) / n`, times 1000.

## 11. Process formats (`process/model`)

| Schema | Kinds | Content |
| --- | --- | --- |
| `projectlab-cards-v1` | `order`, `sort` | `cards: [{text, category?}]` with unique texts; `categories` for `sort`. In an exercise to order, the order of the list is the correct one. |
| `projectlab-scrum-v1` | `scrum` | `sprintDays`, `capacity`, `spread?`, `sprints?`, `members: [{name, perDay}]`, `items: [{id, name, points, value?}]`, `events?`, `goal?: {value?, must?}`, `plans?: [[ids]]` |
| `projectlab-kanban-v1` | `kanban` | `columns: [{id, name, wip?, workers?}]` (at least three: waiting, work, done), `items: [{id, name, work?: {column: points}}]` |
| `projectlab-doc-v1` | `story` | `story`, `criteria`, `rules?: {scenarios?, terms?}` |
| `projectlab-evm-v1` | `evm` | `bac`, `periods: [{name, pv, ev?, ac?}]` (cumulative), `method?`, `ask?`, `answer?` |
| `projectlab-quality-v1` | `pareto`, `control` | `causes: [{name, count}]`, `vital?`; `samples: [integers]`, `decimals?`, `limits?: {center, sigma}` |
| `projectlab-risk-v1` | `risk`, `montecarlo` | `risks: [{name, p, i, prob?, cost?}]`; `activities` (as in a plan), `runs?`, `deadline?`; both `ask?`, `answer?` |
| `projectlab-procure-v1` | `makebuy`, `vendors` | `quantity`, `make: {fixed, unit}`, `buy: {fixed, unit}`; `criteria: [{name, weight}]`, `vendors: [{name, scores}]`; both `ask?`, `answer?` |

All may have `meta.title` and an integer `seed` (0 to 2^32 - 1). The limits are `LIMITS` in the code.

Money is a whole number of the smallest unit the teacher chooses and is not shown with a currency. In `evm`, `pv`,
`ev` and `ac` are the cumulative figures at the end of each period (0 to 10^9); `ev` and `ac` are given together,
for the periods from the first up to the status date without a gap, and the first period has them. `ask` lists what
the student works out (any of `cv sv cpi spi eac etc vac tcpi coststatus timestatus`, none twice; `cv sv cpi spi eac`
when missing). `answer` holds the numbers of the student: whole numbers (indices times 1000) and, for the two status
values, a word. The quality kinds are shown and written, not marked, and have no PHP copy.

## 12. The Scrum sprint (`process/scrum`)

Sprints run in the order of `plans`; work left over stays on an item. In sprint `s`, each day `d` from 1:

1. Items of `add` events of that day join the end of the sprint, unless already in it or done.
2. The output of the day is the sum of `perDay` of the members without an `absence` event.
3. With `spread > 0`, `int(-spread, spread)` of the generator of the seed (1 by default) is added, one draw a day through all sprints; the output is not below 0.
4. The output goes to the items in the order of the sprint, skipping blocked ones.

An event holds from `day` for `days` days (1 by default). `committed` is the points of the planned items not yet done at the start, without the added ones; `points` and `value` are of the items finished in the sprint; the burndown is the points left of the items of the sprint at the start and after each day.

## 13. The Kanban board (`process/kanban`)

All items wait in the first column. Each day, from right to left, items without work left move one column on, oldest first, while the next column holds fewer than its `wip` (0 or none: no limit; the last column has none). Then each of the `workers` of a column gives one point to one of its oldest items with work left. The cycle time of an item is the day it reached the last column minus the day it left the first; the average is in thousandths. The board is not marked.

## 14. User stories (`process/lint`)

Texts are compared in lower case, Cyrillic and marked letters turned into plain Latin, spaces joined.

- `role`, `goal`, `benefit`: the story has "as a / as an / kao", then "i want / i need / zelim / hocu / treba mi / potrebno mi je", then "so that / in order to / so i can / kako bih / kako bi / da bih / da bi", in this order, each followed by words of its own.
- A scenario is lines starting with given (`given, dato, dato je, pod uslovom, pretpostavimo, neka je`), when (`when, kada, kad, ako`) and then (`then, onda, tada`), in this order; `and, but, i, ali, a` continue a step; a line `scenario, scenarij, primer` starts a new one; leading `-` and `*` are skipped. A given after a when or a then starts a new scenario.
- `scenarios`: there are at least `rules.scenarios` (1) complete ones. `form`: at least one is complete, none is incomplete and no line is out of place.
- `terms`, only with `rules.terms`: each term is in the story or the criteria as whole words.

Vague words (fast, easy, brzo, lako and the like) are pointed out and not marked.

## 15. Marking processes (`process/check`)

The student starts without the solution: cards shuffled by the seed (turned by one place if that gives the solution) and without categories, a sprint without a plan, an empty story without the required terms.

- `order_sort`: for `order`, with `r` the longest run of cards in the correct relative order, `fraction = (r - 1) / (n - 1)`; for `sort`, the share of cards in their category. Cards added, removed or rewritten give 0.
- `scrum_sim`: the first plan of the answer runs as sprint 1. Rules: `capacity` (committed at most the capacity) and `commitment` (every planned item done). Goals: `value` (at least `goal.value`) and, with `goal.must`, `must`. With both rules kept the fraction is the share of goals met, with one broken half of it, with both broken 0. An empty plan is no answer.
- `doc_lint`: the share of the checks of section 14 that pass.

## 16. Earned value (`process/evm`)

The **status date** is the last period with `ev` and `ac`; `PV`, `EV` and `AC` are the figures of that period and
`BAC` is `bac`. All ratios are times 1000 and rounded as in section 2; a value whose divisor is 0 is not defined
(null) and is not asked.

- `CV = EV - AC`, `SV = EV - PV`; `CPI = EV / AC` (AC > 0), `SPI = EV / PV` (PV > 0).
- `EAC` by the `method`: `typical` (default) `round(BAC * AC / EV)` (EV > 0); `atypical` `AC + BAC - EV`;
  `combined` `AC + m2` with `m1 = round((BAC - EV) * AC / EV)`, `m2 = round(m1 * PV / EV)` (EV, AC, PV > 0).
- `ETC = EAC - AC`, `VAC = BAC - EAC`; `TCPI = (BAC - EV) / (BAC - AC)` (BAC differs from AC).
- `coststatus` is `over` for CV < 0, `under` for CV > 0, else `on`; `timestatus` is `behind`, `ahead` or `on` the same
  way for SV.

The S-curve draws `PV` of every period and `EV` and `AC` up to the status date.

## 17. Marking earned value (`process/check`)

The student starts without `answer`. Of the asked values that are defined, each is right when: for `cv` and `sv`
equal; for `cpi`, `spi` and `tcpi` within 5 (0.005); for `eac`, `etc` and `vac` within `round(BAC / 100)` (1 % of
the budget, so that a forecast made from a rounded index still counts); the two status values equal. A missing
value is wrong. `fraction = ratio(right, asked)`; with nothing defined to ask the fraction is 0 and the question cannot
be saved.

## 18. Quality charts (`process/quality`)

- **Pareto.** Causes are sorted by count, largest first, equal counts in the order written. `share` and
  `cumulative` are of the total (times 1000, rounded). The vital few are the first causes up to and including the one
  whose cumulative share reaches `vital` (800 by default); without any count there are none.
- **Control chart.** The centre is `limits.center` or the mean of the samples rounded; sigma is `limits.sigma` or the
  square root, rounded down, of the mean squared distance from the centre (rounded); the limits are centre plus and
  minus 3 sigma. A sample is a signal when it is outside the limits (strictly), and when it is one of 7 or more in a row
  that are all above or all below the centre (a sample on the centre breaks a run).

## 19. Risks (`process/risk`)

A risk has a probability `p` and an impact `i` from 1 to 5. The **score** is `p * i`; the **level** is `low` up to 4,
`medium` up to 12 and `high` above. `prob` (percent, 0 to 100) and `cost` (whole money, negative for an opportunity)
are given together or not at all; the **expected monetary value** is `round(cost * prob / 100)` (half goes up, as in
section 2) and the **total** is the sum of the values (not defined when no risk has one). The **top** risk is the place
(from 1) of the highest score; of equal scores the greater value wins (a risk without a value is below one with it),
then the earlier one. The matrix has the impact in rows (5 at the top) and the probability in columns, each cell
coloured by the level of its score and listing the risks in it.

## 20. Monte Carlo (`process/risk`)

The `activities` are those of a schedule (section 8, without resources and calendar, at most 50). Each run draws a
duration for every activity with `optimistic`, `likely` and `pessimistic` (`a`, `c`, `b`) and then works out the
duration of the project as in section 9; an activity with only a duration is not drawn. A draw takes one number from
the generator of section 3 (`int(0, W - 1)` with `W` the sum of the weights) and walks through the days from `a`: the
weight of day `v` is `(v - a + 1) * (b - c + 1)` up to `c` and `(b - v + 1) * (c - a + 1)` above it. An activity with
`a = b` is not drawn. The activities are drawn in the order of the list, run after run, with `seed` (1 when
missing); `runs` is 1000 when missing (10 to 2000). The result is the sorted durations: `pNN` is the one at place
`ceil(NN * runs / 100)` (from 1), `chance` is `round(100 * count(duration <= deadline) / runs)` (not defined without a
deadline), `base` the duration with the expected durations of section 9, and the histogram lists each duration with
its count.

## 21. Procurement (`process/procure`)

- **Make or buy.** A way costs `fixed + unit * quantity`; `best` is `make`, `buy` or `equal`. With `num` the fixed cost of
  making minus that of buying and `den` the unit cost of buying minus that of making (both negated when `den < 0`),
  the **break-even** quantity is `ceil(num / den)`; it is not defined for `den = 0` or `num < 0`.
- **Weighted matrix.** Each vendor (or other choice) is rated 0 to 10 for every criterion; its total is the sum of
  `weight * rating`. `best` is the place of the first with the most points and `tied` lists all that have as many.

## 22. Marking risks and procurement (`process/check`)

The student starts without `answer`. Every asked value is checked, and `fraction = ratio(right, checks)`, where a
check is one value of one risk or vendor: for `risk` the scores and levels (equal), the values within 1, the total
within the number of values, and `top` (equal); for `montecarlo` `chance` within 1 and the others equal; for `makebuy`
the costs and `breakeven` equal and `best` the same word; for `vendors` each total equal and `best` any of `tied`.
Values that are not defined are not asked. A list in an answer is by the order of the risks or vendors, with `null`
for what is not filled in. `ask` defaults to every value of the kind. The result also names the asked keys and those
that were wrong.

## 23. Stakeholders and change requests (`process/govern`, schema `projectlab-govern-v1`)

- **Stakeholders.** Each has `power` and `interest` from 1 to 10 and a unique name. A value is *high* when it is above
  `split` (5 unless the exercise gives 1 to 9). The place on the grid is `closely` (both high), `satisfied` (power high,
  interest low), `informed` (power low, interest high) or `monitor` (both low). `closely` counts the first kind; `top` is
  the place, from 1, of the greatest `power * interest`, a tie going to the greater power and then to the earlier
  stakeholder.
- **Change requests.** A baseline `base` of `days` (1 or more) and `cost` (0 or more) and requests with whole `days` and
  `cost`, negative for a saving. `newdays` and `newcost` are the baseline plus the sum of all requests; `dayspct` and
  `costpct` are `100 * sum / base` rounded half up (`costpct` is not defined when the baseline has no cost). A request goes
  to the `manager` when `|days| * 100 <= tolerance * base.days` and `|cost| * 100 <= tolerance * base.cost` (`tolerance`
  in percent, 5 unless given), else to the `board`; `boards` counts the second kind.

## 24. Forms (`process/lint`, kind `form` of `projectlab-doc-v1`)

A form is a list of unique `sections`, each with a `title`, the least number of `words` (1 unless given) and, in the
reference only, an example `text`; `rules.terms` lists words that must be used. The words of a text are the pieces
between spaces and line ends, after the text is normalised as for a user story, that have a letter or a digit. A check
`section_N` holds when the Nth section has enough words (a missing text has none); `terms` holds when each term is a
whole word of the texts together. Words that cannot be tested are pointed out as in a story and do not count. The
fraction is the share of checks that hold. A student starts with the titles and the least words only, without the
example texts and the terms.

## 25. Marking stakeholders and change requests (`process/check`)

As in section 22: for `stakeholders` each asked place on the grid is one check (equal word), `closely` and `top` are
equal; for `change` `newdays` and `newcost` are equal, the percents within 1, each `route` equal and `boards` equal. The
answer lists are by the order of the stakeholders or requests, with `null` for what is not filled in. `ask` defaults to
every value of the kind that is defined.

## 26. Not defined yet

Written with the phase that needs them: team work (H).
