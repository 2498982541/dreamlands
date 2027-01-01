#!/bin/bash
# Makes a fresh Colab machine draw WebGL on its card: NVIDIA's EGL is installed there but not registered.
set -euo pipefail
echo /usr/lib64-nvidia > /etc/ld.so.conf.d/nvidia.conf
ldconfig 2>/dev/null
mkdir -p /usr/share/glvnd/egl_vendor.d /etc/vulkan/icd.d /content/node
echo '{"file_format_version":"1.0.0","ICD":{"library_path":"libEGL_nvidia.so.0"}}' > /usr/share/glvnd/egl_vendor.d/10_nvidia.json
echo '{"file_format_version":"1.0.0","ICD":{"library_path":"libGLX_nvidia.so.0","api_version":"1.4.312"}}' > /etc/vulkan/icd.d/nvidia_icd.json
cd /content/node
# Film titles may use characters outside the game's own font subsets.
apt-get install -y -qq fonts-noto-cjk >/dev/null
npm init -y >/dev/null; npm pkg set type=module
npm install --silent --no-audit --no-fund node@24 "playwright-core@$1"
npx playwright-core install --with-deps chromium >install.log 2>&1 || { tail -20 install.log; exit 1; }
ls -d ~/.cache/ms-playwright/chromium-*/chrome-linux*/chrome
