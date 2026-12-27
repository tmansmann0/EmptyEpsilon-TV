"""Build-time Blender paint slots and edit selections from the live deck atlas.

Coordinate and dye data stay on the original mesh. Groups beginning with
"Pick • " are disjoint from bone names and never participate in deformation.
This script is only run by the library builder. Opening or appending a
finished actor does not require any Python files.
"""
from collections import defaultdict
from itertools import groupby

import bpy


# The runtime material multiplies its .78 roughness by the green channel
# of surfaceMap. Channel B controls metalness. Fine relief uses undeformed
# Generated coordinates so the finish stays attached during playback.
# name: roughness, metallic, noise scale, XYZ grain, bump distance in m
SURFACES = {
    'Neutral': (.78, 14/255, 0, None, 0),
    'Skin': (.78, 14/255, 295, None, .00021),
    'Chitin': (.73, 14/255, 215, None, .00029),
    'Iris': (.31, .035, 0, None, 0),
    'Hair': (.69, 14/255, 190, (2.8, 2.8, .52), .00037),
    'Cloth': (.78, 14/255, 340, (1, .9, .66), .00052),
    'Satin': (.78*189/255, 14/255, 305, (1, 1, .58), .00026),
    'Boots': (.69, 14/255, 180, None, .00035),
    'Equipment': (.71, 14/255, 155, None, .00023),
    'Brushed metal': (.78*122/255, 125/255, 130, (.65, .8, 9), .00024),
    'Enamel': (.78*97/255, 31/255, 260, None, .00010),
}
materials = {}
relief = {}


def relief_group(surface):
    if surface in relief:
        return relief[surface]
    _, _, scale, grain, distance = SURFACES[surface]
    tree = bpy.data.node_groups.new('Grain • '+surface, 'ShaderNodeTree')
    tree.interface.new_socket(name='Normal', in_out='OUTPUT', socket_type='NodeSocketVector')
    strength = tree.interface.new_socket(name='Strength', in_out='INPUT', socket_type='NodeSocketFloat')
    strength.default_value, strength.min_value, strength.max_value = .095, 0, 1
    nodes, links = tree.nodes, tree.links
    normal = nodes.new('NodeGroupOutput')
    normal.location = (260, 0)
    source = nodes.new('NodeGroupInput')
    source.location = (-280, 166)
    coords = nodes.new('ShaderNodeTexCoord')
    coords.location = (-770, 0)
    uv = coords.outputs['Generated']
    if grain:
        mul = nodes.new('ShaderNodeVectorMath')
        mul.location = (-540, 0)
        mul.operation = 'MULTIPLY'
        mul.inputs[1].default_value = grain
        links.new(uv, mul.inputs[0])
        uv = mul.outputs['Vector']
    noise = nodes.new('ShaderNodeTexNoise')
    noise.location = (-285, -40)
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 1.35
    noise.inputs['Roughness'].default_value = .43
    links.new(uv, noise.inputs['Vector'])
    bump = nodes.new('ShaderNodeBump')
    bump.location = (0, 0)
    bump.inputs['Distance'].default_value = distance
    links.new(source.outputs['Strength'], bump.inputs['Strength'])
    links.new(noise.outputs['Fac'], bump.inputs['Height'])
    links.new(bump.outputs['Normal'], normal.inputs['Normal'])
    relief[surface] = tree
    return tree


def paint(material, image, species, surface):
    # Color remains Pigment × the packed game atlas. The key includes the
    # actual image datablock: two actors can share a complete finish.
    key = (image, species, surface)
    if key in materials:
        return materials[key]
    mat = material(species.title()+' • '+surface, image=image)
    tree = mat.node_tree
    shader = tree.nodes.get('Principled BSDF')
    rough, metal, scale, _, _ = SURFACES[surface]
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = rough
    shader.label = surface
    if scale:
        node = tree.nodes.new('ShaderNodeGroup')
        node.node_tree = relief_group(surface)
        node.location = (-355, -200)
        node.label = 'Fine relief'
        tree.links.new(node.outputs['Normal'], shader.inputs['Normal'])
    if image:
        # Make the packed atlas the default Texture Paint target.
        texture = next(n for n in tree.nodes if n.type == 'TEX_IMAGE')
        texture.label = 'Packed atlas'
        tree.nodes.active = texture
    materials[key] = mat
    return mat


