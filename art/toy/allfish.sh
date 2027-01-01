cd "$(dirname "$0")"; A=($(python3 -c "import json;print(' '.join(json.load(open('fish.json'))))"))
for w in 0 1 2; do I=$(for i in $(seq $w 3 35); do echo -n "${A[$i]},"; done); (v/bin/python fish.py ${I%,} 0 640 14; v/bin/python fish.py ${I%,} 8 288 8) > fish$w.log 2>&1 & done; wait; ls out/swim_* | wc -l
