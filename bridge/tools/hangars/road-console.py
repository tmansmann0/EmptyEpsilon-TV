"""Blender authoring source for the paired roadside workstations.

From bridge, use a disposable directory as the last argument.
  python3 tools/hangars/road-console-texture.py /tmp/road-paint
  <python with bpy 4.5> tools/hangars/road-console.py /tmp/road-paint --publish
The .blend stages the pair for editing. Both exported origins are the point
on the apron directly below the centre of the control deck, looking at −Z.
"""
from pathlib import Path
from math import cos,sin,pi,radians
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_studio import Studio,Part,xyz,C,bpy,bmesh,ROOT,S

BLUE,INK,BONE,RUBBER,STEEL,CHROME,ORANGE,AMBER,MINT,RUST,BRASS,SLATE=range(12)
PLAN=(0,0,768,288)
SCAN=(768,0,1536,288)
KEYS=(0,288,900,540)
PAD=(900,288,1112,540)
LOCK=(1112,288,1324,540)
METER=(1324,288,1536,540)
POWER=(0,540,536,896)
SIDE=(536,540,850,896)
MARK=(850,540,1130,896)
VENT=(1130,540,1333,896)
AUX=(1333,540,1536,896)


def rounded(x,y,w,h,r):
    l,b=x-w/2,y-h/2
    t,a=y+h/2,x+w/2
    return [(l+r,b),(a-r,b),(a,b+r),(a,t-r),(a-r,t),(l+r,t),(l,t-r),(l,b+r)]


