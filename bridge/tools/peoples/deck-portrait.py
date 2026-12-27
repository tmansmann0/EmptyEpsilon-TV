"""Sculpt optional deck face treatments.

    blender -b -P tools/peoples/deck-portrait.py -- /tmp/portrait-offsets.js
    blender -b -P tools/peoples/deck-portrait.py -- /tmp/portrait-offsets.js /tmp/variations.blend

Adjust the four control surfaces in the saved scene and rerun this script
with that scene open to export the edits. The regular face is unchanged.
"""
import sys
from pathlib import Path
from runpy import run_path
import bpy

# The regular relief and the optional passes share the 20 mm cage.
# Each point gives a displacement across, up and forward, in mm.
# A lifted cheek curves into a soft lower lid. Ease the plane below
# the cheek forward, around the mouth and down to the chin.
dawn={
 -100:[(0,3,-2),(1,4,0),(0,3,1)],
 -80: [(0,2,3),(1,2,3),(-1,1,2),(-2,3,1)],
 -60: [(0,1,0),(0,0,2),(-4,0,1),(-3,0,2)],
 -40: [(0,0,1),(0,0,2),(0,2,3),(-2,1,4),(-1,1,3)],
 -20: [(0,5,-5),(-3,1,-2),(1,5,7),(2,3,6),(0,2,2)],
   0: [(0,1,-4),(-1,1,-2),(1,1,4),(2,4,5),(0,2,3)],
  20: [(0,0,-3),(-2,0,2),(0,0,4),(2,4,3),(1,2,1)],
  40: [(0,2,-3),(-2,3,-1),(1,6,1),(1,4,1)],
  60: [(0,1,0),(-1,2,-1),(1,2,1),(0,2,1)],
  80: [(0,1,0),(0,1,0)]
}
# The second look uses a longer sweep of the mandible, a raised
# lateral corner to the orbit and a hollow beneath the cheekbone.
dusk={
 -100:[(0,0,1),(1,2,2),(2,1,1)],
 -80: [(0,0,5),(1,0,3),(1,4,0),(-1,3,1)],
 -60: [(0,-1,0),(0,-2,-1),(0,0,-2),(3,2,-1)],
 -40: [(0,-1,2),(0,-1,1),(-2,1,-4),(0,1,-3)],
 -20: [(0,2,-3),(-3,2,-2),(-2,3,4),(3,4,4),(2,3,2)],
   0: [(0,0,-2),(-2,0,-1),(0,1,5),(2,5,4),(2,2,1)],
  20: [(0,0,1),(-2,-2,2),(1,0,2),(3,4,2),(2,3,2)],
  40: [(0,0,1),(0,-2,2),(1,1,3),(2,6,1),(1,3,1)],
  60: [(0,0,-1),(0,0,1),(1,1,1),(0,3,1)]
}

# The men's variants open the ramus, straighten the bridge and
# round the orbital rim back through the temples.
dawn_male={
 -100:[(0,0,1),(2,1,2),(2,2,1)],
 -80: [(0,-2,5),(3,-2,4),(2,0,4),(1,1,0)],
 -60: [(0,0,-1),(0,0,1),(1,1,3),(3,1,2),(2,1,1)],
 -40: [(0,-1,-1),(1,0,0),(1,0,2),(0,1,3),(1,1,1)],
 -20: [(0,1,-1),(-1,1,0),(0,2,4),(2,3,3),(2,1,1)],
   0: [(0,0,2),(-1,0,0),(0,0,2),(1,3,4),(2,2,2)],
  20: [(0,-1,1),(-1,-1,0),(0,0,1),(2,2,3),(1,2,2)],
  40: [(0,2,-1),(0,1,-1),(0,4,2),(2,3,2),(1,3,1)],
  60: [(0,1,0),(0,1,0),(0,2,0),(1,1,1)]
}
dusk_male={
 -100:[(0,-1,1),(2,1,2),(2,1,2),(3,1,0)],
 -80: [(0,-1,5),(2,0,4),(4,2,3),(3,1,1)],
 -60: [(0,-1,1),(0,-1,0),(3,2,-1),(5,2,-1),(3,0,0)],
 -40: [(0,-1,2),(1,0,-1),(0,1,-3),(-1,2,-2)],
 -20: [(0,0,-1),(-2,1,-2),(-1,3,4),(3,3,4),(2,3,2)],
   0: [(0,0,2),(-2,1,-1),(0,1,3),(2,4,3),(2,2,1)],
  20: [(0,0,3),(-1,-1,0),(1,0,0),(4,3,2),(3,2,1)],
  40: [(0,0,0),(0,-1,0),(1,2,3),(3,4,2),(1,3,1)],
  60: [(0,0,0),(0,0,1),(1,2,2),(1,3,1)]
}

if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    relief=run_path(str(Path(__file__).with_name('deck-relief.py')))
    if not bpy.data.filepath:
        bpy.ops.wm.read_factory_settings(use_empty=True)
    source=['// Optional relief in 1/16 mm. Built by tools/peoples/deck-portrait.py.']
    pairs=[('Dawn',dawn),('Dusk',dusk),('DawnMale',dawn_male),('DuskMale',dusk_male)]
    for i,(name,guide) in enumerate(pairs):
        obj=relief['cage']('Deck '+name,guide)
        obj.location.x=.157*(2*(i%2)-1)
        obj.location.y=.157*(1-2*(i//2))
        grid=relief['bake'](obj)
        source.append(f'export const {name[:1].lower()+name[1:]}=new Int8Array([\n{grid}\n])')
    Path(args[0]).write_text('\n'.join(source)+'\n')
    if len(args)>1:
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[1]).resolve()),compress=True)
