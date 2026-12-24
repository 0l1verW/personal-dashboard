#!/usr/bin/env python3
"""Baut Kochen.html aus style.css, body.html und app.js (eine eigenständige Datei)."""
import os, sys
D = os.path.dirname(os.path.abspath(__file__))
r = lambda n: open(os.path.join(D, n), encoding='utf-8').read()
out = sys.argv[1] if len(sys.argv) > 1 else os.path.join(D, 'Kochen.html')
html = f'''<!DOCTYPE html>
<html lang="de"><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0B0B0C">
<title>Familienessen</title>
<style>
{r('style.css')}</style>
</head>
<body>
{r('body.html')}
<script>
{r('app.js')}</script>
</body></html>
'''
open(out, 'w', encoding='utf-8').write(html)
print('gebaut:', out, len(html) // 1024, 'KB')