class Console(Part):
    def __init__(self,studio,scan):
        super().__init__(studio,'Scanner' if scan else 'Diagnostic',None,0,0)
        self.scan=scan
        self.lamp=AMBER if scan else MINT
        self.paint=ORANGE if scan else BONE
        self.plinth()
        self.keys()
        self.head()

    def plinth(self):
        # Feet are set well back, leaving room for folded hive legs. The
        # maintenance hatch faces the operator, including its fuse sockets.
        def foot(y,w,d):return [(x,y,z) for x,z in rounded(0,.688,w,d,.061)]
        self.loft(lambda i,j: SLATE if j==-2 else RUBBER,
                  [foot(0,1.362,.653),foot(.032,1.296,.61)])
        for s in S:
            self.plate(lambda i,j: STEEL if j==-2 else RUBBER,
                       rounded(s*.485,.685,.23,.55,.037),.057,.052,'y')
        self.hull(lambda i,j: [SLATE,STEEL,BLUE,BLUE,INK,INK,BLUE,BLUE][i] if j>=0 else [INK,BLUE][j+2],
                  (.485,.515,0,.435,.587,.063),(.536,.515,0,.442,.631,.052),
                  (.921,.515,0,.442,.631,.052),(.958,.515,0,.409,.59,.049),axis='z')
        self.box(lambda i,j: POWER if j==-1 else RUBBER,.108,.507,.464,.838,.546,.065)
        self.box(lambda i,j: VENT if j==-1 else SLATE,-.439,.535,.472,.203,.394,.048)
        # Swaged cable runs out of the gland and down through the kick plate.
        self.loft(lambda i,j: [CHROME,BRASS,BRASS,STEEL,BRASS,BRASS,CHROME][j],
                  [[(-.441+.026*cos(a*pi/3),y+.026*dy*sin(a*pi/3),z+.026*dz*sin(a*pi/3)) for a in range(6)]
                   for y,z,dy,dz in [(.811,.497,1,0),(.811,.448,1,0),(.796,.417,.707,-.707),
                                      (.768,.407,0,-1),(.223,.407,0,-1),(.195,.417,-.707,-.707),
                                      (.181,.448,-1,0),(.181,.497,-1,0)]],False)
        for s in S:
            self.panel(MARK if self.scan==(s==1) else SIDE,s*.632,.546,.73,.342,.514,'x')
        self.panel(SIDE,.258,.507,.959,.562,.583)
        self.panel(MARK,-.308,.507,.959,.446,.581)
        self.box(lambda i,j: CHROME if i==2 else INK,0,.147,.724,1.24,.079,.479)

    def keys(self):
        # A bridge spans the shin recess. It supports a 14-degree deck.
        self.plate(lambda i,j: (SIDE if j<0 else [INK,STEEL,BLUE,BLUE,INK][i]),
                   [(.11,.98),(.399,.845),(.941,.845),(.941,1.145),(.11,1.058)],0,1.224,'x')
        def cross(x,k):
            return [(x,h,z) for z,h in [(-.139+k,.997),(-.119+k,.97+k*.31),
                    (.917-k,.97+k*.31),(.964-k,1.01),(.964-k,1.134-k*.37),
                    (.257,1.134-k*.37),(-.139+k,1.033)]]
        self.loft(lambda i,j: STEEL if j<0 else self.paint if j!=1 else
                  [STEEL,RUBBER,STEEL,INK,INK,BONE,BONE][i],
                  [cross(-.755,.037),cross(-.707,0),cross(.707,0),cross(.755,.037)])
        for s in S:
            self.box(lambda i,j: self.paint if i in (1,3) else INK,
                     s*.759,1.039,.523,.031,.067,.658)
        # Two banks and a central key field share one physical plane. The
        # two hand positions (+/-.175,1.080,0) lie on the central keys.
        def bank(tile,x,w):
            def ring(y):
                return [(a,y+.253*b,b) for a,b in rounded(x,0,w,.249,.014)]
            self.loft(lambda i,j: tile if j==-2 else RUBBER,[ring(1.062),ring(1.08)])
        bank(KEYS,0,.916)
        bank(PAD,.585,.216)
        bank(LOCK,-.585,.216)
        self.lathe(lambda i,j:[STEEL,RUST,ORANGE,ORANGE][j],-.585,1.08,0,
                   [(-.015,.052),(.019,.063),(.042,.049),(.061,.056),(.071,.048)],'y',n=8)
        self.box(RUBBER,0,1.134,.32,1.148,.041,.088)
        self.box(self.lamp,0,1.157,.32,.519,.008,.014)

    def head(self):
        # Hood, recessed operator CRT and voltmeter sit on the same rake.
        def frame(x,y,z,w,h,r):
            return [(a,b,z+(b-1.364)*.243) for a,b in rounded(x,y,w,h,r)]
        self.loft(lambda i,j: (INK if j<0 else
                  [self.paint,BLUE,INK][j] if i!=4 else [BONE,BLUE,STEEL][j]),
                  [frame(0,1.357,.445,1.395,.456,.045),
                   frame(0,1.357,.481,1.464,.501,.056),
                   frame(0,1.357,.783,1.464,.501,.056),
                   frame(0,1.357,.852,1.336,.416,.046)])
        # The back of the instrument pod faces the inbound traffic.
        def glass(i,j):return (SCAN if self.scan else PLAN) if j==-1 else (SLATE if j==0 else RUBBER)
        self.loft(glass,[frame(.123,1.362,.429,.971,.353,.018),
                         frame(.123,1.362,.406,1.029,.399,.041),
                         frame(.123,1.362,.454,1.045,.416,.051)])
        self.loft(lambda i,j: METER if j==-1 else STEEL,
                  [frame(-.527,1.389,.42,.224,.266,.019),frame(-.527,1.389,.456,.245,.287,.022)])
        self.box(self.lamp,-.529,1.199,.395,.159,.023,.036)
        self.box(INK,0,1.576,.483,1.286,.036,.153)
        for s in S:
            self.panel(VENT if s==-1 else AUX,s*.733,1.369,.63,.207,.341,'x')
        # Use the rear inset as a public route repeater.
        self.loft(lambda i,j: (SCAN if self.scan else PLAN) if j==-2 else RUBBER,
                  [frame(0,1.357,.843,.926,.353,.025),frame(0,1.357,.863,.867,.317,.016)])

    def build(self):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata([xyz(v) for v in self.verts],[],self.faces)
        mesh.materials.append(self.studio.shader)
        mesh.update()
        assert not mesh.validate()
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        # The enamel badges are flush, one-sided plates, not solids.
        for face in bm.faces:
            if all(e.is_boundary for e in face.edges):
                n=C.inverted() @ face.normal
                centre=C.inverted() @ face.calc_center_median()
                if n.x*centre.x+n.z*(centre.z-.45)<0:face.normal_flip()
        bm.to_mesh(mesh)
        bm.free()
        tex=mesh.uv_layers.new(name='Service station')
        for f in mesh.polygons:
            tile=self.tiles[f.index]
            if isinstance(tile,int):u,v,r,b=tile*128+7,903,tile*128+121,1017
            else:u,v,r,b=tile
            gutter=5 if tile in (PLAN,SCAN) else 3
            # Project each chart as the user would see it. A mirror at the
            # second station would reverse the engraved legends and keys.
            n=C.inverted() @ f.normal
            axis=max(range(3),key=lambda k:abs(n[k]))
            face=1 if n[axis]>0 else -1
            s,t,sign=[(2,1,-face),(0,2,-face),(0,1,face)][axis]
            def limits(k):
                return [fn(self.verts[i][k] for i in f.vertices) for fn in (min,max)]
            a1,a2=limits(s);b1,b2=limits(t)
            for loop,i in zip(f.loop_indices,f.vertices):
                a=(self.verts[i][s]-a1)/max(a2-a1,.000001)
                h=(self.verts[i][t]-b1)/max(b2-b1,.000001)
                x=u+gutter+(r-u-gutter*2)*(a if sign>0 else 1-a)
                y=v+gutter+(b-v-gutter*2)*(1-h)
                tex.data[loop].uv=(x/1536,1-y/1024)
        mesh.calc_loop_triangles()
        print(self.name,len(mesh.loop_triangles),'triangles')
        obj=bpy.data.objects.new(self.name,mesh)
        self.studio.context.objects.link(obj)
        obj.select_set(True)
        return obj


