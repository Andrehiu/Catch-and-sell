# Toy look (draft, not used by the game)
Mock-up of Coral Bay for v1.3: soft 3D toys, rendered with Blender, shown as plain pictures. Waiting on the owner's yes.

Set REPO to the path of the game's folder. Run in a copy of this folder outside the repo, with Python 3.11 and `pip install bpy==4.5.17 "numpy<2"` (Blender, used only to make the pictures):
1. `node spec.mjs` writes fish.json from `art/fish.mjs`.
2. `python world.py bg 2 28`, then `boat` and `kelp` the same way.
3. `python fish.py giant_trevally 12 400 14` gives 12 swimming frames (also `mangrove_jack`, `yellowstripe_scad`).
4. Copy mockup.html to proto.src.html, then `python pack.py` (needs Pillow) writes index.html.
