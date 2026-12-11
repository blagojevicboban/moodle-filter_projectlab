#!/bin/bash
# Run in WSL after sync-projectlab.sh: moodle-cs over the three plugins, warnings count as errors.
set -euo pipefail
MOODLE=${MOODLE:-$HOME/moodle}
PHPCS=${PHPCS:-$MOODLE/local/codechecker/vendor/bin/phpcs}
cd "$MOODLE"
"$PHPCS" --standard=moodle --warning-severity=1 \
    filter/projectlab question/type/projectlab lib/editor/tiny/plugins/projectlab \
    --ignore='*/amd/*,*/devtools/*'
