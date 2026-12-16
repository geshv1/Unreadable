#!/usr/bin/env bash
# Builds studio/vendor/basic-pitch.js and studio/vendor/basic-pitch-model/ from npm (free, Apache-2.0):
# Spotify's Basic Pitch note-hearing model and the TensorFlow.js parts it needs (CPU + WebGL only).
# Run from the repo root or studio/: bash studio/tools/build-basic-pitch.sh
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"          # studio/
OUT="$HERE/vendor"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
cd "$TMP"
cat > package.json <<'JSON'
{ "name": "bp-build", "private": true,
  "dependencies": { "@spotify/basic-pitch": "1.0.1", "@tensorflow/tfjs-core": "3.21.0", "@tensorflow/tfjs-converter": "3.21.0",
                    "@tensorflow/tfjs-backend-cpu": "3.21.0", "@tensorflow/tfjs-backend-webgl": "3.21.0", "esbuild": "0.28.2" } }
JSON
npm install --silent --no-audit --no-fund
# only the TensorFlow.js parts Basic Pitch uses (the full @tensorflow/tfjs would add layers, data, wasm...)
cat > tfshim.js <<'JS'
export * from '@tensorflow/tfjs-core';
import '@tensorflow/tfjs-core/dist/public/chained_ops/register_all_chained_ops';  // x.slice(), x.reshape()... used by Basic Pitch
export * from '@tensorflow/tfjs-converter';
import '@tensorflow/tfjs-backend-cpu';
import '@tensorflow/tfjs-backend-webgl';
JS
cat > entry.js <<'JS'
import * as tf from './tfshim.js';
import { BasicPitch, outputToNotesPoly, addPitchBendsToNoteEvents, noteFramesToTime } from '@spotify/basic-pitch';
window.BasicPitchLib = { tf, BasicPitch, outputToNotesPoly, addPitchBendsToNoteEvents, noteFramesToTime };
JS
mkdir -p "$OUT/basic-pitch-model"
npx esbuild entry.js --bundle --minify --format=iife --platform=browser --target=es2017 \
  --alias:@tensorflow/tfjs=./tfshim.js --legal-comments=none --log-level=warning --outfile="$OUT/basic-pitch.js"
cp node_modules/@spotify/basic-pitch/model/model.json node_modules/@spotify/basic-pitch/model/group1-shard1of1.bin "$OUT/basic-pitch-model/"
{
  echo "studio/vendor/basic-pitch.js and studio/vendor/basic-pitch-model/ are built by studio/tools/build-basic-pitch.sh from:"
  echo "  @spotify/basic-pitch 1.0.1 (Copyright Spotify AB) and @tensorflow/tfjs-core, -converter, -backend-cpu,"
  echo "  -backend-webgl 3.21.0 (Copyright Google LLC). All are under the Apache License 2.0, below."
  echo "  Source: https://github.com/spotify/basic-pitch-ts  https://github.com/tensorflow/tfjs"
  echo
  cat node_modules/@spotify/basic-pitch/LICENSE
} > "$OUT/LICENSE-basic-pitch.txt"
ls -la "$OUT/basic-pitch.js" "$OUT/basic-pitch-model"
