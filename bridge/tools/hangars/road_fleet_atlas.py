"""Shared paint and height maps for apron transports and their service tunnels."""
from math import pi, sin, cos
import numpy as np
from PIL import Image, ImageDraw

def setup(resolution):
    global atlas, regions, allocated, size
    size = resolution
    regions = {}
    allocated = []
    atlas = [Image.new(mode, (size, size), shade) for mode, shade in
             [('RGB', '#405062'), ('RGB', 'black'), ('L', 128), ('L', 144), ('L', 39), ('L', 0)]]
    return atlas, regions

ivory, silver, amber, ochre, red = '#e7e3d7', '#adb6ba', '#ed9626', '#995125', '#d7492e'
black, gasket, steel, blue, green = '#101725', '#202d3d', '#465566', '#75d8f3', '#7acdbb'


class Patch:
    """UV island with an extruded edge gutter to keep mip filtering local."""
    def __init__(self, name, x, y, width, height, color, rough=143, metal=32):
        g = self.gutter = 8
        self.x, self.y = x, y
        assert 0 <= x < x+width <= size and 0 <= y < y+height <= size
        for left, top, right, bottom, other in allocated:
            assert x+width<=left or x>=right or y+height<=top or y>=bottom, (name,other)
        allocated.append((x,y,x+width,y+height,name))
        self.w, self.h = width-2*g, height-2*g
        regions[name] = [x+g, y+g, x+width-g, y+height-g]
        self.layers = [Image.new(dst.mode, (self.w, self.h), shade) for dst, shade in
                       zip(atlas, (color, 'black', 128, rough, metal, 0))]
        self.a, self.e, self.b, self.r, self.m, self.d = map(ImageDraw.Draw, self.layers)
        self.uv = lambda x, y: (x, y)

    def __enter__(self):
        return self

    def __exit__(self, *_):
        g = self.gutter
        for layer, dst in zip(self.layers, atlas):
            pads = ((g, g), (g, g)) + (((0, 0),) if layer.mode == 'RGB' else ())
            dst.paste(Image.fromarray(np.pad(np.asarray(layer), pads, mode='edge')), (self.x, self.y))

    def rect(self, x, y, w, h, c, light=None, relief=None, rough=None, metal=None):
        box = x, y, x+w-1, y+h-1
        for pen, value in zip((self.a, self.e, self.b, self.r, self.m), (c, light, relief, rough, metal)):
            if value is not None:
                pen.rectangle(box, value)

    def seam(self, points, k=2):
        self.d.line(points, 143, k+6)
        self.a.line([(x+1, y+2) for x, y in points], '#f7f2dd', k)
        self.a.line(points, '#263140', k)
        self.b.line(points, 82, k)

    def panel(self, x, y, w, h, color, k=7, relief=136):
        p = [(x+k,y), (x+w-k,y), (x+w,y+k), (x+w,y+h-k),
             (x+w-k,y+h), (x+k,y+h), (x,y+h-k), (x,y+k)]
        self.a.polygon(p, color)
        self.b.polygon(p, relief)
        self.seam(p+[p[0]])

    def bolt(self, x, y, rad=3):
        self.a.ellipse((x-rad-1, y-rad, x+rad+1, y+rad+2), '#d8d7ca')
        self.a.ellipse((x-rad, y-rad, x+rad, y+rad), '#192331')
        self.b.ellipse((x-rad, y-rad, x+rad, y+rad), 70)
        self.a.line([(x-rad+1, y+1), (x+rad-1, y-1)], '#687784')

    def hatch(self, x, y, w, h, color='#cbd0ca', detail=True):
        self.panel(x, y, w, h, color, min(8, h/5), 120)
        if detail:
            for u in (x+8, x+w-8):
                self.bolt(u, y+8)
                self.bolt(u, y+h-8)
            self.rect(x+w*.5-9, y+8, 18, 5, steel, relief=88)

    def vent(self, x, y, w, h, n):
        self.panel(x-4, y-4, w+8, h+8, '#283849', 6, 80)
        for i in range(n):
            q = y+int(i*h/n)
            self.rect(x, q, w, 5, black, relief=61)
            self.rect(x, q, w, 2, '#74808a', relief=111, metal=138)

    def stripe(self, x, y, w, h):
        self.rect(x, y, w, h, amber)
        for i in range(int(x), int(x+w-h/2), max(6, int(h*.86))):
            self.a.polygon([(i, y+h), (i+h*.4, y+h), (i+h*.9, y), (i+h*.5, y)], gasket)

    def gradient(self, x, y, w, h, a, b, light=False):
        for i in range(h):
            c = tuple(int(c+(d-c)*i/h) for c, d in zip(a, b))
            self.rect(x, y+i, w, 1, c, tuple(int(v*.61) for v in c) if light else None)

    def glass(self, x, y, w, h, warm, seats=False, occupied=0):
        self.panel(x-5, y-5, w+10, h+10, gasket, 12, 81)
        self.rect(x, y, w, h, black, relief=106, rough=49, metal=65)
        if warm:
            self.gradient(x+3, y+5, w-6, h-8, (245,177,95), (60,51,57), True)
        else:
            self.gradient(x+3, y+5, w-6, h-8, (79,129,151), (13,27,47), True)
        self.rect(x+8, y+5, w-16, 6, '#eaeadd', '#ffe2a1' if warm else '#b3eeff', 121)
        if seats:
            for j,f in enumerate((.215,.683)):
                u, v = x+int(w*f), y+int(h*.5)
                self.rect(u, v-6, int(w*.21), 9, '#b6855a' if warm else '#577c8b', '#080a14')
                self.rect(u-2, v, int(w*.21)+4, y+h-v, '#273445', '#04070a')
                self.rect(u+1, v+6, int(w*.18), 6, '#635343' if warm else '#44556c')
                if occupied & (1<<j):
                    # A head seen in profile and a shoulder against the cabin lights.
                    c = u+int(.184*w)
                    q = v-9-j*4
                    self.ring(c, q, 11, '#524846', 105, '#110f13')
                    self.ring(c-1, q+1, 10, '#162637', 105, '#01040a')
                    self.rect(c-7, q+7, 13, 12, '#172536', '#02070c')
                    self.ring(c+2, q+31, 17, '#1b2939', 106, '#05080c')
                    self.rect(c-9, q+36, 28, 20, '#1b2939', '#04080c')
                    self.rect(c+7, q-3, 4, 7, '#8c7456', '#352820')
                    self.rect(c-6, q+20, 18, 2, '#496575')
            for u in (x+12,x+w-15):
                self.rect(u, y+14, 2, h-30, '#564336' if warm else '#193e54', '#170e0a')
            self.rect(x+2,y+13,w-4,2,gasket,'#0b151c')
            self.rect(x+w*.59, y+7, 3, h-8, '#4c3831', '#2a2119')
            self.rect(x, y+h-18, w, 16, '#142132', 'black')
        # Cold reflection from the flight hall skylight slicing through warm cabin light.
        self.a.polygon([(x+3,y+h*.64),(x+3,y+h*.52),(x+w-3,y+12),(x+w-3,y+h*.26)], '#557990')
        self.a.line([(x+3, y+h*.49), (x+w-3, y+9)], '#96bbbd', 3)
        self.rect(x+1, y+h-5, w-2, 4, '#536779', '#05070b')

    def lamp(self, x, y, w, h, c):
        self.panel(x-5, y-5, w+10, h+10, black, 5, 81)
        self.rect(x, y, w, h, c, c, 145, 53)

    def ring(self, x, y, r, color, relief, light='black'):
        rect = x-r, y-r, x+r, y+r
        self.a.ellipse(rect, color)
        self.e.ellipse(rect, light)
        self.b.ellipse(rect, relief)



def fan(p, x, y, r):
    for f, c, relief in ((1,gasket,85),(.94,silver,140),(.9,steel,110),(.86,black,70)):
        p.ring(x, y, int(f*r), c, relief)
    for j in range(12):
        t = j*pi/6
        p.a.polygon([(x+cos(t+a)*k*r, y+sin(t+a)*k*r)
                     for a,k in ((0,.2),(.17,.35),(.62,.75),(.87,.8),(.46,.82),(0,.48))], steel)
    for j in range(1,6):
        k = r*j/7
        p.a.ellipse((x-k, y-k, x+k, y+k), outline='#87929b', width=1)
    p.ring(x,y,r*.28,silver,144)
    p.ring(x,y,r*.21,steel,150)
    p.ring(x,y,r*.14,gasket,110)
    p.bolt(x, y, 5)
