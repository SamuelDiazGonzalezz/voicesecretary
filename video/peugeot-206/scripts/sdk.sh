#!/usr/bin/env bash
# Descarga las dos dependencias del trazador: Embree (intersección de rayos) e ISPC (compilador SIMD). Ambas Apache-2.0/BSD.
set -euo pipefail
cd "$(dirname "$0")/../motor"; mkdir -p sdk/embree sdk/ispc
[ -e sdk/embree/lib ] || curl -fsSL https://github.com/RenderKit/embree/releases/download/v4.3.3/embree-4.3.3.x86_64.linux.tar.gz | tar xz -C sdk/embree
[ -e sdk/ispc/bin/ispc ] || curl -fsSL https://github.com/ispc/ispc/releases/download/v1.25.3/ispc-v1.25.3-linux.tar.gz | tar xz -C sdk/ispc --strip-components=1
echo "SDK listo"
