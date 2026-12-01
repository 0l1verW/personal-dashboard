"""Erzeugt die Geburtstags-Icons (www/icons/geburtstage-{64,180,192,512}.png): Violett-Verlauf, weiße Torte mit Kerze.
Aufruf: python3 quellcode/geburtstage/mkicons.py dashboard/www/icons"""
import sys, os
from PIL import Image, ImageDraw
out = sys.argv[1] if len(sys.argv) > 1 else '.'
S = 1024
def lerp(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
A, B = (0x7D, 0x2C, 0x99), (0xD5, 0x6B, 0xC4)
img = Image.new('RGB', (S, S)); px = img.load()
for y in range(S):
    for x in range(S): px[x, y] = lerp(A, B, (x + y) / (2 * S - 2))
d = ImageDraw.Draw(img); W = (255, 255, 255); Y = (0xFF, 0xC5, 0x31)
# Teller
d.rounded_rectangle((196, 780, 828, 836), radius=28, fill=W)
# Torte (zwei Stufen)
d.rounded_rectangle((260, 560, 764, 790), radius=40, fill=W)
d.rounded_rectangle((330, 430, 694, 580), radius=36, fill=W)
# Guss-Wellen in Hintergrundfarbe
for cx in range(300, 760, 92):
    d.ellipse((cx - 30, 600, cx + 30, 660), fill=lerp(A, B, .55))
# Kerze und Flamme
d.rounded_rectangle((488, 280, 536, 440), radius=18, fill=W)
d.ellipse((474, 168, 550, 268), fill=Y)
for n in (64, 180, 192, 512):
    img.resize((n, n), Image.LANCZOS).save(os.path.join(out, f'geburtstage-{n}.png'), optimize=True)
print('ok')
