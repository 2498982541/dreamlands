#!/bin/bash
# start.sh <place> <count> [arguments of ANGLE]: so many render nodes on this machine, each starting anew when it falls.
cd /content/node
# Playwright answers a gentle signal by closing the browser and carries on.
pkill -9 -f '[w]orker.ts'; pkill -9 chrome; sleep 1; rm -rf cache/turn cache/*.part
export NODE_PLACE=$1 NODE_CACHE=/content/node/cache CHROME=$(ls -d ~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome)
export CHROME_ARGS="--no-sandbox --headless=new --ignore-gpu-blocklist --use-gl=angle ${3:---use-angle=vulkan --enable-features=Vulkan --disable-vulkan-surface} --force-color-profile=srgb --mute-audio --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows"
for ((i = 1; i <= $2; i++)); do
  NODE_NAME=$1-$i setsid nohup bash -c 'while :; do node_modules/.bin/node worker.ts; sleep 5; done' > node-$i.log 2>&1 < /dev/null &
done
sleep 8; tail -n 2 node-*.log
