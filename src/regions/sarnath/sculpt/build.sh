#!/bin/bash
# Cast figures again: src/regions/sarnath/sculpt/build.sh <script.py>... A minute or two each.
# LOOK=<folder> adds grey pictures from four sides.
set -ea
cd "$(dirname "$0")/../../../.."
[ -e .env ] && . ./.env
for script in "$@"; do
  tools/heavy.sh "${BLENDER:-blender}" --background --factory-startup --python-use-system-env -t 3 --python-exit-code 1 --python "$script"
done
cp -r content/masters/models/beasts build/models/
