#!/bin/bash
# Assemble the single-file page from its parts. No dependencies.
cd "$(dirname "$0")"
{ echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
  cat src/page_top.html
  echo '<script>window.POOLS='; cat ensemble/pools.json; echo ';</script>'
  echo '<script>'; cat src/model.js; echo '</script>'; echo '<script>'; cat src/supply.js; echo '</script>'; echo '<script>'; cat src/reef.js; echo '</script>'; echo '<script>'; cat src/ui.js; echo '</script>'; } > index.html
wc -c index.html
