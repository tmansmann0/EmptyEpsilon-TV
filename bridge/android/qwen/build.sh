#!/usr/bin/env bash
set -euo pipefail

here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
staging="$1"
sdk="$2"
ndk="${ANDROID_NDK_HOME:-$sdk/ndk/27.2.12479018}"
cmake="${ANDROID_CMAKE_HOME:-$sdk/cmake/3.31.6}"
runtime=${QWEN_RUNTIME_SOURCE:-$staging/qwentts}
revision=f7e9ad57e01b2fb6a3f55785d683e09a19cc0153

if [[ ! -f "$ndk/build/cmake/android.toolchain.cmake" || ! -x "$cmake/bin/cmake" || ! -x "$cmake/bin/ninja" ]]; then
  printf 'Install Android NDK 27.2.12479018 and CMake 3.31.6 or set ANDROID_NDK_HOME and ANDROID_CMAKE_HOME.\n' >&2
  exit 1
fi
if [[ -z "${QWEN_RUNTIME_SOURCE:-}" ]]; then
  git init -q "$runtime"
  git -C "$runtime" remote add origin https://github.com/ServeurpersoCom/qwentts.cpp.git
  git -C "$runtime" fetch --depth 1 origin "$revision"
  git -C "$runtime" checkout -q --detach FETCH_HEAD
  git -C "$runtime" submodule update --init --depth 1
fi
if [[ "$(git -C "$runtime" rev-parse HEAD)" != "$revision" ]] ||
   [[ "$(git -C "$runtime/ggml" rev-parse HEAD)" != 9b044a1dabb929ba14444fab3fdff5ddebe067ee ]]; then
  printf 'Use the pinned qwentts.cpp and GGML revisions.\n' >&2
  exit 1
fi

export PATH="$cmake/bin:$PATH"
for abi in arm64-v8a x86_64; do
  build="$staging/qwen-$abi"
  cmake -S "$here" -B "$build" -G Ninja \
    -DQWEN_SOURCE="$runtime" -DCMAKE_TOOLCHAIN_FILE="$ndk/build/cmake/android.toolchain.cmake" \
    -DANDROID_ABI="$abi" -DANDROID_PLATFORM=android-30 -DANDROID_STL=c++_static -DCMAKE_BUILD_TYPE=Release
  cmake --build "$build" --target epsilon_qwen --parallel "${CMAKE_BUILD_PARALLEL_LEVEL:-4}"
  mkdir -p "$staging/native/lib/$abi"
  cp "$build/libepsilon_qwen.so" "$staging/native/lib/$abi/"
done
mkdir -p "$staging/assets/game/vendor/qwen"
cp "$runtime/LICENSE" "$staging/assets/game/vendor/qwen/qwentts-LICENSE.txt"
cp "$runtime/ggml/LICENSE" "$staging/assets/game/vendor/qwen/ggml-LICENSE.txt"
