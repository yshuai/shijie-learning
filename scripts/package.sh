#!/usr/bin/env bash
# Check and bundle a previously built Flutter release without copying local settings.
set -euo pipefail
cd "$(dirname "$0")/.."
export COPYFILE_DISABLE=1
version=$(node -p 'require("./package.json").version')
root="$PWD"
base="shijie-$version"
apk="mobile/build/app/outputs/flutter-apk/app-release.apk"
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
build_tools="${ANDROID_BUILD_TOOLS:-$sdk/build-tools/36.0.0}"
[ -f "$apk" ] || { echo '请先按照 mobile/README.md 编译发行 APK。' >&2; exit 1; }
[ -x "$build_tools/apksigner" ] && [ -x "$build_tools/aapt" ] || {
  echo '请设置 ANDROID_HOME 或 ANDROID_BUILD_TOOLS。' >&2
  exit 1
}

node src/build.mjs
node tests/town.cjs
node tests/relay.cjs
node tests/works.cjs
node tests/studio.cjs
node tests/photo.cjs
node tests/missions.cjs
node tests/mini-missions.cjs
node tests/anki-loop.cjs
node tests/recall.cjs
node tests/forge.cjs
node tests/mini-island.cjs
stage=$(mktemp -d "${TMPDIR:-/tmp}/shijie-dist.XXXXXXXX")
trap 'rm -rf -- "$stage"' EXIT
"$build_tools/apksigner" verify --print-certs "$apk" > "$stage/cert"
cat "$stage/cert"
if grep -qi 'Android Debug' "$stage/cert"; then
  echo '拒绝打包使用调试证书的 APK。' >&2
  exit 1
fi
"$build_tools/aapt" dump badging "$apk" > "$stage/manifest"
grep -F "package: name='app.shijie.study'" "$stage/manifest" | grep -F "versionName='$version'"
grep -Fx "sdkVersion:'24'" "$stage/manifest"
if ! grep -Fq 'android.permission.INTERNET' "$stage/manifest" || grep -q '^application-debuggable' "$stage/manifest"; then
  echo '请检查网络权限与调试选项。' >&2
  exit 1
fi
for abi in arm64-v8a armeabi-v7a x86_64; do
  grep '^native-code:' "$stage/manifest" | grep -Fq "'$abi'"
done

# Ensure the packaged course, legacy tools and notices match this checkout.
vendor=(vendor/typescript/{LICENSE.txt,ThirdPartyNoticeText.txt,stdlib.js,typescript.js,zh.js})
assets=(course.json hills.png junior.png logic.png logo.png philosophy.png senior.png legacy/index.html legacy/review.html legacy/island.html)
for path in "${vendor[@]}"; do assets+=("legacy/$path"); done
for path in "${assets[@]}"; do
  unzip -p "$apk" "assets/flutter_assets/assets/$path" | cmp - "mobile/assets/$path" || {
    echo "APK 资产与源码不一致，请重新构建。$path" >&2
    exit 1
  }
done
cp "$apk" "$stage/$base-android.apk"
zip -q -X -j "$stage/shijie.ankiaddon" shijie_loop/{__init__.py,bridge.py,http_api.py,manifest.json}
zip -q -X -j "$stage/$base-family-mac.zip" family/{README.md,install.sh,server.cjs} docs/blueprint.pdf docs/windmill.pdf miniprogram/{town,missions}.js mobile/assets/legacy/island.html
zip -q -X "$stage/$base-web.zip" index.html review.html "${vendor[@]}"
zip -q -X -j "$stage/$base-web.zip" OFFLINE.md docs/LEARNING-LOOP.md docs/blueprint.pdf docs/windmill.pdf
(
  cd miniprogram
  zip -q -X "$stage/$base-wechat.zip" README.md app.js app.json project.config.json \
    catalog.js domain.js forge.js town.js missions.js pages/town/office.{js,wxml} pages/town/index.{js,json,wxml,wxss} pages/island/index.{js,json,wxml,wxss} answers.js rotation.js planner.js study.js pages/study/learning.js pages/{study,lab}/index.{js,json,wxml,wxss}
)
(
  cd "$stage"
  unzip -tq shijie.ankiaddon
  unzip -tq "$base-family-mac.zip"
  unzip -tq "$base-web.zip"
  unzip -tq "$base-wechat.zip"
  shasum -a 256 "$base-android.apk" "$base-web.zip" "$base-wechat.zip" "$base-family-mac.zip" shijie.ankiaddon > SHA256SUMS.txt
  shasum -a 256 -c SHA256SUMS.txt
  mkdir -p "$root/dist"
  mv "$base-android.apk" "$base-web.zip" "$base-wechat.zip" "$base-family-mac.zip" shijie.ankiaddon SHA256SUMS.txt "$root/dist/"
)
cat dist/SHA256SUMS.txt
