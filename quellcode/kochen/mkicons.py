"""Erzeugt www/icons/kochen-{64,180,192,512}.png: Schwarz-Grau, weißer Topf, Herz in Blau.
Aufruf: python3 quellcode/kochen/mkicons.py dashboard/www/icons"""
import sys, os
from PIL import Image, ImageDraw
out = sys.argv[1] if len(sys.argv) > 1 else '.'
S = 1024; W = (242, 242, 243); B = (91, 141, 255)
img = Image.new('RGB', (S, S), (22, 22, 24)); d = ImageDraw.Draw(img)
d.rounded_rectangle((272, 500, 752, 800), radius=90, outline=W, width=52)      # Topf
d.rectangle((272, 500, 752, 600), fill=(22, 22, 24))
d.rectangle((272, 500, 323, 640), fill=W); d.rectangle((701, 500, 752, 640), fill=W)
d.rounded_rectangle((200, 474, 824, 526), radius=26, fill=W)
d.ellipse((418, 236, 522, 340), fill=B); d.ellipse((502, 236, 606, 340), fill=B)   # Herz
d.polygon([(429, 319), (595, 319), (512, 416)], fill=B); d.rectangle((480, 290, 544, 322), fill=B)
for n in (64, 180, 192, 512):
    img.resize((n, n), Image.LANCZOS).save(os.path.join(out, f'kochen-{n}.png'))
print('ok')
