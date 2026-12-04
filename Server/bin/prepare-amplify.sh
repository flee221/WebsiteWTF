
#!/usr/bin/env bash
set -euo pipefail
 
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"
 
OUTPUT_DIR=".amplify-hosting"
COMPUTE_DIR="$OUTPUT_DIR/compute/default"
STATIC_DIR="$OUTPUT_DIR/static"
 
rm -rf "$OUTPUT_DIR"
 
mkdir -p "$COMPUTE_DIR" "$STATIC_DIR"
 
# Hosting deploys only compute/default, so it must contain the app and its runtime files.
cp index.js "$COMPUTE_DIR/index.js"
cp amplify-entry.js "$COMPUTE_DIR/amplify-entry.js"
cp package.json "$COMPUTE_DIR/package.json"
mkdir -p "$COMPUTE_DIR/data"
cp data/fonts-default.csv "$COMPUTE_DIR/data/fonts-default.csv"
cp -R ../Client "$COMPUTE_DIR/Client"
 
# Static routes serve these files directly; the compute copy also serves the home route.
cp -R ../Client/. "$STATIC_DIR/"
 
# Copy application dependencies already installed by npm ci
cp -R node_modules "$COMPUTE_DIR/node_modules"
 
# Copy deployment manifest
cp deploy-manifest.json "$OUTPUT_DIR/deploy-manifest.json"