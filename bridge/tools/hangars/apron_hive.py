"""Low medical skate fitted to the Ktlitan thorax and abdomen.
See hive-transport.js for the independent jacking and shoe strokes.
"""
from road_fleet import Model
from math import pi


def hive_kit(lathe):
    # On approach only the .56 m by .132 m envelope crosses the tarsi.
    # Leave the supply rails open so the outrigger cassettes can travel.
    m = Model('HiveSkate')
    m.box(0, .071, 0, .384, .094, 2.316, 'steel', facing='access', top='saddle')
    for s in (-1, 1):
        m.box(s*.191, .108, 0, .043, .042, 2.135, 'blue', facing='case', top='strap')
        m.box(s*.19, .049, 0, .022, .031, 2.12, 'black', front='drive')
        m.box(0, .085, s*1.137, .419, .084, .115, 'ivory', facing='control', top='bar')
        m.box(0, .087, s*1.196, .207, .022, .008, 'emitter')
        for end in (-1, 1):
            m.box(.20*s, .08, end*.939, .118, .079, .318,
                  'ivory', facing='drive', top='access', front='case')
            m.box(.247*s, .106, end*.939, .039, .032, .165, 'amber', front='emitter')
            m.box(.119*s, .123, end*.84, .068, .012, .256, 'steel', top='guard')
    m.finish(263)

    # Two short hydraulic bolsters, on their own telescoping posts.
    # Zero is the top of the upholstery, directly on the contact line.
    m = Model('HivePad')
    m.box(0, -.033, 0, .275, .032, .252, 'steel', facing='strap', front='control')
    m.box(0, -.013, 0, .237, .026, .194, 'rubber', top='track')
    for s in (-1, 1):
        m.box(.133*s, -.019, 0, .035, .043, .23, 'blue', front='bar')
    m.finish(48)
    m = Model('HiveJack')
    lathe(m, 1, (0, 0, 0), [(0, .067), (.45, .067), (.494, .049), (1, .049)],
          ['steel', 'brass', 'piston'], 'hub', 8)
    m.finish(64)

    # A pin-operated outer saddle slides out on each of eight rails.
    # A flush rubber foot pocket prevents a point load on the carapace.
    m = Model('HiveSlide')
    m.box(.5, 0, 0, 1, .033, .066, 'silver', top='piston')
    m.box(.196, 0, 0, .392, .052, .095, 'steel', facing='access', top='guard')
    m.finish(24)
    m = Model('HiveShoe')
    m.box(0, -.025, 0, .171, .029, .212, 'ivory', facing='bar', front='strap')
    m.box(0, -.008, 0, .146, .016, .172, 'rubber', top='track')
    for s in (-1, 1):
        m.box(s*.077, -.006, 0, .022, .031, .212, 'amber', front='case')
    m.finish(48)


def hive_lineup(show):
    x, z = -6.2, 4.25
    show('HiveSkate', x, 0, z)
    for s in (-1, 1):
        for f in (-1, 1):
            show('ScoopCaster', x+s*.225, .044, z+f*.95)
        for dx, dz in ((.683, 1.022), (.953, .5), (.959, -.46), (.673, -.94)):
            slide = show('HiveSlide', x+.157*s, .205, z+dz)
            slide.scale.x = dx-.157
            slide.rotation_euler.z = 0 if s > 0 else pi
            show('HiveJack', x+.151*s, .08, z+dz).scale.z = .125
            show('HiveShoe', x+dx*s, .23, z+dz)
    for dz, y in ((.445, .461), (-.037, .371)):
        show('HiveJack', x, .103, z+dz).scale.z = y-.144
        show('HivePad', x, y, z+dz)
