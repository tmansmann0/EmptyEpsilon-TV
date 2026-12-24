#!/usr/bin/env bash
# Optional, per-user runtime. No sudo, background service, API key or pip environment.
set -euo pipefail
umask 077

home="${ATLANTIS_HOME:-${XDG_DATA_HOME:-$HOME/.local/share}/emptyepsilon-tv/atlantis}"
jobs="${ATLANTIS_JOBS:-4}"
llama=7fe450e19305b828c199d602c23a8337aaa1f03b
whisper=96ec4d9823e9d0211944172da35f9f29134af990
zonos=afa8e4b23138a195817116ac0ae2dc572f5e0131
check=no
case "$(uname -s)" in
    Linux) backend=VULKAN ;;
    Darwin) backend=METAL ;;
    *) echo 'The local radio installer requires Linux or macOS.' >&2; exit 1 ;;
esac
for arg in "$@"; do
    case "$arg" in
        --cpu) backend=CPU ;;
        --check) check=yes ;;
        *) echo 'Usage: bash tools/setup-atlantis.sh [--cpu] [--check]' >&2; exit 1 ;;
    esac
done
fail() { printf '%s\n' "$*" >&2; exit 1; }
[[ "$home" == /* && "$home" != / ]] || fail 'Use an absolute path to a dedicated ATLANTIS_HOME directory.'
[[ "$jobs" =~ ^[1-9][0-9]?$ ]] || fail 'ATLANTIS_JOBS must be a positive integer under 100.'
hash_file() {
    if command -v sha256sum >/dev/null; then sha256sum "$1"
    else shasum -a 256 "$1"; fi | awk '{print $1}'
}
model_file() {
    local dest="$home/$1" hash="$2" url="$3"
    printf 'Verifying %s\n' "$1"
    if [[ -f "$dest" && "$(hash_file "$dest")" == "$hash" ]]; then return; fi
    [[ "$check" != yes ]] || fail "Missing or incorrect checksum for $dest"
    curl --fail --location --proto '=https' --proto-redir '=https' --retry 3 --show-error --progress-bar \
        --output "$work/$1" "$url"
    [[ "$(hash_file "$work/$1")" == "$hash" ]] || fail "Checksum mismatch for $1"
    mv -f "$work/$1" "$dest"
}
if [[ "$check" != yes ]]; then
    for tool in git cmake curl cargo rustc; do
        command -v "$tool" >/dev/null || fail "Install $tool first. See docs/atlantis-local.md."
    done
    rustc --version | awk '{split($2,v,"."); exit !(v[1]>1 || (v[1]==1 && v[2]>=88))}' ||
        fail 'ZONOS3 text normalization requires Rust 1.88 or newer.'
    if [[ "$backend" == VULKAN ]]; then
        command -v glslc >/dev/null || fail 'Install glslc, libvulkan-dev and spirv-headers, or select --cpu.'
    fi
    mkdir -p "$home/bin" "$home/voices/English" "$home/licenses"
    work=$(mktemp -d "$home/.install.XXXXXX")
    trap 'rm -rf -- "$work"' EXIT
fi

# The same text-only 4-bit weights used for the playtest. No vision projector.
model_file Qwen3.5-4B-Q4_K_M.gguf \
    00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4 \
    'https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/e87f176479d0855a907a41277aca2f8ee7a09523/Qwen3.5-4B-Q4_K_M.gguf'
model_file backbone-ptq.gguf \
    66fceb6d73a8c30bde80249e4112bb308380ab7f3384fa11c8e4048115e4ceec \
    'https://huggingface.co/Zyphra/ZONOS3-Mini/resolve/15fb29d7787f7cc61d12616341710bcb1d3e9b6c/gguf/backbone-ptq.gguf'
model_file steer.gguf \
    6e8e3f86e89a09801ce083b9286f43263ec696acfaff72e25aca537aa9efa90c \
    'https://huggingface.co/Zyphra/ZONOS3-Mini/resolve/15fb29d7787f7cc61d12616341710bcb1d3e9b6c/gguf/steer.gguf'
model_file zac-keep2.gguf \
    834e5b70b88294afc3c702a478487e0664dcc6b574c16fc6167d72444aabeafd \
    'https://huggingface.co/Zyphra/ZONOS3-Mini/resolve/15fb29d7787f7cc61d12616341710bcb1d3e9b6c/gguf/zac-keep2.gguf'
model_file ggml-base.en.bin \
    a03779c86df3323075f5e796cb2ce5029f00ec8869eee3fdfb897afe36c6d002 \
    'https://huggingface.co/ggerganov/whisper.cpp/resolve/5359861c739e955e79d9a303bcbc70fb988958b1/ggml-base.en.bin'

checkout() {
    local url="$1" rev="$2" dir="$3"
    git init -q "$dir"
    git -C "$dir" remote add origin "$url"
    git -C "$dir" fetch --quiet --depth=1 origin "$rev"
    git -C "$dir" checkout --quiet --detach FETCH_HEAD
    [[ "$(git -C "$dir" rev-parse HEAD)" == "$rev" ]] || fail 'Unexpected source revision.'
}

build_tool() {
    local name="$1" src="$2" revision="$3" path="$4"
    shift 4
    cmake -S "$src" -B "$work/build-$name" -DCMAKE_BUILD_TYPE=Release -DBUILD_SHARED_LIBS=OFF \
        -DGGML_CUDA=OFF -DGGML_METAL=OFF -DGGML_VULKAN=OFF "$@"
    cmake --build "$work/build-$name" --config Release --target "$name" --parallel "$jobs"
    install -m 700 "$work/build-$name/$path$name" "$work/$name"
    mv -f "$work/$name" "$home/bin/$name"
    printf '%s\n' "$revision" > "$home/bin/$name.version"
}
needs_build() {
    [[ ! -x "$home/bin/$1" || ! -f "$home/bin/$1.version" || "$(cat "$home/bin/$1.version")" != "$2" ]]
}
assets=(heads.json voices/English/{Savannah_en-American_F_1.mp3,Rupert_en-British_M_1.wav,{Savannah_en-American_F_1,Rupert_en-British_M_1}.embedding.npy})
missing_voice_assets() {
    local asset
    for asset in "${assets[@]}"; do
        [[ -s "$home/$asset" ]] || return 0
    done
    return 1
}
if [[ "$check" != yes ]]; then
    if needs_build llama-server "$llama-$backend"; then
        checkout https://github.com/ggml-org/llama.cpp.git "$llama" "$work/llama"
        cp "$work/llama/LICENSE" "$home/licenses/llama.cpp"
        build_tool llama-server "$work/llama" "$llama-$backend" bin/ "-DGGML_${backend}=ON" \
            -DLLAMA_BUILD_SERVER=ON -DLLAMA_BUILD_TESTS=OFF -DLLAMA_BUILD_EXAMPLES=OFF \
            -DLLAMA_OPENSSL=OFF -DLLAMA_BUILD_APP=OFF -DLLAMA_BUILD_UI=OFF -DLLAMA_USE_PREBUILT_UI=OFF
    fi
    if needs_build whisper-cli "$whisper"; then
        checkout https://github.com/ggml-org/whisper.cpp.git "$whisper" "$work/whisper"
        cp "$work/whisper/LICENSE" "$home/licenses/whisper.cpp"
        build_tool whisper-cli "$work/whisper" "$whisper" bin/ \
            -DWHISPER_BUILD_TESTS=OFF -DWHISPER_BUILD_SERVER=OFF -DWHISPER_BUILD_EXAMPLES=ON
    fi
    if needs_build zonos3-server "$zonos" || missing_voice_assets; then
        checkout https://github.com/Zyphra/ZONOS3-Mini.git "$zonos" "$work/zonos"
        cp "$work/zonos/LICENSE" "$home/licenses/ZONOS3-Mini"
        cp "$work/zonos/NOTICE" "$home/licenses/ZONOS3-NOTICE"
        mkdir -p "$home/licenses/zonos-third-party"
        cp -R "$work/zonos/third_party/licenses/." "$home/licenses/zonos-third-party/"
        if needs_build zonos3-server "$zonos"; then
            git -C "$work/zonos" submodule update --init --depth 1 servers/ggml/ggml third_party/zyphra-textnorm
            export CARGO_BUILD_JOBS="$jobs" CARGO_PROFILE_RELEASE_LTO=false CARGO_PROFILE_RELEASE_CODEGEN_UNITS=4
            build_tool zonos3-server "$work/zonos/servers/ggml" "$zonos" ''
        fi
        cp "$work/zonos/assets/laci_heads/zonos3_mini_heads.json" "$home/heads.json"
        for base in Savannah_en-American_F_1 Rupert_en-British_M_1; do
            cp "$work/zonos/assets/default_voices/English/$base".* "$home/voices/English/"
        done
    fi
fi
for exe in llama-server whisper-cli zonos3-server; do
    [[ -x "$home/bin/$exe" ]] || fail "Missing $home/bin/$exe"
done
for asset in "${assets[@]}"; do
    [[ -s "$home/$asset" ]] || fail "Missing $home/$asset"
done
printf 'Local radio installed in %s\nChoose Birth of the Atlantis ++ on the TV.\n' "$home"
