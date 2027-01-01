# Beasts and idols cast from distance fields
Build: `src/regions/sarnath/sculpt/build.sh <script.py>…`, one to two minutes each, `LOOK=<folder>` adds grey pictures. Casts go to `content/masters/models/beasts/*.bin` (not in git) and from there into `build/models/beasts`.

- `src/regions/sarnath/sculpt/cast.py` the kit: net, thinning to four levels, normals read from the field, open air, curvature, three channels of colour. It uses the fields of kadath and ngranek.
- `sarnath/sculpt/bokrug.py` the idol, `lizard.py` the live newt (eight times its size). `gnophkehs/sculpt/gnophkeh.py` a body plus a thousand locks, `ice.py` four forms of broken glacier. `ib/sculpt/stones.py` three stones. `gnorri/sculpt/builder.py` the old man of the sea.
- In the bake `sarnath/sculpture.ts` reads a cast and sets it in place, `sarnath/hewn.ts` paints stone and newt and switches near, middle and far.

A form must stay finite everywhere. A NaN normal sends Blender's ray cast into an endless loop.
Care weights ruin the thinning of whatever has less than full weight, leave them out.
