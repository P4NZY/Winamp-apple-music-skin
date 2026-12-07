#!/usr/bin/env python3
"""The pixel art of the Aero themes (Vocalo, Ramune, Nightcore: player.css section 14).

Draws the wallpapers (small indexed PNGs, dithered like the desktops of about
2007), the pixel frames round the panes and keys, the dock's icons, the sprites
that rise when a song changes, and the pixel font (AeroPixel, a TrueType font
built here from 5x7 bitmaps), and writes them, as data: URIs, into
app/ui/player.css between the lines /* <aero-art> */ and /* </aero-art> */.
Run it after changing a picture, then build as usual:

    python3 tools/aero-art.py
    python3 tools/make-mac.py

Add --preview <folder> to also write the wallpapers there as PNGs (at their
size and at 3x) and the font as AeroPixel.ttf, to look at.
Everything is drawn from fixed seeds: the same code makes the same bytes.
"""
import base64
import math
import os
import random
import struct
import sys
import zlib

BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]


def hexc(h):
    h = h.lstrip('#')
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


class Canvas:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.p = [None] * (w * h)          # None = transparent

    def px(self, x, y, c):
        x, y = int(x), int(y)
        if 0 <= x < self.w and 0 <= y < self.h:
            self.p[y * self.w + x] = c

    def get(self, x, y):
        if 0 <= x < self.w and 0 <= y < self.h:
            return self.p[y * self.w + x]
        return None

    def rect(self, x, y, w, h, c):
        for yy in range(int(y), int(y + h)):
            for xx in range(int(x), int(x + w)):
                self.px(xx, yy, c)

    def grad(self, stops, y0, y1, x0=0, x1=None, horizontal=False, alpha_end=False):
        """dithered vertical gradient between y0 and y1 through the colour stops"""
        x1 = self.w if x1 is None else x1
        n = len(stops) - 1
        for y in range(y0, y1):
            t = (y - y0) / max(1, (y1 - y0 - 1)) * n
            i = min(int(t), n - 1)
            f = t - i
            for x in range(x0, x1):
                th = (BAYER[y % 4][x % 4] + .5) / 16
                c = stops[i + 1] if f > th else stops[i]
                if c is not None:
                    self.px(x, y, c)
                elif alpha_end:
                    self.px(x, y, None)

    def disc(self, cx, cy, r, c, dither=None):
        for y in range(int(cy - r - 1), int(cy + r + 2)):
            for x in range(int(cx - r - 1), int(cx + r + 2)):
                d = math.hypot(x - cx, y - cy)
                if d <= r:
                    if dither is None or (BAYER[y % 4][x % 4] + .5) / 16 < dither:
                        self.px(x, y, c)

    def ring_dither(self, cx, cy, r0, r1, c, strength=1.0):
        """a halo: dithered from strength at r0 to nothing at r1"""
        for y in range(int(cy - r1 - 1), int(cy + r1 + 2)):
            for x in range(int(cx - r1 - 1), int(cx + r1 + 2)):
                d = math.hypot(x - cx, y - cy)
                if r0 <= d <= r1:
                    f = (1 - (d - r0) / (r1 - r0)) * strength
                    if (BAYER[y % 4][x % 4] + .5) / 16 < f:
                        self.px(x, y, c)

    def sprite(self, x, y, rows, cmap, outline=None):
        pts = []
        for j, row in enumerate(rows):
            for i, ch in enumerate(row):
                if ch in cmap:
                    pts.append((x + i, y + j, cmap[ch]))
        if outline:
            filled = set((a, b) for a, b, _ in pts)
            for a, b, _ in pts:
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    if (a + dx, b + dy) not in filled:
                        self.px(a + dx, b + dy, outline)
        for a, b, c in pts:
            self.px(a, b, c)

    def line(self, x0, y0, x1, y1, c):
        dx, dy = abs(x1 - x0), abs(y1 - y0)
        n = int(max(dx, dy)) or 1
        for k in range(n + 1):
            self.px(round(x0 + (x1 - x0) * k / n), round(y0 + (y1 - y0) * k / n), c)

    def curve(self, f, x0, x1, c):
        """a 1px line through y = f(x), with no gaps"""
        prev = None
        for x in range(x0, x1):
            y = round(f(x))
            if prev is not None and abs(y - prev) > 1:
                step = 1 if y > prev else -1
                for yy in range(prev + step, y, step):
                    self.px(x if step * (y - prev) > 0 and abs(yy - y) < abs(yy - prev) else x - 1, yy, c)
            self.px(x, y, c)
            prev = y

    def png(self, scale=1):
        cols = []
        index = {}
        for c in self.p:
            if c not in index:
                index[c] = len(cols)
                cols.append(c)
        assert len(cols) <= 256, len(cols)
        w, h = self.w * scale, self.h * scale
        rows = []
        for y in range(h):
            r = bytearray([0])
            sy = y // scale
            for x in range(w):
                r.append(index[self.p[sy * self.w + x // scale]])
            rows.append(bytes(r))
        raw = b''.join(rows)

        def chunk(t, d):
            return struct.pack('>I', len(d)) + t + d + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
        pal = b''.join(struct.pack('BBB', *(hexc(c) if c else (0, 0, 0))) for c in cols)
        out = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 3, 0, 0, 0)) + chunk(b'PLTE', pal)
        if None in index:
            out += chunk(b'tRNS', bytes(0 if c is None else 255 for c in cols))
        out += chunk(b'IDAT', zlib.compress(raw, 9)) + chunk(b'IEND', b'')
        return out


# ---------------------------------------------------------------- sprites
NOTE8 = [
    "....#...",
    "....##..",
    "....#.#.",
    "....#..#",
    "....#..#",
    "....#.#.",
    "....#...",
    ".####...",
    "#####...",
    "#####...",
    ".###....",
]
NOTE16 = [
    "...##########",
    "...##########",
    "...#........#",
    "...#........#",
    "...##########",
    "...#........#",
    "...#........#",
    ".###......###",
    "####.....####",
    "####.....####",
    ".##.......##.",
]
NOTE4 = [
    "...#",
    "...#",
    "...#",
    "...#",
    "...#",
    ".###",
    "####",
    "####",
    ".##.",
]
CLEF = [
    "....##...",
    "...#..#..",
    "...#..#..",
    "...#.#...",
    "...##....",
    "..##.....",
    ".#.#.....",
    "#..####..",
    "#.#.#..#.",
    "#.#.#...#",
    "#..#.#..#",
    ".#...#.#.",
    "..####...",
    ".....#...",
    ".##..#...",
    ".##..#...",
    "..###....",
]
HEART = [
    ".##.##.",
    "#o#####",
    "#######",
    ".#####.",
    "..###..",
    "...#...",
]
HEART_S = [
    "##.##",
    "#####",
    ".###.",
    "..#..",
]
SPARK3 = [
    "...#...",
    "...#...",
    "..#o#..",
    "##ooo##",
    "..#o#..",
    "...#...",
    "...#...",
]
SPARK2 = [
    "..#..",
    "..#..",
    "##o##",
    "..#..",
    "..#..",
]
SPARK1 = [
    ".#.",
    "#o#",
    ".#.",
]
STAR5 = [
    "....#....",
    "...###...",
    "#########",
    ".#######.",
    "..#####..",
    "..##.##..",
    ".##...##.",
]
BIRD = [
    "#.#",
    ".#.",
]
PETAL = [
    ".#",
    "##",
    "#.",
]
BLOSSOM = [
    ".#.#.",
    "##o##",
    ".#o#.",
    "#####",
    ".#.#.",
]


def cloud(cv, cx, cy, s, body, shade, edge=None):
    """a pixel cloud: bumps on a flat-ish base"""
    bumps = [(-1.0, .15, .55), (-.45, -.25, .75), (.15, -.4, .9), (.75, -.1, .7), (1.2, .2, .5)]
    pts = set()
    for bx, by, br in bumps:
        r = br * s
        ccx, ccy = cx + bx * s, cy + by * s
        for y in range(int(ccy - r - 1), int(ccy + r + 2)):
            for x in range(int(ccx - r - 1), int(ccx + r + 2)):
                if math.hypot(x - ccx, (y - ccy) * 1.15) <= r and y <= cy + .45 * s:
                    pts.add((x, y))
    for (x, y) in pts:
        c = body if y < cy + .05 * s else shade
        if edge and (x, y + 1) not in pts:
            c = edge
        cv.px(x, y, c)


def staff(cv, f, x0, x1, line, halo=None, gap=4):
    if halo:
        for k in range(5):
            cv.curve(lambda x, k=k: f(x) + k * gap + 1, x0, x1, halo)
    for k in range(5):
        cv.curve(lambda x, k=k: f(x) + k * gap, x0, x1, line)


def pole(cv, x, top, ground, c, wires_to, wire_c):
    cv.rect(x, top, 3, ground - top, c)
    cv.rect(x - 11, top + 8, 25, 2, c)          # crossarm
    cv.rect(x - 8, top + 20, 19, 2, c)
    for dx in (-10, -4, 6, 12):
        cv.rect(x + dx, top + 6, 1, 2, c)
    cv.rect(x - 2, top + 44, 7, 10, c)           # the transformer
    cv.rect(x + 3, top + 14, 1, 30, c)
    for (ax, ay), (bx, by, sag) in zip([(x + 12, top + 8), (x - 10, top + 8), (x + 9, top + 20)], wires_to):
        def wf(t, ax=ax, ay=ay, bx=bx, by=by, sag=sag):
            return ay + (by - ay) * t + sag * 4 * t * (1 - t)
        n = int(abs(bx - ax))
        prev = None
        for i in range(n + 1):
            t = i / n
            xx = ax + (bx - ax) * t
            yy = round(wf(t))
            if prev is not None and abs(yy - prev[1]) > 1:
                cv.line(prev[0], prev[1], round(xx), yy, wire_c)
            cv.px(round(xx), yy, wire_c)
            prev = (round(xx), yy)


def skyline(cv, rng, y_ground, top_range, w_range, body, windows=None, win_p=.4, gap=0, roof=None, xs=(0, None)):
    x = xs[0] - rng.randint(0, 10)
    x_end = cv.w if xs[1] is None else xs[1]
    while x < x_end:
        w = rng.randint(*w_range)
        top = rng.randint(*top_range)
        cv.rect(x, top, w, y_ground - top, body)
        if roof and rng.random() < .35:            # a little block on the roof
            rw = max(2, w // 3)
            cv.rect(x + rng.randint(1, max(1, w - rw - 1)), top - 3, rw, 3, body)
        if rng.random() < .25:                     # an antenna
            cv.rect(x + w // 2, top - rng.randint(4, 9), 1, 9, body)
        if windows:
            for wy in range(top + 3, y_ground - 3, 3):
                for wx in range(x + 2, x + w - 2, 3):
                    if rng.random() < win_p:
                        cv.px(wx, wy, rng.choice(windows))
                        if rng.random() < .5:
                            cv.px(wx + 1, wy, cv.get(wx, wy))
        x += w + gap


def tower(cv, cx, base_y, top_y, a, b, la, lb, lights=None):
    """a lattice tower in bands of a/b (la/lb: the lattice's shade), two decks, an antenna"""
    h = base_y - top_y
    deck1 = top_y + int(h * .56)
    deck2 = top_y + int(h * .24)
    for y in range(top_y, base_y):
        if y >= deck1:
            t = (y - deck1) / (base_y - deck1)
            half = 6 + t ** 1.7 * 19
        elif y >= deck2:
            t = (y - deck2) / (deck1 - deck2)
            half = 2.5 + t * 3.5
        else:
            half = 1.5
        band = ((base_y - y) // 9) % 2
        col, lat = (a, la) if band == 0 else (b, lb)
        for x in range(round(cx - half), round(cx + half) + 1):
            dx = abs(x - cx)
            if y >= deck1 and dx < half - 3:                       # the arch between the legs
                aw = (half - 3)
                if y > base_y - 22 * (1 - (dx / max(aw, 1)) ** 2) * min(1, (y - deck1) / 30 + .3):
                    continue
            edge = dx >= half - 1
            cv.px(x, y, col if edge or ((x + y) % 3 and (x - y) % 3) else lat)
    for (yy, ww) in ((deck1 - 3, 9), (deck2 - 2, 5)):
        cv.rect(cx - ww, yy, ww * 2 + 1, 4, b)
        cv.rect(cx - ww, yy + 1, ww * 2 + 1, 2, a)
        for k in range(-ww + 1, ww, 2):
            cv.px(cx + k, yy + 1, lb)
    for y in range(top_y - 20, top_y):
        cv.px(cx, y, a if (y // 3) % 2 else b)
    if lights:
        for yy in (top_y - 20, deck2 - 3, deck1 - 4):
            for dx in (-1, 0, 1):
                cv.px(cx + dx, yy, lights)


def scatter(cv, rng, n, area, sprites, avoid=None):
    x0, y0, x1, y1 = area
    for _ in range(n):
        x, y = rng.randint(x0, x1), rng.randint(y0, y1)
        rows, cmap = rng.choice(sprites)
        cv.sprite(x, y, rows, cmap)


# ---------------------------------------------------------------- the wallpapers
W, H = 480, 300


def wall_vocalo():
    rng = random.Random(39)
    cv = Canvas(W, H)
    cv.grad(['#0c8a91', '#1aa4a6', '#36bdb7', '#6cd5cb', '#aee9e0', '#e4f9f4', '#fff0f6', '#ffd9ea'], 0, 250)
    cv.rect(0, 250, W, 50, '#ffd9ea')
    # a sun's halo, upper right
    cv.ring_dither(392, 46, 0, 70, '#5fd0c6', .55)
    cv.ring_dither(392, 46, 0, 40, '#a6e8df', .8)
    cv.disc(392, 46, 15, '#e9fffb')
    cv.disc(392, 46, 12, '#ffffff')
    # clouds behind
    cloud(cv, 70, 70, 20, '#e6faf6', '#c2ece6')
    cloud(cv, 250, 40, 14, '#d9f6f1', '#b4e6df')
    cloud(cv, 450, 118, 18, '#effcf9', '#c6eee8')
    # the staff across the sky, with notes
    f = lambda x: 150 + 26 * math.sin(x / W * 2 * math.pi * .85 + .5) - x * .06
    staff(cv, f, 0, W, '#ffffff', halo='#8fded5')
    cv.sprite(10, int(f(10)) - 6, CLEF, {'#': '#ff5fa2'}, outline='#ffffff')
    notes = [(46, NOTE8, 1), (88, NOTE16, 3), (140, NOTE4, -1), (176, NOTE8, 5), (214, NOTE16, 0), (270, NOTE8, 2),
             (306, NOTE4, 6), (338, NOTE16, -2), (392, NOTE8, 3), (432, NOTE4, 1), (458, NOTE8, 4)]
    for x, spr, step in notes:
        y = int(f(x)) + step * 2 - len(spr) + 3
        col = '#ff5fa2' if (x // 40) % 2 else '#0f7f86'
        cv.sprite(x, y, spr, {'#': col}, outline='#ffffff')
    # clouds in front
    cloud(cv, 150, 96, 22, '#ffffff', '#d8f5f0', '#a9e3dc')
    cloud(cv, 340, 62, 17, '#ffffff', '#d8f5f0', '#a9e3dc')
    # sparkles and hearts
    sp = [(SPARK1, {'#': '#ffffff', 'o': '#ffffff'}), (SPARK2, {'#': '#ffffff', 'o': '#fff6b0'}),
          (SPARK3, {'#': '#ffffff', 'o': '#ffe680'}), (SPARK2, {'#': '#ffc2dd', 'o': '#ffffff'})]
    scatter(cv, rng, 26, (0, 4, W - 8, 120), sp)
    scatter(cv, rng, 7, (0, 110, W - 8, 200), [(HEART_S, {'#': '#ff6fae'}), (HEART, {'#': '#ff5fa2', 'o': '#ffffff'})])
    # the city
    skyline(cv, rng, 286, (214, 236), (8, 18), '#b8e6e1', gap=1, roof=True)
    tower(cv, 370, 286, 128, '#ff5f9e', '#ffffff', '#e0468a', '#ffd6e8', lights='#ffffff')
    skyline(cv, rng, 288, (232, 258), (10, 22), '#7ccbc4', windows=['#e9fffb', '#ffffff', '#c9f4ee'], win_p=.35, roof=True)
    skyline(cv, rng, 300, (252, 276), (12, 28), '#3f9a9c', windows=['#d6fff9', '#ffe0ee', '#ffffff', '#9ae8df'], win_p=.45, gap=1, roof=True)
    cv.rect(0, 292, W, 8, '#2f7f84')
    # a pole and its wires
    pole(cv, 24, 60, 300, '#24626a', [(W, 34, 18), (W, 46, 22), (W, 70, 26)], '#2a6e76')
    for bx in (150, 157, 230):
        y = None
    # birds on the top wire
    cv.sprite(170, 36, BIRD, {'#': '#24626a'})
    cv.sprite(176, 37, BIRD, {'#': '#24626a'})
    return cv


BOTTLE = [
    "     pppp     ",
    "     pppp     ",
    "     #gg#     ",
    "    #gggg#    ",
    "   #gggggg#   ",
    "   #gwMMgg#   ",
    "   #gMMMMg#   ",
    "   #gwMMgg#   ",
    "    #gggg#    ",
    "    #gwgg#    ",
    "   #gwgggg#   ",
    "  #gwggggggg# ",
    " #gwggggggggg#",
    " #gwggggggggg#",
    " #gwsssssssss#",
    " #gwsssssssss#",
    " #gwsssssssss#",
    " #gwggggggggg#",
    " #gwggggggggg#",
    " #gwggggggggg#",
    " #gwggggggggg#",
    " #gwggggggggg#",
    " #gwggggggggg#",
    "  #ggggggggg# ",
    "   #########  ",
]
MELON = [
    "rrrrrrrrrrrrrrrrrr",
    "rrrkrrrrrkrrrrkrrr",
    ".rrrrrrkrrrrrrrrr.",
    ".rrrrrrrrrrrkrrrr.",
    "..rrrkrrrrrrrrrr..",
    "...wwwwwwwwwwwww..",
    "....gggggggggg....",
    "......gggggg......",
]
FURIN = [
    "      ##      ",
    "    #wwbb#    ",
    "   #wbbbbbb#  ",
    "  #wbrbbbrbb# ",
    "  #wbbbrbbbb# ",
    " #wbrbbbbbrbb#",
    " #wrrrrrrrrrr#",
    " ############ ",
]


def wall_ramune():
    rng = random.Random(7)
    cv = Canvas(W, H)
    cv.grad(['#5fbff0', '#7fd0f4', '#a3e2f6', '#c9f0f7', '#eafbfb', '#fff0f5'], 0, 206)
    # cumulus at the horizon
    for (cx, cy, s, n) in ((70, 186, 16, 7), (200, 176, 22, 9), (330, 190, 14, 6), (430, 178, 20, 8)):
        pts = set()
        for k in range(n):
            u = (k + .5) / n * 2 - 1
            bx = cx + u * 1.5 * s + rng.uniform(-.2, .2) * s
            by = cy - (1 - abs(u)) * 1.3 * s - rng.uniform(0, .3) * s
            br = (.55 + (1 - abs(u)) * .5) * s
            for y in range(int(by - br), int(by + br) + 1):
                for x in range(int(bx - br), int(bx + br) + 1):
                    if math.hypot(x - bx, y - by) <= br and y <= cy + 4:
                        pts.add((x, y))
        for (x, y) in pts:
            shade = (x - cx) * .4 + (y - cy) * 1.2 > s * .2
            edge = (x, y - 1) not in pts and (x + 1, y) in pts
            cv.px(x, y, '#f7e6f6' if shade else '#ffffff')
        for (x, y) in pts:
            if (x + 1, y) not in pts or (x, y + 1) not in pts:
                if (x - cx) * .4 + (y - cy) > 0:
                    cv.px(x, y, '#e9cdee')
    # the sea
    cv.grad(['#9fe1f0', '#7fd2ea', '#5ec1e0', '#46b1d6'], 206, 300)
    cv.rect(0, 206, W, 1, '#ffffff')
    for _ in range(70):
        x, y = rng.randint(0, W), rng.randint(208, 290)
        ln = rng.randint(2, 4 + (y - 206) // 10)
        cv.rect(x, y, ln, 1, '#ffffff' if rng.random() < .6 else '#c9f3fb')
    scatter(cv, rng, 5, (40, 210, W - 40, 260), [(SPARK2, {'#': '#ffffff', 'o': '#fff6b0'}), (SPARK1, {'#': '#ffffff', 'o': '#ffffff'})])
    # sky sparkles, hearts, petals in the wind
    sp = [(SPARK1, {'#': '#ffffff', 'o': '#fff6b0'}), (SPARK2, {'#': '#ffffff', 'o': '#ffe680'}), (SPARK3, {'#': '#ffffff', 'o': '#ffffff'})]
    scatter(cv, rng, 20, (0, 8, W - 8, 140), sp)
    scatter(cv, rng, 8, (60, 30, W - 60, 150), [(HEART, {'#': '#ff7fb6', 'o': '#ffffff'}), (HEART_S, {'#': '#ff9cc6'})])
    scatter(cv, rng, 22, (0, 20, W - 4, 200), [(PETAL, {'#': '#ff9cc6'}), (PETAL, {'#': '#ffb8d6'})])
    # the eaves, and a wind bell hanging from them
    cv.rect(0, 0, W, 7, '#9a6f86')
    cv.rect(0, 7, W, 2, '#7d5670')
    for x in range(6, W, 22):
        cv.rect(x, 9, 6, 3, '#9a6f86')
    for (fx, fy, ln) in ((54, 12, 22), (150, 12, 34)):
        cv.rect(fx + 6, fy, 1, ln, '#7d5670')
        big = [''.join(ch * 2 for ch in row) for row in FURIN for _ in (0, 1)]
        cv.sprite(fx - 7, fy + ln, big, {'#': '#3d9fc4', 'w': '#ffffff', 'b': '#c7f1ff', 'r': '#ff6f9a'})
        cv.rect(fx + 6, fy + ln + 16, 1, 6, '#7d5670')
        cv.rect(fx + 3, fy + ln + 22, 8, 22, '#ffb3d1')
        cv.rect(fx + 3, fy + ln + 22, 8, 1, '#ff8fbd')
        cv.rect(fx + 4, fy + ln + 26, 1, 14, '#ffffff')
    # the veranda, a bottle of ramune, watermelon
    cv.rect(0, 284, W, 16, '#f0c9a8')
    cv.rect(0, 284, W, 2, '#fbe3cf')
    for x in range(0, W, 60):
        cv.rect(x, 286, 1, 14, '#d8a988')
    cv.rect(0, 292, W, 1, '#e3b896')
    big = [''.join(ch * 2 for ch in row) for row in BOTTLE for _ in (0, 1)]
    cv.sprite(410, 284 - len(big), big, {'#': '#2a8fb5', 'g': '#bdf0ff', 'w': '#ffffff', 'M': '#e9fdff', 's': '#ff8fc0', 'p': '#ff6fa8'})
    for _ in range(14):
        x, y = rng.randint(418, 432), rng.randint(250, 278)
        cv.px(x, y, '#ffffff')
    for _ in range(18):                                    # fizz rising out of it
        x, y = 420 + rng.randint(-24, 24), rng.randint(110, 230)
        r = rng.choice([1, 2, 2, 3, 4])
        for a in range(0, 360, 6):
            cv.px(round(x + r * math.cos(math.radians(a))), round(y + r * math.sin(math.radians(a))), '#ffffff')
    big = [''.join(ch * 2 for ch in row) for row in MELON for _ in (0, 1)]
    cv.sprite(330, 284 - len(big), big, {'r': '#ff6f86', 'k': '#3a2a2a', 'w': '#f5ffe8', 'g': '#5fbf6a'})
    return cv


def wall_nightcore():
    rng = random.Random(1999)
    cv = Canvas(W, H)
    cv.grad(['#070214', '#120531', '#200a4d', '#35106b', '#561a86', '#8a2795', '#c63c98', '#ff6aa6'], 0, 270)
    cv.rect(0, 270, W, 30, '#ff6aa6')
    # stars
    for _ in range(170):
        x, y = rng.randint(0, W - 1), rng.randint(0, 200)
        cv.px(x, y, rng.choice(['#ffffff', '#cfe9ff', '#9e8cff', '#6f5fd0', '#ffd6f2']))
    sp = [(SPARK1, {'#': '#9fe8ff', 'o': '#ffffff'}), (SPARK2, {'#': '#7fdfff', 'o': '#ffffff'}), (SPARK3, {'#': '#ff8fe0', 'o': '#ffffff'})]
    scatter(cv, rng, 18, (0, 0, W - 8, 150), sp)
    # a shooting star
    for k in range(40):
        c = '#ffffff' if k < 6 else ('#bde9ff' if k < 18 else '#6f6fd8')
        cv.px(150 - k, 26 + k // 2, c)
    # the moon
    cv.ring_dither(398, 58, 20, 64, '#4a1f86', .9)
    cv.ring_dither(398, 58, 20, 40, '#6a2fa6', .7)
    cv.disc(398, 58, 22, '#fff2c8')
    for (dx, dy, r) in ((-7, -4, 4), (6, 7, 3), (8, -8, 2), (-3, 10, 2)):
        cv.disc(398 + dx, 58 + dy, r, '#efdca6')
    cv.disc(404, 52, 21, None, dither=None) if False else None
    # crescent shadow
    for y in range(36, 81):
        for x in range(376, 421):
            if math.hypot(x - 398, y - 58) <= 22 and math.hypot(x - 410, y - 50) <= 18:
                pass
    # the staff, in neon
    f = lambda x: 132 + 22 * math.sin(x / W * 2 * math.pi * .9 + 2.2) + x * .03
    staff(cv, f, 0, W, '#62f0ff', halo='#3a2a9c')
    cv.sprite(12, int(f(12)) - 6, CLEF, {'#': '#ff7ae0'}, outline='#2a0f5c')
    for x, spr, step in [(52, NOTE8, 2), (96, NOTE16, 0), (150, NOTE4, 4), (190, NOTE8, -1), (232, NOTE16, 3), (290, NOTE8, 1),
                         (330, NOTE4, 5), (362, NOTE16, -1), (420, NOTE8, 2), (456, NOTE4, 0)]:
        y = int(f(x)) + step * 2 - len(spr) + 3
        col = '#ff7ae0' if (x // 40) % 2 else '#62f0ff'
        cv.sprite(x, y, spr, {'#': col}, outline='#2a0f5c')
    # the city: three layers, lit windows, neon signs
    skyline(cv, rng, 286, (196, 226), (8, 18), '#3a1466', windows=['#6f3fa8', '#8a4fc0'], win_p=.25, gap=1, roof=True)
    tower(cv, 372, 286, 118, '#ff3f7f', '#ffc6de', '#c4205e', '#f290b8', lights='#ff2a4a')
    skyline(cv, rng, 288, (222, 250), (10, 22), '#24093f', windows=['#ff6ad5', '#5ff6ff', '#ffe36e', '#9a7bff'], win_p=.3, roof=True)
    skyline(cv, rng, 300, (246, 272), (12, 28), '#12042a', windows=['#5ff6ff', '#ff6ad5', '#ffe36e', '#ffffff'], win_p=.4, gap=1, roof=True)
    # neon signs on the near buildings
    for (x, y, c) in [(66, 240, '#ff4fd8'), (202, 236, '#5ff6ff'), (300, 246, '#ffe36e'), (446, 238, '#ff4fd8')]:
        cv.rect(x, y, 4, 14, '#12042a')
        cv.rect(x + 1, y + 1, 2, 12, c)
        for k in range(y + 3, y + 13, 3):
            cv.px(x + 1, k, '#12042a')
    cv.rect(0, 292, W, 8, '#0a0218')
    pole(cv, 24, 54, 300, '#0d031f', [(W, 30, 20), (W, 42, 24), (W, 66, 30)], '#1a0838')
    cv.sprite(206, 39, BIRD, {'#': '#0d031f'})
    return cv


# ---------------------------------------------------------------- little vectors (crisp SVG)
def svg_uri(svg):
    return "url(\"data:image/svg+xml," + svg.replace('#', '%23').replace('"', "'") + "\")"


def cells_of(rows, colours, outline=None):
    cells = {}
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch in colours:
                cells[(x, y)] = colours[ch]
    if outline:
        ring = {}
        for (x, y) in cells:
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                if (x + dx, y + dy) not in cells:
                    ring[(x + dx, y + dy)] = outline
        ring.update(cells)
        cells = ring
    return cells


def paths(cells):
    """one <path> per colour, made of 1-high runs"""
    by = {}
    for (x, y), c in sorted(cells.items(), key=lambda kv: (kv[0][1], kv[0][0])):
        by.setdefault(c, []).append((x, y))
    out = []
    for c, pts in by.items():
        d = []
        pts = sorted(pts, key=lambda p: (p[1], p[0]))
        i = 0
        while i < len(pts):
            x, y = pts[i]
            j = i
            while j + 1 < len(pts) and pts[j + 1] == (pts[j][0] + 1, y):
                j += 1
            d.append('M%d %dh%dv1h-%dz' % (x, y, j - i + 1, j - i + 1))
            i = j + 1
        out.append("<path fill='%s' d='%s'/>" % (c, ''.join(d)))
    return ''.join(out)


def pix_svg(rows, colours, outline=None, box=None):
    cells = cells_of(rows, colours, outline)
    if box is None:
        xs = [x for x, _ in cells]
        ys = [y for _, y in cells]
        box = (min(xs), min(ys), max(xs) - min(xs) + 1, max(ys) - min(ys) + 1)
    return ("<svg xmlns='http://www.w3.org/2000/svg' width='%d' height='%d' viewBox='%d %d %d %d' shape-rendering='crispEdges'>%s</svg>"
            % ((box[2], box[3]) + box + (paths(cells),)))


ICONS = {
    'cxlib': [
        "....XXXX....",
        "..XXXXXXXX..",
        ".XXXXXXXXXX.",
        ".XXXXoooXXX.",
        "XXXXo..oXXXX",
        "XXXXo..oXXXX",
        "XXXXoooXXXXX",
        ".XXXXXXXXXX.",
        ".XXXXXXXXXo.",
        "..XXXXXXoo..",
        "....XXXX....",
        "............",
    ],
    'lyr': [
        "....XXXX....",
        "...XoXoXX...",
        "...XXoXoX...",
        "...XoXoXX...",
        "...XXXXXX...",
        ".X.XXXXXX.X.",
        ".X..XXXX..X.",
        "..X......X..",
        "...XXXXXX...",
        ".....XX.....",
        ".....XX.....",
        "...XXXXXX...",
    ],
    'viz': [
        "............",
        "..........XX",
        "...XX.....XX",
        "...XX.....XX",
        "...XX..XX.XX",
        "...XX..XX.XX",
        "XX.XX..XX.XX",
        "XX.XX..XX.XX",
        "XX.XX..XX.XX",
        "XX.XX..XX.XX",
        "XX.XX..XX.XX",
        "............",
    ],
    'pl': [
        "............",
        "XXXXXXX.....",
        "............",
        "XXXXXXX..X..",
        ".........XX.",
        "XXXXXXX..X.X",
        ".........X.X",
        "XXXX.....X..",
        ".......XXX..",
        "......XXXX..",
        "......XXX...",
        "............",
    ],
    'vizbig': [
        "XXXX....XXXX",
        "XXXX....XXXX",
        "XX........XX",
        "XX........XX",
        "............",
        "............",
        "............",
        "............",
        "XX........XX",
        "XX........XX",
        "XXXX....XXXX",
        "XXXX....XXXX",
    ],
    'theme': [
        "...XXXXX....",
        ".XXXXXXXXX..",
        "XXrXXXyXXXX.",
        "XXXXXXXXXXXX",
        "XbXXXXX..XXX",
        "XXXXXX....XX",
        "XXXXXX....X.",
        "XXgXXXX..X..",
        ".XXXXXXXXX..",
        "..XXXXXXX...",
        "............",
        "............",
    ],
    'apple': [
        "....XXXX....",
        "..XXoXXoXX..",
        ".XXoXXXXoXX.",
        ".XoXXXXXXoX.",
        "XoXXXooXXXoX",
        "oooooooooooo",
        "XoXXXooXXXoX",
        ".XoXXXXXXoX.",
        ".XXoXXXXoXX.",
        "..XXoXXoXX..",
        "....XXXX....",
        "............",
    ],
    'compact': [
        "XXXXXXXXXXXX",
        "XXXXXXXXXXXX",
        "X..........X",
        "X..........X",
        "X..........X",
        "X.....XXXXXX",
        "X.....XXXXXX",
        "X.....XXXXXX",
        "XXXXXXXXXXXX",
        "............",
        "............",
        "............",
    ],
}


def icon_svg(rows):
    cols = {'X': '#ffffff', 'o': 'rgba(0,0,0,.28)', 'r': '#ff5fa2', 'y': '#ffd84a', 'b': '#39c5bb', 'g': '#7bd84e'}
    return pix_svg(rows, cols, outline='rgba(0,0,0,.32)', box=(-1, -1, 14, 14))


def mask_svg(rows):
    return pix_svg(rows, {'#': '#000', 'o': '#000', 'X': '#000'})


# a pane's frame (9-slice, 7x7 cells: corners of 3, an edge of 1): O outline, H light, S shade
FRAME = [
    "..OOO..",
    ".OHHHO.",
    "OH...SO",
    "OH...SO",
    "OH...SO",
    ".OSSSO.",
    "..OOO..",
]


def frame_svg(o, h, s):
    return pix_svg(FRAME, {'O': o, 'H': h, 'S': s}, box=(0, 0, 7, 7))


# a key's frame (5x5, corners of 2: one pixel cut off each corner), and a sunken well's
KEYFRAME = [
    ".OOO.",
    "OHHHO",
    "OH.SO",
    "OSSSO",
    ".OOO.",
]
WELLFRAME = [
    ".OOO.",
    "OSSSO",
    "OS.HO",
    "OHHHO",
    ".OOO.",
]


def key_svg(o, h, s, rows=KEYFRAME):
    return pix_svg(rows, {'O': o, 'H': h, 'S': s}, box=(0, 0, 5, 5))


# ---------------------------------------------------------------- the font
# One font pixel = 100 units, 800 units to the em: at 8px a font pixel is one CSS
# pixel (16px: 2, 12px: 1.5, 40px: 5). Lowercase letters are drawn as the capitals.
GLYPHS = {
'A': ".###.|#...#|#...#|#####|#...#|#...#|#...#",
'B': "####.|#...#|#...#|####.|#...#|#...#|####.",
'C': ".###.|#...#|#....|#....|#....|#...#|.###.",
'D': "####.|#...#|#...#|#...#|#...#|#...#|####.",
'E': "#####|#....|#....|####.|#....|#....|#####",
'F': "#####|#....|#....|####.|#....|#....|#....",
'G': ".###.|#...#|#....|#.###|#...#|#...#|.####",
'H': "#...#|#...#|#...#|#####|#...#|#...#|#...#",
'I': "###|.#.|.#.|.#.|.#.|.#.|###",
'J': "..###|...#.|...#.|...#.|#..#.|#..#.|.##..",
'K': "#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#",
'L': "#....|#....|#....|#....|#....|#....|#####",
'M': "#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#",
'N': "#...#|#...#|##..#|#.#.#|#..##|#...#|#...#",
'O': ".###.|#...#|#...#|#...#|#...#|#...#|.###.",
'P': "####.|#...#|#...#|####.|#....|#....|#....",
'Q': ".###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#",
'R': "####.|#...#|#...#|####.|#.#..|#..#.|#...#",
'S': ".####|#....|#....|.###.|....#|....#|####.",
'T': "#####|..#..|..#..|..#..|..#..|..#..|..#..",
'U': "#...#|#...#|#...#|#...#|#...#|#...#|.###.",
'V': "#...#|#...#|#...#|#...#|#...#|.#.#.|..#..",
'W': "#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.",
'X': "#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#",
'Y': "#...#|#...#|.#.#.|..#..|..#..|..#..|..#..",
'Z': "#####|....#|...#.|..#..|.#...|#....|#####",
'0': ".###.|#...#|#..##|#.#.#|##..#|#...#|.###.",
'1': "..#..|.##..|..#..|..#..|..#..|..#..|.###.",
'2': ".###.|#...#|....#|...#.|..#..|.#...|#####",
'3': ".###.|#...#|....#|..##.|....#|#...#|.###.",
'4': "...#.|..##.|.#.#.|#..#.|#####|...#.|...#.",
'5': "#####|#....|####.|....#|....#|#...#|.###.",
'6': "..##.|.#...|#....|####.|#...#|#...#|.###.",
'7': "#####|....#|...#.|..#..|.#...|.#...|.#...",
'8': ".###.|#...#|#...#|.###.|#...#|#...#|.###.",
'9': ".###.|#...#|#...#|.####|....#|...#.|.##..",
':': ".|#|.|.|.|#|.",
'.': ".|.|.|.|.|.|#",
',': ".|.|.|.|.|.|#|#",
';': ".|#|.|.|.|#|#|#",
'-': "...|...|...|###|...|...|...",
'+': "...|...|.#.|###|.#.|...|...",
'=': "....|....|####|....|####|....|....",
'/': "....#|....#|...#.|..#..|.#...|#....|#....",
'%': "##..#|##.#.|...#.|..#..|.#...|.#.##|#..##",
"'": "#|#|.|.|.|.|.",
'"': "#.#|#.#|...|...|...|...|...",
'!': "#|#|#|#|#|.|#",
'?': ".###.|#...#|....#|...#.|..#..|.....|..#..",
'(': ".#|#.|#.|#.|#.|#.|.#",
')': "#.|.#|.#|.#|.#|.#|#.",
'[': "##|#.|#.|#.|#.|#.|##",
']': "##|.#|.#|.#|.#|.#|##",
'<': "...#|..#.|.#..|#...|.#..|..#.|...#",
'>': "#...|.#..|..#.|...#|..#.|.#..|#...",
'&': ".##..|#..#.|#.#..|.#...|#.#.#|#..#.|.##.#",
'#': ".#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.",
'*': ".....|#.#.#|.###.|#####|.###.|#.#.#|.....",
'_': ".....|.....|.....|.....|.....|.....|#####",
'~': ".....|.....|.#..#|#.##.|.....|.....|.....",
'‹': "...|..#|.#.|#..|.#.|..#|...",
'›': "...|#..|.#.|..#|.#.|#..|...",
'×': ".....|#...#|.#.#.|..#..|.#.#.|#...#|.....",
'・': "...|...|...|.#.|...|...|...",
'♪': "...##..|...#.#.|...#..#|...#...|.###...|####...|.##....",
'♥': ".##.##.|#######|#######|#######|.#####.|..###..|...#...",
'★': "...#...|...#...|#######|.#####.|..###..|.##.##.|.#...#.",
'✦': "..#..|..#..|.###.|#####|.###.|..#..|..#..",
}
SPACE = {' ': 3, ' ': 3}
PX, EM = 100, 800


def contours(rows):
    """each row's runs of pixels as a rectangle (clockwise, y up); baseline under row 6"""
    out = []
    for r, line in enumerate(rows):
        y0, y1 = (6 - r) * PX, (7 - r) * PX
        c = 0
        while c < len(line):
            if line[c] == '#':
                s = c
                while c < len(line) and line[c] == '#': c += 1
                x0, x1 = s * PX, c * PX
                out.append([(x0, y0), (x0, y1), (x1, y1), (x1, y0)])
            else:
                c += 1
    return out


def glyf_data(cs):
    if not cs: return b''
    xs = [p[0] for c in cs for p in c]; ys = [p[1] for c in cs for p in c]
    d = struct.pack('>hhhhh', len(cs), min(xs), min(ys), max(xs), max(ys))
    n = 0
    for c in cs:
        n += len(c); d += struct.pack('>H', n - 1)
    d += struct.pack('>H', 0)                              # no instructions
    pts = [p for c in cs for p in c]
    d += bytes([1]) * len(pts)                             # on the curve; x and y as int16 deltas
    px = py = 0
    xb = yb = b''
    for x, y in pts:
        xb += struct.pack('>h', x - px); yb += struct.pack('>h', y - py); px, py = x, y
    d += xb + yb
    return d + b'\0' * ((4 - len(d) % 4) % 4)


def build():
    glyphs = [('.notdef', [], 4 * PX), ('space', [], 3 * PX)]
    cmap = {32: 1, 0xa0: 1}
    for ch, art in GLYPHS.items():
        rows = art.split('|')
        w = max(len(r) for r in rows)
        glyphs.append((ch, contours(rows), (w + 1) * PX))
        gid = len(glyphs) - 1
        cmap[ord(ch)] = gid
        if 'A' <= ch <= 'Z': cmap[ord(ch.lower())] = gid
    n = len(glyphs)
    # glyf / loca
    glyf = b''; loca = []
    for _, cs, _ in glyphs:
        loca.append(len(glyf)); glyf += glyf_data(cs)
    loca.append(len(glyf))
    loca_b = b''.join(struct.pack('>I', o) for o in loca)
    allx = [p[0] for _, cs, _ in glyphs for c in cs for p in c]
    ally = [p[1] for _, cs, _ in glyphs for c in cs for p in c]
    xmin, ymin, xmax, ymax = min(allx), min(ally), max(allx), max(ally)
    advmax = max(g[2] for g in glyphs)
    maxpts = max(sum(len(c) for c in cs) for _, cs, _ in glyphs)
    maxcon = max(len(cs) for _, cs, _ in glyphs)
    lsbs = [min((p[0] for c in cs for p in c), default=0) for _, cs, _ in glyphs]
    rsbs = [g[2] - max((p[0] for c in g[1] for p in c), default=0) for g in glyphs if g[1]]
    head = struct.pack('>IIIIHHqqhhhhHHhhh', 0x10000, 0x10000, 0, 0x5F0F3CF5, 0x000B, EM, 0, 0,
                       xmin, ymin, xmax, ymax, 0, 8, 2, 1, 0)
    hhea = struct.pack('>IhhhHhhhhhhhhhhhH', 0x10000, 800, -200, 0, advmax, min(lsbs), min(rsbs), xmax,
                       1, 0, 0, 0, 0, 0, 0, 0, n)
    maxp = struct.pack('>IHHHHHHHHHHHHHH', 0x10000, n, maxpts, maxcon, 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0)
    hmtx = b''.join(struct.pack('>Hh', g[2], lsbs[i]) for i, g in enumerate(glyphs))
    codes = sorted(cmap)
    # cmap format 4: one segment per code, then the 0xFFFF end
    segs = [(c, c, (cmap[c] - c) % 65536) for c in codes] + [(0xFFFF, 0xFFFF, 1)]
    sc = len(segs); sr = 2 ** (sc.bit_length() - 1) * 2; es = (sr // 2).bit_length() - 1
    sub = struct.pack('>HHHHHHH', 4, 0, 0, sc * 2, sr, es, sc * 2 - sr)
    sub += b''.join(struct.pack('>H', s[1]) for s in segs) + struct.pack('>H', 0)
    sub += b''.join(struct.pack('>H', s[0]) for s in segs)
    sub += b''.join(struct.pack('>H', s[2]) for s in segs)
    sub += b''.join(struct.pack('>H', 0) for s in segs)
    sub = sub[:2] + struct.pack('>H', len(sub)) + sub[4:]
    cmap_t = struct.pack('>HHHHI', 0, 1, 3, 1, 12) + sub
    os2 = struct.pack('>HhHHHhhhhhhhhhhh10sIIII4sHHHhhhHHIIhhHHH',
                      4, 480, 400, 5, 0, 500, 500, 0, 100, 500, 500, 0, 300, 100, 300, 0,
                      b'\0' * 10, 1, 0, 0, 0, b'NONE', 0x40, min(codes), min(max(codes), 0xFFFF),
                      800, -200, 0, 800, 200, 1, 0, 500, 700, 0, 32, 0)
    # (sFamilyClass and the panose are in the 10s; the field list above is OS/2 version 4)
    names = {1: 'AeroPixel', 2: 'Regular', 3: 'AeroPixel-Regular', 4: 'AeroPixel', 5: 'Version 1.0', 6: 'AeroPixel-Regular'}
    recs = b''; strs = b''
    for nid, s in names.items():
        b = s.encode('utf-16-be'); recs += struct.pack('>HHHHHH', 3, 1, 0x409, nid, len(b), len(strs)); strs += b
    name = struct.pack('>HHH', 0, len(names), 6 + len(recs)) + recs + strs
    post = struct.pack('>IIhhIIIII', 0x30000, 0, -100, 100, 0, 0, 0, 0, 0)
    tables = {b'OS/2': os2, b'cmap': cmap_t, b'glyf': glyf, b'head': head, b'hhea': hhea,
              b'hmtx': hmtx, b'loca': loca_b, b'maxp': maxp, b'name': name, b'post': post}
    def csum(b):
        b = b + b'\0' * ((4 - len(b) % 4) % 4)
        return sum(struct.unpack('>%dI' % (len(b) // 4), b)) & 0xFFFFFFFF
    nt = len(tables); sr = 2 ** (nt.bit_length() - 1) * 16; es = (sr // 16).bit_length() - 1
    out = struct.pack('>IHHHH', 0x10000, nt, sr, es, nt * 16 - sr)
    off = 12 + 16 * nt; body = b''; dirs = b''
    for tag in sorted(tables):
        t = tables[tag]
        dirs += struct.pack('>4sIII', tag, csum(t), off + len(body), len(t))
        body += t + b'\0' * ((4 - len(t) % 4) % 4)
    font = bytearray(out + dirs + body)
    adj = (0xB1B0AFBA - csum(bytes(font))) & 0xFFFFFFFF
    hoff = [i for i in range(12, 12 + 16 * nt, 16) if font[i:i + 4] == b'head'][0]
    ho = struct.unpack('>I', font[hoff + 8:hoff + 12])[0]
    font[ho + 8:ho + 12] = struct.pack('>I', adj)
    return bytes(font)


# ---------------------------------------------------------------- output
def b64(data):
    return base64.b64encode(data).decode('ascii')


THEMES = {
    'vocalo': dict(wall=wall_vocalo,
                   frame=('#1f7f86', 'rgba(255,255,255,.95)', 'rgba(31,160,150,.35)'),
                   key=('#3a9d9a', 'rgba(255,255,255,.95)', 'rgba(20,120,115,.22)'),
                   hov=('#11a49c', '#ffffff', 'rgba(25,179,170,.35)'),
                   on=('#0a6764', 'rgba(255,255,255,.55)', 'rgba(0,60,60,.25)'),
                   well=('rgba(31,127,134,.6)', 'rgba(255,255,255,.95)', 'rgba(20,100,100,.22)')),
    'ramune': dict(wall=wall_ramune,
                   frame=('#4a9fc8', 'rgba(255,255,255,.95)', 'rgba(255,143,192,.45)'),
                   key=('#5aa9cf', 'rgba(255,255,255,.95)', 'rgba(60,140,190,.2)'),
                   hov=('#2f9fd6', '#ffffff', 'rgba(255,143,192,.4)'),
                   on=('#1a6f9f', 'rgba(255,255,255,.55)', 'rgba(0,40,80,.25)'),
                   well=('rgba(74,159,200,.6)', 'rgba(255,255,255,.95)', 'rgba(40,110,160,.2)')),
    'nightcore': dict(wall=wall_nightcore,
                      frame=('#04000c', 'rgba(95,246,255,.55)', 'rgba(255,79,216,.5)'),
                      key=('#05010f', 'rgba(200,160,255,.45)', 'rgba(0,0,0,.35)'),
                      hov=('#3de8ff', 'rgba(61,232,255,.45)', 'rgba(0,0,0,.3)'),
                      on=('#ff4fd2', 'rgba(255,220,250,.6)', 'rgba(60,0,50,.35)'),
                      well=('#000000', 'rgba(190,150,255,.28)', 'rgba(0,0,0,.5)')),
}

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CSS = os.path.join(HERE, 'app', 'ui', 'player.css')
START, END = '/* <aero-art> */', '/* </aero-art> */'


def art_css(preview=None):
    font = build()
    css = [START,
           '/* (generated by tools/aero-art.py: edit the pictures there, then run it again) */',
           '@font-face { font-family: "AeroPixel"; src: url(data:font/ttf;base64,%s) format("truetype"); font-display: block; }' % b64(font)]
    if preview:
        os.makedirs(preview, exist_ok=True)
        open(os.path.join(preview, 'AeroPixel.ttf'), 'wb').write(font)
    for k, t in THEMES.items():
        cv = t['wall']()
        data = cv.png()
        if preview:
            open(os.path.join(preview, 'wall-%s.png' % k), 'wb').write(data)
            open(os.path.join(preview, 'wall-%s-x3.png' % k), 'wb').write(cv.png(3))
        print('  %-9s %5d bytes, %2d colours' % (k, len(data), len(set(cv.p))))
        css.append(':root { --ae-wall-%s: url(data:image/png;base64,%s); }' % (k, b64(data)))
        css.append('html[data-aero][data-mp-theme="%s"] {\n  --ae-wall: var(--ae-wall-%s);\n  --ae-frame: %s;\n'
                   '  --ae-kf: %s;\n  --ae-kf-hov: %s;\n  --ae-kf-on: %s;\n  --ae-wf: %s;\n}'
                   % (k, k, svg_uri(frame_svg(*t['frame'])), svg_uri(key_svg(*t['key'])), svg_uri(key_svg(*t['hov'])),
                      svg_uri(key_svg(*t['on'])), svg_uri(key_svg(*t['well'], rows=WELLFRAME))))
    for k, rows in ICONS.items():
        css.append('html[data-aero] .cx-fk[data-act="%s"] { --icon: %s; }' % (k, svg_uri(icon_svg(rows))))
    sprites = {'note': NOTE8, 'notes': NOTE16, 'heart': HEART, 'star': STAR5, 'spark': SPARK3}
    css.append('html[data-aero] {\n' + '\n'.join('  --ae-s-%s: %s;' % (k, svg_uri(mask_svg(v))) for k, v in sprites.items()) + '\n}')
    css.append(END)
    return '\n'.join(css)


if __name__ == '__main__':
    preview = sys.argv[sys.argv.index('--preview') + 1] if '--preview' in sys.argv else None
    block = art_css(preview)
    with open(CSS, encoding='utf-8', newline='') as f:
        text = f.read()
    a, b = text.find(START), text.find(END)
    if a < 0 or b < a:
        sys.exit('player.css has no %s ... %s block to fill' % (START, END))
    text = text[:a] + block + text[b + len(END):]
    with open(CSS, 'w', encoding='utf-8', newline='') as f:
        f.write(text)
    print('player.css: the pixel art block is %d KB' % (len(block) // 1024))
