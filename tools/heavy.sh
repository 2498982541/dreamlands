#!/usr/bin/env bash
# Three slots. Multi-stage tools queue only their local work, yielding between stages.
set -e
if [[ $DREAMLANDS_HEAVY ]]; then exec "$@"; fi
if [[ $1 == pnpm ]]; then
  case $2 in
    gpu|gpu:*|check|bake|package|shots|shots:*|verify:package|verify:places|verify:budget|verify:world|\
    verify:routes|verify:save|verify:stability|verify:ui|verify:celephais|verify:quarry|verify:sentinels|\
    verify:mutations|verify:fuzz|verify:terrain-fields|verify:terrain-mutations|verify:rings|verify:walk) exec "$@" ;;
  esac
fi
export DREAMLANDS_HEAVY=1
mkdir -p /tmp/dreamlands
exec 7>/tmp/dreamlands/heavy.queue
flock 7
for ((;;)); do
  for slot in a b c; do
    exec 8>/tmp/dreamlands/heavy.$slot
    if flock -n 8; then exec 7>&-; exec "$@"; fi
  done
  sleep .4
done
