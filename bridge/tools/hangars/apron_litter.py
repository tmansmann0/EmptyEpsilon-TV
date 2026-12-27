"""Split deck litter. Built into apron-jacks by apron_jacks.py.

Y up in metres. The shoe origin is the centreline at the mattress top,
the handhold origin is the centre of the palm. The two sides are identical
and turn end for end, so a station needs only one set of spare parts.
"""
from math import asin, pi
from road_fleet import Model


def litter_kit(lathe):
    pair = (-1, 1)
    m = Model('Scoop')
    # A shallow wedge, three padded stations and a rounded shoulder at
    # each end. Keep the centre low enough to slide under the casualty.
    for z0, z1, trim in ((-1.088, -.357, -.061), (-.352, .352, 0), (.357, 1.088, .061)):
        stations = [(.001, -.022), (.064, 0), (.383, 0), (.42, -.012)]
        a, b = [], []
        for i, (x, y) in enumerate(stations):
            a.append((x, y, z0 - (min(0, trim) if i == 0 else 0)))
            b.append((x, y, z1 - (max(0, trim) if i == 0 else 0)))
        for i, paint in enumerate(('steel', 'blue', 'rubber')):
            m.quad(a[i], a[i+1], b[i+1], b[i], paint, (0, 1, 0))
        for cap, s in ((a, -1), (b, 1)):
            edge = [(x, -.028, z) for x, _, z in cap]
            for i in range(3):
                m.quad(cap[i], cap[i+1], edge[i+1], edge[i], 'rubber', (0, 0, s))
        for i, s in ((0, -1), (-1, 1)):
            m.quad(a[i], b[i], (b[i][0], -.028, b[i][2]),
                   (a[i][0], -.028, a[i][2]), 'steel', (s, 0, 0))
        # The leading edge and the rest of the underside share a bevel.
        footprint = [a[0], a[1], a[-1], b[-1], b[1], b[0]]
        if trim <= 0:
            footprint.pop(4)
        if trim >= 0:
            footprint.pop(1)
        m.face([(x, -.028, z) for x, _, z in footprint], 'shadow', (0, -1, 0))

    m.box(.431, .011, 0, .084, .078, 2.286, 'ivory', facing='bar', top='strap')
    m.box(.429, .05, 0, .052, .006, .61, 'rubber', top='track')
    for s in pair:
        m.box(.266, .002, s*1.124, .53, .060, .072, 'steel', facing='bar', top='ivory')
        m.box(.373, .039, s*1.124, .115, .038, .093, 'blue', facing='case', top='hub')
        m.box(.431, .016, s*.91, .091, .091, .091, 'amber')
        m.box(.43, .052, s*.695, .074, .011, .282, 'black', top='emitter')
        m.box(.46, .069, s*.708, .068, .089, .322, 'ivory', facing='drive', top='bar')
        m.box(.494, .105, s*.708, .063, .038, .551, 'steel', top='bar')
    m.finish(252)

    # Raise the lower channel between the casters. The centre of the
    # rail needs 58 mm of breakover clearance at the ambulance sill.
    m = Model('ScoopSkate')
    m.box(0, .036, 0, .067, .026, 1.739, 'steel', top='bar')
    for s in pair:
        m.box(0, .041, s*.917, .096, .047, .248, 'ivory', facing='case', top='blue')
        m.box(0, .024, s*1.04, .088, .039, .019, 'steel', facing='emitter')
        m.box(0, .035, s*.756, .075, .043, .115, 'amber', facing='access')
    m.finish(84)

    # Ball casters rather than tyres. The same shoe rolls either down
    # the aisle or transversely to close the litter under a patient.
    m = Model('ScoopCaster')
    lathe(m, 0, (0, 0, 0), [(-.041, .016), (-.026, .037), (0, .044),
                            (.026, .037), (.041, .016)],
          ['steel', 'track', 'track', 'steel'], 'hub', 8)
    m.finish(76)

    m = Model('ScoopScissor')
    m.box(0, 0, 0, .016, .025, .524, 'silver', top='bar')
    for z in (-.25, 0, .25):
        lathe(m, 0, (0, 0, z), [(-.011, .018), (.011, .018)], 'black', 'hub', 6)
    m.finish(72)

    # The telescoping upright pivots at its lower end. The grip itself
    # stays rigid and is a real 36 mm diameter cylinder, parallel to Z.
    m = Model('ScoopStem')
    m.box(0, .5, 0, .032, 1, .032, 'silver', facing='piston')
    m.finish(12)

    m = Model('ScoopGrip')
    m.box(0, -.021, -.406, .049, .098, .06, 'steel', facing='drive', top='amber')
    lathe(m, 2, (0, 0, 0),
          [(-.402, .021), (-.153, .021), (-.139, .026), (-.123, .018),
           (.104, .018), (.117, .026), (.131, .023)],
          ['ivory', 'amber', 'black', 'rubber', 'black', 'amber'], 'steel', 8)
    m.finish(120)

    m = Model('ScoopLock')
    m.box(0, 0, 0, .213, .022, .073, 'amber', facing='bar', top='strap')
    m.box(.074, .002, 0, .038, .031, .079, 'rubber', top='beacon')
    m.finish(24)

    # The two pillow cells lie flat during the scoop. Both fill only
    # after the lock closes, leaving a lower channel under the neck.
    m = Model('ScoopRest')
    rings = []
    for z, w, h in ((-.156, .155, .018), (-.092, .192, .126), (0, .2, .146),
                    (.092, .192, .126), (.156, .155, .018)):
        rings.append([(.001, 0, z), (w, 0, z), (w, .87*h, z),
                      (w-.031, 1.14*h, z), (.084, h, z), (.001, h, z)])
    m.face(rings[0], 'rubber', (0, 0, -1))
    m.face(rings[-1], 'rubber', (0, 0, 1))
    for a, b in zip(rings, rings[1:]):
        for i, (nx, ny, paint) in enumerate(((0, -1, 'rubber'), (1, 0, 'ivory'),
                (1, 1, 'rubber'), (0, 1, 'blue'), (0, 1, 'blue'), (-1, 0, 'rubber'))):
            j = (i+1) % 6
            m.quad(a[i], a[j], b[j], b[i], paint, (nx, ny, 0))
    m.finish(56)


def litter_lineup(show, x=7.1, z=3.5):
    """Parked with the wheels bearing the load, both keys inserted."""
    y, bar, axle = .313, .47, .044
    runner = axle+.036
    angle = asin((y+.105-runner)/.5)
    for s in (-1, 1):
        shoe = show('Scoop', x, y, z)
        head = show('ScoopRest', x, y, z-.696)
        if shoe is not None and s < 0:
            shoe.rotation_euler.z = pi
            head.rotation_euler.z = pi
        show('ScoopSkate', x+s*.494, axle, z)
        for t in (-1, 1):
            show('ScoopCaster', x+s*.494, axle, z+t*.917)
            for k in (-1, 1):
                arm = show('ScoopScissor', x+s*.494+k*.012, (y+.105+runner)/2, z+t*.708)
                if arm is not None:
                    arm.rotation_euler.x = k*angle
            stem = show('ScoopStem', x+s*.37, y+.037, z+t*1.124)
            if stem is not None:
                stem.scale.z = bar-y-.037
            grip = show('ScoopGrip', x+s*.37, bar, z+t*1.53)
            if grip is not None and t < 0:
                grip.rotation_euler.z = pi
        show('ScoopLock', x, y+.043, z+s*1.124)
