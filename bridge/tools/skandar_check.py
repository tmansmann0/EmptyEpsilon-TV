"""Verify the saved S2 rig with blender -b -P tools/skandar_check.py."""
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector

bpy.ops.wm.open_mainfile(filepath=str(Path(__file__).resolve().parents[1]/'docs/peoples/skandar.blend'))
rig=bpy.data.objects['S2']
# A single connected wrap with separate boundaries for the neck, hem
# and each arm. Invisible circles painted on a closed mesh cannot pass.
wrap=bpy.data.objects['Wrap • four bound armholes']
bm=bmesh.new()
bm.from_mesh(wrap.data)
edges={e for e in bm.edges if e.is_boundary}
loops=[]
while edges:
    pending=[edges.pop()]
    loop=set()
    while pending:
        edge=pending.pop()
        for v in edge.verts:
            loop.add(v)
            boundary=[e for e in v.link_edges if e.is_boundary]
            assert len(boundary)==2,'Broken armhole seam'
            for other in boundary:
                if other in edges:
                    edges.remove(other)
                    pending.append(other)
    loops.append(loop)
print('Wrap boundaries',sorted(map(len,loops)))
assert len(loops)==6
shoulders=[b.head_local for b in rig.data.bones if b.name.startswith('Arm.')]
assert len(shoulders)==4
for p in shoulders:
    assert sum((sum((v.co for v in loop),Vector())/len(loop)-p).length < .055 for loop in loops)==1
bm.free()
for ob in bpy.context.scene.objects:
    if ob.type!='MESH':continue
    assert ob.find_armature()==rig,ob.name
    for v in ob.data.vertices:
        assert abs(sum(g.weight for g in v.groups)-1)<1e-4,(ob.name,v.index)
        assert all(ob.vertex_groups[g.group].name in rig.data.bones for g in v.groups)
for track in rig.animation_data.nla_tracks:track.mute=True
bpy.context.scene.frame_set(1)
bones=rig.pose.bones
targets=[b for b in bones if b.name.startswith('Reach.')]
assert len(targets)==6
for target in targets:
    joint=bones[target.name.removeprefix('Reach.')]
    stable={b.name:b.head.copy() for b in bones if b.name.startswith(('Hand.','Foot.')) and b.parent!=joint}
    constraint=joint.constraints[0]
    assert constraint.influence==0
    goal=joint.tail.lerp(joint.parent.head,.13)+Vector((0,-.024,.012))
    mat=target.matrix.copy()
    mat.translation=goal
    target.matrix=mat
    constraint.influence=1
    bpy.context.view_layer.update()
    gap=(joint.tail-goal).length
    print(target.name,'error (mm)',round(1000*gap,2))
    assert gap<.005
    assert all((bones[name].head-p).length<.0001 for name,p in stable.items())
    constraint.influence=0
    bpy.context.view_layer.update()
print('All four shoulder openings, skin weights and six independent targets passed.')
