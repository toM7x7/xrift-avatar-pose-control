#!/usr/bin/env bash
# bash scripts/waves.sh avatar view from to n prefix — strips of every wave style, stacked four by four
cd "$(dirname "$0")/.."; av=${1:-clay}; v=${2:-front}; a=${3:-0.08}; b=${4:-0.92}; n=${5:-10}; p=${6:-c}
A=();for w in plain shy friend proud drunk robot ghost tired;do A+=("${p}_$w.jpg" "{\"wave\":\"$w\",\"from\":$a,\"to\":$b,\"n\":$n}" $av $v);done
node scripts/sheet.mjs "${A[@]}" | grep -v leg
python - $p <<'P'
import sys
from PIL import Image
p=sys.argv[1];d='../../artifacts/body-engine/'
for k,l in (('a','plain shy friend proud'),('b','drunk robot ghost tired')):
 ims=[Image.open(f'{d}{p}_{w}.jpg') for w in l.split()];W=ims[0].width;H=sum(i.height for i in ims);o=Image.new('RGB',(W,H));y=0
 for m in ims:o.paste(m,(0,y));y+=m.height
 o.resize((2520,round(H*2520/W)),Image.LANCZOS).save(f'{d}{p}w_{k}.jpg',quality=90)
P
