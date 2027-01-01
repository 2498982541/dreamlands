#!/bin/bash
# System packages for Ubuntu 24.04 or Debian 13, x64 or ARM64. Needs root. With `masters` also those that make music and figures anew.
set -e
packages=(git curl unzip g++ ffmpeg imagemagick librsvg2-common fontconfig python3 python3-pil blender python3-numpy)
[ "$1" = masters ] && packages+=(fluidsynth fluid-soundfont-gm python3-venv)
[ "$(id -u)" = 0 ] || sudo=sudo
$sudo apt-get update -qq
$sudo apt-get install -y --no-install-recommends "${packages[@]}"
