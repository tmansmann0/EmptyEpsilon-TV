"""Edit two subdivision cages in Blender, then bake their vertex offsets.

    blender -b -P tools/peoples/deck-relief.py -- /tmp/relief.js
    blender -b -P tools/peoples/deck-relief.py -- /tmp/relief.js /tmp/heads.blend

Pass an edited .blend as Blender's input to rebake its cages. Use the same
vertex order and base topology. Metres, as on deck: X across, Y up, Z out.
Only the displacement is used, so different skulls keep their proportions.
"""
import sys
from pathlib import Path
import bpy
from mathutils import Vector

# Sculpt from lower jaw through mouth and cheek into the orbital shelf.
# Each row includes the midline and five increments of 20 mm towards
# the ear. Triples are lateral, vertical and depth corrections in mm.
human={
 -100:[(0,4,-4),(2,4,-4),(1,4,-1),(0,2,0)],
 -80: [(0,0,1),(2,1,0),(1,3,-1),(-3,3,1)],
 -60: [(0,0,-2),(0,1,-1),(1,6,-3),(-5,3,2),(-4,2,1)],
 -40: [(0,0,1),(0,0,1),(2,5,0),(-4,2,4),(-4,0,1)],
 -20: [(0,2,2),(0,1,1),(0,3,5),(0,2,3),(-1,0,1)],
   0: [(0,0,0),(-1,0,1),(1,0,2),(1,1,2)],
  20: [(0,0,-1),(-3,0,1),(0,0,2),(1,0,1)],
  40: [(0,4,-2),(-2,6,-1),(0,6,0),(2,4,-1)],
  60: [(0,1,-3),(0,2,-2),(1,4,0),(0,2,-1)]
}
osari={
 -100:[(0,3,-4),(2,2,-2),(1,2,1)],
 -80: [(0,0,1),(1,1,2),(3,1,5),(1,1,2)],
 -60: [(0,0,0),(0,0,1),(1,8,-2),(-3,5,4),(-3,3,4)],
 -40: [(0,-1,2),(0,2,1),(0,6,-1),(-4,2,3),(-5,2,1)],
 -20: [(0,1,1),(-1,0,0),(0,3,4),(0,2,4),(-4,0,0)],
   0: [(0,2,0),(-1,0,2),(0,1,2),(2,1,3)],
  20: [(0,1,0),(-2,0,2),(0,-1,2),(1,0,2)],
  40: [(0,6,-2),(-2,5,2),(0,1,3),(2,0,3)],
  60: [(0,3,-3),(0,8,-4),(0,5,-2),(0,1,-1)],
  80: [(0,1,0),(0,4,-2),(0,3,-1)]
}
def base(x,y):
    return Vector((x*.02,y*.02,0))

def cage(name,guide):
    obj=bpy.data.objects.get(name)
    if obj is None:
        points=[]
        quads=[]
        for y in range(-6,7):
            row=guide.get(20*y,())
            for x in range(-6,7):
                r,u,d=row[abs(x)] if abs(x)<len(row) else (0,0,0)
                points.append(base(x,y)+Vector((-r if x<0 else r,u,d))*.001)
                if x<6 and y<6:
                    i=len(points)-1
                    quads.append((i,i+1,i+14,i+13))
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(points,[],quads)
        mesh.update()
        obj=bpy.data.objects.new(name,mesh)
        obj.location.x=.16 if name.endswith("Osari") else -.16
        bpy.context.scene.collection.objects.link(obj)
        obj.modifiers.new('Contour','SUBSURF').levels=1
    if len(obj.data.vertices)!=169:
        raise ValueError('Keep the original 13 × 13 control grid')
    return obj

def bake(obj):
    # Evaluate a flat duplicate through the same Catmull-Clark stencil.
    # Matching the two by index preserves the UV parameterization.
    ref=obj.copy()
    ref.data=obj.data.copy()
    for i,v in enumerate(ref.data.vertices):
        v.co=base(i%13-6,i//13-6)
    bpy.context.scene.collection.objects.link(ref)
    graph=bpy.context.evaluated_depsgraph_get()
    src=ref.evaluated_get(graph).data.vertices
    dst=obj.evaluated_get(graph).data.vertices
    rows={}
    if len(src)!=625 or len(dst)!=625:
        raise ValueError('Keep one level of subdivision on the control grid')
    for a,b in zip(src,dst):
        x,y=[round(t*100) for t in a.co[:2]]
        if x>=0:
            values=[round(v*16000) for v in b.co-a.co]
            if min(values)<-128 or max(values)>127:
                raise ValueError('Keep the offsets within the 8 mm displacement range')
            rows[x,y]=values
    bpy.data.objects.remove(ref,do_unlink=True)
    return ',\n'.join('  '+','.join(str(v) for x in range(13) for v in rows[x,y]) for y in range(-12,13))

if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    if not bpy.data.filepath:
        bpy.ops.wm.read_factory_settings(use_empty=True)
    source=['// Blender subdivision offsets, 1/16 mm. Rebuild with tools/peoples/deck-relief.py.']
    for name,guide in [('Human',human),('Osari',osari)]:
        grid=bake(cage('Deck '+name,guide))
        source.append(f'export const {name.lower()}=new Int8Array([\n{grid}\n])')
    Path(args[0]).write_text('\n'.join(source)+'\n')
    if len(args)>1:
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(args[1]).resolve()),compress=True)
