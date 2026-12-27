"""Pack the Blender rigid pivots into one glTF skin for the GPU.

A vertex is already expressed in the coordinate frame of its part. Assign
full influence to that joint, with identity bind matrices as defined by
glTF when inverseBindMatrices is omitted. This avoids runtime mesh merging
and preserves the rig's original metre-scale joint origins exactly.
"""
import struct,json
import numpy as np


def pack(file,fixed=('Battery','CellA','CellB')):
    data=file.read_bytes()
    start=20+struct.unpack_from('<I',data,12)[0]
    src=json.loads(data[20:start])
    content=data[start+8:]
    blob=bytearray()
    views,arrays,meshes=[],[],[]
    nodes=src['nodes']

    def view(byte_array,target=None):
        spec={'buffer':0,'byteOffset':len(blob),'byteLength':len(byte_array)}
        if target:spec['target']=target
        views.append(spec)
        blob.extend(byte_array)
        blob.extend(bytes(-len(blob)%4))
        return len(views)-1

    def read_view(index):
        item=src['bufferViews'][index]
        base=item.get('byteOffset',0)
        return content[base:base+item['byteLength']]

    def decode(index):
        attr=src['accessors'][index]
        raw=read_view(attr['bufferView'])
        dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[attr['componentType']]
        return np.frombuffer(raw,dtype,offset=attr.get('byteOffset',0)).reshape(attr['count'],-1)

    def encode(name,matrix):
        kind=['','SCALAR','VEC2','VEC3','VEC4'][matrix.shape[1]]
        dtype=5123 if name=='indices' else 5121 if name=='JOINTS_0' or name=='WEIGHTS_0' else 5126
        if dtype==5123 and np.max(matrix)>65535:
            raise ValueError('Vehicle exceeds 16-bit vertex limit')
        raw=matrix.astype({5121:'u1',5123:'<u2',5126:'<f4'}[dtype]).tobytes()
        attr={'componentType':dtype,'type':kind,'count':len(matrix),
              'bufferView':view(raw,34963 if name=='indices' else 34962)}
        if name=='WEIGHTS_0':attr['normalized']=True
        if name=='POSITION':attr.update(min=matrix.min(0).tolist(),max=matrix.max(0).tolist())
        arrays.append(attr)
        return len(arrays)-1

    def make(name,fields,material):
        primitive={'material':material,'indices':encode('indices',fields.pop('indices')),
                   'attributes':{k:encode(k,a) for k,a in fields.items()}}
        meshes.append({'name':name,'primitives':[primitive]})
        return len(meshes)-1

    for image in src['images']:image['bufferView']=view(read_view(image['bufferView']))
    joints=[]
    chunks={}
    count=0
    for i,node in enumerate(nodes):
        if 'mesh' not in node:continue
        primitive,=src['meshes'][node.pop('mesh')]['primitives']
        attrs={k:decode(a) for k,a in primitive['attributes'].items()}
        attrs['indices']=decode(primitive['indices'])
        if node['name'] in fixed:
            node['mesh']=make(node['name'],attrs,primitive['material'])
            continue
        assert primitive['material']==0
        n=len(attrs['POSITION'])
        attrs['indices']=attrs['indices'].astype(np.uint32)+count
        attrs['JOINTS_0']=np.tile([len(joints),0,0,0],(n,1))
        attrs['WEIGHTS_0']=np.tile([255,0,0,0],(n,1))
        joints.append(i)
        count+=n
        for key,values in attrs.items():chunks.setdefault(key,[]).append(values)
    control=len(nodes)
    scene=src['scenes'][src['scene']]
    nodes.append({'name':'Couplings','children':scene['nodes']})
    nodes.append({'name':'Mechanism','mesh':make('Mechanism',{k:np.concatenate(v) for k,v in chunks.items()},0),'skin':0})
    scene['nodes']=[control,control+1]
    src.update(skins=[{'skeleton':control,'joints':joints}],meshes=meshes,
               accessors=arrays,bufferViews=views,buffers=[{'byteLength':len(blob)}])
    header=json.dumps(src,separators=(',',':')).encode()
    header+=b' '*(-len(header)%4)
    file.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(blob),len(header),b'JSON')+
                     header+struct.pack('<I4s',len(blob),b'BIN\0')+blob)
