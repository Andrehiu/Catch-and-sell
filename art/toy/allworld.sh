cd "$(dirname "$0")"; A="coral_bay north_atlantic amazon_river frozen_fjord sakura_coast midnight_trench"
(for a in $A; do v/bin/python world.py bg 2 24 $a; done) > w0.log 2>&1 &
(for a in $A; do v/bin/python world.py front 2 16 $a; done; for t in 0 1 2 3 4 5; do v/bin/python world.py boat 3 24 coral_bay $t; v/bin/python world.py ship 3 16 coral_bay $t; done) > w1.log 2>&1 &
wait; echo done