class Distant(Console):
    def __init__(self,studio):
        Part.__init__(self,studio,'Distant',None,0,0)
        self.box(lambda i,j: POWER if j==-1 else BLUE,0,.483,.713,1.236,.966,.49)
        self.box(BONE,0,1.046,.413,1.51,.162,1.10)
        self.box(lambda i,j: PLAN if j<0 else INK,0,1.366,.626,1.39,.48,.398)


def main():
    out=Path(sys.argv[1])
    studio=Studio('Shoulder 24 V',out)
    studio.shader.name='Roadside | blue enamel and glass'
    studio.shader.use_backface_culling=True
    studio.shader.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=1.27
    jobs=[Console(studio,i).build() for i in range(2)]+[Distant(studio).build()]
    jobs[2].location=xyz((0,0,2.05))
    for sign,node in zip(S,jobs):
        node.location=xyz((sign*.894,0,0))
    bpy.context.view_layer.objects.active=jobs[0]
    bpy.context.view_layer.update()
    for area in bpy.context.screen.areas:
        if area.type!='VIEW_3D':continue
        v=area.spaces.active
        v.shading.color_type='TEXTURE'
        v.region_3d.view_distance=4.2
        v.region_3d.view_location=xyz((0,.854,.435))
        v.region_3d.view_rotation=xyz((.55,.46,-1.45)).to_track_quat('Z','Y')
    publish='--publish' in sys.argv
    bpy.ops.wm.save_as_mainfile(filepath=str((ROOT/'docs/hangars/ships' if publish else out)/'road-console.blend'),
                                compress=True)
    for node in jobs:node.location=(0,0,0)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=str((ROOT/'client/assets/hangar' if publish else out)/'road-console.glb'),
                              export_format='GLB',use_selection=True,export_materials='EXPORT',
                              export_yup=True,export_normals=True,export_animations=False)
if __name__=='__main__':main()
