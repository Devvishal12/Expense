#!/usr/bin/env bash
set -eu
export FLUTTER_SUPPRESS_ANALYTICS=true
if ! command -v flutter >/dev/null; then
  sdk=$(mktemp -d)
  git clone --depth 1 --branch 3.29.3 https://github.com/flutter/flutter.git "$sdk/flutter"
  export PATH="$sdk/flutter/bin:$PATH"
fi
flutter config --enable-web --no-analytics
flutter pub get
flutter build web --release --no-web-resources-cdn --pwa-strategy=none
