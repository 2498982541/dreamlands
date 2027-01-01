#!/bin/bash
# Carve the mountain again: src/regions/ngranek/sculpt/build.sh [climb|likeness]. Needs build/world-raw.
set -ea
here="$(cd "$(dirname "$0")" && pwd)"
cd "$here/../../../.."
[ -e .env ] && . ./.env
work="${TMPDIR:-/tmp}/ngranek-ground"
node "$here/ground.ts" "$work"
for part in ${1:-climb likeness}; do
  tools/heavy.sh "${BLENDER:-blender}" --background --factory-startup --python-use-system-env --python "$here/build.py" -- "$part" "$work" content/masters/models/ngranek
  if [[ $part == likeness ]]; then
    tools/heavy.sh "${BLENDER:-blender}" --background --factory-startup --python-use-system-env --python "$here/cast.py" -- "$work" content/masters/models/ngranek
  fi
done