def lenses(part, species):
    # Locate the first moving sample in each eye, independent of the
    # position of the full head within the assembled character.
    q = part['points']
    eyes = set()
    gaze = [row[0] for row in part.get('expressions', {}).get('GazeX', ())]
    if species in ('human', 'osari', 'kraylor', 'exuari'):
        # Human and Osari: pupil precedes the four painted iris rows.
        # Saurians: the moving glint follows the lens and both lids.
        # Matches features.js and the socket topology in saurians.js.
        width, start, stop = {
            'human': (36, 3, 7), 'osari': (28, 3, 7),
            'kraylor': (19, -17, -10), 'exuari': (25, -24, -15)
        }[species]
        for sign in (-1, 1):
            anchor = next((i for i in gaze if sign*q[3*i] > 0), None)
            if anchor is not None and anchor+width*start >= 0:
                eyes.update(range(anchor+width*start, anchor+width*stop))
    elif species == 'ktlitan':
        # Each catchlight follows the colored surface of its ocellus.
        for _, run in groupby(enumerate(gaze), lambda pair: pair[1]-pair[0]):
            ids = [i for _, i in run]
            length = {27: 6*17, 60: 60}.get(len(ids))
            if length:
                eyes.update(range(ids[0]-length, ids[0]))
    elif species == 'arlenian':
        # Only the slit of light refracts during the blink.
        d = part['blink']
        eyes.update(i for i in range(len(q)//3) if d[i*3+1])
    elif species == 'ghost':
        eyes.update(gaze)
    return eyes


def finish(model, names, part, actor, image, material, lamp):
    mesh = model.data
    species, outfit = actor['species'], actor.get('outfit')
    upper = ('Bodice' if outfit in ('dress', 'cocktail', 'evening') else
             'Top' if outfit in ('tee', 'study', 'casual') else 'Coat')
    fitted = species in ('human', 'osari')
    picks = defaultdict(list)
    if part['lit']:
        eyes = lenses(part, species)
        cloth = 'Satin' if part.get('satin') else 'Cloth'
        body = 'Chitin' if species == 'ktlitan' else 'Skin'
        uv = part.get('uv')
        if image:
            total = image.size[0]
            # Older scene packets predate explicit portraitWidth.
            portrait = part.get('portraitWidth', total-(1352 if species == 'human' else 968))
    kinds = []
    for i, j in enumerate(part['joints']):
        name = names[j]
        props = name.startswith(('Signal.', 'Transit', 'Work', 'Torque', 'Arc', 'Mess cup',
                                 'Cascade ', 'Extinguisher', 'Scan line', 'Touch indicator', 'Foam nozzle'))
        head = name.startswith(('Head', 'Cervical', 'Orbit', 'Receiver', 'Iris drive', 'Signal bank',
                                'Focus index', 'Bearing.', 'Gimbal', 'Deflector.', 'Palp.', 'Chelicera.',
                                'Sensillum.', 'Flagellum.'))
        foot = name.startswith(('Foot.', 'Instep.', 'Gaiter.'))
        if head:
            picks['Head'].append(i)
        if props:
            picks['Props'].append(i)
        if name.startswith(('Hand.', 'Grip.', 'Index.', 'Palm.', 'Digits.', 'Pointer.', 'Thumb.',
                            'Fingertip ', 'Dewclaw.', 'Talon ', 'Outer.', 'Middle.')):
            picks['Hands'].append(i)
        if name.startswith(('Spur ', 'Talon ', 'Dewclaw.')):
            picks['Claws'].append(i)
        if name.startswith(('Hock.', 'Shin.', 'Tibia ', 'Tarsus ', 'Knee.', 'Kneecap.', 'Patella.', 'Gaiter.', 'Calf.')):
            picks['Lower legs'].append(i)
        # Split helper influences span more than one joint. Use the bind
        # position to select the complete bend, including the knee plate.
        pelvic = fitted and (name == 'Pelvis' or actor['skeleton'][j].get('bindSpace') == 'Pelvis')
        if pelvic and -.485 <= part['points'][3*i+1] <= -.352:
            picks['Knees'].append(i)
        if name.startswith(('Tail ', 'Caudal plates')):
            picks['Tail'].append(i)
        if name.startswith(('Flute ', 'Mantle ', 'Solar sail ', 'Pectoral')):
            picks['Crystal mantle'].append(i)
        if name.startswith(('Gimbal', 'Deflector.', 'Focus index', 'Bearing.', 'Iris drive')):
            picks['Optics'].append(i)
        if name.startswith(('Sensillum.', 'Flagellum.')):
            picks['Antennae'].append(i)
        if name.startswith(('Elytron.', 'Gaster')):
            picks['Wing cases'].append(i)
        if name.startswith(('Lift rotor', 'Trim pod ')):
            picks['Propulsion'].append(i)
        if not part['lit']:
            picks['Emitters'].append(i)
            continue

        if image:
            x, y = uv[2*i]*total, uv[2*i+1]
        if i in eyes:
            kind = 'Iris'
            if species in ('human', 'osari', 'kraylor', 'exuari'):
                picks['Iris.L' if part['points'][3*i] > 0 else 'Iris.R'].append(i)
        elif not image:
            kind = 'Equipment' if props else 'Neutral'
        elif x >= total-36:
            kind = 'Brushed metal' if y < 7/16 else 'Enamel' if y >= 9/16 else 'Neutral'
        elif props:
            kind = 'Equipment'
        elif x < portrait+416:
            kind = 'Neutral' if species == 'ghost' else body
        elif species in ('human', 'osari') and total - portrait in (1416, 1032) and x >= total - 104:
            kind = 'Cloth'
        elif x >= portrait+928:
            kind = 'Hair'
        elif foot:
            kind = 'Boots'
        elif species == 'ghost':
            kind = 'Neutral'
        elif species == 'ktlitan' and name.startswith(('Femur ', 'Tibia ', 'Tarsus ', 'Gaster', 'Head')):
            kind = body
        else:
            kind = cloth
        kinds.append(kind)
        if kind != 'Equipment':
            picks[kind].append(i)
        if kind in ('Brushed metal', 'Enamel'):
            picks['Hardware'].append(i)
        if kind == cloth:
            if outfit == 'study' and pelvic:
                picks['Shorts'].append(i)
            elif name.startswith(('Thorax', 'Waist', 'Lumbar.', 'Coat train', 'Oath cord', 'Revel sash')):
                picks[upper].append(i)
            elif name.startswith(('Arm.', 'Forearm', 'Biceps.', 'Humerus', 'Sleeve.', 'Elbow',
                                  'Shoulder.', 'Upper fold.', 'Cubital ', 'Cuff buttons.')):
                picks['Sleeves'].append(i)

    if part['lit']:
        if part['blink']:
            picks['Blink'] = [i for i in range(len(kinds)) if any(part['blink'][i*3:i*3+3])]
        for label in ('Smile', 'Brow', 'Signal', 'Focus'):
            picks[label] = [row[0] for row in part.get('expressions', {}).get(label, ())]

        # No cuts or reindexing. Resolve the occasional boundary triangle
        # by its majority. Preserve split normals, UV loops and key indices.
        loops = [0]*len(mesh.loops)
        mesh.loops.foreach_get('vertex_index', loops)
        slots, indices = {}, []
        for a, b, c in zip(loops[::3], loops[1::3], loops[2::3]):
            surface = kinds[b] if kinds[b] == kinds[c] else kinds[a]
            if surface not in slots:
                slots[surface] = len(slots)
                mesh.materials.append(paint(material, image, species, surface))
            indices.append(slots[surface])
        mesh.polygons.foreach_set('material_index', indices)
    else:
        mesh.materials.append(lamp)

    for title, ids in sorted(picks.items()):
        if not ids:
            continue
        group = model.vertex_groups.new(name='Pick • '+title)
        group.add(ids, 1., 'REPLACE')
        group.lock_weight = True
    for title in ('Head', 'Emitters', 'Props'):
        mask = model.vertex_groups.get('Pick • '+title)
        if mask:
            model.vertex_groups.active_index = mask.index
            break
