#!/bin/bash
# lavapipe.sh: Chromium on GitHub's machines (no graphics card) draws WebGL with Mesa's lavapipe (compiled by LLVM, on all cores) in place of SwiftShader: several times as fast for our gardens.
#   source tools/ci/lavapipe.sh       installs it once and says so to viz3/test/lib.py (PAV_LAVAPIPE=1)
set -u
if ! ls /usr/share/vulkan/icd.d/lvp_icd*.json > /dev/null 2>&1; then
  sudo apt-get update -qq && sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq mesa-vulkan-drivers libvulkan1 > /dev/null
fi
ICD="$(ls /usr/share/vulkan/icd.d/lvp_icd*.json 2> /dev/null | head -1)"
if [ -n "$ICD" ]; then
  export PAV_LAVAPIPE=1 VK_ICD_FILENAMES="$ICD" GALLIVM_PERF=no_aos_sampling LP_PERF=no_rast_linear
  [ -n "${GITHUB_ENV:-}" ] && printf 'PAV_LAVAPIPE=1\nVK_ICD_FILENAMES=%s\nGALLIVM_PERF=no_aos_sampling\nLP_PERF=no_rast_linear\n' "$ICD" >> "$GITHUB_ENV"
  echo "lavapipe: $ICD ($(dpkg-query -W -f '${Version}' mesa-vulkan-drivers 2> /dev/null))"
else
  echo 'note lavapipe is not here, SwiftShader draws'
fi
