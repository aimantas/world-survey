#!/bin/zsh
# Captures the raw simulator screens of the App Store set in one language, the ten scenes of
# AppStore/shots.tsv, into AppStore/raw-<locale>/ (AppStore/raw2/ for English).
#
#   tools/store-raw.sh <locale> <simulator-udid> [progress.json]
#
# locale: en, de-DE, es (one set for Spain and Mexico), pt-BR, fr (one set for France and Canada);
# lt for review only (Apple has no Lithuanian store listing).
# The simulator must be booted, an iPhone 6.9-inch (1320 x 2868, iPhone 17 Pro Max) with a Debug
# build of the app installed: the scenes come from the -wsDemo states of App/DebugDriver.swift.
# Use a simulator of your own; the script terminates and relaunches the app for every scene.
#
# progress.json: optional saved progress (the "world-survey:v1" record, as JSON) handed to every
# launch through the arguments domain, so each scene and each language starts from the same survey
# (countries surveyed, misses due for review). The record on the simulator is not changed.
set -euo pipefail
cd "$(dirname "$0")/.."

locale=${1:?usage: tools/store-raw.sh <locale> <simulator-udid> [progress.json]}
udid=${2:?usage: tools/store-raw.sh <locale> <simulator-udid> [progress.json]}
state=${3:-}
bundle=com.aimantas.WorldSurvey

case $locale in
  en)    languages="(en)";    region=en_US; out=AppStore/raw2 ;;
  de-DE) languages="(de)";    region=de_DE ;;
  es)    languages="(es)";    region=es_ES ;;
  pt-BR) languages="(pt-BR)"; region=pt_BR ;;
  fr)    languages="(fr)";    region=fr_FR ;;
  lt)    languages="(lt)";    region=lt_LT ;;  # for review only: the App Store has no Lithuanian listing
  *) echo "unknown locale $locale (en, de-DE, es, pt-BR, fr, lt)"; exit 1 ;;
esac
out=${out:-AppStore/raw-$locale}
mkdir -p $out

extra=()
if [[ -n $state ]]; then
  extra=(-world-survey:v1 "<$(xxd -p "$state" | tr -d '\n')>")
fi

# The status bar of the English set: 09:41, full signal, a charged battery.
xcrun simctl status_bar $udid override --time "09:41" --dataNetwork wifi --wifiMode active --wifiBars 3 \
  --cellularMode active --cellularBars 4 --batteryState charged --batteryLevel 100

# file in shots.tsv : demo state : seconds to wait. The order is the English set's capture order.
scenes=(
  lesson.png:lesson:8
  tab-learn.png:tab-learn:8
  find-miss.png:find-miss:8
  find-hit.png:find-hit:8
  region-world.png:region-world:8
  flag-ask.png:flag-ask:8
  pin-miss.png:pin-miss:8
  hl-ask.png:hl-ask:8
  daily.png:daily:12
  atlas-list.png:atlas:8
)
for scene in $scenes; do
  file=${scene%%:*}; rest=${scene#*:}; demo=${rest%%:*}; wait=${rest#*:}
  xcrun simctl terminate $udid $bundle >/dev/null 2>&1 || true
  xcrun simctl launch $udid $bundle -AppleLanguages "$languages" -AppleLocale $region -wsAutoNext NO $extra -wsDemo $demo >/dev/null
  sleep $wait
  xcrun simctl io $udid screenshot --type=png $out/$file >/dev/null 2>&1
  echo "$out/$file"
done
xcrun simctl terminate $udid $bundle >/dev/null 2>&1 || true
