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
rest=rig.data.bones
# In the bind pose the palms face forward. Check that each thumb starts
# on the radial side of the hand and extends out past the index finger.
for pair in ('High','Low'):
    for side,sign in [('L',1),('R',-1)]:
        suffix='.'+pair+'.'+side
        hand=rest['Hand'+suffix]
        radial=Vector((0,-1,0)).cross(hand.tail_local-hand.head_local).normalized()*sign
        thumb=rest['Thumb.1'+suffix]
        assert thumb.parent==hand and radial.dot(thumb.head_local-hand.head_local)>0,suffix
        assert radial.dot(rest['Thumb.3'+suffix].tail_local-rest['Index.3'+suffix].tail_local)>0,suffix

waist=bpy.data.objects['Waist and knot']
for v in waist.data.vertices:
    assert all(waist.vertex_groups[g.group].name=='Belt' for g in v.groups if g.weight>0)
for length in ('Short','Long'):
    tie=bpy.data.objects['Tie.'+length]
    weighted={tie.vertex_groups[g.group].name for v in tie.data.vertices for g in v.groups if g.weight>0}
    assert {'Tie.'+length+'.'+str(i) for i in (1,2,3)} <= weighted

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
print('Four armholes, thumb orientation, sash weights and six independent targets passed.')
