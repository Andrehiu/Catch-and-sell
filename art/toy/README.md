# Toy look: how the 3D pictures are made
Fish, waters, boats and the angler are 3D toys built by code and rendered with Blender. The game only loads the finished pictures in `public/art/`.

Work in a copy of this folder outside the repo, with REPO set to the game's folder, Python 3.11 in a venv named `v` (`pip install bpy==4.5.17 "numpy<2"`), and Pillow for the last step:
1. `node spec.mjs` turns `art/fish.mjs` (shape, colours and markings of each fish) into `fish.json` and `marks/`.
2. `./allfish.sh` renders 36 fish: one still and 8 swimming frames each (about 15 minutes on 4 cores).
3. `./allworld.sh` renders 6 waters, their front plants, and 6 boats with and without the angler (about 12 minutes).
4. `python pack.py` writes them all to `public/art/`.

Quick look at one thing: `v/bin/python world.py all 1 6 sakura_coast`, `v/bin/python world.py face 3 20`, `v/bin/python fish.py sailfish 0 320 8` (into `out/`).
