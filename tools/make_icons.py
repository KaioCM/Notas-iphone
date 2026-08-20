#!/usr/bin/env python3
"""Gera os icones PNG do app (sem dependencias externas).

Estilo "Lembretes": fundo em degradê e uma pequena lista de itens, cada um
com um circulo de check colorido. Exporta nos tamanhos usados pelo PWA.
"""
import struct
import zlib
import os

# Degradê do fundo (topo -> base)
BG_TOP = (10, 132, 255)      # azul iOS
BG_BOTTOM = (94, 92, 230)    # indigo iOS
CARD = (255, 255, 255)       # cartao branco
LINE = (209, 213, 219)       # tracos cinza claro

# Cores dos circulos de check (paleta Lembretes)
DOTS = [
    (52, 199, 89),   # verde (concluido)
    (255, 59, 48),   # vermelho
    (255, 149, 0),   # laranja
    (175, 82, 222),  # roxo
]


def rounded_alpha(x, y, w, h, radius):
    if radius <= 0:
        return 1
    cx = cy = None
    if x < radius and y < radius:
        cx, cy = radius, radius
    elif x >= w - radius and y < radius:
        cx, cy = w - radius - 1, radius
    elif x < radius and y >= h - radius:
        cx, cy = radius, h - radius - 1
    elif x >= w - radius and y >= h - radius:
        cx, cy = w - radius - 1, h - radius - 1
    if cx is None:
        return 1
    dx, dy = x - cx, y - cy
    return 1 if (dx * dx + dy * dy) <= radius * radius else 0


def lerp(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def make(size):
    s = size
    radius = int(s * 0.225)

    # cartao branco central
    cx0, cy0 = int(s * 0.20), int(s * 0.22)
    cx1, cy1 = s - int(s * 0.20), s - int(s * 0.22)
    cw, ch = cx1 - cx0, cy1 - cy0
    card_r = int(s * 0.045)

    n = 4
    first = cy0 + int(ch * 0.20)
    gap = int(ch * 0.20)
    dot_cx = cx0 + int(cw * 0.18)
    dot_r = max(3, int(s * 0.045))
    line_x0 = cx0 + int(cw * 0.36)
    line_x1 = cx1 - int(cw * 0.12)
    line_h = max(2, int(s * 0.022))

    rows = bytearray()
    for y in range(s):
        rows.append(0)  # filtro None
        for x in range(s):
            if not rounded_alpha(x, y, s, s, radius):
                rows.extend((0, 0, 0, 0))
                continue
            col = lerp(BG_TOP, BG_BOTTOM, y / s)

            in_card = (cx0 <= x < cx1 and cy0 <= y < cy1
                       and rounded_alpha(x - cx0, y - cy0, cw, ch, card_r))
            if in_card:
                col = CARD
                for i in range(n):
                    ly = first + i * gap
                    mid = ly + line_h // 2
                    # circulo de check
                    ddx, ddy = x - dot_cx, y - mid
                    if ddx * ddx + ddy * ddy <= dot_r * dot_r:
                        col = DOTS[i]
                    # traco do item
                    elif ly <= y < ly + line_h and line_x0 <= x < line_x1:
                        col = LINE
            rows.extend((col[0], col[1], col[2], 255))

    raw = zlib.compress(bytes(rows), 9)

    def chunk(tag, data):
        c = tag + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c) & 0xffffffff)

    sig = b"\x89PNG\r\n\x1a\n"
    ihdr = struct.pack(">IIBBBBB", s, s, 8, 6, 0, 0, 0)  # RGBA
    return sig + chunk(b"IHDR", ihdr) + chunk(b"IDAT", raw) + chunk(b"IEND", b"")


def main():
    out = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "icons"))
    os.makedirs(out, exist_ok=True)
    for size in (180, 192, 512):
        with open(os.path.join(out, f"icon-{size}.png"), "wb") as f:
            f.write(make(size))
        print("wrote icon-%d.png" % size)


if __name__ == "__main__":
    main()
