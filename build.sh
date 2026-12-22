#!/bin/sh
set -eu
esbuild safari.js --bundle --format=esm --minify --outfile=dist/field.js
