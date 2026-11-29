#!/bin/zsh
# Composes the App Store screenshots of one language from its raw captures and captions:
#
#   tools/store-shots.sh <locale>
#
#   locale  captions                    raw captures          output (6.9-inch, then the 6.3-inch copy)
#   en      AppStore/shots.tsv          AppStore/raw2/        AppStore/screenshots-v2/, screenshots-v2-6.3/
#   de-DE   AppStore/shots-de-DE.tsv    AppStore/raw-de-DE/   AppStore/screenshots-de-DE/, screenshots-de-DE-6.3/
#   es      AppStore/shots-es.tsv       AppStore/raw-es/      … (one set for Spain and Mexico)
#   pt-BR   AppStore/shots-pt-BR.tsv    AppStore/raw-pt-BR/   …
#   fr      AppStore/shots-fr.tsv       AppStore/raw-fr/      … (one set for France and Canada)
#
# Raw captures come from tools/store-raw.sh. Files are numbered in caption order (01-tab-learn.png …);
# 6.9-inch is 1320 x 2868, the 6.3-inch copy 1206 x 2622 (sips), and an overview JPEG
# (screenshots-<locale>-overview.jpg) is written beside them for review. Re-running for English
# reproduces the uploaded English set byte for byte.
# Exit 2: the raw captures are there but the caption file is not yet.
set -euo pipefail
cd "$(dirname "$0")/.."

locale=${1:?usage: tools/store-shots.sh <locale>   (en, de-DE, es, pt-BR, fr)}
if [[ $locale == en ]]; then
  spec=AppStore/shots.tsv; raw=AppStore/raw2; out=AppStore/screenshots-v2
else
  spec=AppStore/shots-$locale.tsv; raw=AppStore/raw-$locale; out=AppStore/screenshots-$locale
fi

# The ten scenes are the English set's; every language needs all of them.
missing=()
for file in $(cut -f1 AppStore/shots.tsv | grep -v '^#'); do
  [[ -f $raw/$file ]] || missing+=($file)
done
if (( ${#missing} )); then
  echo "$locale: missing raw captures in $raw: $missing (run tools/store-raw.sh $locale <udid>)"; exit 1
fi
if [[ ! -f $spec ]]; then
  echo "$locale: raw captures ready in $raw; no captions yet ($spec), nothing composed"; exit 2
fi

tool=build/store-shots
if [[ ! -x $tool || tools/store-shots.swift -nt $tool ]]; then
  mkdir -p build && swiftc -O tools/store-shots.swift -o $tool
fi

tmp=$(mktemp -d)
trap 'rm -rf $tmp' EXIT
$tool $spec $raw $tmp | grep -v '^wrote ' || true

mkdir -p $out $out-6.3
n=0
for file in $(cut -f1 $spec | grep -v '^#'); do
  n=$((n + 1))
  name=$(printf '%02d-%s' $n $file)
  mv $tmp/$file $out/$name
  sips -z 2622 1206 $out/$name --out $out-6.3/$name >/dev/null
done
# The English overview was made by hand before this script; leave it.
[[ $locale == en ]] || $tool --overview $out $out-overview.jpg >/dev/null
echo "$locale: $n screenshots in $out/ (1320 x 2868) and $out-6.3/ (1206 x 2622)"
