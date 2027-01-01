#!/bin/bash
# Cast the figures again: src/regions/kadath/sculpt/build.sh [herald|bearer]. Three minutes each.
set -ea
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../../../.."
[ -e .env ] && . ./.env
mkdir -p content/masters/models/kadath build/models/kadath
for who in ${1:-herald bearer}; do
  tools/heavy.sh "${BLENDER:-blender}" --background --factory-startup --python-use-system-env -t 3 --python-exit-code 1 --python "$here/$who.py" -- "content/masters/models/kadath/$who.bin"
  cp "content/masters/models/kadath/$who.bin" build/models/kadath/
done
