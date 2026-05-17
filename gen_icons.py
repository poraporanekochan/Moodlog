#!/usr/bin/env python3
"""Generate simple SVG-based PNG icons for PWA"""
import struct, zlib, base64

def make_png(size):
    # Simple warm circle icon
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 {size} {size}">
  <rect width="{size}" height="{size}" rx="{size//4}" fill="#f7f4f0"/>
  <circle cx="{size//2}" cy="{size//2}" r="{size//3}" fill="#1a1a18"/>
  <text x="{size//2}" y="{size//2 + size//8}" text-anchor="middle" font-size="{size//3}" fill="#f7f4f0">◎</text>
</svg>'''
    return svg

for size in [192, 512]:
    with open(f'icon-{size}.svg', 'w') as f:
        f.write(make_png(size))
    print(f'Created icon-{size}.svg — convert to PNG with: npx svgexport icon-{size}.svg icon-{size}.png {size}:{size}')

print('\nOr use any 192x192 and 512x512 PNG images named icon-192.png and icon-512.png')
