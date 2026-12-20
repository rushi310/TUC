#!/bin/bash
# verify.sh <domain>: register lessons, then run example checks, console probe and unit tests in parallel
cd "$(dirname "$0")/../.." && node scripts/generate-lesson-index.mjs || exit 1
L=$(mktemp -d)
node scripts/check-examples.mjs "$1" >"$L/ex" 2>&1 & A=$!
node scripts/authoring/probe-console.mjs "$1" >"$L/probe" 2>&1 & B=$!
npx ng test --watch=false >"$L/test" 2>&1 & C=$!
wait $A; echo "examples exit $?"; wait $B; echo "probe exit $?"; wait $C; echo "tests exit $?"
node scripts/authoring/dupes.mjs
cat "$L/ex" "$L/probe"
grep -aE "Tests |FAIL|Error" "$L/test"
rm -r "$L"
