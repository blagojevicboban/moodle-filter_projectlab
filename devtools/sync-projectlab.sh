#!/bin/bash
# Run in WSL: copy the three ProjectLab clones next to this one into the Moodle root, build the AMD modules there and
# copy the builds back. MOODLE is the Moodle root (default ~/moodle). Copies, not links: grunt needs real folders.
set -euo pipefail
MOODLE=${MOODLE:-$HOME/moodle}
BASE=$(cd "$(dirname "$0")/../.." && pwd)

cp "$BASE"/moodle-filter_projectlab/tests/fixtures/*.json "$BASE"/moodle-qtype_projectlab/tests/fixtures/

declare -A PLUGINS=(
    [filter]=filter/projectlab
    [tiny]=lib/editor/tiny/plugins/projectlab
    [qtype]=question/type/projectlab
)
for type in filter qtype tiny; do
    target="$MOODLE/${PLUGINS[$type]}"
    mkdir -p "$target"
    rsync -a --delete --exclude .git "$BASE/moodle-${type}_projectlab/" "$target/"
done

cd "$MOODLE"
for type in filter tiny qtype; do
    npx grunt amd --root="${PLUGINS[$type]}"
    rsync -a --delete "$MOODLE/${PLUGINS[$type]}/amd/build/" "$BASE/moodle-${type}_projectlab/amd/build/"
done
npx grunt stylelint:css --root="${PLUGINS[filter]}"
