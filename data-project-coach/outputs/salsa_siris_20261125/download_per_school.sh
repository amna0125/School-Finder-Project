#!/bin/bash
# One SIRIS SALSA report per school code, all years; appends rows as JSON lines.
S=/private/tmp/claude-502/-Users-amaali-git-School-Finder-Project/ecc03acc-15b2-4014-8c63-d47ff16118b7/scratchpad
W=${1:?worker}; OUT=$S/per_school_rows_$W.jsonl; DONE=$S/per_school_done.txt; touch $OUT $DONE
B(){ agent-browser --session siris$W "$@"; }
nyears(){ B eval "[...document.querySelectorAll('input[id^=P164_YEAR_]')].filter(c=>c.checked&&c.value!='on').length" | tr -d '"'; }
while read code kom; do
  grep -qx "$code" $DONE && continue
  B open "https://siris.skolverket.se/siris/f?p=SIRIS:164" >/dev/null; B wait --load networkidle >/dev/null
  B click "#P164_REMOVE_ALL" >/dev/null; B wait 1000 >/dev/null
  for t in 1 2 3 4; do [ "$(nyears)" = 28 ] && break; B click "#P164_YEAR_0" >/dev/null; B wait 700 >/dev/null; done
  B select "#P164_KOMMUN" "$kom" >/dev/null; B wait 1800 >/dev/null
  B click "#P164_SKOLA option[value='$code']" >/dev/null; B wait 1200 >/dev/null
  sel=$(B eval "[...document.querySelector('#P164_VALDA').options].map(o=>o.value).join()" | tr -d '"')
  ny=$(nyears)
  if [ "$sel" != "$code" ] || [ "$ny" != 28 ]; then echo "SKIP $code sel=$sel years=$ny"; continue; fi
  B click "#P164_RAPPORT" >/dev/null; B wait --load networkidle >/dev/null
  B eval --json "JSON.stringify([...document.querySelectorAll('td[headers=SKOLNAMN]')].map(td=>[...td.parentElement.cells].map(c=>c.innerText.trim())))" \
    | python3 -I -c "
import json,sys
d=json.load(sys.stdin);d=d.get('data',d);d=d.get('result',d);rows=json.loads(d) if isinstance(d,str) else d
with open('$OUT','a') as f:
    for r in rows: f.write(json.dumps({'school_unit_code':'$code','cells':r},ensure_ascii=False)+'\n')
print('$code',len(rows))"
  echo "$code" >> $DONE
done < $S/jobs_$W.txt
echo FINISHED $W
